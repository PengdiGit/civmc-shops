// CivShops Deliveries API — lifecycle, mock Monument Bank, courier apps, Discord notify.
// Deploy: supabase functions deploy deliveries
// Secrets: DISCORD_BOT_TOKEN, DISCORD_DELIVERIES_CHANNEL_ID, DISCORD_COURIER_ROLE_ID
// Optional: CIVSHOPS_BOT_SECRET. If unset, the Discord bot secret is read from discord_bot_settings.
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildOpenJobMessage, shopIdsForJob } from "./job-message.ts";
import { grantedPermissions } from "../_shared/permissions.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-civshops-bot-secret",
};

const PROFILE_SELECT =
  "id, username, mc_username, mc_uuid, discord_id, discord_username, is_head, is_admin, is_business, is_nation, is_courier, deliveries_beta, monument_account_id, courier_strikes, timed_out, default_dropoff_city, default_dropoff_po_box_id, default_dropoff_label, default_dropoff_x, default_dropoff_y, default_dropoff_z, self_delivery_enabled, self_delivery_pricing_mode, self_delivery_flat_fee, self_delivery_formula_pct, auto_stock_all_shops, last_mod_heartbeat_at";

/** Actions the Discord bot may call for the linked account. Staff and courier actions stay on the website. */
const BOT_ACTIONS = new Set([
  "quote_basket",
  "create_basket_order",
  "wallet_summary",
  "wallet_transfer",
  "deposit_request",
  "withdraw_request",
  "cancel_wallet_request",
  "list",
  "get",
  "list_po_boxes",
]);

async function secretsMatch(given: string, expected: string) {
  if (!given || !expected) return false;
  const enc = new TextEncoder();
  const left = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(given)));
  const right = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(expected)));
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

async function expectedBotSecret(admin: Admin) {
  const fromEnv = (Deno.env.get("CIVSHOPS_BOT_SECRET") || "").trim();
  if (fromEnv) return fromEnv;
  const { data } = await admin.from("discord_bot_settings").select("bot_secret").eq("id", 1).maybeSingle();
  return String(data?.bot_secret || "").trim();
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

type Admin = SupabaseClient;

type Settings = {
  base_courier_pay: number;
  distance_per_block: number;
  distance_per_1000_bonus: number;
  max_courier_pay?: number;
  pfa_fee_rate: number;
  sla_start_minutes: number;
  sla_finish_hours: number;
  refund_days: number;
  shared_pickup_namelayer: string;
  pickup_radius_blocks?: number;
  dropoff_radius_blocks?: number;
  sla_after_pickup_minutes?: number;
  self_delivery_hours?: number;
};

type OwnerDeliveryPrefs = {
  self_delivery_enabled: boolean;
  self_delivery_pricing_mode: "free" | "flat" | "formula";
  self_delivery_flat_fee: number;
  self_delivery_formula_pct: number;
  auto_stock_all_shops?: boolean;
  /** Minimum item spend. 0 means no minimum. */
  self_delivery_min_cost?: number;
};

/**
 * Head-admin Discord accounts that each get their own DM on missed check-ins.
 * (Separate Discord users — not the same as the site login `pengdi`.)
 */
const STAFF_DISCORD_ALERTS: Array<{ handle: string; discordId: string; siteUsername?: string }> = [
  { handle: "pengdidc", discordId: "823178664061304852", siteUsername: "pengdi" },
  { handle: "not_pengdi", discordId: "1226209987613692018" },
];

function pickupRadius(settings: Settings) {
  return Number(settings.pickup_radius_blocks) || 150;
}
function dropoffRadius(settings: Settings) {
  return Number(settings.dropoff_radius_blocks) || 150;
}

type Profile = {
  id: string;
  username: string | null;
  mc_username: string | null;
  mc_uuid?: string | null;
  discord_id: string | null;
  discord_username?: string | null;
  is_head?: boolean;
  is_admin?: boolean;
  is_business?: boolean;
  is_nation?: boolean;
  is_courier?: boolean;
  deliveries_beta?: boolean;
  monument_account_id?: string | null;
  courier_strikes?: number;
  timed_out?: boolean;
  default_dropoff_city?: string | null;
  default_dropoff_po_box_id?: string | null;
  default_dropoff_label?: string | null;
  default_dropoff_x?: number | null;
  default_dropoff_y?: number | null;
  default_dropoff_z?: number | null;
  self_delivery_enabled?: boolean;
  self_delivery_pricing_mode?: string;
  self_delivery_flat_fee?: number;
  self_delivery_formula_pct?: number;
  auto_stock_all_shops?: boolean;
  last_mod_heartbeat_at?: string | null;
};

/** Horizontal (X/Z) distance only — Y is ignored for quotes and proximity. */
function blocksDistance(ax: number, az: number, bx: number, bz: number) {
  return Math.floor(Math.hypot(ax - bx, az - bz));
}

/**
 * All-in delivery charge (excludes item cost):
 * - base (default 3◆)
 * - +1◆ per 500 blocks for the first 5000 blocks
 * - +1◆ per 1000 blocks after that
 * - capped at max (default 25◆) — PFA is taken from inside this total, never added on top
 */
function courierDistancePay(blocks: number) {
  const b = Math.max(0, Math.floor(Number(blocks) || 0));
  const near = Math.min(b, 5000);
  const far = Math.max(0, b - 5000);
  return Math.floor(near / 500) + Math.floor(far / 1000);
}

function deliveryCap(settings: Settings) {
  const capRaw = Number(settings.max_courier_pay);
  return Number.isFinite(capRaw) && capRaw > 0 ? capRaw : 25;
}

function courierDeliveryFee(settings: Settings, blocks: number) {
  const base = Number(settings.base_courier_pay);
  const basePay = Number.isFinite(base) ? base : 3;
  const cap = deliveryCap(settings);
  const distancePay = courierDistancePay(blocks);
  const allIn = round4(Math.min(cap, Math.max(0, basePay + distancePay)));
  return {
    distance_pay: distancePay,
    delivery_fee: allIn,
  };
}

function listingWantIsDiamond(listing: Record<string, unknown>) {
  return String(listing.want_item || "").trim().toLowerCase() === "diamond";
}

/** Reject barter / non-diamond payment and out-of-stock / overstock orders. */
function assertOrderableListing(
  listing: Record<string, unknown>,
  quantity: number
): string | null {
  if (!listingWantIsDiamond(listing)) {
    return "Only listings paid in diamonds can be ordered for delivery.";
  }
  const sell = String(listing.sell_item || "").trim().toLowerCase();
  if (sell === "diamond") {
    return "Diamond-for-diamond listings can’t be ordered for delivery.";
  }
  if (listing.timed_out) return "This listing is timed out.";
  if (listing.in_stock === false || listing.stock === 0) {
    return "This listing is out of stock.";
  }
  const stock = listing.stock;
  if (stock != null && Number.isFinite(Number(stock))) {
    const max = Math.floor(Number(stock));
    if (quantity > max) {
      return `Only ${max} pack${max === 1 ? "" : "s"} in stock — request a bulk order from the seller if you need more.`;
    }
  }
  return null;
}

const PFA_ORDER_CUT_RATE = 0.05;
const PFA_WALLET_USERNAME = "pfa";

function pfaOrderCut(itemCost: number) {
  return round4(Math.max(0, itemCost) * PFA_ORDER_CUT_RATE);
}

/** Quote cut. Finish rewrites pfa_order_cut to the fulfilled cut, so recover the quote from item cost. */
function quotedOrderCut(d: { item_cost?: unknown; pfa_order_cut?: unknown }) {
  const stored = Number(d.pfa_order_cut) || 0;
  if (stored <= 0) return 0;
  const item = Number(d.item_cost) || 0;
  return item > 0 ? pfaOrderCut(item) : stored;
}

/** Older orders took the 5% out of the goods payment. New orders charge it on top. */
function orderCutChargedOnTop(d: { order_fee_on_top?: unknown }) {
  return d.order_fee_on_top === true;
}

function fulfilledGoods(d: { fulfilled_item_cost?: unknown; item_cost?: unknown }) {
  if (d.fulfilled_item_cost != null && d.fulfilled_item_cost !== "") return Number(d.fulfilled_item_cost) || 0;
  return Number(d.item_cost) || 0;
}

/** What the courier earns for the delivery. Store reimbursement is separate. */
function courierDeliveryEarn(d: {
  type?: unknown;
  self_delivery?: unknown;
  courier_payout?: unknown;
  item_cost?: unknown;
  pfa_order_cut?: unknown;
  order_fee_on_top?: unknown;
}) {
  const payout = Number(d.courier_payout) || 0;
  const item = Number(d.item_cost) || 0;
  if (d.type === "STORE_BUY" && !d.self_delivery) {
    const cutBack = orderCutChargedOnTop(d) ? 0 : quotedOrderCut(d);
    return round4(Math.max(0, payout - item + cutBack));
  }
  return round4(payout);
}

/** Diamonds the courier spends at the shop and gets back when the job finishes. */
function courierItemPayback(d: {
  type?: unknown;
  self_delivery?: unknown;
  fulfilled_item_cost?: unknown;
  item_cost?: unknown;
  pfa_order_cut?: unknown;
  order_fee_on_top?: unknown;
}) {
  if (d.type !== "STORE_BUY" || d.self_delivery) return 0;
  const goods = fulfilledGoods(d);
  if (orderCutChargedOnTop(d)) return round4(goods);
  const cut = d.fulfilled_item_cost != null && d.fulfilled_item_cost !== ""
    ? (Number(d.pfa_order_cut) || 0)
    : quotedOrderCut(d);
  return round4(Math.max(0, goods - cut));
}

async function courierDisplayName(admin: Admin, courierId: unknown) {
  const id = courierId ? String(courierId) : "";
  if (!id) return "";
  const { data } = await admin.from("profiles").select("username, mc_username").eq("id", id).maybeSingle();
  return String(data?.username || data?.mc_username || "").trim();
}

function deliveryFeeCharged(d: {
  item_cost?: unknown;
  total_charged?: unknown;
  pfa_order_cut?: unknown;
  order_fee_on_top?: unknown;
}) {
  const item = Number(d.item_cost) || 0;
  const charged = Number(d.total_charged) || 0;
  const cut = orderCutChargedOnTop(d) ? quotedOrderCut(d) : 0;
  return round4(Math.max(0, charged - item - cut));
}

function quoteFrom(settings: Settings, blocks: number, itemCost = 0, storeBuy = false) {
  const { distance_pay: distancePay, delivery_fee: deliveryAllIn } = courierDeliveryFee(settings, blocks);
  const rate = Number(settings.pfa_fee_rate) || 0;
  // PFA is a cut of the all-in delivery charge — never stacked on top of the 25◆ cap.
  const pfaFee = round4(deliveryAllIn * rate);
  const courierDelivery = round4(Math.max(0, deliveryAllIn - pfaFee));
  const item = round4(itemCost);
  const orderCut = pfaOrderCut(item);
  return {
    blocks,
    distance_pay: round4(distancePay),
    // Courier receives delivery share. Network STORE_BUY also reimburses the full goods cost.
    courier_payout: round4(courierDelivery + (storeBuy ? item : 0)),
    item_cost: item,
    pfa_fee: pfaFee,
    pfa_order_cut: orderCut,
    // Buyer pays items + 5% order fee + all-in delivery (≤25◆).
    total_charged: round4(item + orderCut + deliveryAllIn),
    before_fee: round4(item + courierDelivery),
    delivery_fee: deliveryAllIn,
    self_delivery: false as boolean,
    pricing_mode: "courier" as string,
  };
}

/** Shop-owner self-delivery quote: free / flat fee / formula × percentage (default 100%). */
function quoteOwnerDelivery(
  settings: Settings,
  blocks: number,
  itemCost: number,
  prefs: OwnerDeliveryPrefs
) {
  const base = quoteFrom(settings, blocks, itemCost, false);
  const mode = prefs.self_delivery_pricing_mode || "formula";
  const cap = deliveryCap(settings);
  let deliveryAllIn = 0;
  if (mode === "free") {
    deliveryAllIn = 0;
  } else if (mode === "flat") {
    deliveryAllIn = Math.min(cap, Math.max(0, Number(prefs.self_delivery_flat_fee) || 0));
  } else {
    const pct = Number(prefs.self_delivery_formula_pct);
    const p = Number.isFinite(pct) ? pct : 100;
    deliveryAllIn = round4(Math.min(cap, Number(base.delivery_fee) * (p / 100)));
  }
  const rate = Number(settings.pfa_fee_rate) || 0;
  const pfaFee = round4(deliveryAllIn * rate);
  const courierDelivery = round4(Math.max(0, deliveryAllIn - pfaFee));
  const item = round4(itemCost);
  return {
    blocks,
    distance_pay: base.distance_pay,
    courier_payout: courierDelivery,
    item_cost: item,
    pfa_fee: pfaFee,
    pfa_order_cut: pfaOrderCut(item),
    total_charged: round4(item + pfaOrderCut(item) + deliveryAllIn),
    before_fee: round4(item + courierDelivery),
    delivery_fee: round4(deliveryAllIn),
    self_delivery: true,
    pricing_mode: mode,
  };
}

async function getOwnerDeliveryPrefs(admin: Admin, ownerId: string): Promise<OwnerDeliveryPrefs> {
  const { data } = await admin
    .from("profiles")
    .select(
      "self_delivery_enabled, self_delivery_pricing_mode, self_delivery_flat_fee, self_delivery_formula_pct, auto_stock_all_shops, self_delivery_min_cost"
    )
    .eq("id", ownerId)
    .maybeSingle();
  return {
    self_delivery_enabled: !!data?.self_delivery_enabled,
    self_delivery_pricing_mode: (data?.self_delivery_pricing_mode as OwnerDeliveryPrefs["self_delivery_pricing_mode"]) || "formula",
    self_delivery_flat_fee: Number(data?.self_delivery_flat_fee) || 0,
    self_delivery_formula_pct:
      data?.self_delivery_formula_pct == null ? 100 : Number(data.self_delivery_formula_pct),
    auto_stock_all_shops: data?.auto_stock_all_shops !== false,
    self_delivery_min_cost: Math.max(0, Number(data?.self_delivery_min_cost) || 0),
  };
}

/** 0 means no minimum. Below the minimum, the order goes to a courier. */
function selfDeliveryMeetsMin(prefs: OwnerDeliveryPrefs, itemCost: number) {
  if (!prefs.self_delivery_enabled) return false;
  const min = Math.max(0, Number(prefs.self_delivery_min_cost) || 0);
  if (min <= 0) return true;
  return round4(itemCost) + 1e-9 >= min;
}

type MinNote = { name: string; min_cost: number; shortfall: number };

function minNote(name: string, prefs: OwnerDeliveryPrefs, itemCost: number): MinNote | null {
  if (!prefs.self_delivery_enabled || selfDeliveryMeetsMin(prefs, itemCost)) return null;
  const min = Math.max(0, Number(prefs.self_delivery_min_cost) || 0);
  if (min <= 0) return null;
  return {
    name: name || "This shop",
    min_cost: min,
    shortfall: round4(Math.max(0, min - round4(itemCost))),
  };
}

function minNoteText(note: MinNote) {
  const who = note.name && note.name !== "This shop" ? `${note.name}'s` : "This shop's";
  return `${who} self-delivery minimum is ${note.min_cost}d. Spend ${note.shortfall}d more to reach it.`;
}

function courierFallbackError(belowMin: boolean, notes: MinNote[] = []) {
  if (belowMin) {
    const detail = notes.length
      ? notes.map(minNoteText).join(" ")
      : "This order is under the shop's self-delivery minimum.";
    return `${detail} Courier delivery opens once there are at least 3 couriers.`;
  }
  return "Courier delivery opens once there are at least 3 couriers.";
}

function round4(n: number) {
  return Math.round(n * 10000) / 10000;
}

async function getSettings(admin: Admin): Promise<Settings> {
  const { data } = await admin.from("delivery_settings").select("*").eq("id", 1).single();
  return data as Settings;
}

async function getPfaWallet(admin: Admin) {
  const { data: profile } = await admin
    .from("profiles")
    .select("id, username, monument_account_id")
    .eq("username", PFA_WALLET_USERNAME)
    .maybeSingle();
  if (!profile) throw new Error("PFA business account is missing.");
  return ensureMonumentAccount(admin, profile as Profile, "PFA");
}

async function getEscrowAccount(admin: Admin) {
  const { data, error } = await admin
    .from("monument_accounts")
    .select("*")
    .eq("external_ref", "PFA_ESCROW")
    .single();
  if (error || !data) throw new Error("PFA escrow account missing. Run deliveries migration.");
  return data;
}

async function monumentTransfer(
  admin: Admin,
  opts: {
    from: string;
    to: string;
    amount: number;
    memo: string;
    deliveryId?: string | null;
    kind?: string | null;
  }
) {
  const amount = round4(opts.amount);
  if (!(amount > 0)) throw new Error("Transfer amount must be positive.");
  if (opts.from === opts.to) throw new Error("Cannot transfer to the same account.");

  const { data: txId, error } = await admin.rpc("wallet_transfer", {
    p_from: opts.from,
    p_to: opts.to,
    p_amount: amount,
    p_memo: opts.memo,
    p_delivery_id: opts.deliveryId || null,
    p_kind: opts.kind || kindFromMemo(opts.memo),
  });
  if (error) throw new Error(error.message);
  return { id: txId as string };
}

/** Fail before a delivery row exists when the wallet cannot cover the charge. */
async function requireWalletFunds(admin: Admin, accountId: string, amount: number) {
  const need = round4(amount);
  const { data, error } = await admin
    .from("monument_accounts")
    .select("balance_diamonds")
    .eq("id", accountId)
    .single();
  if (error || !data) throw new Error("Wallet account not found.");
  const have = Number(data.balance_diamonds);
  if (!(have >= need)) {
    throw new Error(
      `Not enough in your CivShops wallet (have ${data.balance_diamonds}, need ${need}). Deposit diamonds from the Wallet page.`
    );
  }
}

/** Drop a delivery whose escrow charge never landed. Items cascade with the row. */
async function dropUnpaidDelivery(admin: Admin, deliveryId: string) {
  const { error } = await admin.from("deliveries").delete().eq("id", deliveryId).is("escrow_tx_id", null);
  if (error) console.error("drop unpaid delivery", deliveryId, error.message);
}

async function chargeDelivery(
  admin: Admin,
  deliveryId: string,
  opts: { from: string; to: string; amount: number; memo: string }
) {
  let tx: { id: string };
  try {
    tx = await monumentTransfer(admin, { ...opts, deliveryId });
  } catch (e) {
    await dropUnpaidDelivery(admin, deliveryId);
    throw e;
  }
  await admin.from("deliveries").update({ escrow_tx_id: tx.id }).eq("id", deliveryId);
  return tx;
}

function kindFromMemo(memo: string) {
  const m = String(memo || "");
  if (m.startsWith("Refund") || m.startsWith("Short-stock refund")) return "refund";
  if (m.startsWith("Courier payout") || m.startsWith("Seller item payment")) return "payout";
  if (m.startsWith("Escrow")) return "escrow";
  return null;
}

async function systemAccount(admin: Admin, ref: string) {
  const { data, error } = await admin.from("monument_accounts").select("*").eq("external_ref", ref).single();
  if (error || !data) throw new Error(`Wallet account ${ref} missing. Run the wallet migration.`);
  return data;
}

/** Diamonds entering a wallet from outside the ledger (deposits, test funds, withdrawal holds released). */
async function creditInto(admin: Admin, fromRef: string, toId: string, amount: number, memo: string, kind: string) {
  const { data: txId, error } = await admin.rpc("wallet_credit_external", {
    p_from_ref: fromRef,
    p_to: toId,
    p_amount: round4(amount),
    p_memo: memo,
    p_kind: kind,
  });
  if (error) throw new Error(error.message);
  return { id: txId as string };
}

const MIN_REAL_COURIERS = 3;
const TEST_COURIER_NAMES = ["courier1", "courier2"];

async function realCourierCount(admin: Admin) {
  const { data } = await admin.from("profiles").select("username").eq("is_courier", true);
  return (data || []).filter((p) => !TEST_COURIER_NAMES.includes(String(p.username || "").toLowerCase())).length;
}

async function courierOrdersReady(admin: Admin) {
  return (await realCourierCount(admin)) >= MIN_REAL_COURIERS;
}

function linkedAccount(p: Profile | null) {
  return !!(p && p.discord_id && p.mc_uuid);
}

const WALLET_SORT_CODE = "HS-1885";

function walletAmount(raw: unknown, min = 1) {
  const n = Number(raw);
  const cents = Math.round(n * 100);
  if (!Number.isFinite(n) || n < min || n > 100000 || Math.abs(n * 100 - cents) > 1e-6) {
    throw new Error(`Enter a diamond amount from ${min} to 100000, with up to 2 decimal places.`);
  }
  return cents / 100;
}

async function newWalletReference(admin: Admin) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  for (let i = 0; i < 8; i++) {
    let code = "CS-";
    for (let j = 0; j < 4; j++) code += alphabet[Math.floor(Math.random() * alphabet.length)];
    const { data } = await admin.from("wallet_requests").select("id").eq("reference", code).maybeSingle();
    if (!data) return code;
  }
  throw new Error("Could not create a reference. Try again.");
}

function walletWho(p: { username?: string | null; mc_username?: string | null; discord_username?: string | null; discord_id?: string | null }) {
  const site = p.username || "unknown";
  const mc = p.mc_username || "not linked";
  const dc = p.discord_username || (p.discord_id ? String(p.discord_id) : "not linked");
  return `${site}\nMinecraft: ${mc}\nDiscord: ${dc}`;
}

/** DM one head admin and return the message ids so a button can be updated later. */
async function discordDmPayload(
  discordId: string,
  content: string,
  components?: unknown[]
): Promise<{ channel_id: string; message_id: string } | null> {
  const token = Deno.env.get("DISCORD_BOT_TOKEN");
  if (!token || !discordId) return null;
  try {
    const dm = await fetch("https://discord.com/api/v10/users/@me/channels", {
      method: "POST",
      headers: {
        Authorization: `Bot ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ recipient_id: discordId }),
    });
    if (!dm.ok) {
      console.warn("DM channel open failed", discordId, await dm.text());
      return null;
    }
    const ch = await dm.json();
    const payload: Record<string, unknown> = { content: content.slice(0, 1900) };
    if (components?.length) payload.components = components;
    const msg = await fetch(`https://discord.com/api/v10/channels/${ch.id}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bot ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
    if (!msg.ok) {
      console.warn("DM send failed", discordId, await msg.text());
      return null;
    }
    const sent = await msg.json();
    return { channel_id: String(ch.id), message_id: String(sent.id) };
  } catch (e) {
    console.warn("DM exception", discordId, e);
    return null;
  }
}

async function dmHeadsCancelReview(cancelId: string, content: string) {
  const sent: Array<{ channel_id: string; message_id: string }> = [];
  const components = [
    {
      type: 1,
      components: [
        {
          type: 2,
          style: 4,
          label: "Lower rating",
          custom_id: `courier_rating:${cancelId}`,
        },
      ],
    },
  ];
  for (const staff of STAFF_DISCORD_ALERTS) {
    const row = await discordDmPayload(staff.discordId, content, components);
    if (row) sent.push(row);
    await new Promise((r) => setTimeout(r, 300));
  }
  return sent;
}

/** DM the head admins only. No channel ping. Does not hold up the player's request. */
function dmHeads(title: string, body: string) {
  const run = (async () => {
    for (const staff of STAFF_DISCORD_ALERTS) {
      await discordDmById(staff.discordId, title, body);
      await new Promise((r) => setTimeout(r, 300));
    }
  })();
  try {
    // Keep the isolate alive until the DMs finish, without delaying the response.
    (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime?.waitUntil?.(run);
  } catch (_) {
    /* ignore */
  }
  return run;
}

/** Second head-admin DM: the Monument Bank transfer command for this withdrawal. */
function dmHeadTexts(content: string) {
  const run = (async () => {
    for (const staff of STAFF_DISCORD_ALERTS) {
      await discordDmText(staff.discordId, content);
      await new Promise((r) => setTimeout(r, 300));
    }
  })();
  try {
    (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime?.waitUntil?.(run);
  } catch (_) {
    /* ignore */
  }
  return run;
}

async function ensureMonumentAccount(admin: Admin, profile: Profile, label: string) {
  if (profile.monument_account_id) return profile.monument_account_id;
  const { data, error } = await admin
    .from("monument_accounts")
    .insert({
      external_ref: `user:${profile.id}`,
      label,
      balance_diamonds: 0,
      owner_profile_id: profile.id,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  await admin.from("profiles").update({ monument_account_id: data.id }).eq("id", profile.id);
  return data.id as string;
}

function canUseDeliveries(p: Profile | null) {
  return !!p;
}
/** Pickup post offices and player delivery requests stay beta until the offices exist. */
function canUsePostOffices(p: Profile | null) {
  return !!(p && (p.is_head || p.deliveries_beta));
}

/** Couriers and self-delivery owners must have the mod running. Presence is stamped without coordinates. */
const MOD_ONLINE_MS = 3 * 60_000;

function modOnline(at: string | null | undefined) {
  if (!at) return false;
  const t = new Date(at).getTime();
  return Number.isFinite(t) && Date.now() - t <= MOD_ONLINE_MS;
}

function modRequiredResponse() {
  return json({
    error: "Open CivMC with the CivShops mod running, then try again.",
    mod_required: true,
  }, 403);
}

async function mayTrackDeliveries(admin: Admin, me: Profile) {
  if (me.is_courier || me.self_delivery_enabled) return true;
  const { data } = await admin
    .from("deliveries")
    .select("id")
    .eq("courier_id", me.id)
    .in("status", ["CLAIMED", "IN_TRANSIT"])
    .limit(1);
  return !!(data && data.length);
}

function siteBase() {
  return Deno.env.get("CIVSHOPS_PUBLIC_URL") || "https://civshops.pengworld.net";
}

const UNIT_MULT: Record<string, number> = { "": 1, ci: 64, cs: 4096 };
function rawItemCount(amount: number, unit: string | null | undefined) {
  const u = String(unit || "").toLowerCase();
  return Number(amount || 0) * (UNIT_MULT[u] || 1);
}

async function discordChannelMessage(
  content: string | Record<string, unknown>,
  opts: { roleIds?: string[]; userIds?: string[] } = {}
) {
  const token = Deno.env.get("DISCORD_BOT_TOKEN");
  const channelId =
    Deno.env.get("DISCORD_DELIVERIES_CHANNEL_ID") || "1582389315885858866";
  if (!token) {
    console.warn("DISCORD_BOT_TOKEN not set; skipping Discord notify");
    return { ok: false, skipped: true };
  }
  const allowed_mentions: Record<string, unknown> = {
    parse: [],
    roles: opts.roleIds || [],
    users: opts.userIds || [],
  };
  const payload = typeof content === "string"
    ? { content, allowed_mentions }
    : { ...content, allowed_mentions };
  const res = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bot ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text();
    console.error("Discord notify failed", res.status, text);
    return { ok: false, error: text };
  }
  return { ok: true };
}

async function notifyOpenJob(admin: Admin, delivery: Record<string, unknown>) {
  if (!delivery?.id) return { ok: false, error: "missing delivery id" };
  // Avoid double-post if already stamped (edge + bot race).
  if (delivery.discord_notified_at) return { ok: true, skipped: true };

  // Claim the notify slot atomically so edge + bot cannot both post.
  const stamp = new Date().toISOString();
  const { data: claimed, error: claimErr } = await admin
    .from("deliveries")
    .update({ discord_notified_at: stamp })
    .eq("id", delivery.id)
    .is("discord_notified_at", null)
    .select("*")
    .maybeSingle();
  if (claimErr || !claimed) return { ok: true, skipped: true };

  const job = { ...delivery, ...claimed };
  const roleId = Deno.env.get("DISCORD_COURIER_ROLE_ID") || "1582390330790121593";
  let payload: Record<string, unknown>;
  try {
    const { data: itemRows, error: itemErr } = await admin
      .from("delivery_items")
      .select("item_name, quantity, notes, sort_order")
      .eq("delivery_id", job.id)
      .order("sort_order");
    if (itemErr) console.warn("job item lookup failed", job.id, itemErr.message);
    const items = itemRows || [];
    const shopIds = shopIdsForJob(job, items);
    let shops: Record<string, unknown>[] = [];
    if (shopIds.length) {
      const { data: shopRows, error: shopErr } = await admin
        .from("shops")
        .select("id, name, styled_name, icon_item, icon_path, city")
        .in("id", shopIds);
      if (shopErr) console.warn("job shop lookup failed", job.id, shopErr.message);
      const byId = new Map((shopRows || []).map((shop) => [String(shop.id), shop]));
      shops = shopIds.map((id) => byId.get(String(id))).filter(Boolean) as Record<string, unknown>[];
    }
    const storageRoot = (Deno.env.get("SUPABASE_URL") || "https://isxjyehkrpyyupltbbna.supabase.co").replace(/\/$/, "");
    payload = buildOpenJobMessage({
      delivery: job,
      shops,
      items,
      roleId,
      site: siteBase(),
      storageBase: `${storageRoot}/storage/v1/object/public/uploads`,
    });
  } catch (err) {
    await admin
      .from("deliveries")
      .update({ discord_notified_at: null })
      .eq("id", delivery.id)
      .eq("discord_notified_at", stamp);
    console.error("notifyOpenJob build failed for", delivery.id, err);
    return { ok: false, error: String(err) };
  }
  const r = await discordChannelMessage(payload, { roleIds: [roleId] });
  if (!r.ok) {
    // Allow a retry later if Discord rejected the message.
    await admin
      .from("deliveries")
      .update({ discord_notified_at: null })
      .eq("id", delivery.id)
      .eq("discord_notified_at", stamp);
    console.error("notifyOpenJob failed for", delivery.id, r);
  }
  return r;
}

/** Site notification always; Discord DM only when opts.dm. On DM fail, ping in deliveries channel. */
async function notifyUser(
  admin: Admin,
  profileId: string | null | undefined,
  title: string,
  body: string,
  opts: { dm?: boolean } = {}
) {
  if (!profileId) return;
  try {
    const jobMatch = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.exec(body);
    await admin.from("notifications").insert({
      user_id: profileId,
      type: "delivery",
      payload: jobMatch ? { title, body, job_id: jobMatch[0].toLowerCase() } : { title, body },
    });
  } catch (_) {
    /* ignore notify failures */
  }

  if (!opts.dm) return;

  const { data: p } = await admin
    .from("profiles")
    .select("discord_id, username, mc_username")
    .eq("id", profileId)
    .single();
  const label = p?.username || p?.mc_username || profileId;
  const discordId = p?.discord_id ? String(p.discord_id) : null;

  // One DM to the user's linked Discord only.
  // Staff dual-account fan-out belongs in dmStaff(), not every user notify.
  if (!discordId) {
    await discordChannelMessage(`**${title}** (${label})\n${body}`);
    return;
  }
  const ok = await discordDmById(discordId, title, body);
  if (!ok) {
    await discordChannelMessage(`**${title}** <@${discordId}>\n${body}`, {
      userIds: [discordId],
    });
  }
}

/** Notify each distinct profile id once (avoids sender===receiver store-order dupes). */
async function notifyUsersOnce(
  admin: Admin,
  profileIds: Array<string | null | undefined>,
  title: string,
  body: string,
  opts: { dm?: boolean } = {}
) {
  const seen = new Set<string>();
  for (const id of profileIds) {
    if (!id || seen.has(String(id))) continue;
    seen.add(String(id));
    await notifyUser(admin, id, title, body, opts);
  }
}

async function resolveDropoff(
  admin: Admin,
  body: Record<string, unknown>,
  receiverId: string | null
) {
  const city = String(body.dropoff_city || "").trim();
  if (!city) throw new Error("Drop-off city is required.");

  const poId = body.dropoff_po_box_id ? String(body.dropoff_po_box_id) : null;
  if (poId) {
    const { data: po, error } = await admin
      .from("po_boxes")
      .select("*")
      .eq("id", poId)
      .eq("kind", "DROPOFF")
      .eq("is_active", true)
      .single();
    if (error || !po) throw new Error("Drop-off P.O. Box not found.");
    if (po.city !== city) throw new Error("Selected P.O. Box is not in that city.");
    return {
      dropoff_city: city,
      dropoff_po_box_id: po.id,
      dropoff_label: po.name,
      dropoff_x: po.x,
      dropoff_y: po.y,
      dropoff_z: po.z,
    };
  }

  const x = Number(body.dropoff_x);
  const y = Number(body.dropoff_y);
  const z = Number(body.dropoff_z);
  if (![x, y, z].every((n) => Number.isFinite(n))) {
    throw new Error("No registered drop-off P.O. in that city — provide mailbox X/Y/Z.");
  }
  return {
    dropoff_city: city,
    dropoff_po_box_id: null as string | null,
    dropoff_label: String(body.dropoff_label || "Custom mailbox").trim() || "Custom mailbox",
    dropoff_x: Math.trunc(x),
    dropoff_y: Math.trunc(y),
    dropoff_z: Math.trunc(z),
  };
}

/** Resolve pickup from a registered PICKUP P.O. or custom city + coords (same pattern as drop-off). */
async function resolvePickup(admin: Admin, body: Record<string, unknown>) {
  const city = String(body.pickup_city || "").trim();
  const poId = body.pickup_po_box_id ? String(body.pickup_po_box_id) : null;

  if (poId) {
    const { data: po, error } = await admin
      .from("po_boxes")
      .select("*")
      .eq("id", poId)
      .eq("kind", "PICKUP")
      .eq("is_active", true)
      .single();
    if (error || !po) throw new Error("Pickup P.O. Box not found.");
    if (city && po.city !== city) throw new Error("Selected pickup P.O. Box is not in that city.");
    return {
      pickup_po_box_id: po.id as string,
      pickup_city: po.city as string,
      pickup_label: (po.name as string) || po.code || "Pickup P.O.",
      pickup_x: po.x as number,
      pickup_y: po.y as number,
      pickup_z: po.z as number,
    };
  }

  if (!city) throw new Error("Pickup city is required (or select a registered P.O.).");
  const x = Number(body.pickup_x);
  const y = Number(body.pickup_y);
  const z = Number(body.pickup_z);
  if (![x, y, z].every((n) => Number.isFinite(n))) {
    throw new Error("No registered pickup P.O. in that city — provide pickup X/Y/Z.");
  }
  return {
    pickup_po_box_id: null as string | null,
    pickup_city: city,
    pickup_label: String(body.pickup_label || "Custom pickup").trim() || "Custom pickup",
    pickup_x: Math.trunc(x),
    pickup_y: Math.trunc(y),
    pickup_z: Math.trunc(z),
  };
}

async function insertItems(
  admin: Admin,
  deliveryId: string,
  items: Array<{ item_id?: string; item_name: string; quantity?: number; notes?: string }>
) {
  if (!items?.length) return;
  const rows = items.map((it, i) => ({
    delivery_id: deliveryId,
    item_id: it.item_id || null,
    item_name: String(it.item_name || "item").slice(0, 120),
    quantity: Math.max(1, Number(it.quantity) || 1),
    notes: it.notes ? String(it.notes).slice(0, 500) : null,
    sort_order: i,
  }));
  await admin.from("delivery_items").insert(rows);
}

async function warn(
  admin: Admin,
  type: string,
  details: string,
  opts: { courier_id?: string | null; delivery_id?: string | null; severity?: string } = {}
) {
  await admin.from("admin_warnings").insert({
    type,
    details,
    courier_id: opts.courier_id || null,
    delivery_id: opts.delivery_id || null,
    severity: opts.severity || "warn",
  });
}

async function discordDmById(discordId: string, title: string, body: string) {
  return discordDmText(discordId, `**${title}**\n${body}`);
}

/** DM one Discord user with the message body unchanged, so a command can be copied as-is. */
async function discordDmText(discordId: string, content: string) {
  const token = Deno.env.get("DISCORD_BOT_TOKEN");
  if (!token || !discordId) return false;
  try {
    const dm = await fetch("https://discord.com/api/v10/users/@me/channels", {
      method: "POST",
      headers: {
        Authorization: `Bot ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ recipient_id: discordId }),
    });
    if (!dm.ok) {
      console.warn("DM channel open failed", discordId, await dm.text());
      return false;
    }
    const ch = await dm.json();
    content = content.slice(0, 1900);
    const msg = await fetch(`https://discord.com/api/v10/channels/${ch.id}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bot ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ content }),
    });
    if (!msg.ok) {
      console.warn("DM send failed", discordId, await msg.text());
      return false;
    }
    return true;
  } catch (e) {
    console.warn("DM exception", discordId, e);
    return false;
  }
}

/** DM each staff Discord account separately; also drop a site notification for linked logins. */
async function dmStaff(admin: Admin, title: string, body: string) {
  const siteSeen = new Set<string>();
  let anyDm = false;
  for (const staff of STAFF_DISCORD_ALERTS) {
    const ok = await discordDmById(staff.discordId, title, body);
    anyDm = anyDm || ok;
    if (!ok) {
      await discordChannelMessage(`**${title}** <@${staff.discordId}> (@${staff.handle})\n${body}`, {
        userIds: [staff.discordId],
      });
    }
    await new Promise((r) => setTimeout(r, 400));
    if (staff.siteUsername && !siteSeen.has(staff.siteUsername)) {
      siteSeen.add(staff.siteUsername);
      const { data: p } = await admin
        .from("profiles")
        .select("id")
        .eq("username", staff.siteUsername)
        .maybeSingle();
      if (p?.id) {
        try {
          await admin.from("notifications").insert({
            user_id: p.id,
            type: "delivery",
            payload: { title, body },
          });
        } catch (_) {
          /* ignore */
        }
      }
    }
  }
  if (!anyDm && !STAFF_DISCORD_ALERTS.length) {
    await discordChannelMessage(`**${title}**\n${body}`);
  }
}

async function markPickupArrived(admin: Admin, d: Record<string, unknown>, at = new Date()) {
  if (d.pickup_arrived_at) return d;
  const settings = await getSettings(admin);
  const afterMin = Number(settings.sla_after_pickup_minutes) || 150;
  // Finish window: max(claim+3h, now+2.5h) so total stays ~3h from claim when arrived late in the 30m window.
  const claimAt = d.claimed_at ? new Date(String(d.claimed_at)) : at;
  const fromClaim = new Date(claimAt.getTime() + Number(settings.sla_finish_hours) * 3600_000);
  const fromNow = new Date(at.getTime() + afterMin * 60_000);
  const finishDl = fromClaim.getTime() >= fromNow.getTime() ? fromClaim : fromNow;
  const { data: updated } = await admin
    .from("deliveries")
    .update({
      pickup_arrived_at: at.toISOString(),
      status: "IN_TRANSIT",
      started_at: d.started_at || at.toISOString(),
      sla_finish_deadline: finishDl.toISOString(),
      updated_at: at.toISOString(),
    })
    .eq("id", d.id)
    .select("*")
    .single();
  const pickupWho = await courierDisplayName(admin, d.courier_id);
  await notifyUsersOnce(
    admin,
    [d.sender_id as string, d.receiver_id as string],
    "Courier at pickup",
    pickupWho
      ? `Job ${d.id} — ${pickupWho} reached pickup.`
      : `Job ${d.id} — courier reached pickup.`
  );
  return updated || d;
}

async function markDropoffArrived(admin: Admin, d: Record<string, unknown>, at = new Date()) {
  if (d.dropoff_arrived_at) return d;
  const { data: updated } = await admin
    .from("deliveries")
    .update({
      dropoff_arrived_at: at.toISOString(),
      updated_at: at.toISOString(),
    })
    .eq("id", d.id)
    .select("*")
    .single();
  const dropWho = await courierDisplayName(admin, d.courier_id);
  await notifyUsersOnce(
    admin,
    [d.sender_id as string, d.receiver_id as string],
    "Courier at drop-off",
    dropWho
      ? `Job ${d.id} — ${dropWho} reached drop-off.`
      : `Job ${d.id} — courier reached drop-off.`
  );
  return updated || d;
}

async function recordCourierCoords(
  admin: Admin,
  deliveryId: string,
  courierId: string,
  x: number,
  y: number,
  z: number,
  dimension?: string | null
) {
  const now = new Date().toISOString();
  await admin
    .from("deliveries")
    .update({
      last_courier_x: x,
      last_courier_y: y,
      last_courier_z: z,
      last_courier_at: now,
      updated_at: now,
    })
    .eq("id", deliveryId);
  await admin.from("telemetry_logs").insert({
    delivery_id: deliveryId,
    courier_id: courierId,
    event_type: "PING",
    x,
    y,
    z,
    dimension: dimension || null,
  });
}

/**
 * Registered post office (active PICKUP P.O.) within `radius` blocks (X/Z), overworld only.
 * Returns the closest one or null.
 */
async function nearestPostOffice(
  admin: Admin,
  x: number,
  z: number,
  radius: number,
  dimension?: string | null
) {
  if (dimension && !/overworld$/i.test(dimension)) return null;
  const { data } = await admin
    .from("po_boxes")
    .select("id, code, name, city, x, z")
    .eq("kind", "PICKUP")
    .eq("is_active", true);
  let best: { id: string; code: string; name: string; city: string; distance: number } | null = null;
  for (const po of data || []) {
    const d = blocksDistance(x, z, Number(po.x), Number(po.z));
    if (d <= radius && (!best || d < best.distance)) {
      best = {
        id: String(po.id),
        code: String(po.code),
        name: String(po.name),
        city: String(po.city),
        distance: d,
      };
    }
  }
  return best;
}

type LogRow = {
  id: string;
  courier_id: string;
  delivery_id: string | null;
  event_type: string;
  x: number | null;
  y: number | null;
  z: number | null;
  dimension: string | null;
  payload_json: Record<string, unknown> | null;
  created_at: string;
};

const VISIT_GAP_MS = 3 * 60_000;

async function withCourierNames(admin: Admin, rows: Record<string, unknown>[]) {
  const names = await profileNames(admin, rows.map((r) => String(r.courier_id || "")).filter(Boolean));
  return rows.map((r) => {
    const id = r.courier_id ? String(r.courier_id) : "";
    const p = id ? names[id] : null;
    return {
      ...r,
      courier_username: p ? (p.username || p.mc_username || null) : null,
    };
  });
}

async function profileNames(admin: Admin, ids: string[]) {
  const out: Record<string, { username: string | null; mc_username: string | null; is_courier: boolean }> = {};
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return out;
  const { data } = await admin
    .from("profiles")
    .select("id, username, mc_username, is_courier")
    .in("id", uniq);
  for (const p of data || []) {
    out[String(p.id)] = {
      username: (p.username as string) ?? null,
      mc_username: (p.mc_username as string) ?? null,
      is_courier: !!p.is_courier,
    };
  }
  return out;
}

async function activePostOffices(admin: Admin) {
  const { data } = await admin
    .from("po_boxes")
    .select("id, code, name, city, x, z")
    .eq("kind", "PICKUP")
    .eq("is_active", true);
  return (data || []).map((po) => ({
    id: String(po.id),
    code: String(po.code),
    name: String(po.name),
    city: String(po.city),
    x: Number(po.x),
    z: Number(po.z),
  }));
}

type PoLite = Awaited<ReturnType<typeof activePostOffices>>[number];

function poFor(row: LogRow, pos: PoLite[], radius: number): PoLite | null {
  if (row.x == null || row.z == null) return null;
  if (row.dimension && !/overworld$/i.test(row.dimension)) return null;
  let best: PoLite | null = null;
  let bestD = Infinity;
  for (const po of pos) {
    const d = blocksDistance(Number(row.x), Number(row.z), po.x, po.z);
    if (d <= radius && d < bestD) {
      best = po;
      bestD = d;
    }
  }
  return best;
}

/** Lifecycle events (claim / pickup / drop-off / delivered) for a courier's jobs as pseudo log events. */
async function jobEventsFor(admin: Admin, courierIds: string[], fromIso: string | null, toIso: string | null) {
  if (!courierIds.length) return [] as Array<Record<string, unknown>>;
  const { data } = await admin
    .from("deliveries")
    .select("id, courier_id, type, status, claimed_at, pickup_arrived_at, dropoff_arrived_at, delivered_at")
    .in("courier_id", courierIds)
    .order("created_at", { ascending: false })
    .limit(500);
  const evs: Array<Record<string, unknown>> = [];
  for (const d of data || []) {
    const add = (at: unknown, label: string) => {
      if (!at) return;
      const t = String(at);
      if (fromIso && t < fromIso) return;
      if (toIso && t > toIso) return;
      evs.push({
        id: `job:${d.id}:${label}`,
        courier_id: d.courier_id,
        delivery_id: d.id,
        event_type: "JOB",
        label,
        job_type: d.type,
        created_at: t,
      });
    };
    add(d.claimed_at, "Claimed job");
    add(d.pickup_arrived_at, "Reached pickup (stage 2)");
    add(d.dropoff_arrived_at, "Reached drop-off (stage 3)");
    add(d.delivered_at, "Finished job");
  }
  return evs;
}

function shapeLogRow(r: LogRow, poById: Record<string, PoLite>) {
  const p = (r.payload_json || {}) as Record<string, unknown>;
  const poId = p.po_id ? String(p.po_id) : null;
  return {
    id: r.id,
    t: r.created_at,
    type: r.event_type,
    x: r.x,
    y: r.y,
    z: r.z,
    dimension: r.dimension,
    delivery_id: r.delivery_id,
    po_code: p.po_code ? String(p.po_code) : poId && poById[poId] ? poById[poId].code : null,
    reason: p.reason ? String(p.reason) : r.delivery_id ? "JOB" : null,
    payload: r.event_type === "PING" ? null : r.payload_json,
  };
}

/** Group a courier's telemetry into post-office visits ("time x - time y" near a registered PO). */
async function buildPoVisits(
  admin: Admin,
  opts: { courierId?: string | null; fromIso: string; toIso: string; radius: number }
) {
  const pos = await activePostOffices(admin);
  const poById: Record<string, PoLite> = Object.fromEntries(pos.map((p) => [p.id, p]));
  let q = admin
    .from("telemetry_logs")
    .select("*")
    .gte("created_at", opts.fromIso)
    .lte("created_at", opts.toIso)
    .order("created_at", { ascending: false })
    .limit(30000);
  if (opts.courierId) q = q.eq("courier_id", opts.courierId);
  const { data } = await q;
  const rows = ((data || []) as LogRow[]).slice().reverse();

  const byCourier = new Map<string, LogRow[]>();
  for (const r of rows) {
    if (!byCourier.has(r.courier_id)) byCourier.set(r.courier_id, []);
    byCourier.get(r.courier_id)!.push(r);
  }
  const jobEvents = await jobEventsFor(admin, [...byCourier.keys()], opts.fromIso, opts.toIso);
  const names = await profileNames(admin, [...byCourier.keys()]);

  type Visit = {
    courier_id: string;
    po: PoLite;
    start: string;
    end: string;
    rows: LogRow[];
  };
  const visits: Visit[] = [];
  for (const [cid, list] of byCourier) {
    let cur: Visit | null = null;
    let curLast = 0;
    for (const r of list) {
      const t = Date.parse(r.created_at);
      const po = poFor(r, pos, opts.radius);
      if (cur && (!po || po.id !== cur.po.id || t - curLast > VISIT_GAP_MS)) {
        visits.push(cur);
        cur = null;
      }
      if (po) {
        if (!cur) cur = { courier_id: cid, po, start: r.created_at, end: r.created_at, rows: [] };
        cur.end = r.created_at;
        curLast = t;
      }
    }
    if (cur) visits.push(cur);
  }

  const out = visits.map((v) => {
    const t0 = Date.parse(v.start);
    const t1 = Date.parse(v.end);
    const inWindow = (byCourier.get(v.courier_id) || []).filter((r) => {
      const t = Date.parse(r.created_at);
      return t >= t0 && t <= t1;
    });
    const pings = inWindow.filter((r) => r.event_type === "PING");
    const others = inWindow.filter((r) => r.event_type !== "PING").map((r) => shapeLogRow(r, poById));
    const jobs = jobEvents
      .filter((e) => e.courier_id === v.courier_id && Date.parse(String(e.created_at)) >= t0 && Date.parse(String(e.created_at)) <= t1)
      .map((e) => ({ id: e.id, t: e.created_at, type: "JOB", label: e.label, delivery_id: e.delivery_id }));
    const events = [...others, ...jobs].sort((a, b) => Date.parse(String(a.t)) - Date.parse(String(b.t)));
    const firstP = pings[0];
    const lastP = pings[pings.length - 1];
    return {
      courier_id: v.courier_id,
      player: names[v.courier_id] || null,
      po: v.po,
      start: v.start,
      end: v.end,
      duration_s: Math.max(0, Math.round((t1 - t0) / 1000)),
      pings: pings.length,
      first: firstP ? { x: firstP.x, z: firstP.z } : null,
      last: lastP ? { x: lastP.x, z: lastP.z } : null,
      on_job: inWindow.some((r) => !!r.delivery_id),
      events,
    };
  });
  out.sort((a, b) => Date.parse(b.start) - Date.parse(a.start));
  return out;
}

function logItemKey(id: unknown) {
  return String(id || "").replace(/^.*[:.]/, "").replace(/_/g, " ").toLowerCase().trim();
}

/** Does an inventory scan payload contain the item (substring or exact), at least minCount in total? */
function inventoryMatch(payload: unknown, q: string, exact: boolean, minCount: number) {
  const items = (payload as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return null;
  const matched = (items as Array<Record<string, unknown>>).filter((it) => {
    const k = logItemKey(it.id);
    return exact ? k === q : k.includes(q);
  });
  const total = matched.reduce((sum, it) => sum + (Number(it.count) || 1), 0);
  if (!matched.length || total < minCount) return null;
  return { total, slots: matched.map((it) => Number(it.slot)), items: matched };
}

/** Apply proximity rules for an active job given courier coords. */
async function applyCourierProximity(
  admin: Admin,
  d: Record<string, unknown>,
  x: number,
  y: number,
  z: number,
  settings: Settings
) {
  await recordCourierCoords(admin, String(d.id), String(d.courier_id), x, y, z);
  let cur = { ...d, last_courier_x: x, last_courier_y: y, last_courier_z: z };
  if (!cur.pickup_arrived_at && cur.pickup_x != null && cur.pickup_z != null) {
    const dist = blocksDistance(x, z, Number(cur.pickup_x), Number(cur.pickup_z));
    if (dist <= pickupRadius(settings)) {
      cur = (await markPickupArrived(admin, cur)) as Record<string, unknown>;
    }
  }
  if (cur.pickup_arrived_at && !cur.dropoff_arrived_at && cur.dropoff_x != null && cur.dropoff_z != null) {
    const dist = blocksDistance(x, z, Number(cur.dropoff_x), Number(cur.dropoff_z));
    if (dist <= dropoffRadius(settings)) {
      cur = (await markDropoffArrived(admin, cur)) as Record<string, unknown>;
    }
  }
  return cur;
}

async function unclaimMissedPickup(admin: Admin, d: Record<string, unknown>, now = new Date()) {
  const courierId = d.courier_id ? String(d.courier_id) : null;
  await admin
    .from("deliveries")
    .update({
      status: "OPEN_FOR_CLAIM",
      courier_id: null,
      claimed_at: null,
      started_at: null,
      pickup_arrived_at: null,
      dropoff_arrived_at: null,
      sla_start_deadline: null,
      sla_finish_deadline: null,
      last_courier_x: null,
      last_courier_y: null,
      last_courier_z: null,
      last_courier_at: null,
      discord_notified_at: null,
      updated_at: now.toISOString(),
    })
    .eq("id", d.id);

  if (courierId) {
    await admin.from("delivery_reclaim_bans").upsert({
      delivery_id: d.id,
      courier_id: courierId,
      reason: "Missed 30m pickup window (not within radius)",
    });
    const { data: c } = await admin.from("profiles").select("courier_strikes").eq("id", courierId).single();
    await admin
      .from("profiles")
      .update({ courier_strikes: (c?.courier_strikes || 0) + 1 })
      .eq("id", courierId);
    await warn(admin, "SLA_MISSED", `30m pickup missed; job ${d.id} reopened; reclaim banned`, {
      courier_id: courierId,
      delivery_id: String(d.id),
    });
    const jobUrl = `${siteBase()}/deliveries/?job=${d.id}`;
    await notifyUser(
      admin,
      courierId,
      "Job unclaimed — missed pickup",
      `You didn’t reach pickup within 30 minutes. Job ${d.id} was released and you can’t reclaim it. ${jobUrl}`,
      { dm: true }
    );
  }
  await notifyOpenJob(admin, { ...d, status: "OPEN_FOR_CLAIM", courier_id: null, discord_notified_at: null });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const action = String(body.action || "");

  const botSecret = (req.headers.get("x-civshops-bot-secret") || "").trim();
  let me: any = null;
  if (botSecret) {
    const expected = await expectedBotSecret(admin);
    if (!(await secretsMatch(botSecret, expected))) return json({ error: "Bot auth failed." }, 401);
    if (!BOT_ACTIONS.has(action)) return json({ error: "That action is not available from Discord." }, 403);
    if (action === "list" && String(body.scope || "mine") !== "mine") {
      return json({ error: "That action is not available from Discord." }, 403);
    }
    const discordId = String(body.discord_id || "").trim();
    if (!/^\d{5,32}$/.test(discordId)) return json({ error: "Discord account required." }, 401);
    const { data: linked } = await admin
      .from("profiles")
      .select(PROFILE_SELECT)
      .eq("discord_id", discordId)
      .maybeSingle();
    if (!linked) {
      return json({
        error: "This Discord is not linked to a CivShops account. Link it at https://civshops.pengworld.net/verify/",
      }, 403);
    }
    me = linked;
  } else {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    if (!token) return json({ error: "Not logged in." }, 401);
    const { data: callerAuth, error: authErr } = await admin.auth.getUser(token);
    if (authErr || !callerAuth?.user) return json({ error: "Not logged in." }, 401);

    const { data: profile } = await admin
      .from("profiles")
      .select(PROFILE_SELECT)
      .eq("id", callerAuth.user.id)
      .single();
    me = profile;
  }
  if (!me || me.timed_out) return json({ error: "Account unavailable." }, 403);

  let granted: string[] = [];
  const deliveryPermissionActions: Record<string, string> = {
    admin_money: "admin_money",
    list_po_boxes: "admin_deliveries",
    list: "admin_deliveries",
    get: "admin_deliveries",
    list_applications: "admin_deliveries",
    review_application: "admin_deliveries",
    list_couriers: "admin_deliveries",
    set_courier: "admin_deliveries",
    upsert_po_box: "admin_deliveries",
    admin_warnings: "admin_deliveries",
    resolve_warning: "admin_deliveries",
    tick: "admin_deliveries",
    seed_beta: "delivery_seed",
    mark_ready: "delivery_override",
    claim: "delivery_override",
    start: "delivery_override",
    finish: "delivery_override",
    cancel: "delivery_override",
    track: "delivery_override",
    wallet_queue: "wallet",
    wallet_credit: "wallet",
    wallet_mark_paid: "wallet",
    wallet_reject: "wallet"
  };
  if (!botSecret && !me.is_head && (Object.prototype.hasOwnProperty.call(deliveryPermissionActions, action) || action.startsWith("logs_"))) {
    granted = await grantedPermissions(admin, me.id);
  }
  const can = (permission: string) => !!me.is_head || granted.includes(permission);

  try {
    if (action === "admin_money") {
      if (!can("admin_money")) return json({ error: "Head admin only." }, 403);
      const { data: accounts } = await admin
        .from("monument_accounts")
        .select("id, label, external_ref, balance_diamonds, promo_diamonds, test_diamonds, owner_profile_id, is_system");
      const ownerIds = [...new Set((accounts || []).map((a) => a.owner_profile_id).filter(Boolean))];
      const names: Record<string, string> = {};
      if (ownerIds.length) {
        const { data: people } = await admin.from("profiles").select("id, username").in("id", ownerIds);
        for (const p of people || []) names[p.id] = p.username || p.id;
      }
      const accountById = new Map((accounts || []).map((a) => [a.id, a]));
      const who = (accountId: string | null) => {
        if (!accountId) return "—";
        const acc = accountById.get(accountId);
        if (!acc) return accountId;
        if (acc.owner_profile_id && names[acc.owner_profile_id]) return names[acc.owner_profile_id];
        return acc.label || acc.external_ref || accountId;
      };

      const { data: txs } = await admin
        .from("monument_transactions")
        .select("id, from_account_id, to_account_id, amount, memo, kind, delivery_id, created_at, promo_amount, test_amount")
        .order("created_at", { ascending: false })
        .limit(300);

      const { data: jobs } = await admin
        .from("deliveries")
        .select("id, type, status, sender_id, seller_id, courier_id, receiver_id, item_cost, fulfilled_item_cost, courier_payout, pfa_fee, pfa_order_cut, total_charged, self_delivery, created_at, delivered_at")
        .order("created_at", { ascending: false })
        .limit(200);
      const jobPeople = [...new Set((jobs || []).flatMap((j) => [j.sender_id, j.seller_id, j.courier_id, j.receiver_id]).filter(Boolean))];
      if (jobPeople.length) {
        const { data: people } = await admin.from("profiles").select("id, username").in("id", jobPeople);
        for (const p of people || []) names[p.id] = p.username || p.id;
      }

      const paidByDelivery: Record<string, { courier: number; seller: number; pfa: number; refund: number }> = {};
      const { data: jobTx } = await admin
        .from("monument_transactions")
        .select("delivery_id, amount, memo, kind")
        .not("delivery_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(1000);
      for (const tx of jobTx || []) {
        const id = String(tx.delivery_id);
        if (!paidByDelivery[id]) paidByDelivery[id] = { courier: 0, seller: 0, pfa: 0, refund: 0 };
        const memo = String(tx.memo || "");
        const amount = Number(tx.amount) || 0;
        if (memo.startsWith("Courier payout")) paidByDelivery[id].courier += amount;
        else if (memo.startsWith("Seller item payment")) paidByDelivery[id].seller += amount;
        else if (memo.startsWith("PFA ")) paidByDelivery[id].pfa += amount;
        else if (memo.startsWith("Refund") || memo.startsWith("Short-stock refund")) paidByDelivery[id].refund += amount;
      }

      let pfaBalance = 0;
      try {
        const pfaId = await getPfaWallet(admin);
        const pfaAcc = (accounts || []).find((a) => a.id === pfaId) || (await admin.from("monument_accounts").select("balance_diamonds").eq("id", pfaId).maybeSingle()).data;
        pfaBalance = Number(pfaAcc?.balance_diamonds) || 0;
      } catch (_) {
        pfaBalance = 0;
      }

      return json({
        pfa_balance: pfaBalance,
        accounts: (accounts || []).map((a) => ({
          id: a.id,
          label: a.owner_profile_id ? (names[a.owner_profile_id] || a.label) : a.label,
          balance: a.balance_diamonds,
          test_diamonds: Number(a.test_diamonds || 0),
          system: !!a.is_system,
        })).sort((a, b) => {
          const diff = (Number(b.balance) || 0) - (Number(a.balance) || 0);
          if (diff) return diff;
          return String(a.label || "").localeCompare(String(b.label || ""));
        }),
        transactions: (txs || []).map((tx) => ({
          id: tx.id,
          created_at: tx.created_at,
          amount: tx.amount,
          promo_amount: tx.promo_amount,
          test_amount: Number(tx.test_amount || 0),
          kind: tx.kind,
          memo: tx.memo,
          delivery_id: tx.delivery_id,
          from: who(tx.from_account_id),
          to: who(tx.to_account_id),
        })),
        orders: (jobs || []).map((j) => {
          const paid = paidByDelivery[j.id] || { courier: 0, seller: 0, pfa: 0, refund: 0 };
          return {
            id: j.id,
            type: j.type,
            status: j.status,
            created_at: j.created_at,
            delivered_at: j.delivered_at,
            buyer: j.sender_id ? names[j.sender_id] || j.sender_id : "—",
            seller: j.seller_id ? names[j.seller_id] || j.seller_id : "—",
            courier: j.courier_id ? names[j.courier_id] || j.courier_id : "—",
            receiver: j.receiver_id ? names[j.receiver_id] || j.receiver_id : "—",
            item_cost: j.item_cost,
            fulfilled_item_cost: j.fulfilled_item_cost,
            total_charged: j.total_charged,
            courier_payout: j.courier_payout,
            pfa_delivery_cut: j.pfa_fee,
            pfa_order_cut: j.pfa_order_cut,
            courier_received: round4(paid.courier),
            seller_received: round4(paid.seller),
            pfa_received: round4(paid.pfa),
            refunded: round4(paid.refund),
            self_delivery: !!j.self_delivery,
          };
        }),
      });
    }

    // Public-to-beta: list PO boxes / quote / settings can run for beta users
    if (action === "settings" || action === "delivery_capacity") {
      if (!canUseDeliveries(me) && !me.is_admin) return json({ error: "Log in to use deliveries." }, 403);
      const couriers = await realCourierCount(admin);
      const settings = action === "settings" ? await getSettings(admin) : undefined;
      return json({ settings, me, couriers, courier_orders: couriers >= MIN_REAL_COURIERS });
    }

    if (action === "list_po_boxes") {
      if (!canUseDeliveries(me) && !me.is_head) return json({ error: "Log in to use deliveries." }, 403);
      if (String(body.kind || "") === "PICKUP" && !canUsePostOffices(me)) {
        return json({ po_boxes: [] });
      }
      let q = admin.from("po_boxes").select("*").eq("is_active", true).order("city").order("code");
      if (body.kind) q = q.eq("kind", String(body.kind));
      const cityFilter = String(body.city || "").trim();
      if (cityFilter) {
        // Case-insensitive city match (datalist / typed input).
        q = q.ilike("city", cityFilter);
      }
      const { data, error } = await q;
      if (error) return json({ error: error.message }, 400);
      return json({ po_boxes: data || [] });
    }

    if (action === "quote") {
      if (!canUseDeliveries(me)) return json({ error: "Log in to use deliveries." }, 403);
      const storeQuote = !!(body.shop_owner_id || body.self_delivery || String(body.type || "").startsWith("STORE"));
      if (!storeQuote && !canUsePostOffices(me)) {
        return json({ error: "Delivery requests need a post office, which is not open yet." }, 403);
      }
      const settings = await getSettings(admin);
      const drop = await resolveDropoff(admin, body, me.id);
      let px: number, pz: number;
      try {
        if (storeQuote && !body.pickup_po_box_id && body.pickup_x != null && body.pickup_z != null) {
          // Store quotes start at the shop. The order modal sends x/z and no pickup Y.
          px = Number(body.pickup_x);
          pz = Number(body.pickup_z);
          if (![px, pz].every(Number.isFinite)) return json({ error: "Pickup location required." }, 400);
        } else if (body.pickup_po_box_id || body.pickup_city || body.pickup_x != null) {
          const pickup = await resolvePickup(admin, body);
          px = pickup.pickup_x;
          pz = pickup.pickup_z;
        } else {
          px = Number(body.pickup_x);
          pz = Number(body.pickup_z);
          if (![px, pz].every(Number.isFinite)) return json({ error: "Pickup location required." }, 400);
        }
      } catch (e) {
        return json({ error: e instanceof Error ? e.message : String(e) }, 400);
      }
      const blocks = blocksDistance(px, pz, drop.dropoff_x, drop.dropoff_z);
      const itemCost = Number(body.item_cost) || 0;
      const storeBuy = String(body.type || "") === "STORE_BUY";
      // Optional: quote against a shop owner's self-delivery pricing
      const ownerId = body.shop_owner_id ? String(body.shop_owner_id) : "";
      if (ownerId || body.self_delivery) {
        const prefs = ownerId
          ? await getOwnerDeliveryPrefs(admin, ownerId)
          : {
              self_delivery_enabled: true,
              self_delivery_pricing_mode: "formula" as const,
              self_delivery_flat_fee: 0,
              self_delivery_formula_pct: 100,
            };
        const ownerDelivers = ownerId
          ? selfDeliveryMeetsMin(prefs, itemCost)
          : !!(prefs.self_delivery_enabled || body.self_delivery);
        if (ownerDelivers) {
          return json({
            quote: quoteOwnerDelivery(settings, blocks, itemCost, prefs),
            dropoff: drop,
            self_delivery_hours: Number(settings.self_delivery_hours) || 48,
          });
        }
        if (ownerId && prefs.self_delivery_enabled && !(await courierOrdersReady(admin))) {
          const note = minNote("This shop", prefs, itemCost);
          return json({ error: courierFallbackError(true, note ? [note] : []) }, 403);
        }
      }
      return json({ quote: quoteFrom(settings, blocks, itemCost, storeBuy), dropoff: drop });
    }

    if (action === "create_p2p") {
      if (!canUsePostOffices(me)) return json({ error: "Delivery requests need a post office, which is not open yet." }, 403);
      const settings = await getSettings(admin);
      let pickup: Awaited<ReturnType<typeof resolvePickup>>;
      try {
        pickup = await resolvePickup(admin, body);
      } catch (e) {
        return json({ error: e instanceof Error ? e.message : String(e) }, 400);
      }
      const receiverUsername = String(body.receiver_username || "").trim().toLowerCase();
      let receiverId: string | null = null;
      if (receiverUsername) {
        const { data: recv } = await admin
          .from("profiles")
          .select("id")
          .eq("username", receiverUsername)
          .maybeSingle();
        if (!recv) return json({ error: "Receiver username not found." }, 400);
        receiverId = recv.id;
      }
      const drop = await resolveDropoff(admin, body, receiverId);
      const blocks = blocksDistance(pickup.pickup_x, pickup.pickup_z, drop.dropoff_x, drop.dropoff_z);
      const q = quoteFrom(settings, blocks, 0, false);
      const fromAcc = await ensureMonumentAccount(admin, me, me.username || me.id);
      const escrow = await getEscrowAccount(admin);
      await requireWalletFunds(admin, fromAcc, q.total_charged);

      const expires = new Date();
      expires.setDate(expires.getDate() + Number(settings.refund_days));

      const { data: delivery, error } = await admin
        .from("deliveries")
        .insert({
          type: "P2P",
          sender_id: me.id,
          receiver_id: receiverId,
          status: "PENDING_DROP",
          ...pickup,
          ...drop,
          blocks_distance: blocks,
          item_cost: 0,
          courier_payout: q.courier_payout,
          pfa_fee: q.pfa_fee,
          pfa_order_cut: q.pfa_order_cut,
          order_fee_on_top: true,
          total_charged: q.total_charged,
          items_summary: String(body.items_summary || "").slice(0, 500) || null,
          expires_at: expires.toISOString(),
        })
        .select("*")
        .single();
      if (error) return json({ error: error.message }, 400);

      const tx = await chargeDelivery(admin, delivery.id, {
        from: fromAcc,
        to: escrow.id,
        amount: q.total_charged,
        memo: `Escrow P2P ${delivery.id}`,
      });

      const items = Array.isArray(body.items) ? body.items : [];
      await insertItems(admin, delivery.id, items as never[]);

      return json({ delivery: { ...delivery, escrow_tx_id: tx.id }, quote: q });
    }

    if (action === "create_store_order") {
      if (!canUseDeliveries(me)) return json({ error: "Log in to use deliveries." }, 403);
      if (!linkedAccount(me)) return json({ error: "Link your Discord and Minecraft accounts to order." }, 403);
      const listingId = String(body.listing_id || "");
      const { data: listing, error: lErr } = await admin
        .from("listings")
        .select("*, shops(id, owner_id, x, z, delivery_opt_in, name, city)")
        .eq("id", listingId)
        .single();
      if (lErr || !listing) return json({ error: "Listing not found." }, 400);
      const shop = listing.shops as Record<string, unknown>;
      const settings = await getSettings(admin);
      const drop = await resolveDropoff(admin, body, me.id);
      const ownerPrefs = await getOwnerDeliveryPrefs(admin, String(shop.owner_id));
      const orderQtyEarly = Math.max(1, Math.floor(Number(body.quantity) || 1));
      let itemCostEarly = Number(body.item_cost);
      if (!Number.isFinite(itemCostEarly) || itemCostEarly < 0) {
        itemCostEarly = orderQtyEarly * rawItemCount(Number(listing.want_amount) || 0, String(listing.want_unit || ""));
      }
      const belowMin = !!ownerPrefs.self_delivery_enabled && !selfDeliveryMeetsMin(ownerPrefs, itemCostEarly);
      const selfDelivery = selfDeliveryMeetsMin(ownerPrefs, itemCostEarly);
      if (!selfDelivery && !(await courierOrdersReady(admin))) {
        const note = belowMin ? minNote(String(shop.name || "This shop"), ownerPrefs, itemCostEarly) : null;
        return json({ error: courierFallbackError(belowMin, note ? [note] : []) }, 403);
      }
      const optIn = !!shop.delivery_opt_in && canUsePostOffices(me);
      // Self-delivery: owner fulfills from shop (STORE_DROP semantics). Else existing drop-off/concierge.
      const type = selfDelivery || optIn ? "STORE_DROP" : "STORE_BUY";

      let pickup_x: number, pickup_y: number, pickup_z: number, pickup_po_box_id: string | null = null;
      let pickup_city: string | null = null;
      let pickup_label: string | null = null;
      if (selfDelivery) {
        // Owner delivers from their store.
        pickup_x = Number(listing.x ?? shop.x ?? 0);
        pickup_y = 64;
        pickup_z = Number(listing.z ?? shop.z ?? 0);
        pickup_city = shop.city ? String(shop.city) : null;
        pickup_label = String(shop.name || "Shop");
      } else if (optIn) {
        // Seller stocks a registered pickup PO — courier collects from the PO.
        const pickup = await resolvePickup(admin, {
          pickup_po_box_id: body.pickup_po_box_id,
          pickup_city: body.pickup_city,
        });
        pickup_po_box_id = pickup.pickup_po_box_id;
        pickup_city = pickup.pickup_city;
        pickup_label = pickup.pickup_label;
        pickup_x = pickup.pickup_x;
        pickup_y = pickup.pickup_y;
        pickup_z = pickup.pickup_z;
      } else {
        // Concierge buy: courier goes to the store (city · name · coords). Never swap for a PO.
        pickup_x = Number(listing.x ?? shop.x ?? 0);
        pickup_y = 64;
        pickup_z = Number(listing.z ?? shop.z ?? 0);
        pickup_city = shop.city ? String(shop.city) : null;
        pickup_label = String(shop.name || "Shop");
      }

      const orderQty = Math.max(1, Math.floor(Number(body.quantity) || 1));
      const orderErr = assertOrderableListing(listing as Record<string, unknown>, orderQty);
      if (orderErr) return json({ error: orderErr }, 400);
      const sellAmount = Number(listing.sell_amount) || 1;
      const sellUnit = String(listing.sell_unit || "");
      const sellItem = String(listing.sell_item || "item");
      const wantAmount = Number(listing.want_amount) || 0;
      const wantUnit = String(listing.want_unit || "");
      const receiveRaw = orderQty * rawItemCount(sellAmount, sellUnit);

      let itemCost = Number(body.item_cost);
      if (!Number.isFinite(itemCost) || itemCost < 0) {
        itemCost = orderQty * rawItemCount(wantAmount, wantUnit);
      }

      const blocks = blocksDistance(pickup_x, pickup_z, drop.dropoff_x, drop.dropoff_z);
      const q = selfDelivery
        ? quoteOwnerDelivery(settings, blocks, itemCost, ownerPrefs)
        : quoteFrom(settings, blocks, itemCost, type === "STORE_BUY");
      const fromAcc = await ensureMonumentAccount(admin, me, me.username || me.id);
      const escrow = await getEscrowAccount(admin);
      await requireWalletFunds(admin, fromAcc, q.total_charged);
      const expires = new Date();
      expires.setDate(expires.getDate() + Number(settings.refund_days));

      const defaultHours = Number(settings.self_delivery_hours) || 48;
      let slaHours = Number(body.sla_hours);
      if (!Number.isFinite(slaHours) || slaHours <= 0) slaHours = defaultHours;
      // Cap buyer extension at 7 days
      if (slaHours > 168) slaHours = 168;
      if (slaHours < defaultHours && selfDelivery) slaHours = defaultHours;

      const now = new Date();
      let status = type === "STORE_BUY" ? "OPEN_FOR_CLAIM" : "PENDING_DROP";
      let courierId: string | null = null;
      let claimedAt: string | null = null;
      let slaFinish: string | null = null;
      let slaStart: string | null = null;
      if (selfDelivery) {
        // Owner is the courier — claim immediately, finish window from now.
        status = "CLAIMED";
        courierId = String(shop.owner_id);
        claimedAt = now.toISOString();
        slaFinish = new Date(now.getTime() + slaHours * 3600_000).toISOString();
        // Generous pickup window = same as finish (owner starts at their shop).
        slaStart = slaFinish;
      }

      const itemsSummary =
        `${receiveRaw} ${sellItem}` +
        (orderQty > 1 ? ` (${orderQty}× ${sellAmount}${sellUnit ? " " + sellUnit.toUpperCase() : ""})` : "");
      const { data: delivery, error } = await admin
        .from("deliveries")
        .insert({
          type,
          listing_id: listing.id,
          shop_id: shop.id,
          sender_id: me.id,
          receiver_id: me.id,
          seller_id: shop.owner_id,
          courier_id: courierId,
          status,
          self_delivery: selfDelivery,
          sla_hours: selfDelivery ? slaHours : null,
          claimed_at: claimedAt,
          sla_start_deadline: slaStart,
          sla_finish_deadline: slaFinish,
          pickup_po_box_id,
          pickup_city,
          pickup_label,
          pickup_x,
          pickup_y,
          pickup_z,
          ...drop,
          blocks_distance: blocks,
          item_cost: round4(itemCost),
          courier_payout: q.courier_payout,
          pfa_fee: q.pfa_fee,
          pfa_order_cut: q.pfa_order_cut,
          order_fee_on_top: true,
          total_charged: q.total_charged,
          order_quantity: orderQty,
          items_summary: itemsSummary.slice(0, 500),
          expires_at: expires.toISOString(),
        })
        .select("*")
        .single();
      if (error) return json({ error: error.message }, 400);

      await insertItems(admin, delivery.id, [
        {
          item_name: sellItem,
          quantity: receiveRaw,
          notes: `order_qty=${orderQty}; listing ${sellAmount}${sellUnit ? " " + sellUnit : ""}`,
        },
      ]);

      const tx = await chargeDelivery(admin, delivery.id, {
        from: fromAcc,
        to: escrow.id,
        amount: q.total_charged,
        memo: `Escrow ${type} ${delivery.id}`,
      });

      const jobUrl = `${siteBase()}/deliveries/?job=${delivery.id}`;
      if (selfDelivery) {
        await notifyUser(
          admin,
          shop.owner_id as string,
          "Store delivery — you are the courier",
          `New order from your shop **${shop.name || "shop"}**. You have **${slaHours}h** to finish.\n${jobUrl}`,
          { dm: true }
        );
      } else {
        if (status === "OPEN_FOR_CLAIM") await notifyOpenJob(admin, { ...delivery, escrow_tx_id: tx.id });
        await notifyUser(
          admin,
          shop.owner_id as string,
          type === "STORE_DROP" ? "Delivery order — drop items at PO" : "Concierge buy order placed",
          `Buyer ordered from your shop. Delivery ${delivery.id}.\n${jobUrl}`
        );
      }

      return json({
        delivery: { ...delivery, escrow_tx_id: tx.id },
        quote: q,
        self_delivery: selfDelivery,
        sla_hours: selfDelivery ? slaHours : null,
      });
    }

    // Basket checkout: group line items into jobs (one network job per city;
    // self-delivery / PO-drop shops get their own jobs).
    if (action === "quote_basket" || action === "create_basket_order") {
      if (!canUseDeliveries(me)) return json({ error: "Log in to use deliveries." }, 403);
      if (!linkedAccount(me)) return json({ error: "Link your Discord and Minecraft accounts to order." }, 403);
      const linesIn = Array.isArray(body.items) ? body.items : [];
      if (!linesIn.length) return json({ error: "Basket is empty." }, 400);
      if (linesIn.length > 40) return json({ error: "Basket is too large (max 40 lines)." }, 400);

      const settings = await getSettings(admin);
      const drop = await resolveDropoff(admin, body, me.id);
      const defaultHours = Number(settings.self_delivery_hours) || 48;
      let basketSla = Number(body.sla_hours);
      if (!Number.isFinite(basketSla) || basketSla <= 0) basketSla = defaultHours;
      if (basketSla > 168) basketSla = 168;
      if (basketSla < defaultHours) basketSla = defaultHours;

      type BasketLine = {
        listing: Record<string, unknown>;
        shop: Record<string, unknown>;
        quantity: number;
        itemCost: number;
        receiveRaw: number;
        sellItem: string;
        ownerPrefs: OwnerDeliveryPrefs;
        selfDelivery: boolean;
        courierFallback: boolean;
        optIn: boolean;
      };
      const lines: BasketLine[] = [];
      const selfSpend = new Map<string, { cost: number; prefs: OwnerDeliveryPrefs; name: string }>();
      for (const raw of linesIn) {
        const row = raw as Record<string, unknown>;
        const listingId = String(row.listing_id || "");
        const qty = Math.max(1, Math.floor(Number(row.quantity) || 1));
        const { data: listing, error: lErr } = await admin
          .from("listings")
          .select("*, shops(id, owner_id, x, z, delivery_opt_in, name, city)")
          .eq("id", listingId)
          .single();
        if (lErr || !listing) return json({ error: `Listing not found: ${listingId}` }, 400);
        const shop = listing.shops as Record<string, unknown>;
        if (!shop?.id) return json({ error: `Shop missing for listing ${listingId}` }, 400);
        const orderErr = assertOrderableListing(listing as Record<string, unknown>, qty);
        if (orderErr) return json({ error: `${orderErr} (listing ${listingId})` }, 400);
        const ownerPrefs = await getOwnerDeliveryPrefs(admin, String(shop.owner_id));
        const sellAmount = Number(listing.sell_amount) || 1;
        const sellUnit = String(listing.sell_unit || "");
        const sellItem = String(listing.sell_item || "item");
        const wantAmount = Number(listing.want_amount) || 0;
        const wantUnit = String(listing.want_unit || "");
        const receiveRaw = qty * rawItemCount(sellAmount, sellUnit);
        let itemCost = Number(row.item_cost);
        if (!Number.isFinite(itemCost) || itemCost < 0) {
          itemCost = qty * rawItemCount(wantAmount, wantUnit);
        }
        lines.push({
          listing,
          shop,
          quantity: qty,
          itemCost: round4(itemCost),
          receiveRaw,
          sellItem,
          ownerPrefs,
          selfDelivery: !!ownerPrefs.self_delivery_enabled,
          courierFallback: false,
          optIn: !!shop.delivery_opt_in && canUsePostOffices(me),
        });
        if (ownerPrefs.self_delivery_enabled) {
          const oid = String(shop.owner_id);
          const prev = selfSpend.get(oid) || { cost: 0, prefs: ownerPrefs, name: String(shop.name || "This shop") };
          prev.cost = round4(prev.cost + itemCost);
          selfSpend.set(oid, prev);
        }
      }
      let fellBack = false;
      for (const line of lines) {
        if (!line.selfDelivery) continue;
        const spend = selfSpend.get(String(line.shop.owner_id));
        if (spend && !selfDeliveryMeetsMin(spend.prefs, spend.cost)) {
          line.selfDelivery = false;
          line.courierFallback = true;
          fellBack = true;
        }
      }
      if (lines.some((l) => !l.selfDelivery) && !(await courierOrdersReady(admin))) {
        const notes: MinNote[] = [];
        for (const spend of selfSpend.values()) {
          const note = minNote(spend.name, spend.prefs, spend.cost);
          if (note) notes.push(note);
        }
        return json({ error: courierFallbackError(fellBack, notes) }, 403);
      }

      type JobPlan = {
        key: string;
        cityKey: string;
        cityLabel: string;
        kind: "self" | "po" | "buy";
        lines: BasketLine[];
      };
      const plans: JobPlan[] = [];
      const byCity = new Map<string, BasketLine[]>();
      for (const line of lines) {
        const cityLabel = String(line.shop.city || "").trim() || "Unknown";
        const cityKey = cityLabel.toLowerCase();
        if (!byCity.has(cityKey)) byCity.set(cityKey, []);
        byCity.get(cityKey)!.push(line);
      }
      for (const [cityKey, cityLines] of byCity) {
        const cityLabel = String(cityLines[0].shop.city || "").trim() || "Unknown";
        const selfByOwner = new Map<string, BasketLine[]>();
        const poByShop = new Map<string, BasketLine[]>();
        const buyLines: BasketLine[] = [];
        for (const line of cityLines) {
          if (line.selfDelivery) {
            const oid = String(line.shop.owner_id);
            if (!selfByOwner.has(oid)) selfByOwner.set(oid, []);
            selfByOwner.get(oid)!.push(line);
          } else if (line.optIn) {
            const sid = String(line.shop.id);
            if (!poByShop.has(sid)) poByShop.set(sid, []);
            poByShop.get(sid)!.push(line);
          } else {
            buyLines.push(line);
          }
        }
        for (const [oid, group] of selfByOwner) {
          plans.push({ key: `self:${cityKey}:${oid}`, cityKey, cityLabel, kind: "self", lines: group });
        }
        for (const [sid, group] of poByShop) {
          plans.push({ key: `po:${cityKey}:${sid}`, cityKey, cityLabel, kind: "po", lines: group });
        }
        if (buyLines.length) {
          plans.push({ key: `buy:${cityKey}`, cityKey, cityLabel, kind: "buy", lines: buyLines });
        }
      }

      const jobQuotes: Array<Record<string, unknown>> = [];
      for (const plan of plans) {
        const first = plan.lines[0];
        let pickup_x = 0, pickup_y = 64, pickup_z = 0;
        let pickup_city: string | null = plan.cityLabel === "Unknown" ? null : plan.cityLabel;
        let pickup_label: string | null = null;
        let pickup_po_box_id: string | null = null;
        const shopIds = [...new Set(plan.lines.map((l) => String(l.shop.id)))];

        if (plan.kind === "po") {
          const poId = body.pickup_po_box_id ? String(body.pickup_po_box_id) : "";
          let resolved = false;
          if (poId) {
            try {
              const pickup = await resolvePickup(admin, {
                pickup_po_box_id: poId,
                pickup_city: plan.cityLabel,
              });
              pickup_po_box_id = pickup.pickup_po_box_id;
              pickup_city = pickup.pickup_city;
              pickup_label = pickup.pickup_label;
              pickup_x = pickup.pickup_x;
              pickup_y = pickup.pickup_y;
              pickup_z = pickup.pickup_z;
              resolved = true;
            } catch (_) {
              /* fall through to city lookup */
            }
          }
          if (!resolved) {
            const { data: po } = await admin
              .from("po_boxes")
              .select("*")
              .eq("kind", "PICKUP")
              .eq("is_active", true)
              .ilike("city", plan.cityLabel)
              .limit(1)
              .maybeSingle();
            if (!po) {
              return json({
                error: `No registered pickup P.O. in ${plan.cityLabel} for shop drop-off orders.`,
              }, 400);
            }
            pickup_po_box_id = po.id as string;
            pickup_city = po.city as string;
            pickup_label = (po.name as string) || po.code || "Pickup P.O.";
            pickup_x = po.x as number;
            pickup_y = po.y as number;
            pickup_z = po.z as number;
          }
        } else {
          // Store pickup: use furthest shop from drop-off so the fee covers the run.
          let bestBlocks = -1;
          let best = first;
          for (const line of plan.lines) {
            const px = Number(line.listing.x ?? line.shop.x ?? 0);
            const pz = Number(line.listing.z ?? line.shop.z ?? 0);
            const b = blocksDistance(px, pz, drop.dropoff_x, drop.dropoff_z);
            if (b > bestBlocks) {
              bestBlocks = b;
              best = line;
            }
          }
          pickup_x = Number(best.listing.x ?? best.shop.x ?? 0);
          pickup_y = 64;
          pickup_z = Number(best.listing.z ?? best.shop.z ?? 0);
          pickup_city = best.shop.city ? String(best.shop.city) : pickup_city;
          if (shopIds.length === 1) {
            pickup_label = String(best.shop.name || "Shop");
          } else {
            pickup_label = `${shopIds.length} shops in ${plan.cityLabel}`;
          }
        }

        const itemCost = round4(plan.lines.reduce((s, l) => s + l.itemCost, 0));
        const blocks = blocksDistance(pickup_x, pickup_z, drop.dropoff_x, drop.dropoff_z);
        const q =
          plan.kind === "self"
            ? quoteOwnerDelivery(settings, blocks, itemCost, first.ownerPrefs)
            : quoteFrom(settings, blocks, itemCost, plan.kind === "buy");
        const itemsSummary = plan.lines
          .map((l) => `${l.receiveRaw} ${l.sellItem}`)
          .join("; ")
          .slice(0, 500);

        jobQuotes.push({
          key: plan.key,
          city: plan.cityLabel,
          kind: plan.kind,
          shop_ids: shopIds,
          shop_id: String(first.shop.id),
          seller_id: String(first.shop.owner_id),
          self_delivery: plan.kind === "self",
          courier_fallback: plan.lines.some((l) => l.courierFallback),
          fallback_notes: (() => {
            const notes: MinNote[] = [];
            const seen = new Set<string>();
            for (const line of plan.lines) {
              if (!line.courierFallback) continue;
              const oid = String(line.shop.owner_id);
              if (seen.has(oid)) continue;
              seen.add(oid);
              const spend = selfSpend.get(oid);
              const note = spend ? minNote(spend.name, spend.prefs, spend.cost) : null;
              if (note) notes.push(note);
            }
            return notes;
          })(),
          pickup_x,
          pickup_y,
          pickup_z,
          pickup_city,
          pickup_label,
          pickup_po_box_id,
          items_summary: itemsSummary,
          line_count: plan.lines.length,
          quote: q,
          sla_hours: plan.kind === "self" ? basketSla : null,
        });
      }

      const totals = {
        item_cost: round4(jobQuotes.reduce((s, j) => s + Number((j.quote as { item_cost: number }).item_cost), 0)),
        courier_payout: round4(
          jobQuotes.reduce((s, j) => s + Number((j.quote as { courier_payout: number }).courier_payout), 0)
        ),
        pfa_fee: round4(jobQuotes.reduce((s, j) => s + Number((j.quote as { pfa_fee: number }).pfa_fee), 0)),
        pfa_order_cut: round4(jobQuotes.reduce((s, j) => s + Number((j.quote as { pfa_order_cut?: number }).pfa_order_cut || 0), 0)),
        delivery_fee: round4(
          jobQuotes.reduce((s, j) => s + Number((j.quote as { delivery_fee?: number }).delivery_fee || 0), 0)
        ),
        total_charged: round4(
          jobQuotes.reduce((s, j) => s + Number((j.quote as { total_charged: number }).total_charged), 0)
        ),
        jobs: jobQuotes.length,
        cities: [...new Set(jobQuotes.map((j) => String(j.city)))].length,
      };

      if (action === "quote_basket") {
        return json({ jobs: jobQuotes, totals, dropoff: drop, self_delivery_hours: defaultHours });
      }

      const fromAcc = await ensureMonumentAccount(admin, me, me.username || me.id);
      const escrow = await getEscrowAccount(admin);
      await requireWalletFunds(admin, fromAcc, totals.total_charged);
      const expires = new Date();
      expires.setDate(expires.getDate() + Number(settings.refund_days));
      const created: Record<string, unknown>[] = [];

      for (let i = 0; i < plans.length; i++) {
        const plan = plans[i];
        const jq = jobQuotes[i];
        const q = jq.quote as {
          courier_payout: number;
          pfa_fee: number;
          pfa_order_cut?: number;
          total_charged: number;
          item_cost: number;
        };
        const selfDelivery = plan.kind === "self";
        const type = selfDelivery || plan.kind === "po" ? "STORE_DROP" : "STORE_BUY";
        const now = new Date();
        let status = type === "STORE_BUY" ? "OPEN_FOR_CLAIM" : "PENDING_DROP";
        let courierId: string | null = null;
        let claimedAt: string | null = null;
        let slaFinish: string | null = null;
        let slaStart: string | null = null;
        const sellerId = String(plan.lines[0].shop.owner_id);
        if (selfDelivery) {
          status = "CLAIMED";
          courierId = sellerId;
          claimedAt = now.toISOString();
          slaFinish = new Date(now.getTime() + basketSla * 3600_000).toISOString();
          slaStart = slaFinish;
        }

        // Same seller for all lines in self/po plans; buy plans may mix sellers.
        const sellers = [...new Set(plan.lines.map((l) => String(l.shop.owner_id)))];
        const primarySeller = sellers.length === 1 ? sellers[0] : sellerId;

        const { data: delivery, error } = await admin
          .from("deliveries")
          .insert({
            type,
            listing_id: plan.lines[0].listing.id,
            shop_id: jq.shop_id,
            sender_id: me.id,
            receiver_id: me.id,
            seller_id: primarySeller,
            courier_id: courierId,
            status,
            self_delivery: selfDelivery,
            sla_hours: selfDelivery ? basketSla : null,
            claimed_at: claimedAt,
            sla_start_deadline: slaStart,
            sla_finish_deadline: slaFinish,
            pickup_po_box_id: jq.pickup_po_box_id,
            pickup_city: jq.pickup_city,
            pickup_label: jq.pickup_label,
            pickup_x: jq.pickup_x,
            pickup_y: jq.pickup_y,
            pickup_z: jq.pickup_z,
            ...drop,
            blocks_distance: (jq.quote as { blocks: number }).blocks,
            item_cost: round4(q.item_cost),
            courier_payout: q.courier_payout,
            pfa_fee: q.pfa_fee,
            pfa_order_cut: round4(Number(q.pfa_order_cut) || 0),
            order_fee_on_top: true,
            total_charged: q.total_charged,
            items_summary: jq.items_summary,
            expires_at: expires.toISOString(),
          })
          .select("*")
          .single();
        if (error) return json({ error: error.message, created }, 400);

        await insertItems(
          admin,
          delivery.id,
          plan.lines.map((l) => ({
            item_name: l.sellItem,
            quantity: l.receiveRaw,
            notes: `order_qty=${l.quantity}; listing_id=${l.listing.id}; shop_id=${l.shop.id}; item_cost=${l.itemCost}`,
          }))
        );

        const tx = await chargeDelivery(admin, delivery.id, {
          from: fromAcc,
          to: escrow.id,
          amount: q.total_charged,
          memo: `Escrow basket ${type} ${delivery.id}`,
        });

        const jobUrl = `${siteBase()}/deliveries/?job=${delivery.id}`;
        if (selfDelivery) {
          await notifyUser(
            admin,
            primarySeller,
            "Store delivery — you are the courier",
            `Basket order from **${jq.pickup_label || plan.cityLabel}**. You have **${basketSla}h** to finish.\n${jobUrl}`,
            { dm: true }
          );
        } else {
          if (status === "OPEN_FOR_CLAIM") {
            await notifyOpenJob(admin, { ...delivery, escrow_tx_id: tx.id });
          }
          for (const sid of sellers) {
            await notifyUser(
              admin,
              sid,
              plan.kind === "po" ? "Delivery order — drop items at PO" : "Concierge buy order placed",
              `Buyer ordered from your shop (basket · ${plan.cityLabel}). Delivery ${delivery.id}.\n${jobUrl}`
            );
          }
        }
        created.push({ ...delivery, escrow_tx_id: tx.id });
      }

      return json({ deliveries: created, jobs: jobQuotes, totals, dropoff: drop });
    }

    if (action === "mark_ready") {
      if (!canUseDeliveries(me)) return json({ error: "Log in to use deliveries." }, 403);
      const id = String(body.delivery_id || "");
      const { data: d, error } = await admin.from("deliveries").select("*").eq("id", id).single();
      if (error || !d) return json({ error: "Delivery not found." }, 404);
      if (d.status !== "PENDING_DROP") return json({ error: "Not awaiting drop-off." }, 400);
      const allowed =
        can("delivery_override") ||
        d.sender_id === me.id ||
        (d.type === "STORE_DROP" && d.seller_id === me.id);
      if (!allowed) return json({ error: "Only the sender/seller can mark ready." }, 403);
      const { data: updated, error: uErr } = await admin
        .from("deliveries")
        .update({ status: "OPEN_FOR_CLAIM", updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("*")
        .single();
      if (uErr) return json({ error: uErr.message }, 400);
      await notifyOpenJob(admin, updated);
      return json({ delivery: updated });
    }

    if (action === "claim") {
      const id = String(body.delivery_id || "");
      const settings = await getSettings(admin);
      const { data: d, error } = await admin.from("deliveries").select("*").eq("id", id).single();
      if (error || !d) return json({ error: "Delivery not found." }, 404);
      if (d.status !== "OPEN_FOR_CLAIM") return json({ error: "Job is not open for claim." }, 400);
      const sellerSelf = !!d.self_delivery && d.seller_id === me.id;
      if (!me.is_courier && !can("delivery_override") && !sellerSelf) {
        return json({ error: "Couriers only." }, 403);
      }
      if (d.self_delivery && !sellerSelf && !can("delivery_override")) {
        return json({ error: "This job is for the shop owner only." }, 403);
      }
      if (!can("delivery_override") && !modOnline(me.last_mod_heartbeat_at)) return modRequiredResponse();
      // Never claim a job you placed / are receiving / are selling (unless self-delivery owner).
      if (
        !sellerSelf &&
        (d.sender_id === me.id || d.receiver_id === me.id || d.seller_id === me.id)
      ) {
        return json({ error: "You can’t claim your own delivery." }, 403);
      }
      const { data: banned } = await admin
        .from("delivery_reclaim_bans")
        .select("delivery_id")
        .eq("delivery_id", id)
        .eq("courier_id", me.id)
        .maybeSingle();
      if (banned) {
        return json({ error: "You can’t reclaim this job." }, 403);
      }
      const now = new Date();
      const finishH = d.self_delivery
        ? Number(d.sla_hours) || Number(settings.self_delivery_hours) || 48
        : Number(settings.sla_finish_hours) || 3;
      const startMin = d.self_delivery ? finishH * 60 : Number(settings.sla_start_minutes) || 30;
      const startDl = new Date(now.getTime() + startMin * 60_000);
      const finishDl = new Date(now.getTime() + finishH * 3600_000);
      const { data: updated, error: uErr } = await admin
        .from("deliveries")
        .update({
          status: "CLAIMED",
          courier_id: me.id,
          claimed_at: now.toISOString(),
          started_at: null,
          pickup_arrived_at: null,
          dropoff_arrived_at: null,
          sla_start_deadline: startDl.toISOString(),
          sla_finish_deadline: finishDl.toISOString(),
          updated_at: now.toISOString(),
        })
        .eq("id", id)
        .eq("status", "OPEN_FOR_CLAIM")
        .select("*")
        .single();
      if (uErr) return json({ error: uErr.message }, 400);
      // Tracking starts automatically via mod heartbeats — no Start step.
      const claimedBy = me.username || me.mc_username || "A courier";
      await notifyUsersOnce(
        admin,
        [d.sender_id, d.receiver_id],
        "Courier claimed your delivery",
        `Job ${id} claimed by ${claimedBy}. Tracking started.`
      );
      return json({ delivery: updated, tracking: true });
    }

    // Legacy "start" used to mark pickup without checking location. Only head can do that now.
    if (action === "start") {
      if (!can("delivery_override")) {
        return json({ error: "Reach the pickup in game with the CivShops mod running." }, 403);
      }
      const id = String(body.delivery_id || "");
      const { data: d, error } = await admin.from("deliveries").select("*").eq("id", id).single();
      if (error || !d) return json({ error: "Delivery not found." }, 404);
      if (!["CLAIMED", "IN_TRANSIT"].includes(d.status)) {
        return json({ error: "Job is not active." }, 400);
      }
      const updated = await markPickupArrived(admin, d);
      return json({ delivery: updated });
    }

    if (action === "finish") {
      const id = String(body.delivery_id || "");
      const { data: d, error } = await admin.from("deliveries").select("*").eq("id", id).single();
      if (error || !d) return json({ error: "Delivery not found." }, 404);
      if (d.courier_id !== me.id && !can("delivery_override")) return json({ error: "Not your job." }, 403);
      if (!me.is_courier && !can("delivery_override") && !(d.self_delivery && d.seller_id === me.id)) {
        return json({ error: "Couriers only." }, 403);
      }
      if (!["CLAIMED", "IN_TRANSIT"].includes(d.status)) {
        return json({ error: "Job cannot be finished from this status." }, 400);
      }

      // Stage 3 gate: pickup AND drop-off in game, including shop-owner self-delivery.
      // The courier or delivering owner must also have the mod running. Head force skips both.
      const headForce = can("delivery_override") && body.force === true;
      if (!headForce && !(d.pickup_arrived_at && d.dropoff_arrived_at)) {
        const missing = !d.pickup_arrived_at ? "the pickup" : "the drop-off";
        return json({
          error: `You can’t finish yet — reach ${missing} in game (within 150 blocks, with the CivShops mod running) first.`,
          stage_required: 3,
          pickup_arrived: !!d.pickup_arrived_at,
          dropoff_arrived: !!d.dropoff_arrived_at,
        }, 400);
      }
      if (!headForce && !modOnline(me.last_mod_heartbeat_at)) return modRequiredResponse();

      const itemCost = Number(d.item_cost) || 0;
      const orderQty = d.order_quantity != null ? Math.floor(Number(d.order_quantity)) : null;
      let fulfilledItemCost = itemCost;
      // Short stock: courier/seller reports packs bought or diamonds of goods obtained.
      if (body.fulfilled_quantity != null && orderQty != null && orderQty > 0 && itemCost > 0) {
        const fq = Math.floor(Number(body.fulfilled_quantity));
        if (!Number.isFinite(fq) || fq < 0) return json({ error: "Bad fulfilled_quantity." }, 400);
        if (fq > orderQty) return json({ error: "Fulfilled quantity can’t exceed the order." }, 400);
        if (fq === 0) return json({ error: "Use cancel/refund if nothing could be obtained." }, 400);
        fulfilledItemCost = round4((fq / orderQty) * itemCost);
      } else if (body.fulfilled_item_cost != null) {
        const f = Number(body.fulfilled_item_cost);
        if (!Number.isFinite(f) || f < 0) return json({ error: "Bad fulfilled_item_cost." }, 400);
        if (f > itemCost + 1e-9) return json({ error: "Fulfilled item cost can’t exceed the order." }, 400);
        if (f <= 0 && itemCost > 0) {
          return json({ error: "Use cancel/refund if nothing could be obtained." }, 400);
        }
        fulfilledItemCost = round4(f);
      }
      const itemRefund = round4(Math.max(0, itemCost - fulfilledItemCost));
      const isPartial = itemRefund > 1e-9;

      // Delivery fee portion of courier_payout (STORE_BUY folds item into payout).
      const originalCourierPay = Number(d.courier_payout) || 0;
      const cutOnTop = orderCutChargedOnTop(d);
      const quotedCut = quotedOrderCut(d);
      const deliveryFee =
        d.type === "STORE_BUY" && !d.self_delivery
          ? round4(Math.max(0, originalCourierPay - itemCost + (cutOnTop ? 0 : quotedCut)))
          : originalCourierPay;

      const escrow = await getEscrowAccount(admin);
      const { data: courierProf } = await admin
        .from("profiles")
        .select("*")
        .eq("id", d.courier_id)
        .single();
      if (!courierProf) return json({ error: "Courier profile missing." }, 400);
      const courierAcc = await ensureMonumentAccount(
        admin,
        courierProf,
        courierProf.username || courierProf.id
      );

      // Network STORE_BUY: courier gets delivery fee + goods they actually bought.
      // Self-delivery / STORE_DROP: courier gets delivery fee only; seller gets goods.
      // New orders charge the buyer 5% on top. Older orders took that cut from the goods payment.
      const orderCut = pfaOrderCut(fulfilledItemCost);
      const goodsPaid = cutOnTop
        ? fulfilledItemCost
        : round4(Math.max(0, fulfilledItemCost - orderCut));
      const feeRefund = cutOnTop ? round4(Math.max(0, pfaOrderCut(itemCost) - orderCut)) : 0;
      const buyerRefund = round4(itemRefund + feeRefund);
      const paySellerItems =
        d.seller_id &&
        fulfilledItemCost > 0 &&
        (d.type === "STORE_DROP" || (d.type === "STORE_BUY" && !!d.self_delivery));
      const courierDisburse = paySellerItems
        ? deliveryFee
        : round4(deliveryFee + (d.type === "STORE_BUY" ? goodsPaid : 0));

      if (courierDisburse > 0) {
        await monumentTransfer(admin, {
          from: escrow.id,
          to: courierAcc,
          amount: courierDisburse,
          memo: isPartial ? `Courier payout (partial) ${id}` : `Courier payout ${id}`,
          deliveryId: id,
        });
      }

      if (paySellerItems) {
        const { data: seller } = await admin.from("profiles").select("*").eq("id", d.seller_id).single();
        if (seller) {
          const sellerAcc = await ensureMonumentAccount(admin, seller, seller.username || seller.id);
          if (goodsPaid > 0) {
            await monumentTransfer(admin, {
              from: escrow.id,
              to: sellerAcc,
              amount: goodsPaid,
              memo: isPartial ? `Seller item payment (partial) ${id}` : `Seller item payment ${id}`,
              deliveryId: id,
            });
          }
        }
      }

      if (buyerRefund > 0 && d.sender_id) {
        const { data: buyer } = await admin.from("profiles").select("*").eq("id", d.sender_id).single();
        if (buyer) {
          const buyerAcc = await ensureMonumentAccount(admin, buyer, buyer.username || buyer.id);
          await monumentTransfer(admin, {
            from: escrow.id,
            to: buyerAcc,
            amount: buyerRefund,
            memo: `Short-stock refund ${id}`,
            deliveryId: id,
          });
        }
      }
      const deliveryCut = round4(Number(d.pfa_fee) || 0);
      if (deliveryCut > 0 || orderCut > 0) {
        const pfaAcc = await getPfaWallet(admin);
        if (deliveryCut > 0) {
          await monumentTransfer(admin, {
            from: escrow.id,
            to: pfaAcc,
            amount: deliveryCut,
            memo: `PFA delivery cut ${id}`,
            deliveryId: id,
            kind: "pfa",
          });
        }
        if (orderCut > 0) {
          await monumentTransfer(admin, {
            from: escrow.id,
            to: pfaAcc,
            amount: orderCut,
            memo: `PFA order cut ${id}`,
            deliveryId: id,
            kind: "pfa",
          });
        }
      }

      const summaryNote = isPartial
        ? ` · short stock: goods ${fulfilledItemCost}d / ${itemCost}d (refund ${buyerRefund}d)`
        : "";
      const { data: updated, error: uErr } = await admin
        .from("deliveries")
        .update({
          status: "DELIVERED",
          delivered_at: new Date().toISOString(),
          fulfilled_item_cost: round4(fulfilledItemCost),
          pfa_order_cut: orderCut,
          items_summary: d.items_summary
            ? String(d.items_summary).slice(0, 420) + summaryNote
            : summaryNote.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select("*")
        .single();
      if (uErr) return json({ error: uErr.message }, 400);
      const jobUrl = `${siteBase()}/deliveries/?job=${id}`;
      const deliveredBy = me.username || me.mc_username || "the courier";
      const doneBody = isPartial
        ? `Job ${id} delivered by ${deliveredBy} with short stock. Goods ${fulfilledItemCost}d of ${itemCost}d — refund ${buyerRefund}d.\n${jobUrl}`
        : `Job ${id} delivered by ${deliveredBy}. ${jobUrl}`;
      await notifyUsersOnce(
        admin,
        [d.sender_id, d.receiver_id, d.seller_id],
        isPartial ? "Delivery complete (partial stock)" : "Delivery complete",
        doneBody,
        { dm: true }
      );

      const missedPickup = !d.pickup_arrived_at;
      const missedDropoff = !d.dropoff_arrived_at;
      if (missedPickup || missedDropoff) {
        const bits = [
          missedPickup ? "pickup arrival" : null,
          missedDropoff ? "drop-off arrival" : null,
        ]
          .filter(Boolean)
          .join(" + ");
        const courierName = courierProf.username || courierProf.mc_username || d.courier_id;
        await dmStaff(
          admin,
          "Delivery finished without check-ins",
          `Courier **${courierName}** finished job \`${id}\` but missed: **${bits}**.\n${jobUrl}`
        );
        await warn(
          admin,
          "MISSED_CHECKIN",
          `Finish without ${bits} on job ${id}`,
          { courier_id: d.courier_id, delivery_id: id, severity: "critical" }
        );
      }
      return json({
        delivery: updated,
        partial: isPartial,
        fulfilled_item_cost: fulfilledItemCost,
        item_refund: itemRefund,
        missed_checkins: { pickup: missedPickup, dropoff: missedDropoff },
      });
    }

    if (action === "request_bulk_order") {
      if (!canUseDeliveries(me)) return json({ error: "Log in to use deliveries." }, 403);
      const listingId = String(body.listing_id || "");
      const wantQty = Math.max(1, Math.floor(Number(body.quantity) || 1));
      const note = String(body.note || "").trim().slice(0, 400);
      const { data: listing, error: lErr } = await admin
        .from("listings")
        .select("*, shops(id, owner_id, name, city)")
        .eq("id", listingId)
        .single();
      if (lErr || !listing) return json({ error: "Listing not found." }, 400);
      if (!listingWantIsDiamond(listing as Record<string, unknown>)) {
        return json({ error: "Only diamond-priced listings can be requested." }, 400);
      }
      const shop = listing.shops as Record<string, unknown>;
      if (!shop?.owner_id) return json({ error: "Shop owner missing." }, 400);
      const stock = listing.stock != null ? Math.floor(Number(listing.stock)) : null;
      const sellItem = String(listing.sell_item || "item");
      const buyerName = me.username || me.mc_username || me.id;
      const stockLine = stock != null ? `Listed stock: **${stock}** packs.` : "Listed stock: uncounted.";
      const bodyDm =
        `**${buyerName}** wants a bulk delivery order from **${shop.name || "your shop"}**.\n` +
        `Item: **${sellItem}** · Requested packs: **${wantQty}**\n` +
        `${stockLine}\n` +
        (note ? `Note: ${note}\n` : "") +
        `Update stock on CivShops or reply in Discord if you can fill it.`;
      await notifyUser(admin, String(shop.owner_id), "Bulk order request", bodyDm, { dm: true });
      return json({ ok: true });
    }

    if (action === "courier_cancel") {
      const id = String(body.delivery_id || "");
      const reason = String(body.reason || "").trim();
      const note = String(body.note || "").trim().slice(0, 500);
      if (reason !== "no_items" && reason !== "other") {
        return json({ error: "Choose a cancel reason: no items at pickup, or other." }, 400);
      }
      if (reason === "other" && note.length < 3) {
        return json({ error: "Say why you are cancelling." }, 400);
      }
      const { data: d, error } = await admin.from("deliveries").select("*").eq("id", id).single();
      if (error || !d) return json({ error: "Delivery not found." }, 404);
      if (d.courier_id !== me.id) return json({ error: "Only the courier on this job can cancel it." }, 403);
      if (!["CLAIMED", "IN_TRANSIT"].includes(String(d.status))) {
        return json({ error: "You can only cancel a job you are doing." }, 400);
      }
      const claimedAt = d.claimed_at ? new Date(String(d.claimed_at)) : null;
      const late = !claimedAt || Date.now() - claimedAt.getTime() > 15 * 60_000;
      const now = new Date().toISOString();
      const { data: released, error: relErr } = await admin
        .from("deliveries")
        .update({
          status: "OPEN_FOR_CLAIM",
          courier_id: null,
          claimed_at: null,
          started_at: null,
          pickup_arrived_at: null,
          dropoff_arrived_at: null,
          sla_start_deadline: null,
          sla_finish_deadline: null,
          last_courier_x: null,
          last_courier_y: null,
          last_courier_z: null,
          last_courier_at: null,
          discord_notified_at: null,
          updated_at: now,
        })
        .eq("id", id)
        .eq("courier_id", me.id)
        .in("status", ["CLAIMED", "IN_TRANSIT"])
        .select("*")
        .maybeSingle();
      if (relErr) return json({ error: relErr.message }, 400);
      if (!released) return json({ error: "That job is no longer yours to cancel." }, 400);
      await admin.from("delivery_reclaim_bans").upsert({
        delivery_id: id,
        courier_id: me.id,
        reason: reason === "no_items" ? "Cancelled: no items at pickup" : `Cancelled: ${note}`,
      });
      const { data: cancelRow, error: cancelErr } = await admin
        .from("courier_job_cancels")
        .insert({
          delivery_id: id,
          courier_id: me.id,
          reason,
          note: reason === "other" ? note : null,
          claimed_at: d.claimed_at,
          late,
        })
        .select("id")
        .single();
      if (cancelErr) return json({ error: cancelErr.message }, 400);
      await notifyUsersOnce(
        admin,
        [d.sender_id, d.receiver_id],
        "Courier cancelled",
        `The courier cancelled job ${id}. It is open for another courier.`
      );
      await notifyOpenJob(admin, { ...released, status: "OPEN_FOR_CLAIM", courier_id: null, discord_notified_at: null });
      if (late && reason === "other") {
        const { data: rated } = await admin.from("profiles").select("courier_rating").eq("id", me.id).maybeSingle();
        const rating = rated?.courier_rating == null ? 5 : Number(rated.courier_rating);
        const reasonLabel = "Other";
        const content =
          `**Courier cancelled a job**\n` +
          `${walletWho(me)}\n` +
          `Job: ${id}\n` +
          `Items: ${d.items_summary || "—"}\n` +
          `Pickup (${d.pickup_x}, ${d.pickup_y}, ${d.pickup_z}) → Drop-off (${d.dropoff_x}, ${d.dropoff_y}, ${d.dropoff_z})\n` +
          `Claimed: ${d.claimed_at || "unknown"}\n` +
          `Cancelled more than 15 minutes after claim.\n` +
          `Reason: ${reasonLabel}\n` +
          `Note: ${note}\n` +
          `Courier rating: ${rating} / 5\n` +
          `Open job: ${siteBase()}/deliveries/?job=${id}`;
        const sent = await dmHeadsCancelReview(String(cancelRow.id), content);
        if (sent.length) {
          await admin.from("courier_job_cancels").update({ dm_messages: sent }).eq("id", cancelRow.id);
        }
      }
      return json({ delivery: released });
    }

    if (action === "cancel") {
      const id = String(body.delivery_id || "");
      const { data: d, error } = await admin.from("deliveries").select("*").eq("id", id).single();
      if (error || !d) return json({ error: "Delivery not found." }, 404);
      if (!(can("delivery_override") || d.sender_id === me.id)) return json({ error: "Cannot cancel." }, 403);
      // Store orders (courier or shop-owner self-delivery) are not cancellable/refundable by the buyer.
      if (d.type === "STORE_BUY" || d.type === "STORE_DROP" || d.self_delivery) {
        return json({ error: "Store deliveries can’t be cancelled or refunded." }, 400);
      }
      if (!["PENDING_DROP", "OPEN_FOR_CLAIM"].includes(d.status)) {
        return json({ error: "Can only cancel before claim." }, 400);
      }
      await refundDelivery(admin, d, "Cancelled by user");
      const { data: updated } = await admin
        .from("deliveries")
        .update({ status: "CANCELLED", updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("*")
        .single();
      return json({ delivery: updated });
    }

    if (action === "list") {
      if (!canUseDeliveries(me) && !me.is_courier) return json({ error: "Log in to use deliveries." }, 403);
      const scope = String(body.scope || "mine");
      const ownerSelf = !!me.self_delivery_enabled;
      let q = admin.from("deliveries").select("*, delivery_items(*)").order("created_at", { ascending: false }).limit(100);
      if (scope === "board") {
        // Couriers/head: open network jobs (exclude shop-owner-only self-delivery).
        // Self-delivery shop owners: their store's open self-delivery jobs only.
        if (me.is_courier || me.is_head) {
          q = q.eq("status", "OPEN_FOR_CLAIM").eq("self_delivery", false);
        } else if (ownerSelf || canUseDeliveries(me)) {
          q = q.eq("status", "OPEN_FOR_CLAIM").eq("self_delivery", true).eq("seller_id", me.id);
        } else {
          return json({ error: "Couriers only." }, 403);
        }
      } else if (scope === "courier") {
        // Active jobs where I'm the courier (includes shop-owner self-delivery).
        if (!me.is_courier && !me.is_head && !ownerSelf && !canUseDeliveries(me)) {
          return json({ error: "Couriers only." }, 403);
        }
        q = q.eq("courier_id", me.id);
      } else if (scope === "admin") {
        if (!can("admin_deliveries") && !can("delivery_override") && !me.is_admin) return json({ error: "Admin only." }, 403);
      } else {
        // mine: sender, receiver, seller
        const { data, error } = await admin
          .from("deliveries")
          .select("*, delivery_items(*)")
          .or(`sender_id.eq.${me.id},receiver_id.eq.${me.id},seller_id.eq.${me.id},courier_id.eq.${me.id}`)
          .order("created_at", { ascending: false })
          .limit(100);
        if (error) return json({ error: error.message }, 400);
        return json({ deliveries: await withCourierNames(admin, data || []) });
      }
      const { data, error } = await q;
      if (error) return json({ error: error.message }, 400);
      return json({ deliveries: await withCourierNames(admin, data || []) });
    }

    if (action === "get") {
      const id = String(body.delivery_id || "");
      const { data: d, error } = await admin
        .from("deliveries")
        .select("*, delivery_items(*)")
        .eq("id", id)
        .single();
      if (error || !d) return json({ error: "Not found." }, 404);
      const allowed =
        can("admin_deliveries") ||
        can("delivery_override") ||
        can("logs") ||
        me.is_admin ||
        d.sender_id === me.id ||
        d.receiver_id === me.id ||
        d.seller_id === me.id ||
        d.courier_id === me.id ||
        (d.status === "OPEN_FOR_CLAIM" && me.is_courier);
      if (!allowed) return json({ error: "Forbidden." }, 403);
      const [named] = await withCourierNames(admin, [d]);
      return json({ delivery: named || d });
    }

    if (action === "apply_courier") {
      if (!canUseDeliveries(me)) return json({ error: "Log in to use deliveries." }, 403);
      if (me.is_courier) return json({ error: "You are already a courier." }, 400);
      return json({ error: "Courier applications are done on the PFA Discord." }, 400);
    }

    if (action === "list_applications") {
      if (!can("admin_deliveries")) return json({ error: "Head admin only." }, 403);
      const { data, error } = await admin
        .from("courier_applications")
        .select("*, profiles!courier_applications_applicant_id_fkey(username, mc_username, discord_username)")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) return json({ error: error.message }, 400);
      return json({ applications: data || [] });
    }

    if (action === "review_application") {
      if (!can("admin_deliveries")) return json({ error: "Head admin only." }, 403);
      const id = String(body.application_id || "");
      const decision = String(body.decision || "");
      if (!["accepted", "denied"].includes(decision)) return json({ error: "Bad decision." }, 400);
      const { data: app, error } = await admin.from("courier_applications").select("*").eq("id", id).single();
      if (error || !app) return json({ error: "Not found." }, 404);
      if (app.status !== "pending") return json({ error: "Already reviewed." }, 400);
      await admin
        .from("courier_applications")
        .update({
          status: decision,
          reviewed_by: me.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", id);
      if (decision === "accepted") {
        await admin
          .from("profiles")
          .update({ is_courier: true, deliveries_beta: true })
          .eq("id", app.applicant_id);
        await notifyUser(admin, app.applicant_id, "Courier application accepted", "You can claim delivery jobs now.");
      } else {
        await notifyUser(admin, app.applicant_id, "Courier application denied", "You can apply again later.");
      }
      return json({ ok: true });
    }

    if (action === "list_couriers") {
      if (!can("admin_deliveries")) return json({ error: "Head admin only." }, 403);
      const { data, error } = await admin
        .from("profiles")
        .select("id, username, mc_username, discord_username, courier_rating, courier_strikes, timed_out")
        .eq("is_courier", true)
        .order("username", { ascending: true });
      if (error) return json({ error: error.message }, 400);
      return json({ couriers: data || [] });
    }

    if (action === "set_courier") {
      if (!can("admin_deliveries")) return json({ error: "Head admin only." }, 403);
      const username = String(body.username || "").trim().toLowerCase();
      const make = !!body.make;
      const { data: target } = await admin.from("profiles").select("id").eq("username", username).maybeSingle();
      if (!target) return json({ error: "User not found." }, 404);
      await admin
        .from("profiles")
        .update({ is_courier: make, deliveries_beta: make ? true : undefined })
        .eq("id", target.id);
      if (make) {
        await admin.from("profiles").update({ is_courier: true, deliveries_beta: true }).eq("id", target.id);
      } else {
        await admin.from("profiles").update({ is_courier: false }).eq("id", target.id);
      }
      return json({ ok: true });
    }

    if (action === "upsert_po_box") {
      if (!can("admin_deliveries")) return json({ error: "Head admin only." }, 403);
      const settings = await getSettings(admin);
      const kind = String(body.kind || "");
      if (!["PICKUP", "DROPOFF"].includes(kind)) return json({ error: "kind must be PICKUP or DROPOFF." }, 400);
      const row = {
        kind,
        code: String(body.code || "").trim().toUpperCase(),
        name: String(body.name || "").trim(),
        city: String(body.city || "").trim(),
        x: Math.trunc(Number(body.x)),
        y: Math.trunc(Number(body.y)),
        z: Math.trunc(Number(body.z)),
        namelayer_group:
          String(body.namelayer_group || "").trim() ||
          (kind === "PICKUP" ? settings.shared_pickup_namelayer : String(body.namelayer_group || "")),
        owner_profile_id: body.owner_profile_id ? String(body.owner_profile_id) : null,
        is_active: body.is_active === false ? false : true,
        updated_at: new Date().toISOString(),
      };
      if (!row.code || !row.name || !row.city) return json({ error: "code, name, city required." }, 400);
      if (kind === "PICKUP" && !row.namelayer_group) row.namelayer_group = settings.shared_pickup_namelayer;
      if (kind === "DROPOFF" && !row.namelayer_group) {
        return json({ error: "DROPOFF boxes need the receiver personal NameLayer group." }, 400);
      }
      if (body.id) {
        const { data, error } = await admin.from("po_boxes").update(row).eq("id", String(body.id)).select("*").single();
        if (error) return json({ error: error.message }, 400);
        return json({ po_box: data });
      }
      const { data, error } = await admin.from("po_boxes").insert(row).select("*").single();
      if (error) return json({ error: error.message }, 400);
      return json({ po_box: data });
    }

    if (action === "heartbeat") {
      // Listed couriers and shop owners delivering their own orders may check in.
      if (!(await mayTrackDeliveries(admin, me))) return json({ error: "Couriers only." }, 403);
      const x = body.x != null ? Math.trunc(Number(body.x)) : null;
      const y = body.y != null ? Math.trunc(Number(body.y)) : null;
      const z = body.z != null ? Math.trunc(Number(body.z)) : null;
      const dimension = body.dimension ? String(body.dimension) : null;
      const settings = await getSettings(admin);
      const hasCoords = x != null && z != null && Number.isFinite(x) && Number.isFinite(z);
      const { data: active } = await admin
        .from("deliveries")
        .select("*")
        .eq("courier_id", me.id)
        .in("status", ["CLAIMED", "IN_TRANSIT"]);
      const zone = hasCoords && me.is_courier
        ? await nearestPostOffice(admin, x as number, z as number, pickupRadius(settings), dimension)
        : null;

      // Presence proves the mod is running. Coordinates are stored only inside a tracking window.
      const now = new Date().toISOString();
      await admin.from("profiles").update({ last_mod_heartbeat_at: now }).eq("id", me.id);
      if (!active?.length && !zone) {
        return json({ ok: true, tracking: false, presence: true, active_jobs: 0, reasons: [] });
      }

      if (active?.length && hasCoords) {
        for (const d of active) {
          await applyCourierProximity(admin, d, x as number, y ?? 64, z as number, settings);
        }
      } else if (active?.length && x != null) {
        const rows = active.map((d) => ({
          delivery_id: d.id,
          courier_id: me.id,
          event_type: "PING",
          x,
          y,
          z,
          dimension,
        }));
        await admin.from("telemetry_logs").insert(rows);
      }
      if (zone && !active?.length) {
        await admin.from("telemetry_logs").insert({
          delivery_id: null,
          courier_id: me.id,
          event_type: "PING",
          x,
          y,
          z,
          dimension,
          payload_json: { reason: "PO_ZONE", po_id: zone.id, po_code: zone.code, distance: zone.distance },
        });
      }
      const reasons: string[] = [];
      if (active?.length) reasons.push("JOB");
      if (zone) reasons.push("PO_ZONE");
      return json({
        ok: true,
        tracking: true,
        active_jobs: active?.length || 0,
        reasons,
        po_zone: zone
          ? { id: zone.id, code: zone.code, name: zone.name, city: zone.city, distance: zone.distance }
          : null,
      });
    }

    /** Discord / test harness: username signal codes 1 / 2 / 3 coords */
    if (action === "signal_code") {
      if (!me.is_head && !me.is_admin && !me.is_courier && !me.self_delivery_enabled) {
        return json({ error: "Forbidden." }, 403);
      }
      const staffSignal = !!(me.is_head || me.is_admin);
      const code = String(body.code || "").trim();
      const targetUsername = String(body.username || me.username || "").trim().toLowerCase();
      const { data: courier } = await admin
        .from("profiles")
        .select("id, username")
        .eq("username", targetUsername)
        .maybeSingle();
      if (!courier) return json({ error: "Courier username not found." }, 404);
      const { data: job } = await admin
        .from("deliveries")
        .select("*")
        .eq("courier_id", courier.id)
        .in("status", ["CLAIMED", "IN_TRANSIT"])
        .order("claimed_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!job) return json({ error: "No active job for that courier." }, 404);
      const settings = await getSettings(admin);
      if (code === "1" || code === "2") {
        if (!staffSignal) {
          return json({ error: "Reach the stop in game with the CivShops mod running." }, 403);
        }
      }
      if (code === "1") {
        const updated = await markPickupArrived(admin, job);
        return json({ delivery: updated, signal: "pickup" });
      }
      if (code === "2") {
        let cur = job;
        if (!cur.pickup_arrived_at) cur = (await markPickupArrived(admin, cur)) as typeof job;
        const updated = await markDropoffArrived(admin, cur);
        return json({ delivery: updated, signal: "dropoff" });
      }
      if (code === "3") {
        const x = Math.trunc(Number(body.x));
        const y = Math.trunc(Number(body.y ?? 64));
        const z = Math.trunc(Number(body.z));
        if (![x, y, z].every(Number.isFinite)) return json({ error: "Need x y z for code 3." }, 400);
        const updated = await applyCourierProximity(admin, job, x, y, z, settings);
        return json({ delivery: updated, signal: "coords" });
      }
      return json({ error: "code must be 1, 2, or 3." }, 400);
    }

    if (action === "telemetry") {
      if (!(await mayTrackDeliveries(admin, me))) return json({ error: "Couriers only." }, 403);
      const eventType = String(body.event_type || "");
      if (!["PING", "INVENTORY_DIFF", "ITEM_DROP"].includes(eventType)) {
        return json({ error: "Bad event_type." }, 400);
      }
      const tx = body.x != null ? Math.trunc(Number(body.x)) : null;
      const ty = body.y != null ? Math.trunc(Number(body.y)) : null;
      const tz = body.z != null ? Math.trunc(Number(body.z)) : null;
      const tdim = body.dimension ? String(body.dimension) : null;
      const { data: activeJobs } = await admin
        .from("deliveries")
        .select("id")
        .eq("courier_id", me.id)
        .in("status", ["CLAIMED", "IN_TRANSIT"]);
      let deliveryId: string | null = body.delivery_id ? String(body.delivery_id) : null;
      if (deliveryId && !(activeJobs || []).some((j) => String(j.id) === deliveryId)) deliveryId = null;
      if (!deliveryId && activeJobs?.length) deliveryId = String(activeJobs[0].id);
      let zone: Awaited<ReturnType<typeof nearestPostOffice>> = null;
      if (!deliveryId && tx != null && tz != null && Number.isFinite(tx) && Number.isFinite(tz)) {
        const settings = await getSettings(admin);
        zone = await nearestPostOffice(admin, tx, tz, pickupRadius(settings), tdim);
      }
      // Same gate as heartbeat: only keep telemetry during a job or inside a post-office radius.
      if (!deliveryId && !zone) return json({ ok: true, ignored: true });
      const payload = (body.payload_json && typeof body.payload_json === "object"
        ? { ...(body.payload_json as Record<string, unknown>) }
        : {}) as Record<string, unknown>;
      if (zone) {
        payload.reason = "PO_ZONE";
        payload.po_id = zone.id;
        payload.po_code = zone.code;
      }
      const { error } = await admin.from("telemetry_logs").insert({
        delivery_id: deliveryId,
        courier_id: me.id,
        event_type: eventType,
        x: tx,
        y: ty,
        z: tz,
        dimension: tdim,
        payload_json: Object.keys(payload).length ? payload : null,
      });
      if (error) return json({ error: error.message }, 400);
      await admin.from("profiles").update({ last_mod_heartbeat_at: new Date().toISOString() }).eq("id", me.id);
      return json({ ok: true });
    }

    if (action === "track") {
      const id = String(body.delivery_id || "");
      const { data: d, error } = await admin.from("deliveries").select("*").eq("id", id).single();
      if (error || !d) return json({ error: "Not found." }, 404);
      const allowed =
        can("delivery_override") ||
        me.is_admin ||
        d.sender_id === me.id ||
        d.receiver_id === me.id ||
        d.seller_id === me.id ||
        d.courier_id === me.id;
      if (!allowed) return json({ error: "Forbidden." }, 403);
      const { data: pings } = await admin
        .from("telemetry_logs")
        .select("x,y,z,dimension,created_at")
        .eq("delivery_id", id)
        .eq("event_type", "PING")
        .order("created_at", { ascending: true })
        .limit(300);
      return json({ pings: pings || [] });
    }

    // ---- Head-admin logs page ----
    if (action === "logs_deliveries") {
      if (!can("logs")) return json({ error: "Head admin only." }, 403);
      const { data, error } = await admin
        .from("deliveries")
        .select("id, type, status, sender_id, receiver_id, seller_id, courier_id, shop_id, pickup_label, pickup_city, dropoff_city, items_summary, item_cost, total_charged, created_at, delivered_at, self_delivery")
        .order("created_at", { ascending: false })
        .limit(120);
      if (error) return json({ error: error.message }, 400);
      const rows = data || [];
      const people = [...new Set(rows.flatMap((d) => [d.sender_id, d.receiver_id, d.seller_id, d.courier_id]).filter(Boolean).map(String))];
      const names = await profileNames(admin, people);
      const shopIds = [...new Set(rows.map((d) => d.shop_id).filter(Boolean))];
      const shops: Record<string, string> = {};
      if (shopIds.length) {
        const { data: shopRows } = await admin.from("shops").select("id, name").in("id", shopIds);
        for (const s of shopRows || []) shops[String(s.id)] = String(s.name || "");
      }
      const who = (id: unknown) => {
        const key = id ? String(id) : "";
        const p = key ? names[key] : null;
        return p ? (p.username || p.mc_username || key) : null;
      };
      return json({
        deliveries: rows.map((d) => ({
          id: d.id,
          type: d.type,
          status: d.status,
          self_delivery: !!d.self_delivery,
          shop: d.shop_id ? (shops[String(d.shop_id)] || d.pickup_label || null) : (d.pickup_label || null),
          buyer: who(d.sender_id),
          courier: who(d.courier_id),
          items_summary: d.items_summary,
          item_cost: d.item_cost,
          total_charged: d.total_charged,
          pickup_city: d.pickup_city,
          dropoff_city: d.dropoff_city,
          created_at: d.created_at,
          delivered_at: d.delivered_at,
        })),
      });
    }

    if (action === "logs_delivery") {
      if (!can("logs")) return json({ error: "Head admin only." }, 403);
      const id = String(body.delivery_id || "");
      if (!id) return json({ error: "delivery_id required." }, 400);
      const { data: d, error } = await admin.from("deliveries").select("*, delivery_items(*)").eq("id", id).maybeSingle();
      if (error || !d) return json({ error: "Not found." }, 404);
      const names = await profileNames(admin, [d.sender_id, d.receiver_id, d.seller_id, d.courier_id].filter(Boolean).map(String));
      const who = (pid: unknown) => {
        const key = pid ? String(pid) : "";
        const p = key ? names[key] : null;
        return key ? { id: key, name: p ? (p.username || p.mc_username || key) : key } : null;
      };
      let shop: { id: string; name: string } | null = null;
      if (d.shop_id) {
        const { data: s } = await admin.from("shops").select("id, name").eq("id", d.shop_id).maybeSingle();
        if (s) shop = { id: String(s.id), name: String(s.name || "") };
      }
      const { data: tele } = await admin
        .from("telemetry_logs")
        .select("id, event_type, x, y, z, dimension, payload_json, created_at, courier_id")
        .eq("delivery_id", id)
        .order("created_at", { ascending: true })
        .limit(800);
      const rows = (tele || []) as LogRow[];
      const pings = rows.filter((r) => r.event_type === "PING").map((r) => ({
        t: r.created_at, x: r.x, y: r.y, z: r.z, dimension: r.dimension,
      }));
      const snapshots = rows.filter((r) => r.event_type === "INVENTORY_DIFF").map((r) => ({
        id: r.id, t: r.created_at, x: r.x, y: r.y, z: r.z, payload: r.payload_json,
      }));
      const drops = rows.filter((r) => r.event_type === "ITEM_DROP").map((r) => ({
        id: r.id, t: r.created_at, x: r.x, y: r.y, z: r.z, payload: r.payload_json,
      }));
      const milestones = [
        { t: d.created_at, label: "Ordered" },
        { t: d.claimed_at, label: "Claimed" },
        { t: d.pickup_arrived_at, label: "Reached pickup" },
        { t: d.dropoff_arrived_at, label: "Reached drop-off" },
        { t: d.delivered_at, label: "Delivered" },
      ].filter((m) => m.t);
      return json({
        delivery: {
          ...d,
          buyer: who(d.sender_id),
          receiver: who(d.receiver_id),
          seller: who(d.seller_id),
          courier: who(d.courier_id),
          shop,
          delivery_earn: courierDeliveryEarn(d),
          item_payback: courierItemPayback(d),
        },
        pings,
        snapshots,
        drops,
        milestones,
      });
    }

    if (action === "logs_summary") {
      if (!can("logs")) return json({ error: "Head admin only." }, 403);
      const { data: rows, error: sErr } = await admin.rpc("courier_log_summary");
      if (sErr) return json({ error: sErr.message }, 400);
      const list = (rows || []) as Array<Record<string, unknown>>;
      const names = await profileNames(admin, list.map((r) => String(r.courier_id)));
      const { count: openWarnings } = await admin
        .from("admin_warnings")
        .select("id", { count: "exact", head: true })
        .eq("resolved", false);
      const players = list
        .map((r) => ({
          courier_id: String(r.courier_id),
          player: names[String(r.courier_id)] || null,
          pings: Number(r.pings) || 0,
          inventory: Number(r.inventory) || 0,
          drops: Number(r.drops) || 0,
          first_at: r.first_at,
          last_at: r.last_at,
        }))
        .sort((a, b) => Date.parse(String(b.last_at)) - Date.parse(String(a.last_at)));
      return json({ players, open_warnings: openWarnings || 0 });
    }

    if (action === "logs_events") {
      if (!can("logs")) return json({ error: "Head admin only." }, 403);
      const courierId = String(body.courier_id || "");
      if (!courierId) return json({ error: "courier_id required." }, 400);
      const allowed = new Set(["PING", "INVENTORY_DIFF", "ITEM_DROP", "JOB"]);
      const wanted = (Array.isArray(body.types) ? body.types.map(String) : ["INVENTORY_DIFF", "ITEM_DROP", "JOB"])
        .filter((t: string) => allowed.has(t));
      const limit = Math.min(500, Math.max(1, Math.floor(Number(body.limit) || 200)));
      const before = body.before ? String(body.before) : null;
      const fromIso = body.from ? String(body.from) : null;
      const toIso = body.to ? String(body.to) : null;
      const tele = wanted.filter((t: string) => t !== "JOB");
      let rows: LogRow[] = [];
      if (tele.length) {
        let q = admin
          .from("telemetry_logs")
          .select("*")
          .eq("courier_id", courierId)
          .in("event_type", tele)
          .order("created_at", { ascending: false })
          .limit(limit + 1);
        if (before) q = q.lt("created_at", before);
        if (fromIso) q = q.gte("created_at", fromIso);
        if (toIso) q = q.lte("created_at", toIso);
        const { data, error: qErr } = await q;
        if (qErr) return json({ error: qErr.message }, 400);
        rows = (data || []) as LogRow[];
      }
      const pos = await activePostOffices(admin);
      const poById: Record<string, PoLite> = Object.fromEntries(pos.map((p) => [p.id, p]));
      let events: Array<Record<string, unknown>> = rows.map((r) => shapeLogRow(r, poById));
      if (wanted.includes("JOB")) {
        const jobs = await jobEventsFor(admin, [courierId], fromIso, toIso);
        for (const e of jobs) {
          if (before && String(e.created_at) >= before) continue;
          events.push({ id: e.id, t: e.created_at, type: "JOB", label: e.label, delivery_id: e.delivery_id, job_type: e.job_type });
        }
      }
      events.sort((a, b) => Date.parse(String(b.t)) - Date.parse(String(a.t)));
      const hasMore = events.length > limit;
      events = events.slice(0, limit);
      const names = await profileNames(admin, [courierId]);
      return json({ player: names[courierId] || null, events, has_more: hasMore });
    }

    if (action === "logs_visits") {
      if (!can("logs")) return json({ error: "Head admin only." }, 403);
      const settings = await getSettings(admin);
      const toIso = body.to ? String(body.to) : new Date().toISOString();
      const fromIso = body.from ? String(body.from) : new Date(Date.parse(toIso) - 7 * 86400_000).toISOString();
      const visits = await buildPoVisits(admin, {
        courierId: body.courier_id ? String(body.courier_id) : null,
        fromIso,
        toIso,
        radius: pickupRadius(settings),
      });
      return json({ visits: visits.slice(0, 300), from: fromIso, to: toIso, radius: pickupRadius(settings) });
    }

    if (action === "logs_search") {
      if (!can("logs")) return json({ error: "Head admin only." }, 403);
      const settings = await getSettings(admin);
      const radius = pickupRadius(settings);
      const courierId = body.courier_id ? String(body.courier_id) : null;
      const toIso = body.to ? String(body.to) : new Date().toISOString();
      const fromIso = body.from ? String(body.from) : new Date(Date.parse(toIso) - 7 * 86400_000).toISOString();
      const before = body.before ? String(body.before) : null;
      const limit = Math.min(300, Math.max(1, Math.floor(Number(body.limit) || 100)));
      const nearPo = body.near_po === true;
      const q = String(body.contains || "").toLowerCase().replace(/^minecraft:/, "").replace(/_/g, " ").trim();
      const exact = body.exact === true;
      const minCount = Math.max(1, Math.floor(Number(body.min_count) || 1));
      const allowed = new Set(["PING", "INVENTORY_DIFF", "ITEM_DROP", "JOB"]);
      let wanted: string[] = (Array.isArray(body.types) && body.types.length ? body.types.map(String) : ["INVENTORY_DIFF", "ITEM_DROP", "JOB"])
        .filter((t: string) => allowed.has(t));
      // Item-content search only makes sense for inventory scans.
      if (q) wanted = wanted.filter((t) => t === "INVENTORY_DIFF");
      if (!wanted.length) return json({ events: [], has_more: false, total_scanned: 0 });

      const pos = await activePostOffices(admin);
      const poById: Record<string, PoLite> = Object.fromEntries(pos.map((p) => [p.id, p]));
      let results: Array<Record<string, unknown>> = [];
      let scanned = 0;

      if (nearPo) {
        const visits = await buildPoVisits(admin, { courierId, fromIso, toIso, radius });
        for (const v of visits) {
          for (const e of v.events) {
            const ev = e as Record<string, unknown>;
            if (!wanted.includes(String(ev.type))) continue;
            scanned++;
            let m: ReturnType<typeof inventoryMatch> = null;
            if (q) {
              m = inventoryMatch(ev.payload, q, exact, minCount);
              if (!m) continue;
            }
            results.push({
              ...ev,
              courier_id: v.courier_id,
              player: v.player,
              po_code: v.po.code,
              visit: { start: v.start, end: v.end },
              match: m,
            });
          }
        }
      } else {
        const tele = wanted.filter((t) => t !== "JOB");
        if (tele.length) {
          let tq = admin
            .from("telemetry_logs")
            .select("*")
            .in("event_type", tele)
            .gte("created_at", fromIso)
            .lte("created_at", toIso)
            .order("created_at", { ascending: false })
            .limit(q ? 5000 : limit * 3);
          if (courierId) tq = tq.eq("courier_id", courierId);
          if (before) tq = tq.lt("created_at", before);
          if (q) tq = tq.ilike("payload_json->>items", `%${q.replace(/ /g, "_").replace(/[%,]/g, "")}%`);
          const { data, error: sErr } = await tq;
          if (sErr) return json({ error: sErr.message }, 400);
          for (const r of (data || []) as LogRow[]) {
            scanned++;
            let m: ReturnType<typeof inventoryMatch> = null;
            if (q) {
              m = inventoryMatch(r.payload_json, q, exact, minCount);
              if (!m) continue;
            }
            results.push({ ...shapeLogRow(r, poById), courier_id: r.courier_id, match: m });
          }
        }
        if (wanted.includes("JOB")) {
          const cids = courierId ? [courierId] : [...new Set(results.map((r) => String(r.courier_id)))];
          let jobCourierIds = cids;
          if (!courierId) {
            const { data: cs } = await admin.rpc("courier_log_summary");
            jobCourierIds = ((cs || []) as Array<Record<string, unknown>>).map((r) => String(r.courier_id));
          }
          const jobs = await jobEventsFor(admin, jobCourierIds, fromIso, toIso);
          for (const e of jobs) {
            if (before && String(e.created_at) >= before) continue;
            results.push({ id: e.id, t: e.created_at, type: "JOB", label: e.label, delivery_id: e.delivery_id, courier_id: e.courier_id });
          }
        }
      }

      results.sort((a, b) => Date.parse(String(b.t)) - Date.parse(String(a.t)));
      const hasMore = results.length > limit;
      results = results.slice(0, limit);
      const names = await profileNames(admin, results.map((r) => String(r.courier_id)));
      for (const r of results) r.player = names[String(r.courier_id)] || r.player || null;
      return json({ events: results, has_more: hasMore, total_scanned: scanned, from: fromIso, to: toIso, radius });
    }

    if (action === "logs_other") {
      if (!can("logs")) return json({ error: "Head admin only." }, 403);
      const kind = String(body.kind || "warnings");
      if (kind === "unmodded") {
        const { data, error: uErr } = await admin
          .from("courier_unmodded_sessions")
          .select("*")
          .order("start_time", { ascending: false })
          .limit(200);
        if (uErr) return json({ error: uErr.message }, 400);
        const names = await profileNames(admin, (data || []).map((r) => String(r.courier_id)));
        return json({
          rows: (data || []).map((r) => ({ ...r, player: names[String(r.courier_id)] || null })),
        });
      }
      const { data, error: wErr } = await admin
        .from("admin_warnings")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(300);
      if (wErr) return json({ error: wErr.message }, 400);
      const names = await profileNames(admin, (data || []).map((r) => String(r.courier_id || "")));
      return json({
        rows: (data || []).map((r) => ({ ...r, player: r.courier_id ? names[String(r.courier_id)] || null : null })),
      });
    }

    if (action === "admin_warnings") {
      if (!can("admin_deliveries") && !me.is_admin) return json({ error: "Admin only." }, 403);
      const { data, error } = await admin
        .from("admin_warnings")
        .select("*")
        .eq("resolved", false)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) return json({ error: error.message }, 400);
      return json({ warnings: data || [] });
    }

    if (action === "resolve_warning") {
      if (!can("admin_deliveries") && !me.is_admin) return json({ error: "Admin only." }, 403);
      await admin.from("admin_warnings").update({ resolved: true }).eq("id", String(body.warning_id || ""));
      return json({ ok: true });
    }

    if (action === "tick") {
      // Couriers/bot/head can invoke; service does the work
      if (!can("admin_deliveries") && !me.is_courier && !me.is_admin) {
        return json({ error: "Forbidden." }, 403);
      }
      const result = await runTick(admin);
      return json(result);
    }

    if (action === "seed_beta") {
      if (!can("delivery_seed")) return json({ error: "Head admin only." }, 403);
      const result = await seedBeta(admin, me);
      return json(result);
    }

    if (action === "set_delivery_opt_in") {
      if (!canUsePostOffices(me)) return json({ error: "Shop drop-off at a post office is not open yet." }, 403);
      const shopId = String(body.shop_id || "");
      const { data: shop } = await admin.from("shops").select("id, owner_id").eq("id", shopId).single();
      if (!shop) return json({ error: "Shop not found." }, 404);
      if (shop.owner_id !== me.id && !me.is_head) return json({ error: "Not your shop." }, 403);
      await admin.from("shops").update({ delivery_opt_in: !!body.delivery_opt_in }).eq("id", shopId);
      return json({ ok: true });
    }

    if (action === "get_owner_delivery_prefs") {
      if (!canUseDeliveries(me) && !me.is_head) return json({ error: "Log in to use deliveries." }, 403);
      const prefs = await getOwnerDeliveryPrefs(admin, me.id);
      const settings = await getSettings(admin);
      return json({
        prefs,
        self_delivery_hours: Number(settings.self_delivery_hours) || 48,
        me,
      });
    }

    if (action === "set_owner_delivery_prefs") {
      if (!canUseDeliveries(me) && !me.is_head) return json({ error: "Log in to use deliveries." }, 403);
      const mode = String(body.self_delivery_pricing_mode || "formula");
      if (!["free", "flat", "formula"].includes(mode)) {
        return json({ error: "pricing_mode must be free, flat, or formula." }, 400);
      }
      let pct = Number(body.self_delivery_formula_pct);
      if (!Number.isFinite(pct)) pct = 100;
      pct = Math.min(500, Math.max(0, pct));
      let flat = Number(body.self_delivery_flat_fee);
      if (!Number.isFinite(flat) || flat < 0) flat = 0;
      let minCost = Number(body.self_delivery_min_cost);
      if (!Number.isFinite(minCost) || minCost < 0) minCost = 0;
      const patch = {
        self_delivery_enabled: !!body.self_delivery_enabled,
        self_delivery_pricing_mode: mode,
        self_delivery_flat_fee: round4(flat),
        self_delivery_formula_pct: round4(pct),
        self_delivery_min_cost: round4(minCost),
      };
      const { data, error } = await admin
        .from("profiles")
        .update(patch)
        .eq("id", me.id)
        .select(
          "self_delivery_enabled, self_delivery_pricing_mode, self_delivery_flat_fee, self_delivery_formula_pct, self_delivery_min_cost, auto_stock_all_shops"
        )
        .single();
      if (error) return json({ error: error.message }, 400);
      return json({ prefs: data });
    }

    if (action === "set_auto_stock_all") {
      const enabled = !!body.auto_stock_all_shops;
      const { error: pErr } = await admin
        .from("profiles")
        .update({ auto_stock_all_shops: enabled })
        .eq("id", me.id);
      if (pErr) return json({ error: pErr.message }, 400);
      const { error: sErr } = await admin
        .from("shops")
        .update({ auto_stock_enabled: enabled })
        .eq("owner_id", me.id)
        .eq("archived", false);
      if (sErr) return json({ error: sErr.message }, 400);
      return json({ ok: true, auto_stock_all_shops: enabled });
    }

    if (action.startsWith("wallet_") || action === "deposit_request" || action === "withdraw_request" || action === "cancel_wallet_request" || action === "wallet_transfer") {
      if (!canUseDeliveries(me)) return json({ error: "Log in to use the wallet." }, 403);
      const staffOnly = new Set(["wallet_queue", "wallet_credit", "wallet_mark_paid", "wallet_reject"]);
      if (staffOnly.has(action) && !can("wallet")) return json({ error: "Head admin only." }, 403);
      const linked = !!(me.discord_id && me.mc_uuid);
      const sharedWallet = !!(me.is_business || me.is_nation);
      if (!staffOnly.has(action) && !linked && !sharedWallet && !me.is_head) {
        return json({ error: "Link your Discord and Minecraft accounts to use the wallet." }, 403);
      }

      if (action === "wallet_summary") {
        const acc = await ensureMonumentAccount(admin, me, me.username || me.id);
        const [balRes, txRes, reqRes] = await Promise.all([
          admin.from("monument_accounts").select("balance_diamonds, promo_diamonds, test_diamonds").eq("id", acc).single(),
          admin
            .from("monument_transactions")
            .select("id, from_account_id, to_account_id, amount, memo, kind, delivery_id, created_at, test_amount")
            .or(`from_account_id.eq.${acc},to_account_id.eq.${acc}`)
            .order("created_at", { ascending: false })
            .limit(40),
          admin
            .from("wallet_requests")
            .select("id, kind, amount, credited_amount, reference, payout_sort_code, status, staff_note, created_at, resolved_at")
            .eq("user_id", me.id)
            .order("created_at", { ascending: false })
            .limit(20),
        ]);
        const deliveryIds = [...new Set((txRes.data || []).map((t) => t.delivery_id).filter(Boolean))];
        const feeByDelivery = new Map<string, {
          item_cost: number;
          delivery_fee: number;
          pfa_delivery_cut: number;
          pfa_order_cut: number;
        }>();
        if (deliveryIds.length) {
          const { data: feeRows } = await admin
            .from("deliveries")
            .select("id, item_cost, fulfilled_item_cost, total_charged, pfa_fee, pfa_order_cut, order_fee_on_top")
            .in("id", deliveryIds);
          for (const row of feeRows || []) {
            const item = Number(row.fulfilled_item_cost ?? row.item_cost) || 0;
            feeByDelivery.set(String(row.id), {
              item_cost: round4(item),
              delivery_fee: deliveryFeeCharged(row),
              pfa_delivery_cut: round4(Number(row.pfa_fee) || 0),
              pfa_order_cut: round4(Number(row.pfa_order_cut) || 0),
            });
          }
        }
        const history = (txRes.data || []).map((t) => {
          const fees = t.delivery_id ? feeByDelivery.get(String(t.delivery_id)) : null;
          return {
            id: t.id,
            amount: Number(t.amount),
            direction: t.to_account_id === acc ? "in" : "out",
            kind: t.kind,
            memo: t.memo,
            test_amount: Number(t.test_amount || 0),
            delivery_id: t.delivery_id,
            created_at: t.created_at,
            item_cost: fees ? fees.item_cost : null,
            delivery_fee: fees ? fees.delivery_fee : null,
            pfa_delivery_cut: fees ? fees.pfa_delivery_cut : null,
            pfa_order_cut: fees ? fees.pfa_order_cut : null,
          };
        });
        const { data: walletPrefs } = await admin
          .from("wallet_settings")
          .select("mb_sort_code")
          .eq("user_id", me.id)
          .maybeSingle();
        const balance = Number(balRes.data?.balance_diamonds || 0);
        const credit = Number(balRes.data?.promo_diamonds || 0);
        const testMoney = Number(balRes.data?.test_diamonds || 0);
        return json({
          balance,
          promo_diamonds: credit,
          test_diamonds: testMoney,
          withdrawable: round4(Math.max(0, balance - credit - testMoney)),
          sort_code: WALLET_SORT_CODE,
          mb_sort_code: walletPrefs?.mb_sort_code || "",
          history,
          requests: reqRes.data || [],
        });
      }

      if (action === "deposit_request" || action === "withdraw_request") {
        const { count } = await admin
          .from("wallet_requests")
          .select("id", { count: "exact", head: true })
          .eq("user_id", me.id)
          .eq("status", "pending");
        if ((count || 0) >= 5) return json({ error: "You already have 5 open wallet requests. Cancel one or wait for it to be checked." }, 400);
      }

      if (action === "deposit_request") {
        const amount = walletAmount(body.amount);
        const reference = await newWalletReference(admin);
        const { data: reqRow, error } = await admin
          .from("wallet_requests")
          .insert({ user_id: me.id, kind: "deposit", amount, reference })
          .select("*")
          .single();
        if (error) return json({ error: error.message }, 400);
        await dmHeads(
          "Wallet deposit request",
          `${walletWho(me)}\nwants to deposit ${amount} diamonds.\nLook for a Monument Bank payment to ${WALLET_SORT_CODE}.\nCredit or reject it here: ${siteBase()}/wallet/`
        );
        return json({ request: reqRow, sort_code: WALLET_SORT_CODE });
      }

      if (action === "withdraw_request") {
        const amount = walletAmount(body.amount, 5);
        let sort = String(body.sort_code || "").trim().toUpperCase();
        if (!sort) {
          const { data: walletPrefs } = await admin.from("wallet_settings").select("mb_sort_code").eq("user_id", me.id).maybeSingle();
          sort = String(walletPrefs?.mb_sort_code || "").trim().toUpperCase();
        }
        if (!/^[A-Z0-9][A-Z0-9-]{1,15}$/.test(sort)) return json({ error: "Enter your Monument Bank sort code." }, 400);
        const acc = await ensureMonumentAccount(admin, me, me.username || me.id);
        const { data: walletBal } = await admin
          .from("monument_accounts")
          .select("balance_diamonds, promo_diamonds, test_diamonds")
          .eq("id", acc)
          .single();
        const withdrawable = round4(Math.max(0, Number(walletBal?.balance_diamonds || 0) - Number(walletBal?.promo_diamonds || 0) - Number(walletBal?.test_diamonds || 0)));
        if (amount > withdrawable) {
          return json({ error: `You can withdraw up to ${withdrawable} diamonds. ${Number(walletBal?.test_diamonds || 0) > 0 ? "Test money and credit cannot" : "Credit cannot"} be withdrawn.` }, 400);
        }
        const escrow = await getEscrowAccount(admin);
        const reference = await newWalletReference(admin);
        const hold = await monumentTransfer(admin, {
          from: acc,
          to: escrow.id,
          amount,
          memo: `Withdrawal hold ${reference}`,
          kind: "withdraw",
        });
        const { data: reqRow, error } = await admin
          .from("wallet_requests")
          .insert({
            user_id: me.id,
            kind: "withdraw",
            amount,
            reference,
            payout_sort_code: sort,
            hold_tx_id: hold.id,
          })
          .select("*")
          .single();
        if (error) {
          await monumentTransfer(admin, { from: escrow.id, to: acc, amount, memo: `Withdrawal hold released ${reference}`, kind: "refund" });
          return json({ error: error.message }, 400);
        }
        await admin.from("wallet_settings").upsert({
          user_id: me.id,
          mb_sort_code: sort,
          updated_at: new Date().toISOString(),
        });
        await dmHeads(
          "Wallet withdrawal request",
          `${walletWho(me)}\nwants ${amount} diamonds sent to sort code ${sort}.\nThe diamonds are held until you mark it paid or reject it.\nOpen the queue: ${siteBase()}/wallet/`
        );
        await dmHeadTexts(`/transfer sort-code:${sort} amount:${amount} recurrence:One time message:CivShops Withdraw`);
        return json({ request: reqRow });
      }

      if (action === "wallet_transfer") {
        const amount = walletAmount(body.amount);
        const rawName = String(body.username || "").trim();
        if (!rawName || rawName.length > 32) return json({ error: "Enter a CivShops username." }, 400);
        const safeName = rawName.replace(/[%_\\]/g, "\\$&");
        const { data: byName } = await admin.from("profiles").select("*").ilike("username", safeName).maybeSingle();
        let target = byName as Profile | null;
        if (!target) {
          const { data: byMc } = await admin.from("profiles").select("*").ilike("mc_username", safeName).limit(2);
          if ((byMc || []).length === 1) target = byMc![0] as Profile;
        }
        if (!target) return json({ error: "No CivShops user with that name." }, 404);
        if (target.id === me.id) return json({ error: "You cannot transfer diamonds to yourself." }, 400);
        if (target.timed_out) return json({ error: "That account cannot receive diamonds right now." }, 400);
        const fromAcc = await ensureMonumentAccount(admin, me, me.username || me.id);
        const toAcc = await ensureMonumentAccount(admin, target, target.username || target.id);
        const { data: txId, error } = await admin.rpc("wallet_user_transfer", {
          p_from: fromAcc,
          p_to: toAcc,
          p_amount: amount,
          p_memo: `Transfer from ${me.username || "player"} to ${target.username || rawName}`,
        });
        if (error) return json({ error: error.message }, 400);
        await notifyUser(
          admin,
          target.id,
          "Wallet transfer received",
          `${me.username || "A player"} sent you ${amount} diamonds.`
        );
        return json({ ok: true, transaction_id: txId, username: target.username, amount });
      }

      if (action === "cancel_wallet_request") {
        const id = String(body.request_id || "");
        const { data: reqRow } = await admin.from("wallet_requests").select("*").eq("id", id).maybeSingle();
        if (!reqRow || reqRow.user_id !== me.id) return json({ error: "Request not found." }, 404);
        if (reqRow.status !== "pending") return json({ error: "That request is already finished." }, 400);
        const { data: updated } = await admin
          .from("wallet_requests")
          .update({ status: "cancelled", resolved_at: new Date().toISOString(), resolved_by: me.id })
          .eq("id", id)
          .eq("status", "pending")
          .select("id")
          .maybeSingle();
        if (!updated) return json({ error: "That request is already finished." }, 400);
        if (reqRow.kind === "withdraw") {
          const acc = await ensureMonumentAccount(admin, me, me.username || me.id);
          const escrow = await getEscrowAccount(admin);
          await monumentTransfer(admin, {
            from: escrow.id,
            to: acc,
            amount: Number(reqRow.amount),
            memo: `Withdrawal cancelled ${reqRow.reference}`,
            kind: "refund",
          });
        }
        await dmHeads(
          "Wallet request cancelled",
          `${walletWho(me)}\ncancelled a ${reqRow.kind} of ${reqRow.amount} diamonds.\nQueue: ${siteBase()}/wallet/`
        );
        return json({ ok: true });
      }

      if (action === "wallet_queue") {
        const { data, error } = await admin
          .from("wallet_requests")
          .select("id, user_id, kind, amount, reference, payout_sort_code, status, created_at")
          .eq("status", "pending")
          .order("created_at", { ascending: true })
          .limit(100);
        if (error) return json({ error: error.message }, 400);
        const ids = [...new Set((data || []).map((r) => r.user_id))];
        const names: Record<string, { username: string | null; mc_username: string | null; discord_username: string | null }> = {};
        if (ids.length) {
          const { data: people } = await admin.from("profiles").select("id, username, mc_username, discord_username").in("id", ids);
          for (const p of people || []) names[p.id] = { username: p.username, mc_username: p.mc_username, discord_username: p.discord_username };
        }
        return json({
          requests: (data || []).map((r) => ({
            ...r,
            username: names[r.user_id]?.username,
            mc_username: names[r.user_id]?.mc_username,
            discord_username: names[r.user_id]?.discord_username,
          })),
        });
      }

      if (action === "wallet_credit") {
        const id = String(body.request_id || "");
        const { data: reqRow } = await admin.from("wallet_requests").select("*").eq("id", id).maybeSingle();
        if (!reqRow || reqRow.kind !== "deposit") return json({ error: "Deposit request not found." }, 404);
        const credited = body.amount == null || body.amount === "" ? Number(reqRow.amount) : Number(body.amount);
        if (!Number.isFinite(credited) || credited <= 0) return json({ error: "Enter the amount received." }, 400);
        const { data: claimed } = await admin
          .from("wallet_requests")
          .update({
            status: "credited",
            credited_amount: round4(credited),
            staff_note: body.note ? String(body.note).slice(0, 300) : null,
            resolved_by: me.id,
            resolved_at: new Date().toISOString(),
          })
          .eq("id", id)
          .eq("status", "pending")
          .select("id")
          .maybeSingle();
        if (!claimed) return json({ error: "That request is already finished." }, 400);
        const { data: target } = await admin.from("profiles").select("*").eq("id", reqRow.user_id).single();
        if (!target) return json({ error: "User not found." }, 404);
        const acc = await ensureMonumentAccount(admin, target, target.username || target.id);
        try {
          await creditInto(admin, "WALLET_DEPOSITS", acc, round4(credited), `Deposit ${reqRow.reference}`, "deposit");
        } catch (e) {
          await admin.from("wallet_requests").update({ status: "pending", resolved_at: null, resolved_by: null, credited_amount: null }).eq("id", id);
          throw e;
        }
        await notifyUser(admin, reqRow.user_id, "Wallet deposit credited", `${round4(credited)} diamonds were added to your CivShops wallet (${reqRow.reference}).`);
        return json({ ok: true });
      }

      if (action === "wallet_mark_paid") {
        const id = String(body.request_id || "");
        const { data: reqRow } = await admin.from("wallet_requests").select("*").eq("id", id).maybeSingle();
        if (!reqRow || reqRow.kind !== "withdraw") return json({ error: "Withdrawal request not found." }, 404);
        const { data: claimed } = await admin
          .from("wallet_requests")
          .update({
            status: "paid",
            staff_note: body.note ? String(body.note).slice(0, 300) : null,
            resolved_by: me.id,
            resolved_at: new Date().toISOString(),
          })
          .eq("id", id)
          .eq("status", "pending")
          .select("id")
          .maybeSingle();
        if (!claimed) return json({ error: "That request is already finished." }, 400);
        const escrow = await getEscrowAccount(admin);
        const payouts = await systemAccount(admin, "WALLET_PAYOUTS");
        try {
          await monumentTransfer(admin, {
            from: escrow.id,
            to: payouts.id,
            amount: Number(reqRow.amount),
            memo: `Withdrawal paid ${reqRow.reference}`,
            kind: "withdraw",
          });
        } catch (e) {
          await admin.from("wallet_requests").update({ status: "pending", resolved_at: null, resolved_by: null }).eq("id", id);
          throw e;
        }
        await notifyUser(
          admin,
          reqRow.user_id,
          "Wallet withdrawal paid",
          `${reqRow.amount} diamonds were sent to sort code ${reqRow.payout_sort_code} (${reqRow.reference}).`
        );
        return json({ ok: true });
      }

      if (action === "wallet_reject") {
        const id = String(body.request_id || "");
        const note = String(body.note || "").trim().slice(0, 300);
        const { data: reqRow } = await admin.from("wallet_requests").select("*").eq("id", id).maybeSingle();
        if (!reqRow) return json({ error: "Request not found." }, 404);
        const { data: claimed } = await admin
          .from("wallet_requests")
          .update({
            status: "rejected",
            staff_note: note || null,
            resolved_by: me.id,
            resolved_at: new Date().toISOString(),
          })
          .eq("id", id)
          .eq("status", "pending")
          .select("id")
          .maybeSingle();
        if (!claimed) return json({ error: "That request is already finished." }, 400);
        if (reqRow.kind === "withdraw") {
          const { data: target } = await admin.from("profiles").select("*").eq("id", reqRow.user_id).single();
          if (target) {
            const acc = await ensureMonumentAccount(admin, target, target.username || target.id);
            const escrow = await getEscrowAccount(admin);
            await monumentTransfer(admin, {
              from: escrow.id,
              to: acc,
              amount: Number(reqRow.amount),
              memo: `Withdrawal rejected ${reqRow.reference}`,
              kind: "refund",
            });
          }
        }
        await notifyUser(
          admin,
          reqRow.user_id,
          "Wallet request rejected",
          `${reqRow.kind === "deposit" ? "Deposit" : "Withdrawal"} ${reqRow.reference} was rejected${note ? ": " + note : "."}`
        );
        return json({ ok: true });
      }

      return json({ error: `Unknown action: ${action}` }, 400);
    }

    if (action === "mb_topup") {
      if (!me.is_head) return json({ error: "Head admin only." }, 403);
      const username = String(body.username || "").trim().toLowerCase();
      const amount = Number(body.amount);
      if (!(amount > 0)) return json({ error: "Bad amount." }, 400);
      const { data: target } = await admin.from("profiles").select("*").eq("username", username).maybeSingle();
      if (!target) return json({ error: "User not found." }, 404);
      const acc = await ensureMonumentAccount(admin, target, target.username || target.id);
      await creditInto(admin, "WALLET_DEPOSITS", acc, round4(amount), `Test funds for ${username}`, "test");
      return json({ ok: true, account_id: acc });
    }

    return json({ error: `Unknown action: ${action}` }, 400);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error(action, msg);
    return json({ error: msg }, 400);
  }
});

async function refundDelivery(admin: Admin, d: Record<string, unknown>, reason: string) {
  if (!d.sender_id || !Number(d.total_charged)) return;
  const escrow = await getEscrowAccount(admin);
  const { data: sender } = await admin.from("profiles").select("*").eq("id", d.sender_id).single();
  if (!sender) return;
  const senderAcc = await ensureMonumentAccount(admin, sender, sender.username || sender.id);
  // Refund total_charged less any already disbursed — for pre-claim, full amount still in escrow
  try {
    await monumentTransfer(admin, {
      from: escrow.id,
      to: senderAcc,
      amount: Number(d.total_charged),
      memo: `Refund ${d.id}: ${reason}`,
      deliveryId: String(d.id),
    });
  } catch (e) {
    console.error("Refund failed", e);
    await warn(admin, "REFUND_SOON", `Refund failed for ${d.id}: ${e}`, {
      delivery_id: String(d.id),
      severity: "critical",
    });
  }
}

async function runTick(admin: Admin) {
  const settings = await getSettings(admin);
  const now = new Date();
  let unclaimed = 0;
  let flagged = 0;
  let refunded = 0;
  let refundSoon = 0;

  // 30m pickup SLA: CLAIMED past deadline without pickup_arrived_at → unclaim + reclaim ban
  // Skip shop-owner self-delivery (they use a single finish window, not the 30m pickup race).
  const { data: lateStart } = await admin
    .from("deliveries")
    .select("*")
    .eq("status", "CLAIMED")
    .eq("self_delivery", false)
    .is("pickup_arrived_at", null)
    .lt("sla_start_deadline", now.toISOString());
  for (const d of lateStart || []) {
    await unclaimMissedPickup(admin, d, now);
    unclaimed++;
  }

  // Finish SLA: network couriers get a strike + flag; shop-owner self-delivery refunds the buyer.
  const { data: lateFinish } = await admin
    .from("deliveries")
    .select("*")
    .in("status", ["CLAIMED", "IN_TRANSIT"])
    .lt("sla_finish_deadline", now.toISOString());
  for (const d of lateFinish || []) {
    if (d.self_delivery) {
      await refundDelivery(admin, d, "Shop owner missed delivery window");
      await admin
        .from("deliveries")
        .update({ status: "REFUNDED", updated_at: now.toISOString() })
        .eq("id", d.id);
      await notifyUser(
        admin,
        d.sender_id as string,
        "Delivery refunded",
        `Shop owner did not finish job ${d.id} in time. You were refunded.`
      );
      await notifyUser(
        admin,
        d.seller_id as string,
        "Self-delivery missed",
        `You missed the window for job ${d.id}. The buyer was refunded.`,
        { dm: true }
      );
      await warn(admin, "SLA_MISSED", `Self-delivery finish missed on job ${d.id}`, {
        courier_id: d.courier_id,
        delivery_id: d.id,
        severity: "critical",
      });
      refunded++;
      continue;
    }
    if (d.courier_id) {
      const { data: c } = await admin.from("profiles").select("courier_strikes").eq("id", d.courier_id).single();
      await admin
        .from("profiles")
        .update({ courier_strikes: (c?.courier_strikes || 0) + 1 })
        .eq("id", d.courier_id);
    }
    await warn(admin, "SLA_MISSED", `3h finish missed on job ${d.id}`, {
      courier_id: d.courier_id,
      delivery_id: d.id,
      severity: "critical",
    });
    flagged++;
  }

  // 7d refund
  const { data: expired } = await admin
    .from("deliveries")
    .select("*")
    .in("status", ["PENDING_DROP", "OPEN_FOR_CLAIM", "CLAIMED", "IN_TRANSIT"])
    .lt("expires_at", now.toISOString());
  for (const d of expired || []) {
    await refundDelivery(admin, d, "7-day auto refund");
    await admin
      .from("deliveries")
      .update({ status: "REFUNDED", updated_at: now.toISOString() })
      .eq("id", d.id);
    await notifyUser(admin, d.sender_id, "Delivery refunded", `Job ${d.id} expired and was refunded.`);
    refunded++;
  }

  // Refund soon (within 24h)
  const soon = new Date(now.getTime() + 24 * 3600_000);
  const { data: soonRows } = await admin
    .from("deliveries")
    .select("id, expires_at, courier_id")
    .in("status", ["PENDING_DROP", "OPEN_FOR_CLAIM", "CLAIMED", "IN_TRANSIT"])
    .lt("expires_at", soon.toISOString())
    .gt("expires_at", now.toISOString());
  for (const d of soonRows || []) {
    await warn(admin, "REFUND_SOON", `Delivery ${d.id} refunds at ${d.expires_at}`, {
      delivery_id: d.id,
      courier_id: d.courier_id,
      severity: "info",
    });
    refundSoon++;
  }

  // Stale heartbeat while on job
  const staleBefore = new Date(now.getTime() - 5 * 60_000).toISOString();
  const { data: activeJobs } = await admin
    .from("deliveries")
    .select("id, courier_id, profiles:courier_id(last_mod_heartbeat_at)")
    .in("status", ["CLAIMED", "IN_TRANSIT"]);
  for (const d of activeJobs || []) {
    const hb = (d as { profiles?: { last_mod_heartbeat_at?: string } }).profiles?.last_mod_heartbeat_at;
    if (d.courier_id && (!hb || hb < staleBefore)) {
      await warn(admin, "UNMODDED_ONLINE", `Courier heartbeat stale on job ${d.id}`, {
        courier_id: d.courier_id,
        delivery_id: d.id,
      });
      const { data: open } = await admin
        .from("courier_unmodded_sessions")
        .select("id")
        .eq("courier_id", d.courier_id)
        .is("end_time", null)
        .maybeSingle();
      if (!open) {
        await admin.from("courier_unmodded_sessions").insert({
          courier_id: d.courier_id,
          delivery_id: d.id,
        });
      }
    }
  }

  return { unclaimed, flagged, refunded, refund_soon: refundSoon, settings_refund_days: settings.refund_days };
}

async function seedBeta(admin: Admin, head: Profile) {
  const password = "CivShopsTest1!";
  const users = [
    { username: "sender1", mc: "SenderOne", courier: false },
    { username: "receiver1", mc: "ReceiverOne", courier: false },
    { username: "courier1", mc: "CourierOne", courier: true },
    { username: "courier2", mc: "CourierTwo", courier: true },
  ];
  const created: string[] = [];
  const escrow = await getEscrowAccount(admin);
  // Fund escrow a bit for fee retention testing
  await admin
    .from("monument_accounts")
    .update({ balance_diamonds: 1000 })
    .eq("id", escrow.id);

  for (const u of users) {
    const email = `${u.username}@civmc.local`;
    const { data: listed } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    let userId = listed?.users?.find((x) => x.email === email)?.id;
    if (!userId) {
      const { data: createdUser, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      if (error) throw new Error(`${u.username}: ${error.message}`);
      userId = createdUser.user.id;
      await admin.from("profiles").upsert({
        id: userId,
        username: u.username,
        mc_username: u.mc,
        verified_at: new Date().toISOString(),
        must_change_password: false,
        deliveries_beta: true,
        is_courier: u.courier,
      });
    } else {
      await admin
        .from("profiles")
        .update({
          deliveries_beta: true,
          is_courier: u.courier,
          verified_at: new Date().toISOString(),
          must_change_password: false,
        })
        .eq("id", userId);
      await admin.auth.admin.updateUserById(userId, { password });
    }
    const { data: prof } = await admin.from("profiles").select("*").eq("id", userId).single();
    if (prof) {
      const acc = await ensureMonumentAccount(admin, prof, u.username);
      await admin.from("monument_accounts").update({ balance_diamonds: 5000 }).eq("id", acc);
    }
    created.push(u.username);
  }

  // Enable head for deliveries
  await admin.from("profiles").update({ deliveries_beta: true }).eq("id", head.id);
  const headAcc = await ensureMonumentAccount(admin, head, head.username || "head");
  await admin.from("monument_accounts").update({ balance_diamonds: 10000 }).eq("id", headAcc);

  const settings = await getSettings(admin);
  const seedBoxes = [
    {
      kind: "PICKUP",
      code: "PFAPO1",
      name: "PFA Hub Pickup 1",
      city: "Brunsvik",
      x: 0,
      y: 64,
      z: 0,
      namelayer_group: settings.shared_pickup_namelayer,
    },
    {
      kind: "PICKUP",
      code: "PFAPO2",
      name: "PFA Hub Pickup 2",
      city: "Mount Augusta",
      x: 1000,
      y: 70,
      z: -500,
      namelayer_group: settings.shared_pickup_namelayer,
    },
    {
      kind: "DROPOFF",
      code: "BV-R1",
      name: "Receiver1 Brunsvik Mailbox",
      city: "Brunsvik",
      x: 120,
      y: 64,
      z: -40,
      namelayer_group: "ReceiverOne",
      owner_username: "receiver1",
    },
  ];

  for (const b of seedBoxes) {
    let owner_profile_id: string | null = null;
    if ("owner_username" in b && b.owner_username) {
      const { data: op } = await admin
        .from("profiles")
        .select("id")
        .eq("username", b.owner_username)
        .maybeSingle();
      owner_profile_id = op?.id || null;
    }
    const { code, name, city, x, y, z, kind, namelayer_group } = b;
    await admin.from("po_boxes").upsert(
      {
        kind,
        code,
        name,
        city,
        x,
        y,
        z,
        namelayer_group,
        owner_profile_id,
        is_active: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "code" }
    );
  }

  return {
    ok: true,
    users: created,
    password,
    note: "Beta accounts created/updated with mock Monument balances. Change passwords after testing.",
  };
}
