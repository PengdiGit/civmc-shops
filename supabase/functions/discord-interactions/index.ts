// Discord button handler for late courier cancels.
// Deploy: supabase functions deploy discord-interactions --no-verify-jwt
// Secrets: DISCORD_BOT_TOKEN, DISCORD_PUBLIC_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const STAFF_DISCORD_IDS = new Set([
  "823178664061304852",
  "1226209987613692018",
]);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function hexToBytes(hex: string) {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

async function verifyDiscord(req: Request, raw: string) {
  const signature = req.headers.get("X-Signature-Ed25519") || "";
  const timestamp = req.headers.get("X-Signature-Timestamp") || "";
  const publicKey = Deno.env.get("DISCORD_PUBLIC_KEY") || "";
  if (!signature || !timestamp || !publicKey) return false;
  try {
    const key = await crypto.subtle.importKey(
      "raw",
      hexToBytes(publicKey),
      { name: "Ed25519" },
      false,
      ["verify"]
    );
    const sig = hexToBytes(signature);
    const data = new TextEncoder().encode(timestamp + raw);
    return await crypto.subtle.verify({ name: "Ed25519" }, key, sig, data);
  } catch (_) {
    return false;
  }
}

async function editDm(channelId: string, messageId: string, content: string) {
  const token = Deno.env.get("DISCORD_BOT_TOKEN");
  if (!token) return;
  await fetch(`https://discord.com/api/v10/channels/${channelId}/messages/${messageId}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bot ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ content: content.slice(0, 1900), components: [] }),
  });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only." }, 405);
  const raw = await req.text();
  if (!(await verifyDiscord(req, raw))) return json({ error: "Bad signature." }, 401);
  const body = JSON.parse(raw);
  if (body.type === 1) return json({ type: 1 });
  if (body.type !== 3) return json({ type: 4, data: { content: "Unsupported interaction.", flags: 64 } });

  const customId = String(body.data?.custom_id || "");
  const userId = String(body.member?.user?.id || body.user?.id || "");
  if (!customId.startsWith("courier_rating:")) {
    return json({ type: 4, data: { content: "Unknown button.", flags: 64 } });
  }
  if (!STAFF_DISCORD_IDS.has(userId)) {
    return json({ type: 4, data: { content: "Only the head admin can change a courier rating.", flags: 64 } });
  }

  const cancelId = customId.slice("courier_rating:".length);
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
  const { data: row } = await admin.from("courier_job_cancels").select("*").eq("id", cancelId).maybeSingle();
  if (!row) return json({ type: 4, data: { content: "That cancel is gone.", flags: 64 } });
  if (row.rating_applied) {
    return json({ type: 4, data: { content: "This rating was already lowered.", flags: 64 } });
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("courier_rating, username")
    .eq("id", row.courier_id)
    .maybeSingle();
  const before = profile?.courier_rating == null ? 5 : Number(profile.courier_rating);
  const after = Math.max(0, Math.round((before - 1) * 100) / 100);
  const { data: claimed } = await admin
    .from("courier_job_cancels")
    .update({
      rating_applied: true,
      rating_before: before,
      rating_after: after,
      reviewed_by_discord: userId,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", cancelId)
    .eq("rating_applied", false)
    .select("id")
    .maybeSingle();
  if (!claimed) {
    return json({ type: 4, data: { content: "This rating was already lowered.", flags: 64 } });
  }
  await admin.from("profiles").update({ courier_rating: after }).eq("id", row.courier_id);

  const who = profile?.username || "courier";
  const done = `Rating lowered for ${who}: ${before} → ${after} / 5.`;
  const original = String(body.message?.content || "");
  const updated = `${original}\n\n${done}`.slice(0, 1900);
  const messages = Array.isArray(row.dm_messages) ? row.dm_messages : [];
  for (const msg of messages) {
    if (msg?.channel_id && msg?.message_id) await editDm(String(msg.channel_id), String(msg.message_id), updated);
  }
  return json({
    type: 7,
    data: { content: updated, components: [] },
  });
});
