/* CivShops shop import: parse + validate an import file (see /import/), then create the shop and listings.
   Relies on app.js globals (sb, ITEMS from items.js, norm, isEnchantableItem, normalizeListingEnchants,
   normalizeListingNotes, normalizeAltWants, inStockFromStock). */
const ShopImport = (function () {
  const MAX_LISTINGS = 200;
  const LIM = { name: 60, styled: 120, city: 60, nation: 60, desc: 500, find: 120, group: 40 };
  let itemSet = null;

  function items() {
    if (!itemSet) itemSet = new Set((typeof ITEMS !== "undefined" ? ITEMS : []).map(s => String(s).toLowerCase()));
    return itemSet;
  }

  /** "Minecraft:Diamond_Pickaxe" -> "diamond pickaxe". */
  function normItem(raw) {
    let s = String(raw == null ? "" : raw).toLowerCase().trim();
    s = s.replace(/^minecraft:/, "").replace(/[_\-]+/g, " ").replace(/\s+/g, " ").trim();
    if (!s) return "";
    if (items().has(s)) return s;
    if (typeof ITEM_IMG_ALIAS !== "undefined") {
      const a = ITEM_IMG_ALIAS[s] || ITEM_IMG_ALIAS[s.replace(/ /g, "_")];
      if (a && items().has(String(a).toLowerCase().replace(/_/g, " "))) return String(a).toLowerCase().replace(/_/g, " ");
    }
    return s;
  }

  function editDistance(a, b) {
    const m = a.length, n = b.length;
    if (Math.abs(m - n) > 4) return 99;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }
  function suggest(name) {
    const all = [...items()];
    const contains = all.filter(i => i.includes(name) || name.includes(i)).sort((a, b) => Math.abs(a.length - name.length) - Math.abs(b.length - name.length));
    const close = all.map(i => [i, editDistance(name, i)]).filter(x => x[1] <= 2).sort((a, b) => a[1] - b[1]).map(x => x[0]);
    return [...new Set([...close, ...contains])].slice(0, 3);
  }

  function stripFences(text) {
    let t = String(text || "").trim();
    const m = /```(?:json)?\s*([\s\S]*?)```/i.exec(t);
    if (m) t = m[1].trim();
    return t.replace(/^\uFEFF/, "");
  }

  const isInt = v => v !== "" && v != null && Number.isFinite(Number(v)) && Number.isInteger(Number(v));

  function readSide(o, label, errors, where) {
    if (!o || typeof o !== "object") { errors.push(`${where}: "${label}" is missing.`); return null; }
    const item = normItem(o.item);
    const amount = Number(o.amount);
    let unit = String(o.unit == null ? "" : o.unit).toLowerCase().trim();
    if (!item) { errors.push(`${where}: ${label} item is missing.`); return null; }
    if (!items().has(item)) {
      const s = suggest(item);
      errors.push(`${where}: unknown ${label} item "${o.item}"${s.length ? " - did you mean " + s.map(x => `"${x}"`).join(", ") + "?" : "."}`);
      return null;
    }
    if (!isInt(o.amount) || !(amount > 0) || amount > 1000000) { errors.push(`${where}: ${label} amount must be a positive whole number.`); return null; }
    if (unit !== "" && unit !== "ci" && unit !== "cs") {
      errors.push(`${where}: ${label} unit must be "", "ci" or "cs" (got "${o.unit}").`);
      return null;
    }
    return { item, amount, unit };
  }

  function optStr(v, max, label, warnings) {
    const t = String(v == null ? "" : v).replace(/\s+/g, " ").trim();
    if (!t) return null;
    if (t.length > max) { warnings.push(`${label} was longer than ${max} characters and will be cut.`); return t.slice(0, max); }
    return t;
  }

  function parse(text) {
    const errors = [], warnings = [];
    let data;
    try {
      data = JSON.parse(stripFences(text));
    } catch (e) {
      return { errors: ["That isn't valid JSON: " + e.message + ". Ask the Gemini skill to output the file again."], warnings, shop: null, groups: [], listings: [] };
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { errors: ["The file must be a JSON object with \"shop\" and \"listings\"."], warnings, shop: null, groups: [], listings: [] };
    }
    if (data.civshops_import != null && Number(data.civshops_import) !== 1) {
      errors.push(`Unsupported file version ${data.civshops_import}. This importer reads version 1.`);
    }

    // ---- shop
    const s = data.shop && typeof data.shop === "object" ? data.shop : null;
    let shop = null;
    if (!s) errors.push('The file has no "shop" section.');
    else {
      const name = optStr(s.name, LIM.name, "Shop name", warnings);
      if (!name) errors.push("Shop name is required.");
      let x = null, z = null;
      if (s.x != null && s.x !== "") { if (isInt(s.x) && Math.abs(Number(s.x)) <= 30000000) x = Number(s.x); else errors.push("Shop x must be a whole number."); }
      if (s.z != null && s.z !== "") { if (isInt(s.z) && Math.abs(Number(s.z)) <= 30000000) z = Number(s.z); else errors.push("Shop z must be a whole number."); }
      if ((x == null) !== (z == null)) warnings.push("Only one of x / z was given; coordinates will be skipped.");
      let icon = s.icon_item ? normItem(s.icon_item) : null;
      if (icon && !items().has(icon)) { warnings.push(`Shop icon "${s.icon_item}" isn't a known item; no icon will be set.`); icon = null; }
      shop = {
        name,
        styled_name: optStr(s.styled_name, LIM.styled, "Styled name", warnings),
        city: optStr(s.city, LIM.city, "City", warnings),
        nation: optStr(s.nation, LIM.nation, "Nation", warnings),
        x: x != null && z != null ? x : null,
        z: x != null && z != null ? z : null,
        description: optStr(s.description, LIM.desc, "Description", warnings),
        find_note: optStr(s.find_note, LIM.find, "Find note", warnings),
        icon_item: icon
      };
    }

    // ---- groups
    const groups = [];
    const groupNames = new Set();
    for (const g of Array.isArray(data.groups) ? data.groups : []) {
      const name = optStr(g && g.name, LIM.group, "Group name", warnings);
      if (!name || groupNames.has(name)) continue;
      let icon = g.icon_item ? normItem(g.icon_item) : null;
      if (icon && !items().has(icon)) { warnings.push(`Group "${name}" icon "${g.icon_item}" isn't a known item; skipped.`); icon = null; }
      groupNames.add(name);
      groups.push({ name, icon_item: icon });
    }

    // ---- listings
    const listings = [];
    const rows = Array.isArray(data.listings) ? data.listings : null;
    if (!rows || !rows.length) errors.push("The file needs at least one listing.");
    else if (rows.length > MAX_LISTINGS) errors.push(`Too many listings (${rows.length}); the limit is ${MAX_LISTINGS} per file.`);
    const seen = new Set();
    (rows || []).slice(0, MAX_LISTINGS).forEach((r, i) => {
      const where = `Listing ${i + 1}`;
      if (!r || typeof r !== "object") { errors.push(`${where} isn't an object.`); return; }
      const before = errors.length;
      const sell = readSide(r.sell || (r.sell_item ? { item: r.sell_item, amount: r.sell_amount, unit: r.sell_unit } : null), "sell", errors, where);
      const price = readSide(r.price || (r.want_item ? { item: r.want_item, amount: r.want_amount, unit: r.want_unit } : null), "price", errors, where);
      if (errors.length > before || !sell || !price) return;
      if (sell.item === price.item && sell.unit === price.unit) { errors.push(`${where}: sell and price are the same item.`); return; }

      let enchants = null;
      if (r.enchants) {
        if (isEnchantableItem(sell.item) || isEnchantableItem(price.item)) enchants = normalizeListingEnchants(r.enchants);
        else warnings.push(`${where}: enchants ignored (${sell.item} can't be enchanted).`);
      }
      let stock = null;
      if (r.stock != null && r.stock !== "") {
        if (isInt(r.stock) && Number(r.stock) >= 0) stock = Number(r.stock);
        else warnings.push(`${where}: stock "${r.stock}" isn't a whole number, treated as uncounted.`);
      }
      const group = optStr(r.group, LIM.group, `${where} group`, warnings);
      if (group && !groupNames.has(group)) { groupNames.add(group); groups.push({ name: group, icon_item: null }); }

      let alts = null;
      const rawAlts = r.alt_prices || r.alt_wants;
      if (Array.isArray(rawAlts) && rawAlts.length) {
        const cleaned = [];
        for (const a of rawAlts) {
          const side = readSide(a, "alternative price", [], where);
          if (side) cleaned.push(side); else warnings.push(`${where}: an alternative price was invalid and skipped.`);
        }
        alts = normalizeAltWants(cleaned);
      }

      const key = [sell.item, sell.amount, sell.unit, price.item, price.amount, price.unit, enchants || "", group || ""].join("|");
      if (seen.has(key)) { warnings.push(`${where} duplicates an earlier listing and was skipped.`); return; }
      seen.add(key);
      listings.push({
        sell, price, enchants,
        notes: normalizeListingNotes(r.notes),
        group, stock, alts
      });
    });

    if (shop && listings.some(l => l.price.item !== "diamond") ) {
      warnings.push("Some listings are not priced in diamonds. They will be listed, but delivery orders only work for diamond-priced listings.");
    }
    return { errors, warnings, shop, groups, listings };
  }

  /** Create the shop + listings for the signed-in user. Rolls the shop back if the listings fail. */
  async function create(parsed, userId) {
    const sh = parsed.shop;
    const group_icons = {};
    for (const g of parsed.groups) if (g.icon_item) group_icons[g.name] = { icon_item: g.icon_item, icon_path: null };
    const { data: created, error } = await sb.from("shops").insert({
      owner_id: userId,
      name: sh.name,
      city: sh.city, nation: sh.nation, x: sh.x, z: sh.z,
      styled_name: sh.styled_name, description: sh.description, find_note: sh.find_note,
      icon_item: sh.icon_item,
      group_icons,
      group_order: parsed.groups.map(g => g.name)
    }).select("id").single();
    if (error) return { error: error.message };

    const rows = parsed.listings.map((l, i) => ({
      shop_id: created.id,
      sell_item: l.sell.item, sell_amount: l.sell.amount, sell_unit: l.sell.unit,
      want_item: l.price.item, want_amount: l.price.amount, want_unit: l.price.unit,
      stock: l.stock, in_stock: inStockFromStock(l.stock),
      group_name: l.group, sort_order: i + 1,
      enchants: l.enchants, notes: l.notes, alt_wants: l.alts
    }));
    for (let i = 0; i < rows.length; i += 100) {
      const r = await sb.from("listings").insert(rows.slice(i, i + 100));
      if (r.error) {
        await sb.from("shops").delete().eq("id", created.id);
        return { error: "Couldn't add listings (" + r.error.message + "). Nothing was created." };
      }
    }
    return { shopId: created.id, listings: rows.length };
  }

  return { parse, create, normItem };
})();
