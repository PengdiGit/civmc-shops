// Public password reset. The login page sends a username. If that account has
// Discord linked, the bot DMs a one-time Reset password button.
// Deploy: supabase functions deploy password-reset --no-verify-jwt
// Secrets: DISCORD_BOT_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const DISCORD_INVITE = "https://discord.com/invite/cNHvQb567c";
const NO_DISCORD =
  "That account has no Discord linked. Make a support ticket on the Discord server: " + DISCORD_INVITE;
const RESET_MINUTES = 30;

async function sha256Hex(value: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function newToken() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sendResetDm(discordId: string, username: string, token: string) {
  const bot = Deno.env.get("DISCORD_BOT_TOKEN");
  if (!bot || !discordId) return null;
  const dm = await fetch("https://discord.com/api/v10/users/@me/channels", {
    method: "POST",
    headers: { Authorization: `Bot ${bot}`, "Content-Type": "application/json" },
    body: JSON.stringify({ recipient_id: discordId }),
  });
  if (!dm.ok) {
    console.warn("Reset DM channel failed", discordId, await dm.text());
    return null;
  }
  const ch = await dm.json();
  const content = [
    `**Reset your CivShops password**`,
    `Account: ${username}`,
    "",
    "Press Reset password, then type your new password.",
    `This button works once and expires in ${RESET_MINUTES} minutes.`,
    "If you did not ask for this, ignore this message.",
  ].join("\n");
  const msg = await fetch(`https://discord.com/api/v10/channels/${ch.id}/messages`, {
    method: "POST",
    headers: { Authorization: `Bot ${bot}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      content,
      components: [{
        type: 1,
        components: [{
          type: 2,
          style: 1,
          label: "Reset password",
          custom_id: `pw_reset:${token}`,
        }],
      }],
    }),
  });
  if (!msg.ok) {
    console.warn("Reset DM send failed", discordId, await msg.text());
    return null;
  }
  const sent = await msg.json();
  return { channel_id: String(ch.id), message_id: String(sent.id) };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only." }, 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Bad JSON." }, 400);
  }

  const username = String(body.username || "").trim().toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    return json({ error: "Enter the login username for the account." }, 400);
  }

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: profile } = await admin
    .from("profiles")
    .select("id, username, discord_id")
    .eq("username", username)
    .maybeSingle();

  if (!profile?.discord_id) {
    return json({ error: NO_DISCORD, no_discord: true }, 400);
  }

  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await admin
    .from("password_resets")
    .select("id", { count: "exact", head: true })
    .eq("user_id", profile.id)
    .gte("created_at", since);
  if ((count || 0) >= 5) {
    return json({ error: "Too many reset requests. Wait a bit and try again." }, 429);
  }

  await admin
    .from("password_resets")
    .update({ used_at: new Date().toISOString() })
    .eq("user_id", profile.id)
    .is("used_at", null);

  const token = newToken();
  const expires = new Date(Date.now() + RESET_MINUTES * 60 * 1000).toISOString();
  const { data: row, error } = await admin
    .from("password_resets")
    .insert({
      user_id: profile.id,
      discord_id: String(profile.discord_id),
      token_hash: await sha256Hex(token),
      expires_at: expires,
    })
    .select("id")
    .single();
  if (error || !row) return json({ error: "Could not start a password reset." }, 500);

  const sent = await sendResetDm(String(profile.discord_id), String(profile.username), token);
  if (!sent) {
    await admin.from("password_resets").update({ used_at: new Date().toISOString() }).eq("id", row.id);
    return json({
      error: "Could not DM that Discord account. Allow DMs from server members, or make a support ticket on the Discord server: " + DISCORD_INVITE,
    }, 502);
  }

  await admin.from("password_resets").update({
    dm_channel_id: sent.channel_id,
    dm_message_id: sent.message_id,
  }).eq("id", row.id);

  return json({
    ok: true,
    message: "We sent a password reset to your Discord. Check your DMs, press Reset password, and type your new password.",
  });
});
