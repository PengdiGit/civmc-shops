// Discord button handler for late courier cancels and password resets,
// plus /courier-make for head admins.
// Deploy: supabase functions deploy discord-interactions --no-verify-jwt
// Secrets: DISCORD_BOT_TOKEN, DISCORD_PUBLIC_KEY, DISCORD_COURIER_ROLE_ID, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  handleShopAutocomplete,
  handleShopCommand,
  handleShopComponent,
  inspectItemEmojis,
  isShopCommand,
  registerShopCommands,
  syncItemEmojis,
} from "./shop-commands.ts";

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

async function sha256Hex(value: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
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

function adminClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );
}

function ephemeral(content: string) {
  return json({ type: 4, data: { content, flags: 64 } });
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

async function loadReset(token: string) {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  const admin = adminClient();
  const { data } = await admin
    .from("password_resets")
    .select("id, user_id, discord_id, expires_at, used_at, dm_channel_id, dm_message_id")
    .eq("token_hash", await sha256Hex(token))
    .maybeSingle();
  return data;
}

async function handleCourierRating(body: Record<string, unknown>, customId: string, userId: string) {
  if (!STAFF_DISCORD_IDS.has(userId)) {
    return ephemeral("Only the head admin can change a courier rating.");
  }

  const cancelId = customId.slice("courier_rating:".length);
  const admin = adminClient();
  const { data: row } = await admin.from("courier_job_cancels").select("*").eq("id", cancelId).maybeSingle();
  if (!row) return ephemeral("That cancel is gone.");
  if (row.rating_applied) return ephemeral("This rating was already lowered.");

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
  if (!claimed) return ephemeral("This rating was already lowered.");
  await admin.from("profiles").update({ courier_rating: after }).eq("id", row.courier_id);

  const who = profile?.username || "courier";
  const done = `Rating lowered for ${who}: ${before} → ${after} / 5.`;
  const original = String((body.message as { content?: string } | undefined)?.content || "");
  const updated = `${original}\n\n${done}`.slice(0, 1900);
  const messages = Array.isArray(row.dm_messages) ? row.dm_messages : [];
  for (const msg of messages) {
    if (msg?.channel_id && msg?.message_id) await editDm(String(msg.channel_id), String(msg.message_id), updated);
  }
  return json({
    type: 7,
    data: { content: updated, components: [] },
  });
}

async function handleResetButton(customId: string, userId: string) {
  const token = customId.slice("pw_reset:".length);
  const row = await loadReset(token);
  if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) {
    return ephemeral("That reset expired. Ask for a new one from the login page.");
  }
  if (String(row.discord_id) !== userId) {
    return ephemeral("This reset is for a different Discord account.");
  }
  return json({
    type: 9,
    data: {
      custom_id: `pw_set:${token}`,
      title: "Reset password",
      components: [
        {
          type: 1,
          components: [{
            type: 4,
            custom_id: "password",
            label: "New password",
            style: 1,
            min_length: 8,
            max_length: 72,
            required: true,
            placeholder: "8+ characters",
          }],
        },
        {
          type: 1,
          components: [{
            type: 4,
            custom_id: "confirm",
            label: "Confirm password",
            style: 1,
            min_length: 8,
            max_length: 72,
            required: true,
          }],
        },
      ],
    },
  });
}

function commandOption(body: Record<string, unknown>, name: string) {
  const options = Array.isArray((body.data as { options?: unknown })?.options)
    ? (body.data as { options: Array<{ name?: string; value?: unknown }> }).options
    : [];
  const found = options.find((option) => option.name === name);
  return found?.value == null ? "" : String(found.value);
}

async function addCourierRole(guildId: string, discordId: string) {
  const token = Deno.env.get("DISCORD_BOT_TOKEN");
  const roleId = Deno.env.get("DISCORD_COURIER_ROLE_ID") || "1582390330790121593";
  if (!token || !guildId || !discordId) return false;
  const res = await fetch(
    `https://discord.com/api/v10/guilds/${guildId}/members/${discordId}/roles/${roleId}`,
    { method: "PUT", headers: { Authorization: `Bot ${token}` } },
  );
  return res.ok || res.status === 204;
}

async function handleCourierMake(body: Record<string, unknown>, callerId: string) {
  if (!STAFF_DISCORD_IDS.has(callerId)) {
    return ephemeral("Only the head admin can make someone a courier.");
  }
  const guildId = String(body.guild_id || "");
  if (!guildId) return ephemeral("Use /courier-make in the Discord server.");
  const targetId = commandOption(body, "user");
  if (!/^\d{5,32}$/.test(targetId)) return ephemeral("Choose a Discord user.");

  const admin = adminClient();
  const { data: matches, error } = await admin
    .from("profiles")
    .select("id, username, is_courier, timed_out")
    .eq("discord_id", targetId)
    .limit(2);
  if (error) return ephemeral("Could not look up that CivShops account.");
  if (!matches?.length) {
    return ephemeral("That Discord is not linked to a CivShops account.");
  }
  if (matches.length > 1) {
    return ephemeral("That Discord is linked to more than one CivShops account.");
  }
  const profile = matches[0];
  if (profile.timed_out) return ephemeral("That CivShops account is unavailable.");

  const { error: updateError } = await admin
    .from("profiles")
    .update({ is_courier: true, deliveries_beta: true })
    .eq("id", profile.id);
  if (updateError) return ephemeral("Could not make that account a courier.");

  const roleOk = await addCourierRole(guildId, targetId);
  const who = profile.username || "that account";
  if (!roleOk) {
    return ephemeral(`${who} is a courier on CivShops, but the Discord courier role could not be added.`);
  }
  if (profile.is_courier) {
    return ephemeral(`${who} was already a courier. The Discord courier role is on.`);
  }
  return ephemeral(`${who} is now a courier, and the Discord courier role is on.`);
}

async function handleResetSubmit(body: Record<string, unknown>, customId: string, userId: string) {
  const token = customId.slice("pw_set:".length);
  const row = await loadReset(token);
  if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) {
    return ephemeral("That reset expired. Ask for a new one from the login page.");
  }
  if (String(row.discord_id) !== userId) {
    return ephemeral("This reset is for a different Discord account.");
  }

  const password = modalValue(body, "password");
  const confirm = modalValue(body, "confirm");
  if (password.length < 8 || password.length > 72) {
    return ephemeral("Password needs 8-72 characters.");
  }
  if (password !== confirm) {
    return ephemeral("Those passwords do not match. Press Reset password and try again.");
  }

  const admin = adminClient();
  const { data: claimed } = await admin
    .from("password_resets")
    .update({ used_at: new Date().toISOString() })
    .eq("id", row.id)
    .is("used_at", null)
    .select("id")
    .maybeSingle();
  if (!claimed) return ephemeral("That reset was already used. Ask for a new one from the login page.");

  const { error } = await admin.auth.admin.updateUserById(row.user_id, { password });
  if (error) {
    await admin.from("password_resets").update({ used_at: null }).eq("id", row.id);
    return ephemeral("Could not save that password. Try again.");
  }
  await admin.from("profiles").update({ must_change_password: false }).eq("id", row.user_id);

  const done = "Password reset. You can log in now.";
  if (row.dm_channel_id && row.dm_message_id) {
    await editDm(String(row.dm_channel_id), String(row.dm_message_id), done);
  }
  return ephemeral(done);
}

async function secretsMatch(given: string, expected: string) {
  if (!given || !expected) return false;
  const enc = new TextEncoder();
  const left = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(given)));
  const right = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(expected)));
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only." }, 405);
  const botSecret = (req.headers.get("x-civshops-bot-secret") || "").trim();
  if (botSecret) {
    const admin = adminClient();
    const fromEnv = (Deno.env.get("CIVSHOPS_BOT_SECRET") || "").trim();
    let expected = fromEnv;
    if (!expected) {
      const { data } = await admin.from("discord_bot_settings").select("bot_secret").eq("id", 1).maybeSingle();
      expected = String(data?.bot_secret || "").trim();
    }
    if (!(await secretsMatch(botSecret, expected))) return json({ error: "Bot auth failed." }, 401);
    try {
      const action = (req.headers.get("x-civshops-bot-action") || "").trim();
      if (action === "inspect-emojis") return json(await inspectItemEmojis());
      if (action === "sync-emojis") return json(await syncItemEmojis(admin, 50));
      return json(await registerShopCommands(admin));
    } catch (err) {
      return json({ error: err instanceof Error ? err.message : String(err) }, 500);
    }
  }
  const raw = await req.text();
  if (!(await verifyDiscord(req, raw))) return json({ error: "Bad signature." }, 401);
  const body = JSON.parse(raw);
  if (body.type === 1) return json({ type: 1 });

  const customId = String(body.data?.custom_id || "");
  const userId = String(body.member?.user?.id || body.user?.id || "");
  const admin = adminClient();

  if (body.type === 4 && isShopCommand(String(body.data?.name || ""))) {
    return await handleShopAutocomplete(admin, body);
  }
  if (body.type === 2 && String(body.data?.name || "") === "courier-make") {
    return await handleCourierMake(body, userId);
  }
  if (body.type === 2 && isShopCommand(String(body.data?.name || ""))) {
    return await handleShopCommand(admin, body, userId);
  }
  if (body.type === 2) {
    return ephemeral("Unknown command.");
  }
  if (body.type === 3 || body.type === 5) {
    const shop = await handleShopComponent(admin, body, userId);
    if (shop) return shop;
  }
  if (body.type === 3 && customId.startsWith("courier_rating:")) {
    return await handleCourierRating(body, customId, userId);
  }
  if (body.type === 3 && customId.startsWith("pw_reset:")) {
    return await handleResetButton(customId, userId);
  }
  if (body.type === 5 && customId.startsWith("pw_set:")) {
    return await handleResetSubmit(body, customId, userId);
  }
  if (body.type !== 3 && body.type !== 5) {
    return ephemeral("Unsupported interaction.");
  }
  return ephemeral("Unknown button.");
});
