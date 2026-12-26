// Live Discord slash commands. The Discord app sends interactions here,
// so these handlers run on the interactions endpoint, not in the Node bot.
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { historyPoints, renderMarketChart } from "./market-chart.ts";

type Admin = SupabaseClient;

const SITE = "https://civshops.pengworld.net";
const PAGE = 5;
const APP_ID = () => Deno.env.get("DISCORD_CLIENT_ID") || "1582385994705928345";
const GUILD_ID = "1547194944253460501";
const DELIVERIES_CHANNEL = () => Deno.env.get("DISCORD_DELIVERIES_CHANNEL_ID") || "1582389315885858866";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

type EmbedField = { name: string; value: string; inline?: boolean };
type EmbedExtra = { thumbnail?: string; image?: string; footer?: string; author?: string; authorIcon?: string };
type Rendered = { embed?: Record<string, unknown>; embeds?: Record<string, unknown>[]; components: unknown[] };

const SHOP_FIELDS = "id, name, styled_name, city, nation, x, z, is_open, archived, timed_out, description, hours, find_note, transit_note, icon_item, icon_path, sale_name, sale_percent, sale_label, sale_active, delivery_opt_in, owner_id, profiles!shops_owner_id_fkey(username, mc_username, avatar_path)";
const LISTING_FIELDS = "id, shop_id, sell_item, sell_amount, sell_unit, want_item, want_amount, want_unit, stock, in_stock, enchants, notes, group_name, timed_out, sale_orig_want_amount";
const ITEM_ALIAS: Record<string, string> = {
  essence: "ender eye",
  player_essence: "ender eye",
  slime: "slime ball",
  slimeball: "slime ball",
  slime_ball: "slime ball",
  enderpearl: "ender pearl",
  ender_pearl: "ender pearl",
  sugarcane: "sugar cane",
  sugar_cane: "sugar cane",
  lapis: "lapis lazuli",
  lapis_lazuli: "lapis lazuli",
  grass: "grass block",
  grass_block: "grass block",
  empty_map: "map",
  fossil: "prismarine shard",
  fossils: "prismarine shard",
  steak: "cooked beef",
  "block of iron": "iron block",
  block_of_iron: "iron block",
  "block of raw iron": "raw iron block",
  block_of_raw_iron: "raw iron block",
  "book and quill": "writable book",
  book_and_quill: "writable book",
  "block of redstone": "redstone block",
  block_of_redstone: "redstone block",
  "block of copper": "copper block",
  block_of_copper: "copper block",
  "block of raw copper": "raw copper block",
  block_of_raw_copper: "raw copper block",
  "block of lapis lazuli": "lapis block",
  block_of_lapis_lazuli: "lapis block",
  "deepslate lapis lazuli ore": "deepslate lapis ore",
  deepslate_lapis_lazuli_ore: "deepslate lapis ore",
  "lapis lazuli ore": "lapis ore",
  lapis_lazuli_ore: "lapis ore",
  "nether quartz": "quartz",
  nether_quartz: "quartz",
  "block of quartz": "quartz block",
  block_of_quartz: "quartz block",
  "wayfinder armor trim": "wayfinder armor trim smithing template",
  wayfinder_armor_trim: "wayfinder armor trim smithing template",
};

function civEmbed(title: string, description = "", url?: string, fields: EmbedField[] = [], extra: EmbedExtra = {}) {
  const embed: Record<string, unknown> = {
    title: clip(title || "CivShops", 256),
    color: 0x3f8f6b,
  };
  if (description) embed.description = clip(description, 4096);
  if (url) embed.url = url;
  if (fields.length) {
    embed.fields = fields.slice(0, 25).map((field) => ({
      name: clip(field.name, 256),
      value: clip(field.value || "—", 1024),
      inline: !!field.inline,
    }));
  }
  if (extra.thumbnail) embed.thumbnail = { url: extra.thumbnail };
  if (extra.image) embed.image = { url: extra.image };
  if (extra.footer) embed.footer = { text: clip(extra.footer, 2048) };
  if (extra.author) embed.author = { name: clip(extra.author, 256), ...(extra.authorIcon ? { icon_url: extra.authorIcon } : {}) };
  return embed;
}

function embedList(rendered: Rendered) {
  if (rendered.embeds?.length) return rendered.embeds.slice(0, 10);
  if (rendered.embed) return [rendered.embed];
  return [civEmbed("CivShops")];
}

function message(content: string, components: unknown[] = [], embed?: Record<string, unknown>) {
  return json({ type: 4, data: { embeds: [embed || civEmbed("CivShops", content)], components, flags: 64 } });
}

function update(content: string, components: unknown[] = [], embed?: Record<string, unknown>) {
  return json({ type: 7, data: { content: null, embeds: [embed || civEmbed("CivShops", content)], components, flags: 64 } });
}

function show(rendered: Rendered, asUpdate = false) {
  const data = { content: null, embeds: embedList(rendered), components: rendered.components || [], flags: 64 };
  return json({ type: asUpdate ? 7 : 4, data });
}

function withPanel(rendered: Rendered, panel: boolean): Rendered {
  if (!panel) return rendered;
  return { ...rendered, components: withHome(rendered.components || []) };
}

function clip(text: string, max = 1900) {
  const s = String(text || "");
  return s.length <= max ? s : `${s.slice(0, max - 1)}…`;
}

function site(path: string) {
  return `${SITE}${path}`;
}

function shopSlug(shop: { id?: number; name?: string } | null) {
  if (!shop || shop.id == null) return "";
  let s = String(shop.name || "").replace(/[&§][0-9a-fk-or]/gi, "").toLowerCase().replace(/['’`]/g, "");
  s = s.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  if (!s || s === "index" || /^\d+$/.test(s)) s = `shop-${shop.id}`;
  return `${s}-${shop.id}`;
}

function shopUrl(shop: { id?: number; name?: string } | null) {
  if (!shop || shop.id == null) return site("/shops/");
  return site(`/shops/${encodeURIComponent(shopSlug(shop))}/`);
}

function listingUrl(shop: { id?: number; name?: string } | null, listingId: unknown) {
  if (!shop || shop.id == null || listingId == null) return shopUrl(shop);
  return site(`/shops/${encodeURIComponent(shopSlug(shop))}/listing/${encodeURIComponent(String(listingId))}/`);
}

function diamonds(n: unknown) {
  const v = Number(n);
  if (!Number.isFinite(v)) return "0d";
  return `${Math.round(v * 100) / 100}d`;
}

function marketRate(n: unknown) {
  const v = Number(n);
  if (!Number.isFinite(v)) return "—";
  if (v >= 100) return `${v.toFixed(0)}d`;
  if (v >= 10) return `${v.toFixed(1)}d`;
  if (v >= 1) return `${v.toFixed(2)}d`;
  if (v === 0) return "0d";
  const precise = Number(v.toPrecision(2));
  if (precise >= 0.01) return `${precise}d`;
  const digits = Math.min(8, Math.max(2, Math.ceil(-Math.log10(Math.abs(v))) + 1));
  return `${Number(v).toFixed(digits).replace(/\.?0+$/, "") || "0"}d`;
}

function tradeLine(listing: Record<string, unknown>) {
  const wantUnit = listing.want_unit ? ` ${listing.want_unit}` : "";
  const sellUnit = listing.sell_unit ? ` ${listing.sell_unit}` : "";
  return `${listing.want_amount} ${listing.want_item}${wantUnit} → ${listing.sell_amount} ${listing.sell_item}${sellUnit}`;
}

function stockText(listing: Record<string, unknown>) {
  if (listing.in_stock === false || listing.stock === 0) return "out of stock";
  if (listing.stock == null) return "in stock";
  return `${listing.stock} in stock`;
}

function plainText(value: unknown) {
  return String(value || "").replace(/[&§][0-9a-fk-or]/gi, "").replace(/\s+/g, " ").trim();
}

function itemImage(name: unknown) {
  const key = String(name || "").trim().toLowerCase();
  if (!key) return "";
  const alias = ITEM_ALIAS[key] || ITEM_ALIAS[key.replace(/ /g, "_")] || key;
  const file = encodeURIComponent(alias.replace(/ /g, "_")) + ".png";
  return `${SITE}/Minecraft_Items/${file}`;
}

type ItemEmoji = { id: string; name: string };
let itemEmojis = new Map<string, ItemEmoji>();
let itemEmojisLoaded = 0;

function itemFileKey(name: unknown) {
  const key = plainText(name).toLowerCase();
  if (!key) return "";
  const alias = ITEM_ALIAS[key] || ITEM_ALIAS[key.replace(/ /g, "_")] || key;
  return alias.replace(/ /g, "_");
}

function emojiNameFor(key: string) {
  const cleaned = key.replace(/[^a-z0-9_]/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "") || "item";
  if (cleaned.length >= 2 && cleaned.length <= 32) return cleaned;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
  const suffix = (hash >>> 0).toString(36);
  return `${cleaned.slice(0, Math.max(1, 31 - suffix.length))}_${suffix}`.slice(0, 32);
}

let cachedApplicationId = "";

async function botApplicationId() {
  if (cachedApplicationId) return cachedApplicationId;
  const res = await discordBot("/oauth2/applications/@me");
  if (!res.ok) throw new Error(`Could not read the Discord application: ${res.status}`);
  const app = await res.json();
  cachedApplicationId = String(app.id || "");
  if (!cachedApplicationId) throw new Error("Discord application id missing.");
  return cachedApplicationId;
}

async function discordBot(path: string, init: RequestInit = {}) {
  const token = Deno.env.get("DISCORD_BOT_TOKEN") || "";
  if (!token) throw new Error("DISCORD_BOT_TOKEN is not set.");
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(`https://discord.com/api/v10${path}`, {
      ...init,
      headers: { Authorization: `Bot ${token}`, ...(init.body ? { "Content-Type": "application/json" } : {}), ...(init.headers || {}) },
    });
    if (res.status !== 429) return res;
    const body = await res.json().catch(() => ({}));
    const wait = Math.ceil(Number(body.retry_after || 1) * 1000);
    await new Promise((resolve) => setTimeout(resolve, Math.min(Math.max(wait, 250), 5000)));
  }
  throw new Error("Discord emoji request stayed rate limited.");
}

export async function loadItemEmojis() {
  if (itemEmojis.size && Date.now() - itemEmojisLoaded < 10 * 60_000) return;
  try {
    const res = await discordBot(`/applications/${await botApplicationId()}/emojis`);
    if (!res.ok) return;
    const body = await res.json();
    const next = new Map<string, ItemEmoji>();
    for (const emoji of body.items || []) {
      if (emoji?.name && emoji?.id) next.set(String(emoji.name), { id: String(emoji.id), name: String(emoji.name) });
    }
    itemEmojis = next;
    itemEmojisLoaded = Date.now();
  } catch (_) {
    /* Keep the last map, or plain item names if none loaded. */
  }
}

function itemEmoji(name: unknown) {
  const key = itemFileKey(name);
  return key ? itemEmojis.get(emojiNameFor(key)) || null : null;
}

function itemMark(name: unknown) {
  const label = plainText(name) || "item";
  const emoji = itemEmoji(name);
  return emoji ? `<:${emoji.name}:${emoji.id}> ${label}` : label;
}

function markedTradeLine(listing: Record<string, unknown>) {
  const wantUnit = listing.want_unit ? ` ${listing.want_unit}` : "";
  const sellUnit = listing.sell_unit ? ` ${listing.sell_unit}` : "";
  return `${listing.want_amount} ${itemMark(listing.want_item)}${wantUnit} → ${listing.sell_amount} ${itemMark(listing.sell_item)}${sellUnit}`;
}

function selectEmoji(name: unknown) {
  const emoji = itemEmoji(name);
  return emoji ? { id: emoji.id, name: emoji.name } : undefined;
}

async function pngDataUri(key: string) {
  const res = await fetch(`${SITE}/Minecraft_Items/${encodeURIComponent(key)}.png`);
  if (!res.ok) return "";
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (!bytes.length || bytes.length > 256 * 1024) return "";
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:image/png;base64,${btoa(binary)}`;
}

export async function inspectItemEmojis() {
  const appRes = await discordBot("/oauth2/applications/@me");
  const app = appRes.ok ? await appRes.json() : {};
  const guildRes = await discordBot("/users/@me/guilds");
  const guilds = guildRes.ok ? await guildRes.json() : [];
  const emojiRes = await discordBot(`/applications/${await botApplicationId()}/emojis`);
  const emojiBody = await emojiRes.json().catch(() => ({}));
  const appEmojis = emojiRes.ok ? (emojiBody.items || []) : [];
  const guildEmojis = [];
  for (const guild of guilds) {
    const res = await discordBot(`/guilds/${guild.id}/emojis`);
    const rows = res.ok ? await res.json() : [];
    guildEmojis.push({
      id: String(guild.id),
      name: String(guild.name || ""),
      emojiCount: Array.isArray(rows) ? rows.length : 0,
      emojiNames: Array.isArray(rows) ? rows.slice(0, 40).map((emoji: { name?: string }) => String(emoji.name || "")) : [],
    });
  }
  return {
    guilds: guildEmojis,
    applicationEmojis: appEmojis.length,
    applicationStatus: emojiRes.status,
    applicationError: emojiRes.ok ? "" : emojiBody,
    configuredApplicationId: APP_ID(),
    tokenApplicationId: String(app.id || ""),
    tokenApplicationName: String(app.name || ""),
    applicationLookupStatus: appRes.status,
  };
}

export async function syncItemEmojis(admin: Admin, limit = 40) {
  await loadItemEmojis();
  const names = new Set(["diamond", "chest", "minecart", "chest minecart", "player head", "ender eye"]);
  const [{ data: listings }, { data: unknown }, { data: market }] = await Promise.all([
    admin.from("listings").select("sell_item, want_item").eq("timed_out", false).limit(1000),
    admin.from("unknown_listings").select("sell_item, want_item").limit(5000),
    admin.rpc("market_now", { include_unknown: true }),
  ]);
  for (const row of [...(listings || []), ...(unknown || [])]) {
    if (row.sell_item) names.add(String(row.sell_item));
    if (row.want_item) names.add(String(row.want_item));
  }
  for (const row of market || []) if (row.item) names.add(String(row.item));
  const missing = [...names].map(itemFileKey).filter((key, index, all) => key && all.indexOf(key) === index && !itemEmojis.has(emojiNameFor(key)));
  const uploaded: string[] = [];
  const skipped: string[] = [];
  for (const key of missing.slice(0, Math.max(1, limit))) {
    const image = await pngDataUri(key);
    if (!image) {
      skipped.push(key);
      continue;
    }
    const res = await discordBot(`/applications/${await botApplicationId()}/emojis`, {
      method: "POST",
      body: JSON.stringify({ name: emojiNameFor(key), image }),
    });
    if (!res.ok) {
      const detail = await res.text();
      skipped.push(`${key}:${res.status}:${detail.slice(0, 180)}`);
      continue;
    }
    const emoji = await res.json();
    if (emoji?.id && emoji?.name) itemEmojis.set(String(emoji.name), { id: String(emoji.id), name: String(emoji.name) });
    uploaded.push(key);
  }
  itemEmojisLoaded = Date.now();
  const sample = itemEmojis.get("diamond_pickaxe") || null;
  return { uploaded: uploaded.length, skipped, remaining: Math.max(0, missing.length - uploaded.length - skipped.length), total: itemEmojis.size, sample };
}

function storageUrl(path: unknown) {
  const raw = String(path || "").trim().replace(/^\/+/, "");
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://isxjyehkrpyyupltbbna.supabase.co/storage/v1/object/public/uploads/${raw}`;
}

function shopIcon(shop: Record<string, unknown> | null | undefined) {
  if (shop?.icon_path) return storageUrl(shop.icon_path);
  return itemImage(shop?.icon_item || "chest");
}

function minecraftHead(profile: Record<string, unknown> | null) {
  const id = String(profile?.mc_uuid || profile?.mc_username || "").trim();
  if (!id) return "";
  return `https://mc-heads.net/avatar/${encodeURIComponent(id)}/64`;
}

function discordUser(body: Record<string, unknown>) {
  const member = body.member as { user?: Record<string, unknown> } | undefined;
  return (member?.user || body.user || null) as Record<string, unknown> | null;
}

function discordAvatar(user: Record<string, unknown> | null) {
  const id = String(user?.id || "");
  if (!id) return "";
  if (user?.avatar) {
    const ext = String(user.avatar).startsWith("a_") ? "gif" : "png";
    return `https://cdn.discordapp.com/avatars/${id}/${user.avatar}.${ext}?size=128`;
  }
  const index = Number((BigInt(id) >> 22n) % 6n);
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}

function profilePicture(profile: Record<string, unknown> | null, body: Record<string, unknown>) {
  return storageUrl(profile?.avatar_path) || discordAvatar(discordUser(body)) || minecraftHead(profile) || itemImage("player head");
}

function shopOwner(shop: Record<string, unknown> | null | undefined) {
  const owner = shop?.profiles as Record<string, unknown> | Record<string, unknown>[] | null | undefined;
  if (Array.isArray(owner)) return owner[0] || null;
  return owner || null;
}

function asRecord(value: unknown) {
  if (Array.isArray(value)) return (value[0] || {}) as Record<string, unknown>;
  return ((value || {}) as Record<string, unknown>);
}

function listingShop(listing: Record<string, unknown>, shop?: Record<string, unknown>) {
  const nested = asRecord(listing.shops);
  return nested.id != null || nested.name ? nested : (shop || {});
}

function withShop(row: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!row) return row;
  return { ...row, shops: asRecord(row.shops) };
}

function statusLabel(status: unknown) {
  const map: Record<string, string> = {
    PENDING_DROP: "Waiting for drop-off",
    OPEN_FOR_CLAIM: "Waiting for a courier",
    CLAIMED: "Waiting for pickup",
    IN_TRANSIT: "On the way",
    DELIVERED: "Delivered",
    COMPLETED: "Delivered",
    REFUNDED: "Refunded",
    CANCELLED: "Cancelled",
  };
  return map[String(status || "")] || String(status || "Unknown");
}

function walletAmountOk(n: number, min = 1) {
  if (!Number.isFinite(n) || n < min || n > 100000) return false;
  return Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;
}

function like(raw: string) {
  return `%${String(raw || "").replace(/[%_\\]/g, "\\$&")}%`;
}

function option(body: Record<string, unknown>, name: string) {
  const options = Array.isArray((body.data as { options?: unknown })?.options)
    ? (body.data as { options: Array<{ name?: string; value?: unknown }> }).options
    : [];
  const found = options.find((row) => row.name === name);
  return found?.value;
}

function focusedOption(body: Record<string, unknown>) {
  const options = Array.isArray((body.data as { options?: unknown })?.options)
    ? (body.data as { options: Array<{ name?: string; value?: unknown; focused?: boolean }> }).options
    : [];
  return options.find((row) => row.focused) || null;
}

function button(id: string, label: string, style = 2) {
  return { type: 2, style, custom_id: id, label };
}

function linkButton(label: string, url: string) {
  return { type: 2, style: 5, label, url };
}

function row(components: unknown[]) {
  return { type: 1, components };
}

function confirmRow(id: string) {
  return row([button(`ok:${id}`, "Confirm", 3), button(`no:${id}`, "Cancel", 4)]);
}

async function putSession(admin: Admin, discordId: string, payload: unknown, ttlMs = 10 * 60_000) {
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  await admin.from("discord_interaction_sessions").insert({
    id,
    discord_id: discordId,
    payload,
    expires_at: new Date(Date.now() + ttlMs).toISOString(),
  });
  return id;
}

async function readSession(admin: Admin, id: string, discordId: string) {
  const { data } = await admin.from("discord_interaction_sessions").select("*").eq("id", id).maybeSingle();
  if (!data || new Date(data.expires_at).getTime() < Date.now()) return null;
  if (String(data.discord_id) !== discordId) return { forbidden: true };
  return data;
}

async function takeConfirm(admin: Admin, id: string, discordId: string) {
  const row = await readSession(admin, id, discordId);
  if (!row) return { missing: true };
  if ((row as { forbidden?: boolean }).forbidden) return { forbidden: true };
  if (row.used) return { used: true };
  const { data } = await admin
    .from("discord_interaction_sessions")
    .update({ used: true })
    .eq("id", id)
    .eq("used", false)
    .select("payload")
    .maybeSingle();
  if (!data) return { used: true };
  return { payload: data.payload };
}

async function profileByDiscord(admin: Admin, discordId: string) {
  const { data } = await admin
    .from("profiles")
    .select("id, username, mc_username, mc_uuid, discord_id, discord_username, is_head, is_business, is_nation, is_courier, timed_out, avatar_path, bio, pronouns, place_city, place_nation, default_dropoff_city, default_dropoff_label, default_dropoff_x, default_dropoff_y, default_dropoff_z")
    .eq("discord_id", discordId)
    .maybeSingle();
  return data;
}

function linked(profile: Record<string, unknown> | null) {
  return !!(profile && profile.discord_id && profile.mc_uuid);
}

function walletGate(profile: Record<string, unknown> | null) {
  if (!profile) return `This Discord is not linked to a CivShops account. Link it on ${site("/verify/")}`;
  if (profile.timed_out) return "That CivShops account is unavailable.";
  if (linked(profile) || profile.is_head || profile.is_business || profile.is_nation) return null;
  return `Link your Discord and Minecraft accounts to use the wallet. ${site("/verify/")}`;
}

function orderGate(profile: Record<string, unknown> | null) {
  if (!profile) return `This Discord is not linked to a CivShops account. Link it on ${site("/verify/")}`;
  if (profile.timed_out) return "That CivShops account is unavailable.";
  if (!linked(profile)) return `Link your Discord and Minecraft accounts to order. ${site("/verify/")}`;
  return null;
}

async function botSecret(admin: Admin) {
  const fromEnv = (Deno.env.get("CIVSHOPS_BOT_SECRET") || "").trim();
  if (fromEnv) return fromEnv;
  const { data } = await admin.from("discord_bot_settings").select("bot_secret").eq("id", 1).maybeSingle();
  return String(data?.bot_secret || "").trim();
}

async function callDeliveries(admin: Admin, discordId: string, payload: Record<string, unknown>) {
  const secret = await botSecret(admin);
  const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/deliveries`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-civshops-bot-secret": secret,
    },
    body: JSON.stringify({ ...payload, discord_id: discordId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.error) return { ok: false, error: data?.error || `Deliveries request failed (${res.status}).`, data };
  return { ok: true, data };
}

function pageOf<T>(rows: T[], page: number) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(Math.max(0, page), pages - 1);
  return { slice: rows.slice(current * PAGE, current * PAGE + PAGE), page: current, pages };
}

function pager(sessionId: string, page: number, pages: number, extra: unknown[] = []) {
  const buttons = [];
  if (page > 0) buttons.push(button(`pg:${sessionId}:${page - 1}`, "Previous"));
  if (page < pages - 1) buttons.push(button(`pg:${sessionId}:${page + 1}`, "Next"));
  buttons.push(...extra);
  return buttons.length ? [row(buttons.slice(0, 5))] : [];
}

function renderShops(rows: Array<Record<string, unknown>>, page: number, sessionId: string, backPage = page) {
  const view = pageOf(rows, page);
  const header = civEmbed(
    "Shops",
    view.slice.length
      ? `${rows.length} shop${rows.length === 1 ? "" : "s"} · page ${view.page + 1} of ${view.pages}\nChoose a shop below to open it.`
      : "No shops matched.",
    site("/home/"),
    [],
    { thumbnail: itemImage("chest"), footer: "Only you can see this" },
  );
  const embeds = [header, ...view.slice.map((shop) => {
    const where = [shop.city, shop.nation].filter(Boolean).map(plainText).join(", ") || "No city";
    const coords = shop.x != null && shop.z != null ? ` · (${shop.x}, ${shop.z})` : "";
    const owner = shopOwner(shop);
    const bits = [
      `${where}${coords}`,
      shop.is_open ? "Open" : "Closed",
      shop.delivery_opt_in ? "Delivery" : "",
      owner?.username ? `Owner ${plainText(owner.username)}` : "",
    ].filter(Boolean);
    const description = plainText(shop.description);
    return civEmbed(
      plainText(shop.styled_name || shop.name) || "Shop",
      `${bits.join(" · ")}${description ? `\n${description}` : ""}\n[Open on the site](${shopUrl(shop)})`,
      shopUrl(shop),
      [],
      { thumbnail: shopIcon(shop) },
    );
  })];
  const components = pager(sessionId, view.page, view.pages, [linkButton("Find shops", site("/home/"))]);
  if (view.slice.length) {
    components.push(row([{
      type: 3,
      custom_id: `os:${sessionId}:${view.page}`,
      placeholder: "Open a shop",
      options: view.slice.map((shop) => ({
        label: (plainText(shop.name) || "Shop").slice(0, 100),
        description: `${plainText(shop.city) || "No city"}${shop.is_open ? "" : " · closed"}`.slice(0, 100),
        value: String(shop.id),
      })),
    }]));
  }
  void backPage;
  return { embeds, components };
}

function listingEmbed(listing: Record<string, unknown>, shop?: Record<string, unknown>) {
  const shopRow = listingShop(listing, shop);
  const extras = [
    listing.enchants ? `Enchants: ${plainText(listing.enchants)}` : "",
    listing.notes ? plainText(listing.notes) : "",
    listing.group_name ? `Group: ${plainText(listing.group_name)}` : "",
  ].filter(Boolean);
  return civEmbed(
    itemMark(listing.sell_item) || "Listing",
    `${markedTradeLine(listing)}\n${stockText(listing)} · ${plainText(shopRow.name) || "Shop"}${shopRow.city ? ` · ${plainText(shopRow.city)}` : ""}${extras.length ? `\n${extras.join("\n")}` : ""}\n[Open listing](${listingUrl(shopRow, listing.id)})`,
    listingUrl(shopRow, listing.id),
    [],
    { thumbnail: itemImage(listing.sell_item) },
  );
}

function renderListings(title: string, rows: Array<Record<string, unknown>>, page: number, sessionId: string, shop?: Record<string, unknown>, back?: { sessionId: string; page: number }) {
  const view = pageOf(rows, page);
  const owner = shopOwner(shop);
  const sale = shop?.sale_active ? plainText(shop.sale_label || shop.sale_name || "Sale") : "";
  const headerBits = shop
    ? [
      [shop.city, shop.nation].filter(Boolean).map(plainText).join(", "),
      shop.x != null && shop.z != null ? `(${shop.x}, ${shop.z})` : "",
      shop.is_open ? "Open" : "Closed",
      shop.delivery_opt_in ? "Offers delivery" : "",
      sale,
      owner?.username ? `Owner ${plainText(owner.username)}` : "",
      shop.hours ? `Hours: ${plainText(shop.hours)}` : "",
      shop.find_note ? plainText(shop.find_note) : "",
      plainText(shop.description),
      `${rows.length} listing${rows.length === 1 ? "" : "s"} · page ${view.page + 1} of ${view.pages}`,
    ].filter(Boolean)
    : [view.slice.length ? `Page ${view.page + 1} of ${view.pages}` : "No listings matched."];
  const header = civEmbed(
    shop ? (plainText(shop.styled_name || shop.name) || title.replace(/\*\*/g, "")) : title.replace(/\*\*/g, ""),
    headerBits.join("\n"),
    shop ? shopUrl(shop) : site("/home/"),
    [],
    { thumbnail: shop ? shopIcon(shop) : itemImage(view.slice[0]?.sell_item || "chest"), footer: "Choose a listing to add it to your basket" },
  );
  const embeds = [header, ...view.slice.map((listing) => listingEmbed(listing, shop))];
  const extra = [];
  if (back) extra.push(button(`bk:${back.sessionId}:${back.page}`, "Back to shops"));
  if (shop) extra.push(linkButton("Open shop", shopUrl(shop)));
  const components = pager(sessionId, view.page, view.pages, extra);
  if (view.slice.length) {
    components.push(row([{
      type: 3,
      custom_id: `ab:${sessionId}:${view.page}`,
      placeholder: "Add a listing to your basket",
      options: view.slice.map((listing) => ({
        label: `${plainText(listing.sell_item) || "listing"} · ${listing.id}`.slice(0, 100),
        description: `${tradeLine(listing)} · ${stockText(listing)}`.slice(0, 100),
        value: String(listing.id),
        ...(selectEmoji(listing.sell_item) ? { emoji: selectEmoji(listing.sell_item) } : {}),
      })),
    }]));
  }
  if (!shop && view.slice.length) {
    const shops = new Map<string, Record<string, unknown>>();
    for (const listing of view.slice) {
      const shopRow = listingShop(listing);
      if (shopRow.id != null) shops.set(String(shopRow.id), shopRow);
    }
    if (shops.size) {
      components.push(row([{
        type: 3,
        custom_id: `os:${sessionId}:${view.page}`,
        placeholder: "Open a shop from these listings",
        options: [...shops.values()].slice(0, 25).map((shopRow) => ({
          label: (plainText(shopRow.name) || "Shop").slice(0, 100),
          description: (plainText(shopRow.city) || "Shop").slice(0, 100),
          value: String(shopRow.id),
        })),
      }]));
    }
  }
  return { embeds, components };
}

function groupedMarket(rows: Array<Record<string, unknown>>) {
  const grouped = new Map<string, Record<string, unknown>>();
  for (const rate of rows) {
    const key = String(rate.item || "").trim();
    if (!key) continue;
    if (!grouped.has(key)) grouped.set(key, { item: key });
    const side = String(rate.side || "");
    if (side === "sell" || side === "buy") grouped.get(key)![side] = rate;
  }
  const shopCount = (entry: Record<string, unknown>) => {
    const sell = entry.sell as Record<string, unknown> | undefined;
    const buy = entry.buy as Record<string, unknown> | undefined;
    return Number(sell?.n || 0) + Number(buy?.n || 0);
  };
  return [...grouped.values()].sort((a, b) => shopCount(b) - shopCount(a) || String(a.item).localeCompare(String(b.item)));
}

function marketSideLine(label: string, rate: Record<string, unknown> | undefined) {
  if (!rate || rate.median == null) return `${label}  —`;
  const shops = Number(rate.n || 0);
  const range = rate.low != null && rate.high != null && Number(rate.low) !== Number(rate.high)
    ? ` · ${marketRate(rate.low)}–${marketRate(rate.high)}`
    : "";
  return `${label}  **${marketRate(rate.median)}**${range} · ${shops} shop${shops === 1 ? "" : "s"}`;
}

const ENCHANT_ROMAN: Record<string, number> = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };

type EnchantMode = { id: string; label: string; required: Array<{ name: string; level: number }>; forbidden: string[] };

function enchantMode(id: string, label: string, required: Array<{ name: string; level: number }>, forbidden: string[]): EnchantMode {
  return { id, label, required, forbidden };
}

function isEnchantableItem(name: string) {
  const n = name.toLowerCase().trim();
  if (!n || /\bbundle\b/.test(n)) return false;
  if (n === "enchanted book" || n === "book") return true;
  if (/\b(helmet|chestplate|leggings|boots|sword|pickaxe|axe|shovel|hoe)\b/.test(n)) return true;
  return /^(bow|crossbow|trident|mace|shield|elytra|fishing rod|shears|flint and steel|carrot on a stick|warped fungus on a stick|brush|turtle shell)$/.test(n);
}

function itemEnchantKind(itemName: string) {
  const n = itemName.toLowerCase().trim();
  if (!n || !isEnchantableItem(n)) return null;
  if (/\bhelmet\b/.test(n) || n === "turtle shell") return "helmet";
  if (/\bchestplate\b/.test(n)) return "chestplate";
  if (/\bleggings\b/.test(n)) return "leggings";
  if (/\bboots\b/.test(n)) return "boots";
  if (/\bsword\b/.test(n)) return "sword";
  if (/\bpickaxe\b/.test(n)) return "pickaxe";
  if (/\bshovel\b/.test(n)) return "shovel";
  if (/\bhoe\b/.test(n)) return "hoe";
  if (/\baxe\b/.test(n)) return "axe";
  if (n === "bow") return "bow";
  if (n === "crossbow") return "crossbow";
  if (n === "trident") return "trident";
  if (n === "mace") return "mace";
  if (n === "shield") return "shield";
  if (n === "elytra") return "elytra";
  if (n === "fishing rod") return "fishing_rod";
  if (n === "shears") return "shears";
  if (n === "enchanted book" || n === "book") return "book";
  return "other";
}

function marketEnchantModes(itemName: string): EnchantMode[] {
  const kind = itemEnchantKind(itemName);
  if (!kind || kind === "book") return [];
  const plain = enchantMode("plain", "Unenchanted", [], []);
  const noMend = ["mending"];
  const armorNo = ["mending", "thorns"];
  if (kind === "helmet") return [plain, enchantMode("max", "Max enchants", [{ name: "protection", level: 4 }, { name: "unbreaking", level: 3 }, { name: "respiration", level: 3 }, { name: "aqua affinity", level: 1 }], armorNo)];
  if (kind === "chestplate") return [plain, enchantMode("max", "Max enchants", [{ name: "protection", level: 4 }, { name: "unbreaking", level: 3 }], armorNo)];
  if (kind === "leggings") return [plain, enchantMode("max", "Max enchants", [{ name: "protection", level: 4 }, { name: "unbreaking", level: 3 }], [...armorNo, "swift sneak"])];
  if (kind === "boots") return [plain, enchantMode("max", "Max enchants", [{ name: "protection", level: 4 }, { name: "unbreaking", level: 3 }, { name: "feather falling", level: 4 }, { name: "depth strider", level: 3 }], [...armorNo, "frost walker", "soul speed"])];
  if (kind === "sword") {
    const swordMax = [{ name: "sharpness", level: 5 }, { name: "unbreaking", level: 3 }, { name: "looting", level: 3 }, { name: "sweeping edge", level: 3 }, { name: "fire aspect", level: 2 }];
    return [plain, enchantMode("max", "Max (no KB)", swordMax, [...noMend, "knockback"]), enchantMode("kb", "Max + Knockback", [...swordMax, { name: "knockback", level: 2 }], noMend)];
  }
  if (kind === "pickaxe") {
    const tools = [{ name: "efficiency", level: 5 }, { name: "unbreaking", level: 3 }];
    const debris = [{ name: "efficiency", level: 3 }, { name: "unbreaking", level: 3 }];
    return [
      plain,
      enchantMode("silk", "Max + Silk Touch", [...tools, { name: "silk touch", level: 1 }], [...noMend, "fortune"]),
      enchantMode("fortune", "Max + Fortune", [...tools, { name: "fortune", level: 3 }], [...noMend, "silk touch"]),
      enchantMode("debris", "Debris miner", debris, [...noMend, "fortune", "silk touch"]),
      enchantMode("debris_silk", "Debris + Silk", [...debris, { name: "silk touch", level: 1 }], [...noMend, "fortune"]),
      enchantMode("debris_fortune", "Debris + Fortune", [...debris, { name: "fortune", level: 3 }], [...noMend, "silk touch"]),
    ];
  }
  if (kind === "shovel") {
    const tools = [{ name: "efficiency", level: 5 }, { name: "unbreaking", level: 3 }];
    return [plain, enchantMode("max", "Max (no silk/fortune)", tools, [...noMend, "silk touch", "fortune"]), enchantMode("silk", "Max + Silk Touch", [...tools, { name: "silk touch", level: 1 }], [...noMend, "fortune"]), enchantMode("fortune", "Max + Fortune", [...tools, { name: "fortune", level: 3 }], [...noMend, "silk touch"])];
  }
  if (kind === "hoe") return [plain, enchantMode("fortune", "Max + Fortune", [{ name: "efficiency", level: 5 }, { name: "unbreaking", level: 3 }, { name: "fortune", level: 3 }], noMend)];
  if (kind === "axe") {
    const tools = [{ name: "efficiency", level: 5 }, { name: "unbreaking", level: 3 }];
    return [plain, enchantMode("silk", "Max + Silk Touch", [...tools, { name: "silk touch", level: 1 }], [...noMend, "fortune"]), enchantMode("fortune", "Max + Fortune", [...tools, { name: "fortune", level: 3 }], [...noMend, "silk touch"])];
  }
  if (kind === "bow") return [plain, enchantMode("max", "Max enchants", [{ name: "power", level: 5 }, { name: "unbreaking", level: 3 }, { name: "punch", level: 2 }, { name: "flame", level: 1 }, { name: "infinity", level: 1 }], noMend)];
  if (kind === "crossbow") {
    const base = [{ name: "quick charge", level: 3 }, { name: "unbreaking", level: 3 }];
    return [plain, enchantMode("multishot", "Max + Multishot", [...base, { name: "multishot", level: 1 }], [...noMend, "piercing"]), enchantMode("piercing", "Max + Piercing", [...base, { name: "piercing", level: 4 }], [...noMend, "multishot"])];
  }
  if (kind === "trident") {
    const base = [{ name: "impaling", level: 5 }, { name: "unbreaking", level: 3 }];
    return [plain, enchantMode("loyalty", "Max + Loyalty", [...base, { name: "loyalty", level: 3 }, { name: "channeling", level: 1 }], [...noMend, "riptide"]), enchantMode("riptide", "Max + Riptide", [...base, { name: "riptide", level: 3 }], [...noMend, "loyalty", "channeling"])];
  }
  if (kind === "mace") {
    const base = [{ name: "unbreaking", level: 3 }, { name: "wind burst", level: 3 }];
    return [plain, enchantMode("density", "Max + Density", [...base, { name: "density", level: 5 }], [...noMend, "breach"]), enchantMode("breach", "Max + Breach", [...base, { name: "breach", level: 4 }], [...noMend, "density"])];
  }
  if (kind === "elytra" || kind === "shield") return [plain, enchantMode("max", "Max enchants", [{ name: "unbreaking", level: 3 }], noMend)];
  if (kind === "fishing_rod") return [plain, enchantMode("max", "Max enchants", [{ name: "luck of the sea", level: 3 }, { name: "lure", level: 3 }, { name: "unbreaking", level: 3 }], noMend)];
  if (kind === "shears") return [plain, enchantMode("max", "Max enchants", [{ name: "efficiency", level: 5 }, { name: "unbreaking", level: 3 }], noMend)];
  return [plain, enchantMode("max", "Max enchants", [{ name: "unbreaking", level: 3 }], noMend)];
}

function parseEnchantEntry(token: string) {
  const t = token.trim().replace(/\s+/g, " ");
  if (!t) return null;
  const match = t.match(/^(.*?)(?:\s+(?:([ivxlcdm]+)|(\d+)))$/i);
  if (match) {
    const name = match[1].trim().toLowerCase();
    if (!name) return null;
    const level = match[3] ? parseInt(match[3], 10) || 1 : ENCHANT_ROMAN[String(match[2] || "").toLowerCase()] || 1;
    return { name, level };
  }
  return { name: t.toLowerCase(), level: 1 };
}

function listingEnchantMap(raw: unknown) {
  const map = new Map<string, number>();
  for (const token of String(raw || "").split(/\s*,\s*/)) {
    const entry = parseEnchantEntry(token);
    if (!entry) continue;
    map.set(entry.name, Math.max(map.get(entry.name) || 0, entry.level));
  }
  return map;
}

function listingMatchesMode(listing: Record<string, unknown>, mode: EnchantMode) {
  const enchants = String(listing.enchants || "").trim();
  if (mode.id === "plain") return !enchants;
  const map = listingEnchantMap(enchants);
  if (!mode.required.every((req) => (map.get(req.name) || 0) >= req.level)) return false;
  return !mode.forbidden.some((name) => map.has(name));
}

function resolveEnchantMode(item: string, raw: string) {
  const modes = marketEnchantModes(item);
  if (!modes.length) return { error: `${item} has no enchant filters.`, mode: null as EnchantMode | null, modes };
  const text = raw.trim().toLowerCase();
  if (!text || text === "plain" || text === "unenchanted" || text === "none") return { error: "", mode: modes[0], modes };
  const exact = modes.find((mode) => mode.id === text || mode.label.toLowerCase() === text);
  if (exact) return { error: "", mode: exact, modes };
  const partial = modes.filter((mode) => mode.label.toLowerCase().includes(text) || mode.id.replace(/_/g, " ").includes(text));
  if (partial.length === 1) return { error: "", mode: partial[0], modes };
  return { error: `Which enchants? ${modes.map((mode) => mode.label).join(", ")}`, mode: null, modes };
}

function unitMult(unit: unknown) {
  const key = String(unit || "").toLowerCase();
  if (key === "ci") return 64;
  if (key === "cs") return 4096;
  return 1;
}

function quantile(sorted: number[], q: number) {
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function ratesFromListings(listings: Array<Record<string, unknown>>) {
  const per = new Map<string, number[]>();
  const push = (item: string, side: string, shop: string, rate: number) => {
    if (!Number.isFinite(rate) || rate <= 0) return;
    const key = `${item}|${side}|${shop}`;
    per.set(key, [...(per.get(key) || []), rate]);
  };
  for (const listing of listings) {
    const sellItem = String(listing.sell_item || "");
    const wantItem = String(listing.want_item || "");
    if (/\bbundle\b/i.test(sellItem) || /\bbundle\b/i.test(wantItem)) continue;
    const shop = String(listing.shop_id || "");
    if (wantItem === "diamond" && sellItem !== "diamond") {
      push(sellItem, "sell", shop, (Number(listing.want_amount) * unitMult(listing.want_unit)) / (Number(listing.sell_amount) * unitMult(listing.sell_unit)));
    }
    if (sellItem === "diamond" && wantItem !== "diamond") {
      push(wantItem, "buy", shop, (Number(listing.sell_amount) * unitMult(listing.sell_unit)) / (Number(listing.want_amount) * unitMult(listing.want_unit)));
    }
  }
  const groups = new Map<string, { item: string; side: string; values: number[] }>();
  for (const [key, rates] of per) {
    const [item, side] = key.split("|");
    const groupKey = `${item}|${side}`;
    const group = groups.get(groupKey) || { item, side, values: [] };
    const sorted = rates.slice().sort((a, b) => a - b);
    const mid = quantile(sorted, 0.5);
    if (mid != null) group.values.push(mid);
    groups.set(groupKey, group);
  }
  return [...groups.values()].map((group) => {
    const values = group.values.slice().sort((a, b) => a - b);
    const q1 = quantile(values, 0.25) || 0;
    const med = quantile(values, 0.5) || 0;
    const q3 = quantile(values, 0.75) || 0;
    const spread = Math.max(1.5 * (q3 - q1), 0.3 * med);
    const kept = values.filter((value) => value >= q1 - spread && value <= q3 + spread);
    return { item: group.item, side: group.side, median: quantile(kept, 0.5), low: kept[0], high: kept[kept.length - 1], n: kept.length, outliers: values.length - kept.length };
  });
}

async function enchantedMarketRows(admin: Admin, item: string, mode: EnchantMode) {
  const exact = item.replace(/[%_,]/g, "");
  const [{ data: listings }, { data: shops }, { data: unknown }] = await Promise.all([
    admin.from("listings").select("shop_id, sell_item, sell_amount, sell_unit, want_item, want_amount, want_unit, in_stock, timed_out, enchants").eq("timed_out", false).eq("in_stock", true).or(`sell_item.ilike.${exact},want_item.ilike.${exact}`).limit(400),
    admin.from("shops").select("id, archived, timed_out, is_open, owner_id, profiles!shops_owner_id_fkey(timed_out)").eq("archived", false).eq("timed_out", false).eq("is_open", true),
    admin.from("unknown_listings").select("id, sell_item, sell_amount, sell_unit, want_item, want_amount, want_unit, in_stock, enchants").or(`sell_item.ilike.${exact},want_item.ilike.${exact}`).limit(2000),
  ]);
  const open = new Set((shops || []).filter((shop) => {
    const owner = shopOwner(shop as Record<string, unknown>);
    return !owner?.timed_out;
  }).map((shop) => String(shop.id)));
  const live = (listings || []).filter((listing) => open.has(String(listing.shop_id)) && listingMatchesMode(listing as Record<string, unknown>, mode));
  const scanned = (unknown || []).filter((listing) => listing.in_stock !== false && listingMatchesMode(listing as Record<string, unknown>, mode)).map((listing) => ({ ...listing, shop_id: `unk:${listing.id}` }));
  return ratesFromListings([...(live as Array<Record<string, unknown>>), ...scanned]);
}

function marketFocusItem(rows: Array<Record<string, unknown>>, item: string) {
  const names = [...new Set(groupedMarket(rows).map((entry) => String(entry.item || "").trim()).filter(Boolean))];
  if (names.length === 1) return names[0];
  const text = item.trim();
  if (!names.length && marketEnchantModes(text).length) return text;
  return "";
}

function renderMarket(rows: Array<Record<string, unknown>>, page: number, sessionId: string, item: string, enchant = "") {
  const list = groupedMarket(rows);
  const size = 8;
  const pages = Math.max(1, Math.ceil(list.length / size));
  const current = Math.min(Math.max(0, page), pages - 1);
  const slice = list.slice(current * size, current * size + size);
  const lines = slice.map((entry) => {
    const sell = entry.sell as Record<string, unknown> | undefined;
    const buy = entry.buy as Record<string, unknown> | undefined;
    return `**${itemMark(entry.item) || "Item"}**\n${marketSideLine("Sell", sell)}\n${marketSideLine("Buy", buy)}`;
  });
  const only = marketFocusItem(rows, item);
  const modes = only ? marketEnchantModes(only) : [];
  const mode = modes.find((entry) => entry.id === enchant) || modes[0];
  const enchantLabel = mode && mode.id !== "plain" ? mode.label : only && modes.length ? "Unenchanted" : "";
  const embed = civEmbed(
    item || only ? `Market · ${plainText(only || item)}${enchantLabel ? ` · ${enchantLabel}` : ""}` : "Market",
    slice.length
      ? `Diamonds per item · ${enchantLabel || "unenchanted"} · ${list.length} item${list.length === 1 ? "" : "s"} · page ${current + 1} of ${pages}\n\n${lines.join("\n\n")}`
      : `No market rate for ${only || item || "that item"}${enchantLabel ? ` · ${enchantLabel}` : ""}.`,
    site("/market/"),
    [],
    { thumbnail: itemImage(only || "diamond"), footer: "Sell is what shops charge. Buy is what shops pay." },
  );
  const components = pager(sessionId, current, pages, [linkButton("Market", site("/market/"))]);
  if (modes.length) {
    const buttons = modes.map((entry) => button(`me:${sessionId}:${entry.id}`, entry.label.slice(0, 80), entry.id === (mode?.id || "plain") ? 1 : 2));
    for (let i = 0; i < buttons.length; i += 5) components.push(row(buttons.slice(i, i + 5)));
  }
  if (slice.length && !only) {
    components.push(row([{
      type: 3,
      custom_id: `mi:${sessionId}`,
      placeholder: "Open an item and its enchants",
      options: slice.map((entry) => ({
        label: (plainText(entry.item) || "item").slice(0, 100),
        value: String(entry.item).slice(0, 100),
        ...(selectEmoji(entry.item) ? { emoji: selectEmoji(entry.item) } : {}),
      })),
    }]));
  }
  if (slice.length) {
    components.push(row([{
      type: 3,
      custom_id: `ms:${sessionId}:${current}`,
      placeholder: "See shops for an item",
      options: slice.map((entry) => ({
        label: (plainText(entry.item) || "item").slice(0, 100),
        description: [
          entry.sell ? `Sell ${marketRate((entry.sell as Record<string, unknown>).median)}` : "",
          entry.buy ? `Buy ${marketRate((entry.buy as Record<string, unknown>).median)}` : "",
        ].filter(Boolean).join(" · ").slice(0, 100) || "Market item",
        value: String(entry.item).slice(0, 100),
        ...(selectEmoji(entry.item) ? { emoji: selectEmoji(entry.item) } : {}),
      })),
    }]));
  }
  return { embed, components };
}

async function withMarketChart(admin: Admin, rendered: Rendered, rows: Array<Record<string, unknown>>, item: string, enchant = "") {
  const focus = marketFocusItem(rows, item);
  if (!focus || !rendered.embed) return rendered;
  const { data, error } = await admin.from("market_history").select("day, side, median, low, high").eq("item", focus).order("day");
  if (error) return rendered;
  const sell = historyPoints(data || [], "sell");
  const buy = historyPoints(data || [], "buy");
  const png = await renderMarketChart(sell, buy);
  const description = String(rendered.embed.description || "");
  if (!png) {
    rendered.embed.description = `${description}\n\nNo daily price history for this item yet.`;
    return rendered;
  }
  const path = `discord-charts/${focus.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "item"}.png`;
  const uploaded = await admin.storage.from("uploads").upload(path, new Blob([png], { type: "image/png" }), { contentType: "image/png", upsert: true });
  if (uploaded.error) return rendered;
  rendered.embed.image = { url: `${storageUrl(path)}?v=${Date.now()}` };
  const days = new Set([...sell, ...buy].map((point) => point.day)).size;
  const note = days < 2
    ? "Price history has one saved day so far."
    : "Daily shop prices. The line is the typical price, and the shading is the usual range.";
  const enchantNote = enchant && enchant !== "plain" ? " History is not split by enchant mode." : "";
  rendered.embed.description = `${description}\n\n${note}${enchantNote}`;
  return rendered;
}

async function loadMarket(admin: Admin, item: string, enchant: string) {
  const text = item.trim();
  const enchantText = enchant.trim();
  if (!enchantText || /^(plain|unenchanted|none)$/i.test(enchantText)) {
    const { data, error } = await admin.rpc("market_now", { include_unknown: true });
    if (error) throw new Error(error.message);
    const rows = (data || []).filter((row: { item?: string }) => !text || String(row.item || "").toLowerCase().includes(text.toLowerCase()));
    return { rows, item: text, enchant: "plain", error: "" };
  }
  if (!text) return { rows: [], item: text, enchant: enchantText, error: "Choose an item before filtering enchants." };
  const resolved = resolveEnchantMode(text, enchantText);
  if (!resolved.mode) return { rows: [], item: text, enchant: enchantText, error: resolved.error };
  if (resolved.mode.id === "plain") return loadMarket(admin, text, "");
  const rows = await enchantedMarketRows(admin, text, resolved.mode);
  return { rows, item: text, enchant: resolved.mode.id, error: "" };
}

function renderOrders(rows: Array<Record<string, unknown>>, page: number, sessionId: string) {
  const view = pageOf(rows, page);
  const header = civEmbed("Your orders", view.slice.length ? `Page ${view.page + 1} of ${view.pages}` : "You have no orders yet.", site("/deliveries/"), [], { thumbnail: itemImage("chest_minecart") });
  const embeds = [header, ...view.slice.map((d) => civEmbed(
    statusLabel(d.status),
    `${d.items_summary || d.type || "Order"}\n${diamonds(d.total_charged)}${d.dropoff_city ? `\nDrop-off: ${d.dropoff_city}` : ""}\n[Open order](${site(`/deliveries/?job=${encodeURIComponent(String(d.id))}`)})`,
    site(`/deliveries/?job=${encodeURIComponent(String(d.id))}`),
    [],
    { thumbnail: itemImage("minecart") },
  ))];
  const components = pager(sessionId, view.page, view.pages, [linkButton("Deliveries", site("/deliveries/"))]);
  if (view.slice.length) {
    components.push(row([{
      type: 3,
      custom_id: `od:${sessionId}`,
      placeholder: "Open an order",
      options: view.slice.map((d) => ({
        label: `${statusLabel(d.status)} · ${String(d.id).slice(0, 8)}`.slice(0, 100),
        description: String(d.items_summary || d.type || "Order").slice(0, 100),
        value: String(d.id),
      })),
    }]));
  }
  return { embeds, components };
}

async function searchShops(admin: Admin, query: string, city: string) {
  let q = admin.from("shops").select(SHOP_FIELDS).eq("archived", false).eq("timed_out", false).order("name").limit(40);
  if (query) q = q.ilike("name", like(query));
  if (city) q = q.ilike("city", like(city));
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data || [];
}

async function findShop(admin: Admin, query: string) {
  const text = String(query || "").trim();
  if (!text) return { shop: null, matches: [] as Array<Record<string, unknown>> };
  if (/^\d+$/.test(text)) {
    const { data } = await admin.from("shops").select(SHOP_FIELDS).eq("id", Number(text)).maybeSingle();
    const ok = data && !data.archived && !data.timed_out;
    return { shop: ok ? data : null, matches: ok ? [data] : [] };
  }
  const matches = await searchShops(admin, text, "");
  const exact = matches.filter((shop) => String(shop.name || "").toLowerCase() === text.toLowerCase());
  if (exact.length === 1) return { shop: exact[0], matches: exact };
  if (matches.length === 1) return { shop: matches[0], matches };
  return { shop: null, matches };
}

async function shopListings(admin: Admin, shopId: number) {
  const { data, error } = await admin.from("listings").select(LISTING_FIELDS).eq("shop_id", shopId).eq("timed_out", false).order("sort_order").order("id");
  if (error) throw new Error(error.message);
  return data || [];
}

async function getListing(admin: Admin, listingId: number) {
  const { data } = await admin.from("listings").select(`${LISTING_FIELDS}, shops(id, name, city, archived, timed_out, icon_item, icon_path)`).eq("id", listingId).maybeSingle();
  return withShop(data as Record<string, unknown> | null);
}

function orderableError(listing: Record<string, unknown> | null, quantity: number) {
  if (!listing || listing.timed_out) return "Listing not found.";
  const shop = listing.shops as Record<string, unknown> | null;
  if (!shop || shop.archived || shop.timed_out) return "That shop is not available.";
  if (String(listing.want_item || "").trim().toLowerCase() !== "diamond") return "Only listings paid in diamonds can be ordered for delivery.";
  if (String(listing.sell_item || "").trim().toLowerCase() === "diamond") return "Diamond-for-diamond listings can’t be ordered for delivery.";
  if (listing.in_stock === false || listing.stock === 0) return "This listing is out of stock.";
  if (listing.stock != null && Number.isFinite(Number(listing.stock)) && quantity > Math.floor(Number(listing.stock))) {
    const max = Math.floor(Number(listing.stock));
    return `Only ${max} pack${max === 1 ? "" : "s"} in stock — request a bulk order from the seller if you need more.`;
  }
  return null;
}

async function readBasket(admin: Admin, userId: string) {
  const { data, error } = await admin.from("discord_basket_items").select("listing_id, quantity, listings(id, sell_item, sell_amount, sell_unit, want_item, want_amount, want_unit, stock, in_stock, timed_out, enchants, notes, shops(id, name, city, archived, timed_out, icon_item, icon_path))").eq("user_id", userId).order("updated_at");
  if (error) throw new Error(error.message);
  return (data || []).map((row) => {
    const listing = withShop(asRecord(row.listings));
    return { ...row, listings: listing };
  });
}

async function renderBasket(admin: Admin, profileId: string, discordId: string, selectedId?: unknown, panel = false) {
  const rows = await readBasket(admin, profileId);
  if (!rows.length) {
    return {
      embed: civEmbed("Basket", "Your Discord basket is empty. Add a listing with /order or the Add to basket menu.", site("/basket/"), [], { thumbnail: itemImage("chest") }),
      components: [row([linkButton("Website basket", site("/basket/"))])],
    };
  }
  const selected = rows.find((item) => Number(item.listing_id) === Number(selectedId)) || rows[0];
  const sessionId = await putSession(admin, discordId, { kind: "basket", selected: selected.listing_id, panel });
  const selectedListing = asRecord(selected.listings);
  const fields = rows.slice(0, 25).map((item) => {
    const listing = asRecord(item.listings);
    const shop = listingShop(listing);
    const mark = Number(item.listing_id) === Number(selected.listing_id) ? " · selected" : "";
    return {
      name: `${item.quantity} × ${itemMark(listing.sell_item) || "listing"}${mark}`,
      value: `${markedTradeLine(listing)}\n${plainText(shop.name) || "Shop"}\n[Open listing](${listingUrl(shop, item.listing_id)})`,
    };
  });
  const select = {
    type: 3,
    custom_id: `bs:${sessionId}`,
    placeholder: "Choose a basket line",
    options: rows.slice(0, 25).map((item) => ({
      label: `${item.quantity} × ${plainText((item.listings as { sell_item?: string } | null)?.sell_item) || "listing"}`.slice(0, 100),
      value: String(item.listing_id),
      default: Number(item.listing_id) === Number(selected.listing_id),
    })),
  };
  return {
    embed: civEmbed("Basket", `${rows.length} line${rows.length === 1 ? "" : "s"}. Change the selected line, set an amount, then place the order.\n${site("/basket/")}`, site("/basket/"), fields, { thumbnail: itemImage(selectedListing.sell_item) }),
    components: [
      row([select]),
      row([
        button(`bq:${sessionId}:${selected.listing_id}:-`, "Fewer"),
        button(`bq:${sessionId}:${selected.listing_id}:+`, "More"),
        button(`bn:${sessionId}:${selected.listing_id}`, "Set amount", 1),
        button(`br:${sessionId}:${selected.listing_id}`, "Remove", 4),
        button(`bc:${sessionId}`, "Clear", 4),
      ]),
      row([button("bp:checkout", "Place order", 3)]),
    ],
  };
}

async function renderAdded(admin: Admin, profileId: string, discordId: string, listingId: number) {
  const rows = await readBasket(admin, profileId);
  const line = rows.find((item) => Number(item.listing_id) === Number(listingId));
  const listing = await getListing(admin, listingId);
  if (!line || !listing) {
    return {
      embed: civEmbed("Removed from basket", "That listing is no longer in your basket.", site("/basket/"), [], { thumbnail: itemImage(listing?.sell_item || "chest") }),
      components: [row([button("hm:basket", "Basket", 1), linkButton("Website basket", site("/basket/"))])],
    };
  }
  const shop = listingShop(listing);
  const sessionId = await putSession(admin, discordId, { kind: "added", listingId });
  return {
    embed: civEmbed(
      "Added to basket",
      `${line.quantity} × ${markedTradeLine(listing)}\n${plainText(shop.name) || "Shop"}\nSet the amount you want, or remove it.\n[Open listing](${listingUrl(shop, listingId)})`,
      listingUrl(shop, listingId),
      [
        { name: "In basket", value: String(line.quantity), inline: true },
        { name: "Stock", value: stockText(listing), inline: true },
      ],
      { thumbnail: itemImage(listing.sell_item) },
    ),
    components: [row([
      button(`aq:${sessionId}:${listingId}:-`, "Fewer"),
      button(`aq:${sessionId}:${listingId}:+`, "More"),
      button(`an:${sessionId}:${listingId}`, "Set amount", 1),
      button(`ar:${sessionId}:${listingId}`, "Remove", 4),
      button("hm:basket", "Basket", 1),
    ]), row([button("bp:checkout", "Place order", 3)])],
  };
}

async function renderAccount(admin: Admin, profile: Record<string, unknown>, body: Record<string, unknown>) {
  const { data: shops } = await admin.from("shops").select("id, name, city, is_open").eq("owner_id", profile.id).eq("archived", false).eq("timed_out", false).order("name").limit(8);
  const shopLines = (shops || []).map((shop) => `${plainText(shop.name)}${shop.city ? ` · ${plainText(shop.city)}` : ""}${shop.is_open ? "" : " · closed"}`);
  const drop = profile.default_dropoff_city
    ? `${profile.default_dropoff_city} @ ${profile.default_dropoff_x}, ${profile.default_dropoff_y}, ${profile.default_dropoff_z}`
    : "Not set";
  const roles = [
    profile.is_head ? "Head admin" : "",
    profile.is_business ? "Business" : "",
    profile.is_nation ? "Nation" : "",
    profile.is_courier ? "Courier" : "",
  ].filter(Boolean);
  const picture = profilePicture(profile, body);
  const head = minecraftHead(profile);
  return {
    embed: civEmbed(
      plainText(profile.username) || "Account",
      [plainText(profile.pronouns), plainText(profile.bio)].filter(Boolean).join("\n") || "Linked CivShops account.",
      site(`/profile/?name=${encodeURIComponent(String(profile.username || ""))}`),
      [
        { name: "Minecraft", value: String(profile.mc_username || "not linked"), inline: true },
        { name: "Discord", value: String(profile.discord_username || "linked"), inline: true },
        { name: "Wallet and orders", value: profile.mc_uuid || profile.is_head || profile.is_business || profile.is_nation ? "unlocked" : "link Minecraft", inline: true },
        { name: "Place", value: [profile.place_city, profile.place_nation].filter(Boolean).join(", ") || "Not set", inline: true },
        { name: "Drop-off", value: drop, inline: true },
        { name: "Roles", value: roles.join(", ") || "Player", inline: true },
        { name: "Shops", value: shopLines.length ? shopLines.join("\n") : "No shops" },
      ],
      { thumbnail: picture, author: profile.mc_username ? String(profile.mc_username) : undefined, authorIcon: head || undefined },
    ),
    components: [row([
      linkButton("Profile", site(`/profile/?name=${encodeURIComponent(String(profile.username || ""))}`)),
      linkButton("Settings", site("/settings/")),
      linkButton("Verify", site("/verify/")),
      button("hm:wallet", "Wallet"),
      button("hm:basket", "Basket"),
    ]), row([button("hm:orders", "Orders")])],
  };
}

async function renderWallet(admin: Admin, profile: Record<string, unknown> | null, discordId: string) {
  const gate = walletGate(profile);
  if (gate || !profile) return { error: gate || "This Discord is not linked to a CivShops account." };
  const result = await callDeliveries(admin, discordId, { action: "wallet_summary" });
  if (!result.ok) return { error: `${result.error}\n${site("/wallet/")}` };
  const data = result.data;
  const pending = (data.requests || []).filter((row: { status?: string }) => row.status === "pending").slice(0, 3);
  const history = (data.history || []).slice(0, 5);
  const components: unknown[] = [
    row([
      button("wa:deposit", "Deposit", 1),
      button("wa:withdraw", "Withdraw"),
      button("wa:transfer", "Transfer"),
    ]),
  ];
  if (pending.length) components.push(row(pending.map((row: { id: string; kind: string }) => button(`wc:${row.id}`, `Cancel ${row.kind}`.slice(0, 80), 4))));
  components.push(row([linkButton("Wallet", site("/wallet/")), button("hm:account", "Account")]));
  return {
    embed: civEmbed(`Wallet · ${profile.username}`, data.mb_sort_code ? `Monument Bank sort code: **${data.mb_sort_code}**` : "Deposit, withdraw, or transfer from the buttons below.", site("/wallet/"), [
      { name: "Diamonds", value: diamonds(data.withdrawable), inline: true },
      ...(Number(data.test_diamonds) > 0 ? [{ name: "Test money", value: diamonds(data.test_diamonds), inline: true }] : []),
      ...(Number(data.promo_diamonds) > 0 ? [{ name: "Credit", value: diamonds(data.promo_diamonds), inline: true }] : []),
      { name: "Waiting", value: pending.length ? pending.map((row: { kind: string; amount: number; reference: string }) => `${row.kind} ${diamonds(row.amount)} · ${row.reference}`).join("\n") : "No waiting requests." },
      { name: "Recent", value: history.length ? history.map((row: { direction: string; amount: number; memo?: string; kind?: string }) => `${row.direction === "in" ? "+" : "−"}${diamonds(row.amount)} · ${row.memo || row.kind || "Wallet"}`).join("\n") : "No wallet activity yet." },
    ], { thumbnail: itemImage("diamond") }),
    components,
  };
}

async function startCheckout(admin: Admin, profile: Record<string, unknown>, discordId: string) {
  const items = (await readBasket(admin, String(profile.id))).map((row) => ({ listing_id: row.listing_id, quantity: Math.max(1, Math.floor(Number(row.quantity) || 1)) }));
  if (!items.length) return message(`Your Discord basket is empty.\n${site("/basket/")}`);
  const drop = dropoffFrom(profile, {});
  if (!drop) {
    const id = await putSession(admin, discordId, { kind: "checkout-drop", items }, 5 * 60_000);
    return message(`Checkout needs a drop-off city and mailbox coords. Your saved drop-off is used when it is set.\n${site("/settings/")}`, [row([button(`cd:${id}`, "Enter drop-off", 1), linkButton("Settings", site("/settings/"))])]);
  }
  const quote = await callDeliveries(admin, discordId, { action: "quote_basket", items, ...drop });
  if (!quote.ok) return message(`${quote.error}\n${site("/basket/")}`);
  const id = await putSession(admin, discordId, { kind: "checkout", items, drop }, 2 * 60_000);
  return message(`Place this order?\n\n${quoteText(quote.data)}`, [confirmRow(id), row([linkButton("Basket", site("/basket/")), linkButton("Deliveries", site("/deliveries/"))])]);
}

function walletModal(customId: string, title: string, fields: Array<{ id: string; label: string; required?: boolean; max?: number }>) {
  return json({
    type: 9,
    data: {
      custom_id: customId,
      title,
      components: fields.map((field) => row([{ type: 4, custom_id: field.id, label: field.label, style: 1, required: field.required !== false, max_length: field.max || 32 }])),
    },
  });
}

function dropoffFrom(profile: Record<string, unknown> | null, opts: Record<string, unknown>) {
  const city = String(opts.city || profile?.default_dropoff_city || "").trim();
  const x = opts.x ?? profile?.default_dropoff_x;
  const y = opts.y ?? profile?.default_dropoff_y ?? 64;
  const z = opts.z ?? profile?.default_dropoff_z;
  const label = String(opts.label || profile?.default_dropoff_label || "Mailbox").trim() || "Mailbox";
  if (!city || ![x, y, z].every((n) => Number.isFinite(Number(n)))) return null;
  return { dropoff_city: city, dropoff_label: label, dropoff_x: Math.trunc(Number(x)), dropoff_y: Math.trunc(Number(y)), dropoff_z: Math.trunc(Number(z)) };
}

function quoteText(data: Record<string, unknown>) {
  const jobs = Array.isArray(data.jobs) ? data.jobs as Array<Record<string, unknown>> : [];
  const totals = (data.totals || {}) as Record<string, unknown>;
  const lines = jobs.map((job) => {
    const q = (job.quote || {}) as Record<string, unknown>;
    return `**${job.city}** · ${job.line_count} line${job.line_count === 1 ? "" : "s"}\n${job.items_summary || ""}\nItems ${diamonds(q.item_cost)} · Order fee ${diamonds(q.pfa_order_cut || 0)} · Delivery ${diamonds(q.delivery_fee ?? q.courier_payout)} · Subtotal ${diamonds(q.total_charged)}`;
  });
  const drop = (data.dropoff || {}) as Record<string, unknown>;
  lines.push(`**Total ${diamonds(totals.total_charged)}** · ${totals.jobs || 0} job${totals.jobs === 1 ? "" : "s"}`, `Drop-off: ${drop.dropoff_city || ""} @ ${drop.dropoff_x}, ${drop.dropoff_y}, ${drop.dropoff_z}`, site("/basket/"), site("/deliveries/"));
  return lines.join("\n\n");
}

async function applyCode(admin: Admin, username: string, code: string, rest: string) {
  const uname = username.trim().toLowerCase();
  if (!uname) return "Need a username.";
  const { data: byUser } = await admin.from("profiles").select("id, username, mc_username").eq("username", uname).maybeSingle();
  let match = byUser;
  if (!match) {
    const { data: byMc } = await admin.from("profiles").select("id, username, mc_username").ilike("mc_username", uname).limit(1).maybeSingle();
    match = byMc;
  }
  if (!match) return `No profile for \`${uname}\`.`;
  const { data: job } = await admin.from("deliveries").select("*").eq("courier_id", match.id).in("status", ["CLAIMED", "IN_TRANSIT"]).order("claimed_at", { ascending: false }).limit(1).maybeSingle();
  if (!job) return `No active job for \`${uname}\`.`;
  const now = new Date().toISOString();
  if (code === "1" || code === "2") {
    const patch: Record<string, unknown> = { updated_at: now };
    if (!job.pickup_arrived_at) {
      patch.pickup_arrived_at = now;
      patch.status = "IN_TRANSIT";
      patch.started_at = job.started_at || now;
    }
    if (code === "2") patch.dropoff_arrived_at = job.dropoff_arrived_at || now;
    await admin.from("deliveries").update(patch).eq("id", job.id);
    return code === "1"
      ? `Marked **pickup arrival** for \`${uname}\` on job \`${job.id}\`.`
      : `Marked **drop-off arrival** for \`${uname}\` on job \`${job.id}\`.`;
  }
  if (code === "3") {
    const parts = rest.trim().split(/[,\s]+/).map(Number).filter((n) => Number.isFinite(n));
    if (parts.length < 2) return "Code 3 needs coords.";
    const x = Math.trunc(parts[0]);
    const y = parts.length === 2 ? 64 : Math.trunc(parts[1]);
    const z = Math.trunc(parts.length === 2 ? parts[1] : parts[2]);
    await admin.from("deliveries").update({ last_courier_x: x, last_courier_y: y, last_courier_z: z, last_courier_at: now, updated_at: now }).eq("id", job.id);
    return `Coords for \`${uname}\`: (${x}, ${y}, ${z})`;
  }
  return "Unknown code.";
}

function homePanel() {
  return {
    embed: civEmbed("CivShops", "Choose a section. Only you can see this panel.\nOpen a shop from the shop list, then add a listing to your basket.", site("/home/"), [
      { name: "Browse", value: "Shops, listings, and live market prices", inline: true },
      { name: "You", value: "Account, wallet, basket, and orders", inline: true },
      { name: "Commands", value: "`/shops` `/shop` `/search` `/market`\n`/account` `/wallet` `/basket` `/checkout` `/myorders`" },
    ], { thumbnail: itemImage("diamond"), footer: "Replies stay private" }),
    components: [
      row([
        button("hm:shops", "Shops", 1),
        button("hm:market", "Market", 1),
        button("hm:wallet", "Wallet"),
        button("hm:basket", "Basket"),
        button("hm:orders", "Orders"),
      ]),
      row([
        button("hm:account", "Account"),
        linkButton("Website", site("/home/")),
        linkButton("Verify", site("/verify/")),
      ]),
    ],
  };
}

function withHome(components: unknown[]) {
  return [...components, row([button("hm:home", "Home", 1)])];
}

const SHOP_COMMANDS = [
  { name: "civshops", description: "Open the CivShops panel", type: 1 },
  { name: "help", description: "CivShops Discord commands and site links", type: 1 },
  { name: "shops", description: "List or search CivShops shops", type: 1, options: [
    { type: 3, name: "query", description: "Shop name", autocomplete: true },
    { type: 3, name: "city", description: "City" },
  ] },
  { name: "shop", description: "Open a shop and page through its listings", type: 1, options: [
    { type: 3, name: "shop", description: "Shop name or id", required: true, autocomplete: true },
  ] },
  { name: "search", description: "Find shops selling or buying an item", type: 1, options: [
    { type: 3, name: "item", description: "Item name", required: true, autocomplete: true },
    { type: 3, name: "mode", description: "Selling finds shops that sell the item", choices: [{ name: "Who is selling", value: "selling" }, { name: "Who is buying", value: "buying" }] },
    { type: 5, name: "in_stock", description: "Only in-stock listings (default yes)" },
  ] },
  { name: "market", description: "Market rate for an item", type: 1, options: [
    { type: 3, name: "item", description: "Item name", autocomplete: true },
    { type: 3, name: "enchants", description: "Enchant filter, such as fortune or unenchanted", autocomplete: true },
  ] },
  { name: "account", description: "Your linked CivShops account", type: 1 },
  { name: "wallet", description: "Your CivShops wallet balance, requests, and history", type: 1 },
  { name: "transfer", description: "Send diamonds to another CivShops user", type: 1, options: [
    { type: 3, name: "user", description: "CivShops username", required: true },
    { type: 10, name: "amount", description: "Diamonds", required: true },
  ] },
  { name: "deposit", description: "Request a wallet deposit", type: 1, options: [
    { type: 10, name: "amount", description: "Diamonds", required: true },
  ] },
  { name: "withdraw", description: "Request a wallet withdrawal", type: 1, options: [
    { type: 10, name: "amount", description: "Diamonds, at least 5", required: true, min_value: 5 },
    { type: 3, name: "sort_code", description: "Monument Bank sort code" },
  ] },
  { name: "order", description: "Add a listing to your Discord basket", type: 1, options: [
    { type: 3, name: "listing", description: "Listing id", required: true, autocomplete: true },
    { type: 4, name: "quantity", description: "Packs", min_value: 1 },
  ] },
  { name: "basket", description: "View and edit your Discord basket", type: 1 },
  { name: "checkout", description: "Quote the Discord basket and place the order", type: 1, options: [
    { type: 3, name: "city", description: "Drop-off city" },
    { type: 10, name: "x", description: "Mailbox X" },
    { type: 10, name: "y", description: "Mailbox Y" },
    { type: 10, name: "z", description: "Mailbox Z" },
    { type: 3, name: "label", description: "Mailbox label" },
  ] },
  { name: "myorders", description: "Your CivShops orders", type: 1, options: [
    { type: 3, name: "job", description: "Delivery id" },
  ] },
  { name: "code", description: "Simulate a courier delivery check-in (test codes)", type: 1, options: [
    { type: 3, name: "player", description: "Site username (e.g. courier1)", required: true },
    { type: 3, name: "action", description: "What to signal", required: true, choices: [
      { name: "1 — arrived at pickup", value: "1" },
      { name: "2 — arrived at drop-off", value: "2" },
      { name: "3 — set coords", value: "3" },
    ] },
    { type: 10, name: "x", description: "X (for action 3)" },
    { type: 10, name: "y", description: "Y (for action 3, optional)" },
    { type: 10, name: "z", description: "Z (for action 3)" },
  ] },
].map((command) => ({
  ...command,
  dm_permission: true,
  contexts: [0, 1, 2],
  integration_types: [0],
}));

const SHOP_NAMES = new Set(SHOP_COMMANDS.map((command) => command.name));

export async function registerShopCommands(admin: Admin) {
  const token = Deno.env.get("DISCORD_BOT_TOKEN") || "";
  if (!token) throw new Error("DISCORD_BOT_TOKEN is not set.");
  const headers = { Authorization: `Bot ${token}`, "Content-Type": "application/json" };
  const meRes = await fetch("https://discord.com/api/v10/applications/@me", { headers });
  if (!meRes.ok) throw new Error(`Could not read the Discord application: ${meRes.status}`);
  const app = await meRes.json();
  const appId = String(app.id || APP_ID());
  const botRes = await fetch("https://discord.com/api/v10/users/@me", { headers });
  const botName = botRes.ok ? String((await botRes.json()).username || "") : "";
  const globalRes = await fetch(`https://discord.com/api/v10/applications/${appId}/commands`, {
    method: "PUT",
    headers,
    body: JSON.stringify(SHOP_COMMANDS),
  });
  if (!globalRes.ok) throw new Error(`Global register failed: ${globalRes.status} ${await globalRes.text()}`);
  const guilds = new Set([GUILD_ID]);
  const channelRes = await fetch(`https://discord.com/api/v10/channels/${DELIVERIES_CHANNEL()}`, { headers });
  if (channelRes.ok) {
    const channel = await channelRes.json();
    if (channel.guild_id) guilds.add(String(channel.guild_id));
  }
  const keptByGuild: Record<string, string[]> = {};
  for (const guildId of guilds) {
    const existingRes = await fetch(`https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`, { headers });
    const existing = existingRes.ok ? await existingRes.json() : [];
    const kept = (existing || []).filter((command: { name?: string }) => command.name && !SHOP_NAMES.has(command.name)).map((command: Record<string, unknown>) => ({
      name: command.name,
      description: command.description,
      type: command.type,
      options: command.options,
      dm_permission: command.dm_permission,
      default_member_permissions: command.default_member_permissions,
    }));
    // Shop commands are global so servers and DMs each show one copy.
    // Guild copies would appear a second time next to the global commands.
    const put = await fetch(`https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`, {
      method: "PUT",
      headers,
      body: JSON.stringify(kept),
    });
    if (!put.ok) throw new Error(`Guild ${guildId} register failed: ${put.status} ${await put.text()}`);
    keptByGuild[guildId] = kept.map((command: { name?: string }) => String(command.name));
  }
  const listed = await fetch(`https://discord.com/api/v10/applications/${appId}/guilds/${GUILD_ID}/commands`, { headers });
  const names = listed.ok ? ((await listed.json()) as Array<{ name: string }>).map((command) => command.name).sort() : [];
  return { applicationId: appId, applicationName: String(app.name || ""), botName, registered: SHOP_COMMANDS.map((command) => command.name), guilds: [...guilds], keptByGuild, liveGuildCommands: names };
}

export function isShopCommand(name: string) {
  return SHOP_NAMES.has(name);
}

export async function handleShopAutocomplete(admin: Admin, body: Record<string, unknown>) {
  await loadItemEmojis();
  const focused = focusedOption(body);
  const command = String((body.data as { name?: string })?.name || "");
  const q = String(focused?.value || "");
  let choices: Array<{ name: string; value: string }> = [];
  try {
    if (focused?.name === "shop" || (command === "shops" && focused?.name === "query")) {
      const rows = await searchShops(admin, q, "");
      choices = rows.slice(0, 25).map((shop) => ({ name: `${shop.name}${shop.city ? ` · ${shop.city}` : ""}`.slice(0, 100), value: String(shop.id) }));
    } else if (focused?.name === "item") {
      let query = admin.from("listings").select("sell_item, want_item").eq("timed_out", false).limit(80);
      if (q) query = query.or(`sell_item.ilike.${like(q)},want_item.ilike.${like(q)}`);
      const { data } = await query;
      const names = new Set<string>();
      for (const row of data || []) {
        if (row.sell_item) names.add(row.sell_item);
        if (row.want_item) names.add(row.want_item);
      }
      choices = [...names].slice(0, 25).map((name) => ({ name: name.slice(0, 100), value: name.slice(0, 100) }));
    } else if (focused?.name === "enchants") {
      const item = String(option(body, "item") || "");
      const modes = marketEnchantModes(item);
      const q = String(focused.value || "").toLowerCase();
      choices = modes.filter((mode) => !q || mode.label.toLowerCase().includes(q) || mode.id.includes(q)).slice(0, 25).map((mode) => ({ name: mode.label, value: mode.id }));
    } else if (focused?.name === "listing") {
      let query = admin.from("listings").select("id, sell_item, sell_amount, want_amount, want_item, shops(name)").eq("timed_out", false).eq("in_stock", true).limit(25);
      if (/^\d+$/.test(q)) query = query.eq("id", Number(q));
      else if (q) query = query.ilike("sell_item", like(q));
      const { data } = await query;
      choices = (data || []).map((row) => ({
        name: `${row.id} · ${row.want_amount} ${row.want_item} → ${row.sell_amount} ${row.sell_item} · ${(row.shops as { name?: string } | null)?.name || "shop"}`.slice(0, 100),
        value: String(row.id),
      }));
    }
  } catch (_) {
    choices = [];
  }
  return json({ type: 8, data: { choices } });
}

export async function handleShopCommand(admin: Admin, body: Record<string, unknown>, discordId: string) {
  await loadItemEmojis();
  const name = String((body.data as { name?: string })?.name || "");
  try {
    if (name === "civshops" || name === "help") {
      return show(homePanel());
    }
    if (name === "shops") {
      const query = String(option(body, "query") || "");
      const city = String(option(body, "city") || "");
      const rows = query && /^\d+$/.test(query.trim()) && !city ? (await findShop(admin, query)).matches : await searchShops(admin, query, city);
      const sessionId = await putSession(admin, discordId, { kind: "shops", rows });
      const rendered = renderShops(rows, 0, sessionId);
      return show(rendered);
    }
    if (name === "shop") {
      const found = await findShop(admin, String(option(body, "shop") || ""));
      if (!found.shop) {
        const hint = found.matches.length ? found.matches.slice(0, 8).map((shop) => `${shop.name} (${shop.id})`).join(", ") : "No shop matched.";
        return message(`Which shop? ${hint}\n${site("/shops/")}`);
      }
      const listings = await shopListings(admin, Number(found.shop.id));
      const sessionId = await putSession(admin, discordId, { kind: "shop", rows: listings, shop: found.shop, title: found.shop.name });
      const rendered = renderListings(String(found.shop.name || "Shop"), listings, 0, sessionId, found.shop);
      return show(rendered);
    }
    if (name === "search") {
      const mode = String(option(body, "mode") || "selling");
      const inStock = option(body, "in_stock");
      let query = admin.from("listings").select(`${LISTING_FIELDS}, shops(id, name, city, archived, timed_out, icon_item, icon_path, is_open)`).eq("timed_out", false).limit(40);
      const item = String(option(body, "item") || "");
      query = mode === "buying" ? query.ilike("want_item", like(item)) : query.ilike("sell_item", like(item));
      if (inStock !== false) query = query.eq("in_stock", true);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      const rows = (data || []).map((row) => withShop(row as Record<string, unknown>)).filter((row): row is Record<string, unknown> => !!row && !!row.shops && !(row.shops as { archived?: boolean }).archived && !(row.shops as { timed_out?: boolean }).timed_out);
      const title = mode === "buying" ? "Shops buying" : "Shops selling";
      const sessionId = await putSession(admin, discordId, { kind: "listings", rows, title });
      const rendered = renderListings(title, rows, 0, sessionId);
      return show(rendered);
    }
    if (name === "market") {
      const loaded = await loadMarket(admin, String(option(body, "item") || ""), String(option(body, "enchants") || ""));
      if (loaded.error) return message(loaded.error);
      const item = marketFocusItem(loaded.rows, loaded.item) || loaded.item;
      const sessionId = await putSession(admin, discordId, { kind: "market", rows: loaded.rows, item, enchant: loaded.enchant });
      return show(await withMarketChart(admin, renderMarket(loaded.rows, 0, sessionId, item, loaded.enchant), loaded.rows, item, loaded.enchant));
    }
    if (name === "code") {
      const action = String(option(body, "action") || "");
      let rest = "";
      if (action === "3") {
        const x = option(body, "x");
        const y = option(body, "y");
        const z = option(body, "z");
        if (x == null || z == null) return message("Action 3 needs **x** and **z**.");
        rest = y == null ? `${x} ${z}` : `${x} ${y} ${z}`;
      }
      return message(await applyCode(admin, String(option(body, "player") || ""), action, rest));
    }

    const profile = await profileByDiscord(admin, discordId);
    if (name === "account") {
      if (!profile) return message(`This Discord is not linked to a CivShops account. Link it on ${site("/verify/")}`);
      if (profile.timed_out) return message("That CivShops account is unavailable.");
      return show(await renderAccount(admin, profile, body));
    }
    if (name === "wallet") {
      const rendered = await renderWallet(admin, profile, discordId);
      if ("error" in rendered) return message(String(rendered.error));
      return show(rendered);
    }
    if (name === "transfer" || name === "deposit" || name === "withdraw") {
      const gate = walletGate(profile);
      if (gate) return message(gate);
      const amount = Number(option(body, "amount"));
      const min = name === "withdraw" ? 5 : 1;
      if (!walletAmountOk(amount, min)) return message(`Enter a diamond amount from ${min} to 100000, with up to 2 decimal places.\n${site("/wallet/")}`);
      if (name === "transfer") {
        const username = String(option(body, "user") || "").trim();
        const id = await putSession(admin, discordId, { kind: "transfer", username, amount }, 2 * 60_000);
        return message(`Send **${diamonds(amount)}** to **${username}**?\nCredit cannot be transferred.\n${site("/wallet/")}`, [confirmRow(id), row([linkButton("Wallet", site("/wallet/"))])]);
      }
      if (name === "deposit") {
        const id = await putSession(admin, discordId, { kind: "deposit", amount }, 2 * 60_000);
        return message(`Request a deposit of **${diamonds(amount)}**?\nAfter you confirm, send that many diamonds in Monument Bank to **HS-1885**.\n${site("/wallet/")}`, [confirmRow(id), row([linkButton("Wallet", site("/wallet/"))])]);
      }
      let sort = String(option(body, "sort_code") || "").trim().toUpperCase();
      if (!sort) {
        const summary = await callDeliveries(admin, discordId, { action: "wallet_summary" });
        sort = String(summary.data?.mb_sort_code || "").trim().toUpperCase();
      }
      if (!/^[A-Z0-9][A-Z0-9-]{1,15}$/.test(sort)) {
        const id = await putSession(admin, discordId, { kind: "withdraw-sort", amount }, 2 * 60_000);
        return message(`Withdrawal of **${diamonds(amount)}** needs your Monument Bank sort code.\n${site("/settings/")}`, [row([button(`ws:${id}`, "Enter sort code", 1), linkButton("Settings", site("/settings/"))])]);
      }
      const id = await putSession(admin, discordId, { kind: "withdraw", amount, sort }, 2 * 60_000);
      return message(`Withdraw **${diamonds(amount)}** to sort code **${sort}**?\nThe diamonds are held until a head admin marks it paid.\n${site("/wallet/")}`, [confirmRow(id), row([linkButton("Wallet", site("/wallet/"))])]);
    }

    const gate = orderGate(profile);
    if (gate) return message(gate);
    if (name === "order") {
      const listingId = Number(option(body, "listing"));
      const quantity = Math.max(1, Math.floor(Number(option(body, "quantity") || 1)));
      const listing = await getListing(admin, listingId);
      const err = orderableError(listing, quantity);
      if (err) return message(`${err}\n${listing ? listingUrl(listing.shops as { id?: number; name?: string }, listing.id) : site("/home/")}`);
      const current = await readBasket(admin, profile!.id);
      const existing = current.find((row) => Number(row.listing_id) === listingId);
      if (!existing && current.length >= 40) return message("Basket is too large (max 40 lines).");
      const nextQty = (existing ? Number(existing.quantity) : 0) + quantity;
      const again = orderableError(listing, nextQty);
      if (again) return message(again);
      const { error } = await admin.from("discord_basket_items").upsert({ user_id: profile!.id, listing_id: listingId, quantity: nextQty, updated_at: new Date().toISOString() });
      if (error) return message(error.message);
      return show(await renderAdded(admin, profile!.id, discordId, listingId));
    }
    if (name === "basket") {
      const rendered = await renderBasket(admin, profile!.id, discordId);
      return show(rendered);
    }
    if (name === "checkout") {
      const items = (await readBasket(admin, profile!.id)).map((row) => ({ listing_id: row.listing_id, quantity: Math.max(1, Math.floor(Number(row.quantity) || 1)) }));
      if (!items.length) return message(`Your Discord basket is empty.\n${site("/basket/")}`);
      const drop = dropoffFrom(profile, { city: option(body, "city"), x: option(body, "x"), y: option(body, "y"), z: option(body, "z"), label: option(body, "label") });
      if (!drop) {
        const id = await putSession(admin, discordId, { kind: "checkout-drop", items }, 5 * 60_000);
        return message(`Checkout needs a drop-off city and mailbox coords. Your saved drop-off is used when it is set.\n${site("/settings/")}`, [row([button(`cd:${id}`, "Enter drop-off", 1), linkButton("Settings", site("/settings/"))])]);
      }
      const quote = await callDeliveries(admin, discordId, { action: "quote_basket", items, ...drop });
      if (!quote.ok) return message(`${quote.error}\n${site("/basket/")}`);
      const id = await putSession(admin, discordId, { kind: "checkout", items, drop }, 2 * 60_000);
      return message(`Place this order?\n\n${quoteText(quote.data)}`, [confirmRow(id), row([linkButton("Basket", site("/basket/")), linkButton("Deliveries", site("/deliveries/"))])]);
    }
    if (name === "myorders") {
      const job = String(option(body, "job") || "");
      if (job) {
        const result = await callDeliveries(admin, discordId, { action: "get", delivery_id: job });
        if (!result.ok) return message(`${result.error}\n${site("/deliveries/")}`);
        const d = result.data.delivery;
        const items = (d.delivery_items || []).map((it: { quantity: number; item_name: string }) => `${it.quantity} ${it.item_name}`).join(", ");
        const firstItem = (d.delivery_items || [])[0]?.item_name;
        return message("", [row([linkButton("Open order", site(`/deliveries/?job=${encodeURIComponent(String(d.id))}`)), button("hm:orders", "Orders")])], civEmbed("Order", statusLabel(d.status), site(`/deliveries/?job=${encodeURIComponent(String(d.id))}`), [
          { name: "Items", value: items || String(d.items_summary || "—") },
          { name: "Charged", value: diamonds(d.total_charged), inline: true },
          { name: "Drop-off", value: `${d.dropoff_city || ""} @ ${d.dropoff_x}, ${d.dropoff_y}, ${d.dropoff_z}` },
        ], { thumbnail: itemImage(firstItem || "minecart") }));
      }
      const result = await callDeliveries(admin, discordId, { action: "list", scope: "mine" });
      if (!result.ok) return message(`${result.error}\n${site("/deliveries/")}`);
      const rows = result.data.deliveries || [];
      if (!rows.length) return message(`You have no orders yet.\n${site("/deliveries/")}`);
      const sessionId = await putSession(admin, discordId, { kind: "orders", rows });
      const rendered = renderOrders(rows, 0, sessionId);
      return show(rendered);
    }
    return message("Unknown command.");
  } catch (err) {
    return message(`Failed: ${err instanceof Error ? err.message : String(err)}`);
  }
}

function modalValue(body: Record<string, unknown>, customId: string) {
  const rows = Array.isArray((body.data as { components?: unknown })?.components)
    ? (body.data as { components: Array<{ components?: Array<{ custom_id?: string; value?: string }> }> }).components
    : [];
  for (const row of rows) {
    for (const field of row.components || []) {
      if (field.custom_id === customId) return String(field.value || "");
    }
  }
  return "";
}

export async function handleShopComponent(admin: Admin, body: Record<string, unknown>, discordId: string) {
  await loadItemEmojis();
  const customId = String((body.data as { custom_id?: string })?.custom_id || "");
  const type = Number(body.type);
  if (type === 3 && customId.startsWith("hm:")) {
    const dest = customId.slice(3);
    if (dest === "home") return show(homePanel(), true);
    if (dest === "shops") {
      const rows = await searchShops(admin, "", "");
      const sessionId = await putSession(admin, discordId, { kind: "shops", rows, panel: true });
      return show(withPanel(renderShops(rows, 0, sessionId), true), true);
    }
    if (dest === "market") {
      const { data, error } = await admin.rpc("market_now", { include_unknown: true });
      if (error) return message(error.message);
      const rows = data || [];
      const sessionId = await putSession(admin, discordId, { kind: "market", rows, item: "", enchant: "plain", panel: true });
      return show(withPanel(renderMarket(rows, 0, sessionId, "", "plain"), true), true);
    }
    const profile = await profileByDiscord(admin, discordId);
    if (dest === "account") {
      if (!profile) return message(`This Discord is not linked to a CivShops account. Link it on ${site("/verify/")}`);
      if (profile.timed_out) return message("That CivShops account is unavailable.");
      return show(withPanel(await renderAccount(admin, profile, body), true), true);
    }
    if (dest === "wallet") {
      const rendered = await renderWallet(admin, profile, discordId);
      if ("error" in rendered) return message(String(rendered.error));
      return show(withPanel(rendered, true), true);
    }
    if (dest === "basket") {
      const gate = orderGate(profile);
      if (gate) return message(gate);
      const rendered = await renderBasket(admin, profile!.id, discordId, undefined, true);
      return show(withPanel(rendered, true), true);
    }
    if (dest === "orders") {
      const gate = orderGate(profile);
      if (gate) return message(gate);
      const result = await callDeliveries(admin, discordId, { action: "list", scope: "mine" });
      if (!result.ok) return message(`${result.error}\n${site("/deliveries/")}`);
      const rows = result.data.deliveries || [];
      if (!rows.length) {
        return show({
          embed: civEmbed("Your orders", "You have no orders yet.", site("/deliveries/"), [], { thumbnail: itemImage("minecart") }),
          components: withHome([row([linkButton("Deliveries", site("/deliveries/"))])]),
        }, true);
      }
      const sessionId = await putSession(admin, discordId, { kind: "orders", rows, panel: true });
      return show(withPanel(renderOrders(rows, 0, sessionId), true), true);
    }
    return show(homePanel(), true);
  }
  if (type === 3 && customId.startsWith("pg:")) {
    const [, sessionId, pageRaw] = customId.split(":");
    const session = await readSession(admin, sessionId, discordId);
    if (!session) return message("That page expired. Run the command again.");
    if ((session as { forbidden?: boolean }).forbidden) return json({ type: 4, data: { content: "This panel belongs to someone else.", flags: 64 } });
    const payload = session.payload;
    const page = Number(pageRaw) || 0;
    let rendered;
    if (payload.kind === "shops") rendered = renderShops(payload.rows, page, sessionId);
    else if (payload.kind === "market") rendered = await withMarketChart(admin, renderMarket(payload.rows, page, sessionId, payload.item, payload.enchant), payload.rows, payload.item, payload.enchant);
    else if (payload.kind === "orders") rendered = renderOrders(payload.rows, page, sessionId);
    else rendered = renderListings(payload.title || payload.shop?.name || "Listings", payload.rows, page, sessionId, payload.shop, payload.back);
    return show(withPanel(rendered, !!payload.panel), true);
  }
  if (type === 3 && customId.startsWith("os:")) {
    const [, sessionId, pageRaw] = customId.split(":");
    const session = await readSession(admin, sessionId, discordId);
    if (!session || (session as { forbidden?: boolean }).forbidden) return message("That shop list expired. Run /shops again.");
    const values = ((body.data as { values?: string[] })?.values) || [];
    const found = await findShop(admin, String(values[0] || ""));
    if (!found.shop) return message("That shop is not available.");
    const listings = await shopListings(admin, Number(found.shop.id));
    const shopSession = await putSession(admin, discordId, {
      kind: "shop",
      rows: listings,
      shop: found.shop,
      title: found.shop.name,
      panel: !!session.payload.panel,
      back: { sessionId, page: Number(pageRaw) || 0 },
    });
    return show(withPanel(renderListings(String(found.shop.name || "Shop"), listings, 0, shopSession, found.shop, { sessionId, page: Number(pageRaw) || 0 }), !!session.payload.panel), true);
  }
  if (type === 3 && customId.startsWith("bk:")) {
    const [, sessionId, pageRaw] = customId.split(":");
    const session = await readSession(admin, sessionId, discordId);
    if (!session || (session as { forbidden?: boolean }).forbidden) return message("That shop list expired. Run /shops again.");
    const page = Number(pageRaw) || 0;
    const rendered = session.payload.kind === "orders"
      ? renderOrders(session.payload.rows, page, sessionId)
      : session.payload.kind === "listings" || session.payload.kind === "shop"
      ? renderListings(session.payload.title || session.payload.shop?.name || "Listings", session.payload.rows, page, sessionId, session.payload.shop, session.payload.back)
      : renderShops(session.payload.rows, page, sessionId);
    return show(withPanel(rendered, !!session.payload.panel), true);
  }
  if (type === 3 && customId.startsWith("mi:")) {
    const session = await readSession(admin, customId.slice(3), discordId);
    if (!session || (session as { forbidden?: boolean }).forbidden) return message("That market page expired. Run /market again.");
    const values = ((body.data as { values?: string[] })?.values) || [];
    const loaded = await loadMarket(admin, String(values[0] || ""), "plain");
    if (loaded.error) return message(loaded.error);
    const item = marketFocusItem(loaded.rows, loaded.item) || loaded.item;
    const next = await putSession(admin, discordId, { kind: "market", rows: loaded.rows, item, enchant: "plain", panel: !!session.payload.panel, back: { sessionId: customId.slice(3), page: 0 } });
    return show(withPanel(await withMarketChart(admin, renderMarket(loaded.rows, 0, next, item, "plain"), loaded.rows, item, "plain"), !!session.payload.panel), true);
  }
  if (type === 3 && customId.startsWith("me:")) {
    const [, sessionId, modeId] = customId.split(":");
    const session = await readSession(admin, sessionId, discordId);
    if (!session || (session as { forbidden?: boolean }).forbidden) return message("That market page expired. Run /market again.");
    const item = marketFocusItem(session.payload.rows || [], String(session.payload.item || "")) || String(session.payload.item || "");
    const loaded = await loadMarket(admin, item, modeId || "plain");
    if (loaded.error) return message(loaded.error);
    const shown = marketFocusItem(loaded.rows, loaded.item) || loaded.item;
    await admin.from("discord_interaction_sessions").update({ payload: { ...session.payload, rows: loaded.rows, item: shown, enchant: loaded.enchant } }).eq("id", sessionId);
    return show(withPanel(await withMarketChart(admin, renderMarket(loaded.rows, 0, sessionId, shown, loaded.enchant), loaded.rows, shown, loaded.enchant), !!session.payload.panel), true);
  }
  if (type === 3 && customId.startsWith("ms:")) {
    const [, sessionId] = customId.split(":");
    const session = await readSession(admin, sessionId, discordId);
    if (!session || (session as { forbidden?: boolean }).forbidden) return message("That market page expired. Run /market again.");
    const values = ((body.data as { values?: string[] })?.values) || [];
    const item = String(values[0] || "");
    const exact = String(item || "").replace(/[%_,]/g, "");
    const { data, error } = await admin.from("listings").select(`${LISTING_FIELDS}, shops(id, name, city, archived, timed_out, icon_item, icon_path, is_open)`).eq("timed_out", false).eq("in_stock", true).or(`sell_item.ilike.${exact},want_item.ilike.${exact}`).limit(40);
    if (error) return message(error.message);
    const mode = marketEnchantModes(exact).find((entry) => entry.id === String(session.payload.enchant || "plain"));
    const rows = (data || []).map((row) => withShop(row as Record<string, unknown>)).filter((row): row is Record<string, unknown> => !!row && !!row.shops && !(row.shops as { archived?: boolean }).archived && !(row.shops as { timed_out?: boolean }).timed_out && (!mode || listingMatchesMode(row, mode)));
    const title = mode && mode.id !== "plain" ? `Shops for ${item} · ${mode.label}` : `Shops for ${item}`;
    const listSession = await putSession(admin, discordId, { kind: "listings", rows, title, panel: !!session.payload.panel, back: { sessionId, page: 0 } });
    return show(withPanel(renderListings(title, rows, 0, listSession, undefined, { sessionId, page: 0 }), !!session.payload.panel), true);
  }
  if (type === 3 && customId.startsWith("od:")) {
    const session = await readSession(admin, customId.slice(3), discordId);
    if (!session || (session as { forbidden?: boolean }).forbidden) return message("That order list expired. Run /myorders again.");
    const values = ((body.data as { values?: string[] })?.values) || [];
    const result = await callDeliveries(admin, discordId, { action: "get", delivery_id: values[0] });
    if (!result.ok) return message(`${result.error}\n${site("/deliveries/")}`);
    const d = result.data.delivery;
    const items = (d.delivery_items || []).map((it: { quantity: number; item_name: string }) => `${it.quantity} ${it.item_name}`).join(", ");
    const firstItem = (d.delivery_items || [])[0]?.item_name;
    return show(withPanel({
      embed: civEmbed("Order", statusLabel(d.status), site(`/deliveries/?job=${encodeURIComponent(String(d.id))}`), [
        { name: "Items", value: items || String(d.items_summary || "—") },
        { name: "Charged", value: diamonds(d.total_charged), inline: true },
        { name: "Drop-off", value: `${d.dropoff_city || ""} @ ${d.dropoff_x}, ${d.dropoff_y}, ${d.dropoff_z}` },
      ], { thumbnail: itemImage(firstItem || "minecart") }),
      components: [row([button(`bk:${customId.slice(3)}:0`, "Back to orders"), linkButton("Open order", site(`/deliveries/?job=${encodeURIComponent(String(d.id))}`))])],
    }, !!session.payload.panel), true);
  }
  if (type === 3 && customId.startsWith("ab:")) {
    const profile = await profileByDiscord(admin, discordId);
    const gate = orderGate(profile);
    if (gate) return message(gate);
    const values = ((body.data as { values?: string[] })?.values) || [];
    const listingId = Number(values[0]);
    const listing = await getListing(admin, listingId);
    const err = orderableError(listing, 1);
    if (err) return message(err);
    const current = await readBasket(admin, profile!.id);
    const existing = current.find((item) => Number(item.listing_id) === listingId);
    if (!existing && current.length >= 40) return message("Basket is too large (max 40 lines).");
    const nextQty = (existing ? Number(existing.quantity) : 0) + 1;
    const again = orderableError(listing, nextQty);
    if (again) return message(again);
    const { error } = await admin.from("discord_basket_items").upsert({
      user_id: profile!.id,
      listing_id: listingId,
      quantity: nextQty,
      updated_at: new Date().toISOString(),
    });
    if (error) return message(error.message);
    return show(await renderAdded(admin, profile!.id, discordId, listingId));
  }
  if (type === 3 && customId.startsWith("bs:")) {
    const profile = await profileByDiscord(admin, discordId);
    const gate = orderGate(profile);
    if (gate) return message(gate);
    const session = await readSession(admin, customId.slice(3), discordId);
    if (!session || (session as { forbidden?: boolean }).forbidden) return message("That basket panel expired. Run /basket again.");
    const values = ((body.data as { values?: string[] })?.values) || [];
    const rendered = await renderBasket(admin, profile!.id, discordId, values[0], !!session.payload.panel);
    return show(withPanel(rendered, !!session.payload.panel), true);
  }
  if (type === 3 && (customId.startsWith("bn:") || customId.startsWith("an:"))) {
    const parts = customId.split(":");
    const session = await readSession(admin, parts[1], discordId);
    if (!session || (session as { forbidden?: boolean }).forbidden) return message("That basket panel expired. Run the command again.");
    return json({ type: 9, data: { custom_id: `ba:${parts[1]}:${parts[2]}`, title: "Basket amount", components: [row([{ type: 4, custom_id: "quantity", label: "Packs", style: 1, required: true, max_length: 4, placeholder: "How many packs?" }])] } });
  }
  if (type === 5 && customId.startsWith("ba:")) {
    const profile = await profileByDiscord(admin, discordId);
    const gate = orderGate(profile);
    if (gate) return message(gate);
    const parts = customId.split(":");
    const session = await readSession(admin, parts[1], discordId);
    if (!session || (session as { forbidden?: boolean }).forbidden) return message("That basket panel expired. Run the command again.");
    const quantity = Math.floor(Number(modalValue(body, "quantity")));
    const listingId = Number(parts[2]);
    if (!Number.isFinite(quantity) || quantity < 0) return message("Enter a whole number of packs.");
    if (quantity <= 0) await admin.from("discord_basket_items").delete().eq("user_id", profile!.id).eq("listing_id", listingId);
    else {
      const listing = await getListing(admin, listingId);
      const err = orderableError(listing, quantity);
      if (err) return message(err);
      const { error } = await admin.from("discord_basket_items").update({ quantity, updated_at: new Date().toISOString() }).eq("user_id", profile!.id).eq("listing_id", listingId);
      if (error) return message(error.message);
    }
    if (session.payload.kind === "added") return show(await renderAdded(admin, profile!.id, discordId, listingId), true);
    const rendered = await renderBasket(admin, profile!.id, discordId, listingId, !!session.payload.panel);
    return show(withPanel(rendered, !!session.payload.panel), true);
  }
  if (type === 3 && (customId.startsWith("aq:") || customId.startsWith("ar:"))) {
    const profile = await profileByDiscord(admin, discordId);
    const gate = orderGate(profile);
    if (gate) return message(gate);
    const parts = customId.split(":");
    const session = await readSession(admin, parts[1], discordId);
    if (!session || (session as { forbidden?: boolean }).forbidden) return message("That basket message expired. Add the listing again.");
    const listingId = Number(parts[2]);
    if (customId.startsWith("ar:")) await admin.from("discord_basket_items").delete().eq("user_id", profile!.id).eq("listing_id", listingId);
    else {
      const rows = await readBasket(admin, profile!.id);
      const current = rows.find((row) => Number(row.listing_id) === listingId);
      const next = Number(current?.quantity || 0) + (parts[3] === "+" ? 1 : -1);
      if (next <= 0) await admin.from("discord_basket_items").delete().eq("user_id", profile!.id).eq("listing_id", listingId);
      else {
        const listing = await getListing(admin, listingId);
        const err = orderableError(listing, next);
        if (err) return json({ type: 4, data: { content: err, flags: 64 } });
        await admin.from("discord_basket_items").update({ quantity: next, updated_at: new Date().toISOString() }).eq("user_id", profile!.id).eq("listing_id", listingId);
      }
    }
    return show(await renderAdded(admin, profile!.id, discordId, listingId), true);
  }
  if (type === 3 && (customId.startsWith("bq:") || customId.startsWith("br:") || customId.startsWith("bc:"))) {
    const profile = await profileByDiscord(admin, discordId);
    const gate = orderGate(profile);
    if (gate) return message(gate);
    const parts = customId.split(":");
    const session = await readSession(admin, parts[1], discordId);
    if (!session || (session as { forbidden?: boolean }).forbidden) return message("That basket panel expired. Run /basket again.");
    if (customId.startsWith("bc:")) await admin.from("discord_basket_items").delete().eq("user_id", profile!.id);
    else if (customId.startsWith("br:")) await admin.from("discord_basket_items").delete().eq("user_id", profile!.id).eq("listing_id", Number(parts[2]));
    else {
      const listingId = Number(parts[2]);
      const rows = await readBasket(admin, profile!.id);
      const current = rows.find((row) => Number(row.listing_id) === listingId);
      const next = Number(current?.quantity || 0) + (parts[3] === "+" ? 1 : -1);
      if (next <= 0) await admin.from("discord_basket_items").delete().eq("user_id", profile!.id).eq("listing_id", listingId);
      else {
        const listing = await getListing(admin, listingId);
        const err = orderableError(listing, next);
        if (err) return json({ type: 4, data: { content: err, flags: 64 } });
        await admin.from("discord_basket_items").update({ quantity: next, updated_at: new Date().toISOString() }).eq("user_id", profile!.id).eq("listing_id", listingId);
      }
    }
    const rendered = await renderBasket(admin, profile!.id, discordId, undefined, !!session.payload.panel);
    return show(withPanel(rendered, !!session.payload.panel), true);
  }
  if (type === 3 && customId === "bp:checkout") {
    const profile = await profileByDiscord(admin, discordId);
    const gate = orderGate(profile);
    if (gate) return message(gate);
    return startCheckout(admin, profile!, discordId);
  }
  if (type === 3 && customId.startsWith("wa:")) {
    const profile = await profileByDiscord(admin, discordId);
    const gate = walletGate(profile);
    if (gate) return message(gate);
    if (customId === "wa:deposit") return walletModal("wad", "Deposit diamonds", [{ id: "amount", label: "Diamonds", max: 12 }]);
    if (customId === "wa:withdraw") return walletModal("waw", "Withdraw diamonds", [{ id: "amount", label: "Diamonds", max: 12 }, { id: "sort", label: "Monument Bank sort code", required: false, max: 16 }]);
    if (customId === "wa:transfer") return walletModal("wat", "Transfer diamonds", [{ id: "user", label: "CivShops username", max: 32 }, { id: "amount", label: "Diamonds", max: 12 }]);
    return message("Unknown wallet action.");
  }
  if (type === 5 && (customId === "wad" || customId === "waw" || customId === "wat")) {
    const profile = await profileByDiscord(admin, discordId);
    const gate = walletGate(profile);
    if (gate) return message(gate);
    const amount = Number(modalValue(body, "amount"));
    const min = customId === "waw" ? 5 : 1;
    if (!walletAmountOk(amount, min)) return message(`Enter a diamond amount from ${min} to 100000, with up to 2 decimal places.\n${site("/wallet/")}`);
    if (customId === "wad") {
      const id = await putSession(admin, discordId, { kind: "deposit", amount }, 2 * 60_000);
      return message(`Request a deposit of **${diamonds(amount)}**?\nAfter you confirm, send that many diamonds in Monument Bank to **HS-1885**.\n${site("/wallet/")}`, [confirmRow(id), row([button("hm:wallet", "Wallet")])]);
    }
    if (customId === "wat") {
      const username = modalValue(body, "user").trim();
      if (!username) return message("Enter a CivShops username.");
      const id = await putSession(admin, discordId, { kind: "transfer", username, amount }, 2 * 60_000);
      return message(`Send **${diamonds(amount)}** to **${username}**?\nCredit cannot be transferred.\n${site("/wallet/")}`, [confirmRow(id), row([button("hm:wallet", "Wallet")])]);
    }
    let sort = modalValue(body, "sort").trim().toUpperCase();
    if (!sort) {
      const summary = await callDeliveries(admin, discordId, { action: "wallet_summary" });
      sort = String(summary.data?.mb_sort_code || "").trim().toUpperCase();
    }
    if (!/^[A-Z0-9][A-Z0-9-]{1,15}$/.test(sort)) return message("Enter your Monument Bank sort code.");
    const id = await putSession(admin, discordId, { kind: "withdraw", amount, sort }, 2 * 60_000);
    return message(`Withdraw **${diamonds(amount)}** to sort code **${sort}**?\nThe diamonds are held until a head admin marks it paid.\n${site("/wallet/")}`, [confirmRow(id), row([button("hm:wallet", "Wallet")])]);
  }
  if (type === 3 && customId.startsWith("wc:")) {
    const result = await callDeliveries(admin, discordId, { action: "cancel_wallet_request", request_id: customId.slice(3) });
    return message(result.ok ? `Request cancelled.\n${site("/wallet/")}` : `${result.error}\n${site("/wallet/")}`);
  }
  if (type === 3 && (customId.startsWith("ws:") || customId.startsWith("cd:"))) {
    const session = await readSession(admin, customId.slice(3), discordId);
    if (!session || (session as { forbidden?: boolean }).forbidden) return message("That prompt expired. Run the command again.");
    if (customId.startsWith("ws:")) {
      return json({ type: 9, data: { custom_id: `wm:${customId.slice(3)}`, title: "Monument Bank sort code", components: [row([{ type: 4, custom_id: "sort", label: "Sort code", style: 1, required: true, max_length: 16 }])] } });
    }
    const field = (id: string, label: string, required = true) => row([{ type: 4, custom_id: id, label, style: 1, required }]);
    return json({ type: 9, data: { custom_id: `dm:${customId.slice(3)}`, title: "Drop-off", components: [field("city", "City"), field("x", "X"), field("y", "Y", false), field("z", "Z"), field("label", "Label", false)] } });
  }
  if (type === 5 && customId.startsWith("wm:")) {
    const session = await readSession(admin, customId.slice(3), discordId);
    if (!session) return message("That prompt expired. Run the command again.");
    const sort = modalValue(body, "sort").trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9-]{1,15}$/.test(sort)) return message("Enter your Monument Bank sort code.");
    await admin.from("discord_interaction_sessions").update({ payload: { kind: "withdraw", amount: session.payload.amount, sort }, used: false }).eq("id", customId.slice(3));
    return message(`Withdraw **${diamonds(session.payload.amount)}** to sort code **${sort}**?\n${site("/wallet/")}`, [confirmRow(customId.slice(3))]);
  }
  if (type === 5 && customId.startsWith("dm:")) {
    const session = await readSession(admin, customId.slice(3), discordId);
    if (!session) return message("That prompt expired. Run the command again.");
    const drop = dropoffFrom(null, { city: modalValue(body, "city"), x: Number(modalValue(body, "x")), y: Number(modalValue(body, "y") || 64), z: Number(modalValue(body, "z")), label: modalValue(body, "label") || "Mailbox" });
    if (!drop) return message("Enter a city and mailbox X, Y, and Z.");
    const quote = await callDeliveries(admin, discordId, { action: "quote_basket", items: session.payload.items, ...drop });
    if (!quote.ok) return message(`${quote.error}\n${site("/basket/")}`);
    await admin.from("discord_interaction_sessions").update({ payload: { kind: "checkout", items: session.payload.items, drop }, used: false }).eq("id", customId.slice(3));
    return message(`Place this order?\n\n${quoteText(quote.data)}`, [confirmRow(customId.slice(3))]);
  }
  if (type === 3 && (customId.startsWith("ok:") || customId.startsWith("no:"))) {
    const sessionId = customId.slice(3);
    if (customId.startsWith("no:")) {
      const session = await readSession(admin, sessionId, discordId);
      if ((session as { forbidden?: boolean } | null)?.forbidden) return json({ type: 4, data: { content: "This panel belongs to someone else.", flags: 64 } });
      return update("Cancelled.");
    }
    const taken = await takeConfirm(admin, sessionId, discordId);
    if (taken.forbidden) return json({ type: 4, data: { content: "This panel belongs to someone else.", flags: 64 } });
    if (taken.missing || taken.used) return json({ type: 4, data: { content: taken.used ? "That confirmation was already used." : "That confirmation expired. Run the command again.", flags: 64 } });
    const pending = taken.payload;
    if (pending.kind === "transfer") {
      const result = await callDeliveries(admin, discordId, { action: "wallet_transfer", username: pending.username, amount: pending.amount });
      return update(result.ok ? `Sent ${diamonds(pending.amount)} to ${result.data.username || pending.username}.\n${site("/wallet/")}` : `${result.error}\n${site("/wallet/")}`);
    }
    if (pending.kind === "deposit") {
      const result = await callDeliveries(admin, discordId, { action: "deposit_request", amount: pending.amount });
      const ref = result.data?.request?.reference;
      return update(result.ok ? `Deposit request saved${ref ? ` · ${ref}` : ""}. Send **${diamonds(pending.amount)}** in Monument Bank to **${result.data.sort_code || "HS-1885"}**, then wait for a head admin to credit it.\n${site("/wallet/")}` : `${result.error}\n${site("/wallet/")}`);
    }
    if (pending.kind === "withdraw") {
      const result = await callDeliveries(admin, discordId, { action: "withdraw_request", amount: pending.amount, sort_code: pending.sort });
      return update(result.ok ? `Withdrawal requested for ${diamonds(pending.amount)} to **${pending.sort}**. The diamonds are held until it is paid.\n${site("/wallet/")}` : `${result.error}\n${site("/wallet/")}`);
    }
    if (pending.kind === "checkout") {
      const quote = await callDeliveries(admin, discordId, { action: "quote_basket", items: pending.items, ...pending.drop });
      if (!quote.ok) return update(`${quote.error}\n${site("/basket/")}`);
      const placed = await callDeliveries(admin, discordId, { action: "create_basket_order", items: pending.items, ...pending.drop });
      if (!placed.ok) return update(`${placed.error}\n${site("/wallet/")}\n${site("/basket/")}`);
      const profile = await profileByDiscord(admin, discordId);
      if (profile) await admin.from("discord_basket_items").delete().eq("user_id", profile.id);
      const jobs = placed.data.deliveries || [];
      return update(`Ordered · ${jobs.length} job${jobs.length === 1 ? "" : "s"} · ${diamonds(placed.data.totals?.total_charged)}\n${jobs.map((d: { id: string }) => site(`/deliveries/?job=${encodeURIComponent(String(d.id))}`)).join("\n") || site("/deliveries/")}`);
    }
    return update("That confirmation is no longer valid.");
  }
  return null;
}

export function adminClient() {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
}
