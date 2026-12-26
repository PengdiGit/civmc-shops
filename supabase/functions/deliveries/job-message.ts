const DIAMOND = "<:diamond:1557888997035081849>";
const COLOR = 0x3f8f6b;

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

type Delivery = Record<string, unknown>;
type Shop = Record<string, unknown>;
type Item = Record<string, unknown>;

function round4(n: number) {
  return Math.round(n * 10000) / 10000;
}

function plainText(value: unknown) {
  return String(value || "").replace(/[&§][0-9a-fk-or]/gi, "").replace(/\s+/g, " ").trim();
}

function pfaOrderCut(itemCost: number) {
  return round4(Math.max(0, itemCost) * 0.05);
}

function quotedOrderCut(d: Delivery) {
  const stored = Number(d.pfa_order_cut) || 0;
  if (stored <= 0) return 0;
  const item = Number(d.item_cost) || 0;
  return item > 0 ? pfaOrderCut(item) : stored;
}

function orderCutChargedOnTop(d: Delivery) {
  return d.order_fee_on_top === true;
}

function fulfilledGoods(d: Delivery) {
  if (d.fulfilled_item_cost != null && d.fulfilled_item_cost !== "") return Number(d.fulfilled_item_cost) || 0;
  return Number(d.item_cost) || 0;
}

/** What the courier earns for the delivery. Store reimbursement is separate. */
export function courierDeliveryEarn(d: Delivery) {
  const payout = Number(d.courier_payout) || 0;
  const item = Number(d.item_cost) || 0;
  if (d.type === "STORE_BUY" && !d.self_delivery) {
    const cutBack = orderCutChargedOnTop(d) ? 0 : quotedOrderCut(d);
    return round4(Math.max(0, payout - item + cutBack));
  }
  return round4(payout);
}

/** Diamonds the courier spends at the shop and gets back when the job finishes. */
export function courierItemPayback(d: Delivery) {
  if (d.type !== "STORE_BUY" || d.self_delivery) return 0;
  const goods = fulfilledGoods(d);
  if (orderCutChargedOnTop(d)) return round4(goods);
  const cut = d.fulfilled_item_cost != null && d.fulfilled_item_cost !== ""
    ? Number(d.pfa_order_cut) || 0
    : quotedOrderCut(d);
  return round4(Math.max(0, goods - cut));
}

export function typeLabel(delivery: Delivery) {
  if (delivery.self_delivery) return "Shop delivery";
  if (delivery.type === "STORE_BUY") return "Store order";
  if (delivery.type === "STORE_DROP") return "Store drop-off";
  if (delivery.type === "P2P" || delivery.type === "PLAYER") return "Player delivery";
  return String(delivery.type || "Delivery");
}

function placeLine(city: unknown, label: unknown, x: unknown, y: unknown, z: unknown) {
  const bits: string[] = [];
  const cityText = plainText(city);
  const labelText = plainText(label);
  if (cityText) bits.push(cityText);
  if (labelText) bits.push(labelText);
  if (x != null && z != null) bits.push(`(${x}, ${y == null ? "?" : y}, ${z})`);
  return bits.join(" · ") || "—";
}

function itemLine(item: Item) {
  const name = plainText(item.item_name) || "item";
  const qty = Number(item.quantity) || 0;
  return qty > 1 ? `${qty}× ${name}` : name;
}

function itemImage(name: unknown, site: string) {
  const key = String(name || "").trim().toLowerCase();
  if (!key) return "";
  const alias = ITEM_ALIAS[key] || ITEM_ALIAS[key.replace(/ /g, "_")] || key;
  return `${site}/Minecraft_Items/${encodeURIComponent(alias.replace(/ /g, "_"))}.png`;
}

function storageUrl(path: unknown, storageBase: string) {
  const raw = String(path || "").trim().replace(/^\/+/, "");
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${storageBase.replace(/\/$/, "")}/${raw}`;
}

function shopIcon(shop: Shop | null, site: string, storageBase: string) {
  if (shop?.icon_path) return storageUrl(shop.icon_path, storageBase);
  return itemImage(shop?.icon_item || "chest", site);
}

function shopSlug(shop: Shop) {
  let s = plainText(shop.name).toLowerCase().replace(/['’`]/g, "");
  s = s.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  if (!s || s === "index" || /^\d+$/.test(s)) s = `shop-${shop.id}`;
  return `${s}-${shop.id}`;
}

function shopUrl(shop: Shop, site: string) {
  if (shop.id == null) return `${site}/shops/`;
  return `${site}/shops/${encodeURIComponent(shopSlug(shop))}/`;
}

/** Shop ids on the delivery row, plus any basket shop ids stored on item notes. */
export function shopIdsForJob(delivery: Delivery, items: Item[] = []) {
  const ids: string[] = [];
  const seen = new Set<string>();
  const add = (value: unknown) => {
    const id = String(value || "").trim();
    if (!/^\d+$/.test(id) || seen.has(id)) return;
    seen.add(id);
    ids.push(id);
  };
  add(delivery?.shop_id);
  for (const item of items) {
    const match = /(?:^|;\s*)shop_id=(\d+)/.exec(String(item?.notes || ""));
    if (match) add(match[1]);
  }
  return ids;
}

function multiShopLabel(label: unknown) {
  return /^\d+\s+shops in\s+/i.test(plainText(label));
}

/** Discord payload for a newly opened courier job. Role mention stays in content so the ping still fires. */
export function buildOpenJobMessage(opts: {
  delivery: Delivery;
  shops?: Shop[];
  items?: Item[];
  roleId: string;
  site: string;
  storageBase: string;
}) {
  const delivery = opts.delivery;
  const shops = (opts.shops || []).filter(Boolean);
  const items = opts.items || [];
  const site = opts.site.replace(/\/$/, "");
  const jobUrl = `${site}/deliveries/?job=${encodeURIComponent(String(delivery.id))}`;
  const primary = shops[0] || null;
  const multi = shops.length > 1 || multiShopLabel(delivery.pickup_label);
  const thumbnail = primary
    ? shopIcon(primary, site, opts.storageBase)
    : itemImage(delivery.type === "P2P" ? "minecart" : "chest", site);
  const pay = courierDeliveryEarn(delivery);
  const payback = courierItemPayback(delivery);

  const fields: Array<{ name: string; value: string; inline: boolean }> = [
    { name: "Type", value: typeLabel(delivery), inline: true },
    { name: "Pay", value: `${DIAMOND} **${pay}d**`, inline: true },
    { name: "Distance", value: `${delivery.blocks_distance ?? "?"} blocks`, inline: true },
  ];

  if (shops.length) {
    let shopValue = "";
    if (multi) {
      shopValue = plainText(delivery.pickup_label) || shops.map((shop) => plainText(shop.name)).filter(Boolean).join(", ");
    } else if (primary) {
      const name = plainText(primary.styled_name || primary.name) || "Shop";
      shopValue = `[${name}](${shopUrl(primary, site)})`;
    }
    if (shopValue) {
      fields.push({
        name: multi ? "Shops" : "Shop",
        value: shopValue.slice(0, 1024),
        inline: false,
      });
    }
  }

  fields.push(
    {
      name: "Pickup",
      value: placeLine(delivery.pickup_city, delivery.pickup_label, delivery.pickup_x, delivery.pickup_y, delivery.pickup_z),
      inline: false,
    },
    {
      name: "Drop-off",
      value: placeLine(delivery.dropoff_city, delivery.dropoff_label, delivery.dropoff_x, delivery.dropoff_y, delivery.dropoff_z),
      inline: false,
    },
  );
  if (payback > 0) {
    fields.push({ name: "Paid back for items", value: `${DIAMOND} **${payback}d**`, inline: true });
  }

  const itemText = plainText(delivery.items_summary) || items.map(itemLine).filter(Boolean).join(", ");
  const embed: Record<string, unknown> = {
    title: "New delivery job",
    url: jobUrl,
    color: COLOR,
    fields,
    footer: { text: "Waiting for a courier" },
  };
  if (thumbnail) embed.thumbnail = { url: thumbnail };
  if (itemText) embed.description = itemText.slice(0, 4096);
  if (primary && !multi) {
    const name = plainText(primary.styled_name || primary.name) || "Shop";
    const author: Record<string, unknown> = { name, url: shopUrl(primary, site) };
    if (thumbnail) author.icon_url = thumbnail;
    embed.author = author;
  }

  const buttons: Array<Record<string, unknown>> = [
    { type: 2, style: 5, label: "Open job", url: jobUrl },
  ];
  if (primary && !multi) {
    buttons.push({ type: 2, style: 5, label: "Open shop", url: shopUrl(primary, site) });
  }

  return {
    content: `<@&${opts.roleId}>`,
    embeds: [embed],
    components: [{ type: 1, components: buttons }],
  };
}
