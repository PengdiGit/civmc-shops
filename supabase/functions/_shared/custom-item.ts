/** CivMC custom items print as a vanilla material plus a custom name. */
const CUSTOM = new Set([
  "advanced cauldron repair kit",
  "advanced frame",
  "advanced mechanical component",
  "advanced ore smelter repair kit",
  "aluminium ingot",
  "animal husbandry repair kit",
  "apollo's bow",
  "argon gas canister",
  "arid trim fragment",
  "armour repair kit",
  "barren trim fragment",
  "basic cauldron repair kit",
  "basic frame",
  "bastion",
  "bastion factory repair kit",
  "bauxite",
  "bauxite (compacted)",
  "bio factory repair kit",
  "bio-component",
  "book copy",
  "broken advanced oxygen tank",
  "broken basic oxygen tank",
  "casing",
  "city bastion",
  "cold biome bundle",
  "compact repair kit",
  "concrete mixer repair kit",
  "copper workshop repair kit",
  "crate",
  "crude oil",
  "crude oil factory repair kit",
  "cryolite",
  "egg of creation",
  "electricity capacitor",
  "electricity connector",
  "electricity pylon",
  "electrode",
  "elite ore smelter repair kit",
  "empty advanced oxygen tank",
  "empty basic oxygen tank",
  "energizer",
  "essence",
  "filled advanced oxygen tank",
  "filled basic oxygen tank",
  "forest trim fragment",
  "gearbox",
  "gem factory repair kit",
  "generator chassis",
  "grill factory repair kit",
  "heliodor gem",
  "hot biome bundle",
  "hoverpack",
  "hoverpack transmitter",
  "humid biome bundle",
  "imcando pickaxe",
  "infused fuel",
  "iron forge repair kit",
  "lithium",
  "lithium ingot",
  "lithium pickaxe",
  "meteoric iron axe",
  "meteoric iron axe silk",
  "meteoric iron boots",
  "meteoric iron chestplate",
  "meteoric iron helmet",
  "meteoric iron ingot",
  "meteoric iron leggings",
  "meteoric iron nugget",
  "meteoric iron pickaxe",
  "meteoric iron pickaxe silk",
  "meteoric iron sword",
  "meteoric iron sword knockback",
  "mining bundle",
  "mob bundle",
  "mob repellator",
  "nether bundle",
  "ore smelter repair kit",
  "oxygen bastion",
  "oxygen filters",
  "oxygen rebreather",
  "oxygen suit",
  "pamphlet",
  "plains trim fragment",
  "printer factory repair kit",
  "printing plate",
  "purified aluminium",
  "radar",
  "rail cleaner",
  "rail factory repair kit",
  "redstone factory repair kit",
  "refractor",
  "relic trim fragment",
  "research note",
  "research station repair kit",
  "rocket fuel",
  "rough heliodor gem",
  "salt",
  "salt (compacted)",
  "secure note",
  "small oxygen bladder",
  "space bundle",
  "space chemistry factory repair kit",
  "space factory repair kit",
  "space kelp (compacted)",
  "temperate biome bundle",
  "tricky trim fragment",
  "wayfinder armor trim",
  "wind essence"
]);

const QUOTED_TAIL = /^(.*\S)\s+["“]([^"”]+)["”]\s*$/;

function normalize(raw: unknown): string {
  let text = String(raw ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("“") && text.endsWith("”"))) {
    text = text.slice(1, -1).trim();
  }
  return text;
}

/** Catalog name when this text is a CivMC custom item, otherwise null. */
export function customItemName(raw: unknown): string | null {
  const key = normalize(raw);
  if (!key) return null;
  if (key === "player essence") return "essence";
  if (CUSTOM.has(key)) return key;
  return null;
}

/** Eye of Ender "Player Essence" becomes essence. A nickname stays on the vanilla name. */
export function scanItemName(raw: unknown): string {
  const text = String(raw ?? "").trim();
  if (!text) return "";
  const quoted = QUOTED_TAIL.exec(text);
  if (quoted) {
    const custom = customItemName(quoted[2]);
    if (custom) return custom;
  }
  return customItemName(text) ?? text.toLowerCase().replace(/\s+/g, " ");
}

/** When the note is only the custom name, recover Crate from Chest and Essence from Eye of Ender. */
export function customItemFromNote(item: string, notes: string | null): string | null {
  const custom = customItemName(notes);
  if (!custom) return null;
  const base = normalize(item);
  if (custom === "crate" && base === "chest") return custom;
  if (custom === "essence" && base === "eye of ender") return custom;
  return null;
}
