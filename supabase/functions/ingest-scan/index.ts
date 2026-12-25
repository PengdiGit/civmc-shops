// Public mod ingest for auto stock updates + unknown listings.
// Crowd-sourced: any client with the anon key may POST a scan.
// Coords in the scan body are PLAYER feet position (block_x/y/z), not chest BlockPos.
// AUTO_STOCK_LIVE=true (default): writes. Set AUTO_STOCK_LIVE=false for dry-run.
// Deploy: supabase functions deploy ingest-scan --no-verify-jwt
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  applyScan,
  normItem,
  normUnit,
} from "../_shared/apply-scan.ts";
import { customItemFromNote } from "../_shared/custom-item.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

const MAX_AGE_MS = 2 * 60 * 1000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_PLAYER = 40;
const RATE_MAX_IP = 80;
const LOG_PRUNE_HOURS = 24;

type ScanBody = {
  time?: string;
  player?: string;
  block_x?: number;
  block_y?: number;
  block_z?: number;
  x?: number;
  y?: number;
  z?: number;
  input_amount?: number;
  input_item?: string;
  input_unit?: string | null;
  output_amount?: number;
  output_item?: string;
  output_unit?: string | null;
  stock?: number;
  enchants?: string | null;
  notes?: string | null;
};

function asInt(n: unknown): number | null {
  if (typeof n === "number" && Number.isFinite(n)) return Math.trunc(n);
  if (typeof n === "string" && n.trim() !== "") {
    const v = Number(n);
    if (Number.isFinite(v)) return Math.trunc(v);
  }
  return null;
}

function scanCoord(body: ScanBody, blockKey: "block_x" | "block_y" | "block_z", alias: "x" | "y" | "z"): number | null {
  const primary = asInt(body[blockKey]);
  if (primary != null) return primary;
  return asInt(body[alias]);
}

async function hashIp(ip: string): Promise<string> {
  const data = new TextEncoder().encode(ip || "unknown");
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

async function recordScanPlayer(admin: ReturnType<typeof createClient>, player: string) {
  const now = new Date().toISOString();
  const { error } = await admin.rpc("upsert_scan_player", { p_player: player, p_at: now });
  if (error) console.error("scan_players upsert failed", error.message);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only." }, 405);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  let body: ScanBody;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Bad JSON." }, 400);
  }

  const player = String(body.player || "").trim();
  const stock = asInt(body.stock);
  const blockX = scanCoord(body, "block_x", "x");
  const blockY = scanCoord(body, "block_y", "y");
  const blockZ = scanCoord(body, "block_z", "z");
  const inAmt = asInt(body.input_amount);
  const inItem = normItem(body.input_item);
  const inUnit = normUnit(body.input_unit);
  const outAmt = asInt(body.output_amount);
  const outItem = normItem(body.output_item);
  const outUnit = normUnit(body.output_unit);
  const enchantsRaw = body.enchants != null && String(body.enchants).trim()
    ? String(body.enchants).trim()
    : null;
  let notesRaw = body.notes != null && String(body.notes).trim()
    ? String(body.notes).trim().slice(0, 400)
    : null;
  let resolvedIn = inItem;
  let resolvedOut = outItem;
  const outFromNote = customItemFromNote(resolvedOut, notesRaw);
  const inFromNote = customItemFromNote(resolvedIn, notesRaw);
  if (outFromNote) {
    resolvedOut = outFromNote;
    notesRaw = null;
  } else if (inFromNote) {
    resolvedIn = inFromNote;
    notesRaw = null;
  }

  if (!player || player.length > 32) return json({ error: "Need player name." }, 400);
  if (!/^[A-Za-z0-9_]{1,32}$/.test(player)) return json({ error: "Bad player name." }, 400);
  if (stock == null || stock < 0 || stock > 1_000_000) {
    return json({ error: "Need stock >= 0." }, 400);
  }
  if (blockX == null || blockZ == null) {
    return json({ error: "Need block_x and block_z (player coords)." }, 400);
  }
  if (inAmt == null || !(inAmt > 0) || !inItem) return json({ error: "Need input item/amount." }, 400);
  if (outAmt == null || !(outAmt > 0) || !outItem) {
    return json({ updated: false, reason: "donation_or_no_output" });
  }

  if (!body.time) return json({ updated: false, reason: "missing_time" });
  const t = Date.parse(String(body.time));
  if (!Number.isFinite(t)) return json({ updated: false, reason: "bad_time" });
  const age = Date.now() - t;
  if (age > MAX_AGE_MS) return json({ updated: false, reason: "scan_too_old" });
  if (age < -30_000) return json({ updated: false, reason: "scan_from_future" });

  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    req.headers.get("cf-connecting-ip") || "unknown";
  const ipHash = await hashIp(ip);
  const cutoff = new Date(Date.now() - RATE_WINDOW_MS).toISOString();

  const [{ count: playerCount }, { count: ipCount }] = await Promise.all([
    admin.from("scan_ingest_log").select("id", { count: "exact", head: true })
      .eq("player", player).gte("created_at", cutoff),
    admin.from("scan_ingest_log").select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash).gte("created_at", cutoff),
  ]);
  if ((playerCount || 0) >= RATE_MAX_PLAYER || (ipCount || 0) >= RATE_MAX_IP) {
    return json({ updated: false, reason: "rate_limited" }, 429);
  }
  await admin.from("scan_ingest_log").insert({ player, ip_hash: ipHash });
  await recordScanPlayer(admin, player);
  const pruneBefore = new Date(Date.now() - LOG_PRUNE_HOURS * 3600_000).toISOString();
  void admin.from("scan_ingest_log").delete().lt("created_at", pruneBefore);

  const result = await applyScan(admin, {
    player,
    scanTime: new Date(t).toISOString(),
    stock,
    blockX,
    blockY,
    blockZ,
    inAmt,
    inItem: resolvedIn,
    inUnit,
    outAmt,
    outItem: resolvedOut,
    outUnit,
    enchantsRaw,
    notesRaw,
  });
  return json(result.body, result.status);
});
