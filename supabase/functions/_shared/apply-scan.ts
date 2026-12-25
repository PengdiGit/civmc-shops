// Shared scan apply for shop scans.
// A newer scan wins. Claimed auto-stock listings update when the trade matches.
// Otherwise the scan upserts an unknown listing in the same volume.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { scanItemName } from "./custom-item.ts";

export const AUTO_STOCK_XZ = 30;
export const AUTO_STOCK_Y = 10;
export const UNKNOWN_PRUNE_DAYS = 7;

export type Admin = ReturnType<typeof createClient>;

export type ApplyResult = {
  status: number;
  body: Record<string, unknown>;
};

export type ScanApply = {
  player: string | null;
  scanTime: string;
  stock: number;
  blockX: number;
  blockY: number | null;
  blockZ: number;
  inAmt: number;
  inItem: string;
  inUnit: string;
  outAmt: number;
  outItem: string;
  outUnit: string;
  enchantsRaw: string | null;
  notesRaw: string | null;
};

type ShopRow = {
  id: number;
  x: number | null;
  z: number | null;
  auto_stock_enabled: boolean;
  listings: ListingRow[] | null;
};

type ListingRow = {
  id: number;
  shop_id: number;
  want_item: string;
  want_amount: number;
  want_unit: string | null;
  sell_item: string;
  sell_amount: number;
  sell_unit: string | null;
  stock: number | null;
  in_stock: boolean;
  timed_out: boolean;
  enchants: string | null;
  notes: string | null;
  bundle_contents: unknown;
  x: number | null;
  z: number | null;
  updated_at: string | null;
};

type UnknownRow = {
  id: number;
  want_item: string;
  want_amount: number;
  want_unit: string | null;
  sell_item: string;
  sell_amount: number;
  sell_unit: string | null;
  stock: number | null;
  in_stock: boolean;
  enchants: string | null;
  notes: string | null;
  x: number;
  y: number | null;
  z: number;
  fingerprint: string;
  updated_at: string | null;
};

const ROMAN: Record<string, number> = {
  i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10,
};

export function liveMode(): boolean {
  const v = String(Deno.env.get("AUTO_STOCK_LIVE") ?? "true").trim().toLowerCase();
  return !(v === "0" || v === "false" || v === "no");
}

export function unknownsEnabled(): boolean {
  const v = String(Deno.env.get("UNKNOWN_LISTINGS_LIVE") ?? "true").trim().toLowerCase();
  return !(v === "0" || v === "false" || v === "no");
}

export function normItem(s: unknown): string {
  return scanItemName(s);
}

export function normUnit(s: unknown): string {
  const u = String(s ?? "").trim().toLowerCase();
  return u === "ci" || u === "cs" ? u : "";
}

export function normText(s: unknown): string {
  return String(s ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

function enchantLevel(token: string): number | null {
  if (/^\d{1,2}$/.test(token)) return Number(token);
  return ROMAN[token] ?? null;
}

/** Order-independent enchant key. Roman and arabic levels compare equal. */
export function enchantKey(s: unknown): string {
  return normText(s)
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const bits = part.split(" ").filter(Boolean);
      if (bits.length < 2) return bits[0] ? `${bits[0]} 1` : "";
      const level = enchantLevel(bits[bits.length - 1]);
      if (level == null) return `${bits.join(" ")} 1`;
      return `${bits.slice(0, -1).join(" ")} ${level}`;
    })
    .filter(Boolean)
    .sort()
    .join("|");
}

function dist2(ax: number, az: number, bx: number, bz: number): number {
  const dx = ax - bx;
  const dz = az - bz;
  return dx * dx + dz * dz;
}

function listingCoords(l: ListingRow, shop: ShopRow): { x: number; z: number } | null {
  const x = l.x != null ? l.x : shop.x;
  const z = l.z != null ? l.z : shop.z;
  if (x == null || z == null) return null;
  return { x, z };
}

function inHorizontalBox(px: number, pz: number, x: number, z: number): boolean {
  return Math.abs(x - px) <= AUTO_STOCK_XZ && Math.abs(z - pz) <= AUTO_STOCK_XZ;
}

function inScanVolume(
  px: number,
  py: number | null,
  pz: number,
  x: number,
  z: number,
  y: number | null,
): boolean {
  if (!inHorizontalBox(px, pz, x, z)) return false;
  if (py != null && y != null) return Math.abs(y - py) <= AUTO_STOCK_Y;
  return true;
}

function tradeMatch(
  wantItem: string,
  wantAmount: number,
  wantUnit: string | null,
  sellItem: string,
  sellAmount: number,
  sellUnit: string | null,
  inItem: string,
  inAmt: number,
  inUnit: string,
  outItem: string,
  outAmt: number,
  outUnit: string,
): boolean {
  return normItem(wantItem) === inItem &&
    Number(wantAmount) === inAmt &&
    normUnit(wantUnit) === inUnit &&
    normItem(sellItem) === outItem &&
    Number(sellAmount) === outAmt &&
    normUnit(sellUnit) === outUnit;
}

function listingContentMatch(
  l: ListingRow,
  scan: ScanApply,
  scanEnchants: string,
  scanNotes: string,
): boolean {
  if (!tradeMatch(
    l.want_item, l.want_amount, l.want_unit, l.sell_item, l.sell_amount, l.sell_unit,
    scan.inItem, scan.inAmt, scan.inUnit, scan.outItem, scan.outAmt, scan.outUnit,
  )) return false;
  if (scanEnchants && enchantKey(l.enchants) !== scanEnchants) return false;
  if (scanNotes && normText(l.notes) !== scanNotes) return false;
  return true;
}

function unknownContentMatch(u: UnknownRow, scan: ScanApply, scanEnchants: string, scanNotes: string): boolean {
  if (!tradeMatch(
    u.want_item, u.want_amount, u.want_unit, u.sell_item, u.sell_amount, u.sell_unit,
    scan.inItem, scan.inAmt, scan.inUnit, scan.outItem, scan.outAmt, scan.outUnit,
  )) return false;
  if (scanEnchants && enchantKey(u.enchants) !== scanEnchants) return false;
  if (scanNotes && normText(u.notes) !== scanNotes) return false;
  return true;
}

function makeFingerprint(scan: ScanApply, ench: string): string {
  return [
    scan.inItem,
    String(scan.inAmt),
    scan.inUnit,
    scan.outItem,
    String(scan.outAmt),
    scan.outUnit,
    String(scan.blockX),
    String(scan.blockZ),
    ench || "",
  ].join("|");
}

function olderThan(scanTime: string, rowTime: string | null): boolean {
  if (!rowTime) return false;
  const scanMs = Date.parse(scanTime);
  const rowMs = Date.parse(rowTime);
  if (!Number.isFinite(scanMs) || !Number.isFinite(rowMs)) return false;
  return scanMs + 1000 < rowMs;
}

export async function pruneUnknowns(admin: Admin) {
  const before = new Date(Date.now() - UNKNOWN_PRUNE_DAYS * 86400_000).toISOString();
  await admin.from("unknown_listings").delete().lt("updated_at", before);
}

async function findNearbyKnownListing(admin: Admin, scan: ScanApply) {
  const { data: shops, error } = await admin
    .from("shops")
    .select(
      "id, x, z, auto_stock_enabled, listings(id, shop_id, want_item, want_amount, want_unit, sell_item, sell_amount, sell_unit, stock, in_stock, timed_out, enchants, notes, bundle_contents, x, z, updated_at)",
    )
    .eq("archived", false)
    .eq("timed_out", false)
    .gte("x", scan.blockX - AUTO_STOCK_XZ)
    .lte("x", scan.blockX + AUTO_STOCK_XZ)
    .gte("z", scan.blockZ - AUTO_STOCK_XZ)
    .lte("z", scan.blockZ + AUTO_STOCK_XZ);
  if (error || !shops?.length) return null;

  let best: { listing_id: number; shop_id: number; d2: number } | null = null;
  for (const shop of shops as ShopRow[]) {
    for (const l of shop.listings || []) {
      if (l.timed_out) continue;
      if (!listingContentMatch(l, scan, "", "")) continue;
      const c = listingCoords(l, shop);
      if (!c || !inScanVolume(scan.blockX, scan.blockY, scan.blockZ, c.x, c.z, null)) continue;
      const d2 = dist2(c.x, c.z, scan.blockX, scan.blockZ);
      if (!best || d2 < best.d2 || (d2 === best.d2 && l.id < best.listing_id)) {
        best = { listing_id: l.id, shop_id: shop.id, d2 };
      }
    }
  }
  return best;
}

async function deleteMatchingUnknowns(admin: Admin, scan: ScanApply, nearX: number, nearZ: number, scanEnchants: string, scanNotes: string) {
  const { data: rows } = await admin
    .from("unknown_listings")
    .select("id, want_item, want_amount, want_unit, sell_item, sell_amount, sell_unit, enchants, notes, x, y, z, fingerprint, updated_at, stock, in_stock")
    .gte("x", nearX - AUTO_STOCK_XZ)
    .lte("x", nearX + AUTO_STOCK_XZ)
    .gte("z", nearZ - AUTO_STOCK_XZ)
    .lte("z", nearZ + AUTO_STOCK_XZ);

  const ids: number[] = [];
  for (const u of (rows || []) as UnknownRow[]) {
    if (!inScanVolume(nearX, scan.blockY, nearZ, u.x, u.z, u.y)) continue;
    if (!unknownContentMatch(u, scan, scanEnchants, scanNotes)) continue;
    ids.push(u.id);
  }
  if (ids.length) await admin.from("unknown_listings").delete().in("id", ids);
}

async function handleUnknown(admin: Admin, scan: ScanApply, missReason: string, scanEnchants: string, scanNotes: string): Promise<ApplyResult> {
  if (!unknownsEnabled() || !liveMode()) {
    return {
      status: 200,
      body: { updated: false, reason: missReason, dry_run: !liveMode(), unknown: false },
    };
  }

  const nearbyKnown = await findNearbyKnownListing(admin, scan);
  if (nearbyKnown) {
    return {
      status: 200,
      body: {
        updated: false,
        unknown: false,
        reason: "nearby_known_listing",
        listing_id: nearbyKnown.listing_id,
        shop_id: nearbyKnown.shop_id,
        prior_miss: missReason,
      },
    };
  }

  void pruneUnknowns(admin);

  const in_stock = scan.stock > 0;
  const fp = makeFingerprint(scan, scanEnchants);
  const { data: nearRows, error: nearErr } = await admin
    .from("unknown_listings")
    .select("id, stock, in_stock, x, y, z, want_item, want_amount, want_unit, sell_item, sell_amount, sell_unit, enchants, notes, fingerprint, updated_at")
    .gte("x", scan.blockX - AUTO_STOCK_XZ)
    .lte("x", scan.blockX + AUTO_STOCK_XZ)
    .gte("z", scan.blockZ - AUTO_STOCK_XZ)
    .lte("z", scan.blockZ + AUTO_STOCK_XZ);
  if (nearErr) return { status: 400, body: { error: nearErr.message } };

  type NearCand = { row: UnknownRow; exact: boolean; d2: number };
  const nearCands: NearCand[] = [];
  for (const u of (nearRows || []) as UnknownRow[]) {
    if (!inScanVolume(scan.blockX, scan.blockY, scan.blockZ, u.x, u.z, u.y)) continue;
    if (!unknownContentMatch(u, scan, scanEnchants, scanNotes)) continue;
    const exact = u.x === scan.blockX && u.z === scan.blockZ &&
      (scan.blockY == null ? u.y == null : u.y === scan.blockY);
    nearCands.push({ row: u, exact, d2: dist2(u.x, u.z, scan.blockX, scan.blockZ) });
  }
  nearCands.sort((a, b) => {
    if (a.exact !== b.exact) return a.exact ? -1 : 1;
    return a.d2 - b.d2 || a.row.id - b.row.id;
  });

  if (nearCands.length) {
    const best = nearCands[0].row;
    if (olderThan(scan.scanTime, best.updated_at)) {
      return {
        status: 200,
        body: { updated: false, reason: "older_scan", unknown: true, unknown_id: best.id },
      };
    }
    const sameStock = best.stock === scan.stock && !!best.in_stock === in_stock;
    if (sameStock && nearCands[0].exact) {
      return {
        status: 200,
        body: {
          updated: false,
          reason: "same_stock_unknown",
          unknown: true,
          unknown_id: best.id,
          stock: scan.stock,
          in_stock,
        },
      };
    }
    const { error: uErr } = await admin.from("unknown_listings").update({
      want_item: scan.inItem,
      want_amount: scan.inAmt,
      want_unit: scan.inUnit || null,
      sell_item: scan.outItem,
      sell_amount: scan.outAmt,
      sell_unit: scan.outUnit || null,
      stock: scan.stock,
      in_stock,
      x: scan.blockX,
      y: scan.blockY,
      z: scan.blockZ,
      enchants: scan.enchantsRaw,
      notes: scan.notesRaw,
      last_player: scan.player,
      fingerprint: fp,
      updated_at: scan.scanTime,
    }).eq("id", best.id);
    if (uErr) return { status: 400, body: { error: uErr.message } };
    return {
      status: 200,
      body: {
        updated: true,
        unknown: true,
        unknown_id: best.id,
        reason: nearCands[0].exact ? "unknown_updated" : "unknown_updated_in_volume",
        stock: scan.stock,
        in_stock,
        prior_miss: missReason,
      },
    };
  }

  const { data: created, error: cErr } = await admin
    .from("unknown_listings")
    .upsert({
      want_item: scan.inItem,
      want_amount: scan.inAmt,
      want_unit: scan.inUnit || null,
      sell_item: scan.outItem,
      sell_amount: scan.outAmt,
      sell_unit: scan.outUnit || null,
      stock: scan.stock,
      in_stock,
      enchants: scan.enchantsRaw,
      notes: scan.notesRaw,
      x: scan.blockX,
      y: scan.blockY,
      z: scan.blockZ,
      last_player: scan.player,
      fingerprint: fp,
      updated_at: scan.scanTime,
      created_at: scan.scanTime,
    }, { onConflict: "fingerprint" })
    .select("id")
    .single();
  if (cErr) return { status: 400, body: { error: cErr.message } };
  return {
    status: 200,
    body: {
      updated: true,
      unknown: true,
      unknown_id: created?.id,
      reason: "unknown_created",
      stock: scan.stock,
      in_stock,
      prior_miss: missReason,
    },
  };
}

export async function applyScan(admin: Admin, scan: ScanApply): Promise<ApplyResult> {
  const scanEnchants = enchantKey(scan.enchantsRaw);
  const scanNotes = normText(scan.notesRaw);

  const { data: shops, error: sErr } = await admin
    .from("shops")
    .select(
      "id, x, z, auto_stock_enabled, listings(id, shop_id, want_item, want_amount, want_unit, sell_item, sell_amount, sell_unit, stock, in_stock, timed_out, enchants, notes, bundle_contents, x, z, updated_at)",
    )
    .eq("auto_stock_enabled", true)
    .eq("archived", false)
    .eq("timed_out", false)
    .not("x", "is", null)
    .not("z", "is", null)
    .gte("x", scan.blockX - AUTO_STOCK_XZ)
    .lte("x", scan.blockX + AUTO_STOCK_XZ)
    .gte("z", scan.blockZ - AUTO_STOCK_XZ)
    .lte("z", scan.blockZ + AUTO_STOCK_XZ);
  if (sErr) return { status: 400, body: { error: sErr.message } };

  const shopRows = (shops || []) as ShopRow[];
  type Cand = { listing: ListingRow; shop: ShopRow; d2: number };
  const cands: Cand[] = [];
  for (const shop of shopRows) {
    for (const l of shop.listings || []) {
      if (l.timed_out) continue;
      if (!listingContentMatch(l, scan, scanEnchants, scanNotes)) continue;
      const c = listingCoords(l, shop);
      if (!c || !inScanVolume(scan.blockX, scan.blockY, scan.blockZ, c.x, c.z, null)) continue;
      cands.push({ listing: l, shop, d2: dist2(c.x, c.z, scan.blockX, scan.blockZ) });
    }
  }

  if (!cands.length) {
    return handleUnknown(admin, scan, shopRows.length ? "no_listing_match" : "no_shops_in_volume", scanEnchants, scanNotes);
  }

  cands.sort((a, b) => a.d2 - b.d2 || a.listing.id - b.listing.id);
  const best = cands[0];
  if (cands.length > 1 && cands[1].d2 === best.d2) {
    return {
      status: 200,
      body: {
        updated: false,
        reason: "ambiguous_match",
        candidates: cands.filter((c) => c.d2 === best.d2).map((c) => c.listing.id),
        dry_run: !liveMode(),
      },
    };
  }

  if (olderThan(scan.scanTime, best.listing.updated_at)) {
    return {
      status: 200,
      body: {
        updated: false,
        reason: "older_scan",
        listing_id: best.listing.id,
        shop_id: best.shop.id,
      },
    };
  }

  const listingId = best.listing.id;
  const in_stock = scan.stock > 0;
  const isLive = liveMode();
  const near = listingCoords(best.listing, best.shop) || { x: scan.blockX, z: scan.blockZ };

  if (best.listing.stock === scan.stock && !!best.listing.in_stock === in_stock) {
    if (isLive && unknownsEnabled()) {
      await deleteMatchingUnknowns(admin, scan, near.x, near.z, scanEnchants, scanNotes);
    }
    return {
      status: 200,
      body: {
        updated: false,
        reason: "same_stock",
        listing_id: listingId,
        shop_id: best.shop.id,
        stock: scan.stock,
        in_stock,
        dry_run: !isLive,
      },
    };
  }

  if (!isLive) {
    return {
      status: 200,
      body: {
        updated: false,
        dry_run: true,
        would_update: true,
        listing_id: listingId,
        shop_id: best.shop.id,
        stock: scan.stock,
        in_stock,
        candidates: cands.length,
        distance: Math.sqrt(best.d2),
      },
    };
  }

  const { error: uErr } = await admin
    .from("listings")
    .update({
      stock: scan.stock,
      in_stock,
      updated_at: scan.scanTime,
    })
    .eq("id", listingId);
  if (uErr) return { status: 400, body: { error: uErr.message } };

  if (unknownsEnabled()) {
    await deleteMatchingUnknowns(admin, scan, near.x, near.z, scanEnchants, scanNotes);
  }

  return {
    status: 200,
    body: {
      updated: true,
      dry_run: false,
      listing_id: listingId,
      shop_id: best.shop.id,
      stock: scan.stock,
      in_stock,
      distance: Math.sqrt(best.d2),
    },
  };
}
