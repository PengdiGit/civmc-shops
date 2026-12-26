// Private CivShops API. Callers need a key created by the head admin.
// Deploy: supabase functions deploy civshops-api
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { grantedPermissions } from "../_shared/permissions.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-civshops-key, idempotency-key",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

type Admin = SupabaseClient;
type ApiKey = {
  id: string;
  name: string;
  scopes: string[];
};

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function walletAmount(raw: unknown) {
  const n = Number(raw);
  const cents = Math.round(n * 100);
  if (!Number.isFinite(n) || n < 0.01 || n > 100000 || Math.abs(n * 100 - cents) > 1e-6) {
    throw new Error("Enter a diamond amount from 0.01 to 100000, with up to 2 decimal places.");
  }
  return cents / 100;
}

function memoText(raw: unknown, fallback: string) {
  const text = String(raw ?? "").trim().slice(0, 180);
  return text || fallback;
}

async function sha256Hex(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function newApiKey() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const body = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  return `cs_${body}`;
}

function routeParts(req: Request) {
  const path = new URL(req.url).pathname;
  const marker = "/civshops-api";
  const at = path.indexOf(marker);
  const rest = at >= 0 ? path.slice(at + marker.length) : path;
  return rest.split("/").filter(Boolean).map((part) => decodeURIComponent(part));
}

const API_SCOPES = [
  "market",
  "shops",
  "listings",
  "accounts",
  "deliveries",
  "wallet_read",
  "wallet_deposit",
  "wallet_withdraw",
  "wallet_transfer",
  "wallet_requests",
  "wallet_request_actions",
] as const;

const READ_SCOPES = new Set(["market", "shops", "listings", "accounts", "deliveries"]);

function hasScope(key: ApiKey, scope: string) {
  const scopes = key.scopes || [];
  if (scopes.includes(scope)) return true;
  if (scopes.includes("read") && READ_SCOPES.has(scope)) return true;
  if (scopes.includes("wallet") && scope.startsWith("wallet_")) return true;
  return false;
}

function neededScope(method: string, parts: string[]) {
  if (parts[0] === "market") return "market";
  if (parts[0] === "shops") return "shops";
  if (parts[0] === "listings") return "listings";
  if (parts[0] === "accounts") return "accounts";
  if (parts[0] === "deliveries") return "deliveries";
  if (parts[0] === "wallet-requests") return method === "GET" ? "wallet_requests" : "wallet_request_actions";
  if (parts[0] === "wallets" && parts[1] === "transfer") return "wallet_transfer";
  if (parts[0] === "wallets" && parts[2] === "deposit") return "wallet_deposit";
  if (parts[0] === "wallets" && parts[2] === "withdraw") return "wallet_withdraw";
  if (parts[0] === "wallets") return "wallet_read";
  return "";
}

async function readBody(req: Request) {
  if (req.method === "GET" || req.method === "HEAD") return {};
  const text = await req.text();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Send a JSON body.");
  }
}

async function headFromRequest(admin: Admin, req: Request) {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  const { data: caller } = await admin.auth.getUser(token);
  if (!caller?.user) return null;
  const { data: profile } = await admin
    .from("profiles")
    .select("id, username, is_head, timed_out")
    .eq("id", caller.user.id)
    .maybeSingle();
  if (!profile || profile.timed_out) return null;
  if (!profile.is_head && !(await grantedPermissions(admin, profile.id)).includes("admin_api")) return null;
  return profile;
}

async function keyFromRequest(admin: Admin, req: Request) {
  const raw = (req.headers.get("x-civshops-key") || "").trim();
  if (!raw) return null;
  const hash = await sha256Hex(raw);
  const { data } = await admin
    .from("api_keys")
    .select("id, name, scopes, revoked_at, created_by")
    .eq("key_hash", hash)
    .maybeSingle();
  if (!data || data.revoked_at) return null;
  if (data.created_by) {
    const { data: creator, error: creatorError } = await admin
      .from("profiles")
      .select("is_head, timed_out")
      .eq("id", data.created_by)
      .maybeSingle();
    if (creatorError) return null;
    if (!creator?.is_head) {
      if (!creator || creator.timed_out) return null;
      if (!(await grantedPermissions(admin, data.created_by)).includes("admin_api")) return null;
    }
  }
  await admin.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
  return { id: data.id, name: data.name, scopes: data.scopes || [] } as ApiKey;
}

async function audit(admin: Admin, keyId: string | null, action: string, detail: Record<string, unknown>) {
  await admin.from("api_audit").insert({ key_id: keyId, action, detail });
}

async function findProfile(admin: Admin, username: string) {
  const name = username.trim().toLowerCase();
  if (!name) return null;
  const { data } = await admin
    .from("profiles")
    .select("id, username, mc_username, discord_username, is_courier, is_business, is_nation, timed_out, monument_account_id")
    .ilike("username", name)
    .maybeSingle();
  return data;
}

async function ensureAccount(admin: Admin, profile: { id: string; username: string | null; monument_account_id: string | null }) {
  if (profile.monument_account_id) return profile.monument_account_id;
  const { data, error } = await admin
    .from("monument_accounts")
    .insert({
      external_ref: `user:${profile.id}`,
      label: profile.username || profile.id,
      balance_diamonds: 0,
      owner_profile_id: profile.id,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  await admin.from("profiles").update({ monument_account_id: data.id }).eq("id", profile.id);
  return data.id as string;
}

async function walletView(admin: Admin, username: string) {
  const profile = await findProfile(admin, username);
  if (!profile) return null;
  const accountId = await ensureAccount(admin, profile);
  const { data: account, error } = await admin
    .from("monument_accounts")
    .select("balance_diamonds, promo_diamonds, test_diamonds")
    .eq("id", accountId)
    .single();
  if (error || !account) throw new Error("Wallet account not found.");
  const balance = Number(account.balance_diamonds) || 0;
  const credit = Number(account.promo_diamonds) || 0;
  return {
    username: profile.username,
    balance: round2(balance),
    credit: round2(credit),
    test_money: round2(Number(account.test_diamonds) || 0),
    withdrawable: round2(Math.max(0, balance - credit - (Number(account.test_diamonds) || 0))),
  };
}

async function systemAccount(admin: Admin, ref: string) {
  const { data, error } = await admin.from("monument_accounts").select("id").eq("external_ref", ref).single();
  if (error || !data) throw new Error(`Wallet account ${ref} missing.`);
  return data.id as string;
}

async function withIdempotency(
  admin: Admin,
  key: ApiKey,
  req: Request,
  run: () => Promise<Record<string, unknown>>,
) {
  const idem = (req.headers.get("idempotency-key") || "").trim();
  if (!idem) return run();
  if (idem.length < 8 || idem.length > 120) throw new Error("Idempotency key must be 8 to 120 characters.");
  const { error: reserveErr } = await admin.from("api_idempotency").insert({
    key_id: key.id,
    idempotency_key: idem,
    response: { pending: true },
  });
  if (reserveErr) {
    const { data: existing } = await admin
      .from("api_idempotency")
      .select("response")
      .eq("key_id", key.id)
      .eq("idempotency_key", idem)
      .maybeSingle();
    const stored = existing?.response as Record<string, unknown> | undefined;
    if (stored && !stored.pending) return stored;
    throw new Error("That request is already being processed.");
  }
  try {
    const response = await run();
    await admin
      .from("api_idempotency")
      .update({ response })
      .eq("key_id", key.id)
      .eq("idempotency_key", idem);
    return response;
  } catch (e) {
    await admin.from("api_idempotency").delete().eq("key_id", key.id).eq("idempotency_key", idem);
    throw e;
  }
}

function catalog(key: ApiKey) {
  const endpoints: Array<[string, string]> = [
    ["market", "GET /market"],
    ["market", "GET /market/:item"],
    ["shops", "GET /shops"],
    ["shops", "GET /shops/:id"],
    ["listings", "GET /listings"],
    ["listings", "GET /listings/:id"],
    ["accounts", "GET /accounts"],
    ["accounts", "GET /accounts/:username"],
    ["deliveries", "GET /deliveries"],
    ["deliveries", "GET /deliveries/:id"],
    ["wallet_read", "GET /wallets"],
    ["wallet_read", "GET /wallets/:username"],
    ["wallet_read", "GET /wallets/:username/history"],
    ["wallet_deposit", "POST /wallets/:username/deposit"],
    ["wallet_withdraw", "POST /wallets/:username/withdraw"],
    ["wallet_transfer", "POST /wallets/transfer"],
    ["wallet_requests", "GET /wallet-requests"],
    ["wallet_request_actions", "POST /wallet-requests/:id/credit"],
    ["wallet_request_actions", "POST /wallet-requests/:id/paid"],
    ["wallet_request_actions", "POST /wallet-requests/:id/reject"],
  ];
  return {
    name: key.name,
    scopes: key.scopes,
    endpoints: endpoints.filter(([scope]) => hasScope(key, scope)).map(([, path]) => path),
  };
}

async function handleRead(admin: Admin, req: Request, parts: string[]) {
  const url = new URL(req.url);
  const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit")) || 50));

  if (parts[0] === "accounts" && parts.length === 1) {
    const q = (url.searchParams.get("q") || "").trim();
    let query = admin
      .from("profiles")
      .select("id, username, mc_username, discord_username, is_courier, is_business, is_nation, timed_out")
      .order("username")
      .limit(limit);
    if (q) query = query.ilike("username", `%${q.replace(/[%_]/g, "")}%`);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return { accounts: data || [] };
  }

  if (parts[0] === "accounts" && parts[1]) {
    const profile = await findProfile(admin, parts[1]);
    if (!profile) throw Object.assign(new Error("Account not found."), { status: 404 });
    return {
      account: {
        id: profile.id,
        username: profile.username,
        mc_username: profile.mc_username,
        discord_username: profile.discord_username,
        is_courier: profile.is_courier,
        is_business: profile.is_business,
        is_nation: profile.is_nation,
        timed_out: profile.timed_out,
      },
    };
  }

  if (parts[0] === "market" && parts.length === 1) {
    const includeUnknown = url.searchParams.get("include_unknown") === "1";
    const { data, error } = await admin.rpc("market_now", { include_unknown: includeUnknown });
    if (error) throw new Error(error.message);
    return { market: data || [] };
  }

  if (parts[0] === "market" && parts[1]) {
    const { data, error } = await admin
      .from("market_history")
      .select("day, item, side, median, low, high, n")
      .eq("item", parts[1])
      .order("day", { ascending: true })
      .limit(400);
    if (error) throw new Error(error.message);
    return { item: parts[1], history: data || [] };
  }

  if (parts[0] === "shops" && parts.length === 1) {
    let query = admin
      .from("shops")
      .select("id, name, city, nation, x, z, is_open, archived, delivery_opt_in, owner_id, profiles!shops_owner_id_fkey(username)")
      .order("id")
      .limit(limit);
    if (url.searchParams.get("include_archived") !== "1") query = query.eq("archived", false);
    const city = (url.searchParams.get("city") || "").trim();
    const q = (url.searchParams.get("q") || "").trim().replace(/[%_]/g, "");
    if (city) query = query.ilike("city", city);
    if (q) query = query.ilike("name", `%${q}%`);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return {
      shops: (data || []).map((shop) => ({
        id: shop.id,
        name: shop.name,
        city: shop.city,
        nation: shop.nation,
        x: shop.x,
        z: shop.z,
        is_open: shop.is_open,
        archived: shop.archived,
        delivery_opt_in: shop.delivery_opt_in,
        owner: (shop.profiles as { username?: string } | null)?.username || null,
      })),
    };
  }

  if (parts[0] === "shops" && parts[1]) {
    const id = Number(parts[1]);
    if (!Number.isFinite(id)) throw new Error("Bad shop id.");
    const { data: shop, error } = await admin
      .from("shops")
      .select("id, name, city, nation, x, z, description, is_open, archived, delivery_opt_in, owner_id, profiles!shops_owner_id_fkey(username)")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!shop) throw Object.assign(new Error("Shop not found."), { status: 404 });
    const { data: listings, error: listErr } = await admin
      .from("listings")
      .select("id, sell_item, sell_amount, sell_unit, want_item, want_amount, want_unit, stock, in_stock, enchants, x, z")
      .eq("shop_id", id)
      .order("id")
      .limit(500);
    if (listErr) throw new Error(listErr.message);
    return {
      shop: {
        id: shop.id,
        name: shop.name,
        city: shop.city,
        nation: shop.nation,
        x: shop.x,
        z: shop.z,
        description: shop.description,
        is_open: shop.is_open,
        archived: shop.archived,
        delivery_opt_in: shop.delivery_opt_in,
        owner: (shop.profiles as { username?: string } | null)?.username || null,
        listings: listings || [],
      },
    };
  }

  if (parts[0] === "listings" && parts.length === 1) {
    let query = admin
      .from("listings")
      .select("id, shop_id, sell_item, sell_amount, sell_unit, want_item, want_amount, want_unit, stock, in_stock, enchants, x, z, shops(name, city)")
      .order("id", { ascending: false })
      .limit(limit);
    const shopId = Number(url.searchParams.get("shop_id"));
    const item = (url.searchParams.get("item") || "").trim().replace(/[%_]/g, "");
    if (Number.isFinite(shopId) && shopId > 0) query = query.eq("shop_id", shopId);
    if (item) query = query.or(`sell_item.ilike.%${item}%,want_item.ilike.%${item}%`);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return {
      listings: (data || []).map((row) => ({
        id: row.id,
        shop_id: row.shop_id,
        shop: (row.shops as { name?: string; city?: string } | null)?.name || null,
        city: (row.shops as { name?: string; city?: string } | null)?.city || null,
        sell_item: row.sell_item,
        sell_amount: row.sell_amount,
        sell_unit: row.sell_unit,
        want_item: row.want_item,
        want_amount: row.want_amount,
        want_unit: row.want_unit,
        stock: row.stock,
        in_stock: row.in_stock,
        enchants: row.enchants,
        x: row.x,
        z: row.z,
      })),
    };
  }

  if (parts[0] === "listings" && parts[1]) {
    const id = Number(parts[1]);
    if (!Number.isFinite(id)) throw new Error("Bad listing id.");
    const { data, error } = await admin
      .from("listings")
      .select("id, shop_id, sell_item, sell_amount, sell_unit, want_item, want_amount, want_unit, stock, in_stock, enchants, notes, x, z, shops(name, city, nation)")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw Object.assign(new Error("Listing not found."), { status: 404 });
    return { listing: data };
  }

  if (parts[0] === "deliveries" && parts.length === 1) {
    let query = admin
      .from("deliveries")
      .select("id, type, status, item_cost, total_charged, courier_payout, pfa_fee, pfa_order_cut, self_delivery, pickup_city, dropoff_city, items_summary, created_at, delivered_at")
      .order("created_at", { ascending: false })
      .limit(limit);
    const status = (url.searchParams.get("status") || "").trim();
    if (status) query = query.eq("status", status);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return { deliveries: data || [] };
  }

  if (parts[0] === "deliveries" && parts[1]) {
    const { data, error } = await admin
      .from("deliveries")
      .select("id, type, status, item_cost, fulfilled_item_cost, total_charged, courier_payout, pfa_fee, pfa_order_cut, order_fee_on_top, self_delivery, pickup_city, dropoff_city, dropoff_x, dropoff_y, dropoff_z, items_summary, created_at, delivered_at, sender_id, seller_id, courier_id")
      .eq("id", parts[1])
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw Object.assign(new Error("Delivery not found."), { status: 404 });
    return { delivery: data };
  }

  throw Object.assign(new Error("Unknown endpoint."), { status: 404 });
}

async function handleWallet(admin: Admin, req: Request, parts: string[], body: Record<string, unknown>, key: ApiKey) {
  const url = new URL(req.url);
  const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit")) || 50));

  if (req.method === "GET" && parts[0] === "wallets" && parts.length === 1) {
    const { data, error } = await admin
      .from("monument_accounts")
      .select("balance_diamonds, promo_diamonds, test_diamonds, owner_profile_id, label, external_ref, is_system")
      .order("label")
      .limit(limit);
    if (error) throw new Error(error.message);
    const ownerIds = [...new Set((data || []).map((row) => row.owner_profile_id).filter(Boolean))];
    const names: Record<string, string> = {};
    if (ownerIds.length) {
      const { data: people } = await admin.from("profiles").select("id, username").in("id", ownerIds);
      for (const person of people || []) names[person.id] = person.username;
    }
    return {
      wallets: (data || []).map((row) => {
        const balance = Number(row.balance_diamonds) || 0;
        const credit = Number(row.promo_diamonds) || 0;
        return {
          username: row.owner_profile_id ? names[row.owner_profile_id] || null : null,
          label: row.label,
          system: !!row.is_system,
          balance: round2(balance),
          credit: round2(credit),
          test_money: round2(Number(row.test_diamonds) || 0),
          withdrawable: round2(Math.max(0, balance - credit - (Number(row.test_diamonds) || 0))),
        };
      }),
    };
  }

  if (req.method === "GET" && parts[0] === "wallets" && parts[1] && parts[2] === "history") {
    const profile = await findProfile(admin, parts[1]);
    if (!profile) throw Object.assign(new Error("Account not found."), { status: 404 });
    const accountId = await ensureAccount(admin, profile);
    const { data, error } = await admin
      .from("monument_transactions")
      .select("id, amount, memo, kind, delivery_id, created_at, from_account_id, to_account_id, test_amount")
      .or(`from_account_id.eq.${accountId},to_account_id.eq.${accountId}`)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return {
      username: profile.username,
      history: (data || []).map((tx) => ({
        id: tx.id,
        amount: Number(tx.amount),
        test_amount: Number(tx.test_amount || 0),
        direction: tx.to_account_id === accountId ? "in" : "out",
        kind: tx.kind,
        memo: tx.memo,
        delivery_id: tx.delivery_id,
        created_at: tx.created_at,
      })),
    };
  }

  if (req.method === "GET" && parts[0] === "wallets" && parts[1] && parts.length === 2) {
    const wallet = await walletView(admin, parts[1]);
    if (!wallet) throw Object.assign(new Error("Account not found."), { status: 404 });
    return { wallet };
  }

  if (req.method === "POST" && parts[0] === "wallets" && parts[1] && parts[2] === "deposit") {
    return withIdempotency(admin, key, req, async () => {
      const profile = await findProfile(admin, parts[1]);
      if (!profile) throw Object.assign(new Error("Account not found."), { status: 404 });
      const amount = walletAmount(body.amount);
      const accountId = await ensureAccount(admin, profile);
      const memo = memoText(body.memo, `API deposit for ${profile.username}`);
      const { data: txId, error } = await admin.rpc("wallet_credit_external", {
        p_from_ref: "WALLET_DEPOSITS",
        p_to: accountId,
        p_amount: amount,
        p_memo: memo,
        p_kind: "deposit",
      });
      if (error) throw new Error(error.message);
      await audit(admin, key.id, "wallet.deposit", { username: profile.username, amount, transaction_id: txId });
      return { ok: true, transaction_id: txId, wallet: await walletView(admin, profile.username || parts[1]) };
    });
  }

  if (req.method === "POST" && parts[0] === "wallets" && parts[1] && parts[2] === "withdraw") {
    return withIdempotency(admin, key, req, async () => {
      const profile = await findProfile(admin, parts[1]);
      if (!profile) throw Object.assign(new Error("Account not found."), { status: 404 });
      const amount = walletAmount(body.amount);
      const accountId = await ensureAccount(admin, profile);
      const payouts = await systemAccount(admin, "WALLET_PAYOUTS");
      const memo = memoText(body.memo, `API withdrawal for ${profile.username}`);
      const { data: txId, error } = await admin.rpc("wallet_transfer", {
        p_from: accountId,
        p_to: payouts,
        p_amount: amount,
        p_memo: memo,
        p_delivery_id: null,
        p_kind: "withdraw",
      });
      if (error) throw new Error(error.message);
      await audit(admin, key.id, "wallet.withdraw", { username: profile.username, amount, transaction_id: txId });
      return { ok: true, transaction_id: txId, wallet: await walletView(admin, profile.username || parts[1]) };
    });
  }

  if (req.method === "POST" && parts[0] === "wallets" && parts[1] === "transfer") {
    return withIdempotency(admin, key, req, async () => {
      const fromName = String(body.from || "").trim();
      const toName = String(body.to || "").trim();
      const from = await findProfile(admin, fromName);
      const to = await findProfile(admin, toName);
      if (!from || !to) throw Object.assign(new Error("Account not found."), { status: 404 });
      if (from.id === to.id) throw new Error("Choose two different accounts.");
      const amount = walletAmount(body.amount);
      const fromAcc = await ensureAccount(admin, from);
      const toAcc = await ensureAccount(admin, to);
      const memo = memoText(body.memo, `API transfer from ${from.username} to ${to.username}`);
      const { data: txId, error } = await admin.rpc("wallet_user_transfer", {
        p_from: fromAcc,
        p_to: toAcc,
        p_amount: amount,
        p_memo: memo,
      });
      if (error) throw new Error(error.message);
      await audit(admin, key.id, "wallet.transfer", { from: from.username, to: to.username, amount, transaction_id: txId });
      return {
        ok: true,
        transaction_id: txId,
        from: await walletView(admin, from.username || fromName),
        to: await walletView(admin, to.username || toName),
      };
    });
  }

  if (req.method === "GET" && parts[0] === "wallet-requests") {
    const status = (url.searchParams.get("status") || "pending").trim();
    let query = admin
      .from("wallet_requests")
      .select("id, user_id, kind, amount, credited_amount, reference, payout_sort_code, status, staff_note, created_at, resolved_at")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (status !== "all") query = query.eq("status", status);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    const ids = [...new Set((data || []).map((row) => row.user_id))];
    const names: Record<string, string> = {};
    if (ids.length) {
      const { data: people } = await admin.from("profiles").select("id, username").in("id", ids);
      for (const person of people || []) names[person.id] = person.username;
    }
    return {
      requests: (data || []).map((row) => ({ ...row, username: names[row.user_id] || null })),
    };
  }

  if (req.method === "POST" && parts[0] === "wallet-requests" && parts[1] && parts[2]) {
    return withIdempotency(admin, key, req, async () => {
      const id = parts[1];
      const note = String(body.note || "").trim().slice(0, 300);
      const { data: reqRow } = await admin.from("wallet_requests").select("*").eq("id", id).maybeSingle();
      if (!reqRow) throw Object.assign(new Error("Request not found."), { status: 404 });

      if (parts[2] === "credit") {
        if (reqRow.kind !== "deposit") throw new Error("That request is not a deposit.");
        const credited = body.amount == null || body.amount === "" ? Number(reqRow.amount) : walletAmount(body.amount);
        const { data: claimed } = await admin
          .from("wallet_requests")
          .update({
            status: "credited",
            credited_amount: credited,
            staff_note: note || null,
            resolved_at: new Date().toISOString(),
          })
          .eq("id", id)
          .eq("status", "pending")
          .select("id")
          .maybeSingle();
        if (!claimed) throw new Error("That request is already finished.");
        const { data: target } = await admin.from("profiles").select("id, username, monument_account_id").eq("id", reqRow.user_id).single();
        if (!target) throw new Error("User not found.");
        const accountId = await ensureAccount(admin, target);
        const { error } = await admin.rpc("wallet_credit_external", {
          p_from_ref: "WALLET_DEPOSITS",
          p_to: accountId,
          p_amount: credited,
          p_memo: `Deposit ${reqRow.reference}`,
          p_kind: "deposit",
        });
        if (error) {
          await admin.from("wallet_requests").update({ status: "pending", resolved_at: null, credited_amount: null }).eq("id", id);
          throw new Error(error.message);
        }
        await audit(admin, key.id, "wallet.credit_request", { request_id: id, amount: credited });
        return { ok: true };
      }

      if (parts[2] === "paid") {
        if (reqRow.kind !== "withdraw") throw new Error("That request is not a withdrawal.");
        const { data: claimed } = await admin
          .from("wallet_requests")
          .update({ status: "paid", staff_note: note || null, resolved_at: new Date().toISOString() })
          .eq("id", id)
          .eq("status", "pending")
          .select("id")
          .maybeSingle();
        if (!claimed) throw new Error("That request is already finished.");
        const escrow = await systemAccount(admin, "PFA_ESCROW");
        const payouts = await systemAccount(admin, "WALLET_PAYOUTS");
        const { error } = await admin.rpc("wallet_transfer", {
          p_from: escrow,
          p_to: payouts,
          p_amount: Number(reqRow.amount),
          p_memo: `Withdrawal paid ${reqRow.reference}`,
          p_delivery_id: null,
          p_kind: "withdraw",
        });
        if (error) {
          await admin.from("wallet_requests").update({ status: "pending", resolved_at: null }).eq("id", id);
          throw new Error(error.message);
        }
        await audit(admin, key.id, "wallet.mark_paid", { request_id: id });
        return { ok: true };
      }

      if (parts[2] === "reject") {
        const { data: claimed } = await admin
          .from("wallet_requests")
          .update({ status: "rejected", staff_note: note || null, resolved_at: new Date().toISOString() })
          .eq("id", id)
          .eq("status", "pending")
          .select("id")
          .maybeSingle();
        if (!claimed) throw new Error("That request is already finished.");
        if (reqRow.kind === "withdraw") {
          const { data: target } = await admin.from("profiles").select("id, username, monument_account_id").eq("id", reqRow.user_id).single();
          if (target) {
            const accountId = await ensureAccount(admin, target);
            const escrow = await systemAccount(admin, "PFA_ESCROW");
            const { error } = await admin.rpc("wallet_transfer", {
              p_from: escrow,
              p_to: accountId,
              p_amount: Number(reqRow.amount),
              p_memo: `Withdrawal rejected ${reqRow.reference}`,
              p_delivery_id: null,
              p_kind: "refund",
            });
            if (error) throw new Error(error.message);
          }
        }
        await audit(admin, key.id, "wallet.reject_request", { request_id: id });
        return { ok: true };
      }

      throw Object.assign(new Error("Unknown endpoint."), { status: 404 });
    });
  }

  throw Object.assign(new Error("Unknown endpoint."), { status: 404 });
}

async function handleKeys(admin: Admin, body: Record<string, unknown>, headId: string) {
  const action = String(body.action || "");
  if (action === "keys_list") {
    const { data, error } = await admin
      .from("api_keys")
      .select("id, name, key_prefix, scopes, created_at, last_used_at, revoked_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { keys: data || [] };
  }
  if (action === "keys_create") {
    const name = String(body.name || "").trim();
    if (!name || name.length > 60) throw new Error("Name the key, up to 60 characters.");
    const scopes = Array.isArray(body.scopes) ? body.scopes.map((scope) => String(scope)) : [];
    const allowed = new Set<string>(API_SCOPES);
    const clean = [...new Set(scopes.filter((scope) => allowed.has(scope)))];
    if (!clean.length) throw new Error("Choose at least one thing this key can do.");
    const secret = newApiKey();
    const { data, error } = await admin
      .from("api_keys")
      .insert({
        name,
        key_prefix: secret.slice(0, 10),
        key_hash: await sha256Hex(secret),
        scopes: clean,
        created_by: headId,
      })
      .select("id, name, key_prefix, scopes, created_at")
      .single();
    if (error) throw new Error(error.message);
    await audit(admin, data.id, "keys.create", { name, scopes: clean, by: headId });
    return { key: data, secret };
  }
  if (action === "keys_revoke") {
    const id = String(body.id || "");
    const { data, error } = await admin
      .from("api_keys")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id)
      .is("revoked_at", null)
      .select("id")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error("That key is already revoked or missing.");
    await audit(admin, id, "keys.revoke", { by: headId });
    return { ok: true };
  }
  throw new Error("Unknown action.");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  try {
    const apiKeyHeader = (req.headers.get("x-civshops-key") || "").trim();
    if (!apiKeyHeader) {
      if (req.method !== "POST") return json({ error: "API key required." }, 401);
      const head = await headFromRequest(admin, req);
      if (!head) return json({ error: "Head admin only." }, 403);
      const body = await readBody(req) as Record<string, unknown>;
      return json(await handleKeys(admin, body, head.id));
    }

    const key = await keyFromRequest(admin, req);
    if (!key) {
      await audit(admin, null, "auth.rejected", {});
      return json({ error: "API key is missing, revoked, or wrong." }, 401);
    }

    const parts = routeParts(req);
    if (req.method === "GET" && parts.length === 0) return json(catalog(key));

    const scope = neededScope(req.method, parts);
    if (!scope) return json({ error: "Unknown endpoint." }, 404);
    if (!hasScope(key, scope)) return json({ error: "This key cannot do that." }, 403);

    const walletRoute = parts[0] === "wallets" || parts[0] === "wallet-requests";
    if (walletRoute) {
      const body = await readBody(req) as Record<string, unknown>;
      return json(await handleWallet(admin, req, parts, body, key));
    }

    if (req.method !== "GET") return json({ error: "Use GET for this endpoint." }, 405);
    return json(await handleRead(admin, req, parts));
  } catch (e) {
    const status = typeof e === "object" && e && "status" in e ? Number((e as { status: number }).status) || 400 : 400;
    const message = e instanceof Error ? e.message : String(e);
    return json({ error: message }, status);
  }
});
