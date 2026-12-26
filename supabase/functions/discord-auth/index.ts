// Public Discord sign-up and log-in.
// start            → Discord authorize URL + signed state (no session required)
// finish           → exchange the code. Existing discord_id signs in. Otherwise create the account.
// set_credentials  → one-time username and/or password change after Discord signup
// dismiss_credentials → close that one-time screen without changing the generated login
// Deploy: supabase functions deploy discord-auth --no-verify-jwt
// Secrets: DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, OAUTH_STATE_SECRET
//          (optional; falls back to service role). DISCORD_BOT_TOKEN for the welcome DM.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const ALLOWED_REDIRECTS = [
  "https://pengdigit.github.io/civmc-shops/login/",
  "https://pengdigit.github.io/civmc-shops/login",
  "https://pengdigit.github.io/civmc-shops/signup/",
  "https://pengdigit.github.io/civmc-shops/signup",
  "https://civshops.pengworld.net/login/",
  "https://civshops.pengworld.net/login",
  "https://civshops.pengworld.net/signup/",
  "https://civshops.pengworld.net/signup",
  "http://localhost:5500/login/",
  "http://127.0.0.1:5500/login/",
  "http://localhost:5500/signup/",
  "http://127.0.0.1:5500/signup/",
  "http://localhost:5500/civmc-shops/login/",
  "http://127.0.0.1:5500/civmc-shops/login/",
  "http://localhost:5500/civmc-shops/signup/",
  "http://127.0.0.1:5500/civmc-shops/signup/",
];

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const FAKE_DOMAIN = "@civmc.local";

type Admin = ReturnType<typeof createClient>;

const WELCOME_DM = (discordId: string) =>
  [
    `**Welcome to CivShops [<@${discordId}>]**`,
    "",
    "Browse shops at https://civshops.pengworld.net/home/",
    "",
    "Check the live market at https://civshops.pengworld.net/market/",
    "",
    "Fill up your wallet at https://civshops.pengworld.net/wallet/",
    "",
    "# Next steps",
    "",
    "We highly suggest downloading and using the **CivShops Mod** as it allows for you to quickly access everything in-game, set waypoints, etc. Download at https://civshops.pengworld.net/mod/",
    "",
    "We also highly suggest joining our discord for updates, notifications and other opportunities.",
    "",
    "Become a courier and earn bag on your schedule. Application on our discord.",
  ].join("\n");

async function sendWelcomeDm(discordId: string): Promise<boolean> {
  const token = Deno.env.get("DISCORD_BOT_TOKEN");
  if (!token || !discordId) return false;
  try {
    const dm = await fetch("https://discord.com/api/v10/users/@me/channels", {
      method: "POST",
      headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ recipient_id: discordId }),
    });
    if (!dm.ok) {
      console.warn("Welcome DM channel failed", discordId, await dm.text());
      return false;
    }
    const ch = await dm.json();
    const msg = await fetch(`https://discord.com/api/v10/channels/${ch.id}/messages`, {
      method: "POST",
      headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        content: WELCOME_DM(discordId),
        allowed_mentions: { users: [discordId] },
      }),
    });
    if (!msg.ok) {
      console.warn("Welcome DM send failed", discordId, await msg.text());
      return false;
    }
    return true;
  } catch (e) {
    console.warn("Welcome DM exception", discordId, e);
    return false;
  }
}

function stateSecret(): string {
  return Deno.env.get("OAUTH_STATE_SECRET") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "civshops-oauth"; // pragma: allowlist secret
}

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlJson(obj: unknown): string {
  return b64url(new TextEncoder().encode(JSON.stringify(obj)));
}

function fromB64url(s: string): Uint8Array {
  const pad = "=".repeat((4 - (s.length % 4)) % 4);
  const b64 = (s + pad).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hmacSign(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(stateSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return b64url(new Uint8Array(sig));
}

async function makeState(redirectUri: string): Promise<string> {
  const body = b64urlJson({
    r: redirectUri,
    e: Date.now() + 15 * 60 * 1000,
    n: crypto.randomUUID(),
  });
  const sig = await hmacSign(body);
  return `${body}.${sig}`;
}

async function readState(state: string): Promise<{ r: string } | null> {
  const [body, sig] = String(state || "").split(".");
  if (!body || !sig) return null;
  const expect = await hmacSign(body);
  if (expect !== sig) return null;
  try {
    const raw = JSON.parse(new TextDecoder().decode(fromB64url(body)));
    if (!raw?.r || typeof raw.e !== "number" || raw.e < Date.now()) return null;
    return { r: String(raw.r) };
  } catch {
    return null;
  }
}

function normalizeRedirect(url: string): string | null {
  const s = String(url || "").trim();
  if (!s) return null;
  try {
    const u = new URL(s);
    const base = u.origin + u.pathname.replace(/\/?$/, "/");
    const bare = u.origin + u.pathname.replace(/\/$/, "");
    if (ALLOWED_REDIRECTS.includes(base) || ALLOWED_REDIRECTS.includes(bare) || ALLOWED_REDIRECTS.includes(s)) {
      return base.endsWith("/") ? base : base + "/";
    }
  } catch { /* ignore */ }
  return null;
}

async function bearerUser(admin: Admin, req: Request) {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data } = await admin.auth.getUser(token);
  return data?.user ?? null;
}

async function finishDiscord(code: string, redirectUri: string) {
  const id = Deno.env.get("DISCORD_CLIENT_ID");
  const secret = Deno.env.get("DISCORD_CLIENT_SECRET");
  if (!id || !secret) throw new Error("Discord OAuth is not configured yet.");

  const body = new URLSearchParams({
    client_id: id,
    client_secret: secret,
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
  });
  const tokRes = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const tok = await tokRes.json();
  if (!tokRes.ok || !tok.access_token) {
    throw new Error(tok.error_description || tok.error || "Discord token exchange failed.");
  }
  const meRes = await fetch("https://discord.com/api/users/@me", {
    headers: { Authorization: `Bearer ${tok.access_token}` },
  });
  const me = await meRes.json();
  if (!meRes.ok || !me.id) throw new Error("Could not read Discord profile.");
  let username = String(me.username || me.id);
  if (me.discriminator && me.discriminator !== "0") username += "#" + me.discriminator;
  return { discord_id: String(me.id), discord_username: username.slice(0, 40), login_source: String(me.username || "") };
}

function loginBaseFromDiscord(discordUsername: string): string {
  let base = String(discordUsername || "").toLowerCase().replace(/[^a-z0-9_]/g, "");
  if (base.length > 20) base = base.slice(0, 20);
  if (base.length < 3) base = (base + "user").replace(/[^a-z0-9_]/g, "").slice(0, 20);
  if (base.length < 3) base = "user";
  return base;
}

async function usernameTaken(admin: Admin, username: string): Promise<boolean> {
  const { data } = await admin.from("profiles").select("id").eq("username", username).maybeSingle();
  return !!data;
}

async function allocateUsername(admin: Admin, discordUsername: string): Promise<string> {
  const base = loginBaseFromDiscord(discordUsername);
  if (!(await usernameTaken(admin, base))) return base;
  for (let n = 2; n < 10000; n++) {
    const suffix = String(n);
    const stem = base.slice(0, Math.max(1, 20 - suffix.length));
    const candidate = (stem + suffix).slice(0, 20);
    if (USERNAME_RE.test(candidate) && !(await usernameTaken(admin, candidate))) return candidate;
  }
  throw new Error("Could not pick a free login username.");
}

function randomPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

async function mintSession(admin: Admin, userId: string) {
  const { data: authUser, error: uErr } = await admin.auth.admin.getUserById(userId);
  if (uErr || !authUser?.user?.email) throw new Error(uErr?.message || "No such account.");
  const { data: link, error: lErr } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: authUser.user.email,
  });
  if (lErr || !link?.properties?.hashed_token) {
    throw new Error(lErr?.message || "Could not start the Discord login.");
  }
  return link.properties.hashed_token;
}

async function profileByDiscord(admin: Admin, discordId: string) {
  const { data } = await admin
    .from("profiles")
    .select("id, username, timed_out, timed_out_until, discord_credentials_pending")
    .eq("discord_id", discordId)
    .maybeSingle();
  return data;
}

function stillTimedOut(p: { timed_out?: boolean | null; timed_out_until?: string | null }) {
  if (!p?.timed_out) return false;
  if (!p.timed_out_until) return true;
  return new Date(p.timed_out_until).getTime() > Date.now();
}

async function signInExisting(admin: Admin, profile: { id: string; username: string | null; timed_out?: boolean | null; timed_out_until?: string | null; discord_credentials_pending?: boolean | null }) {
  if (stillTimedOut(profile)) {
    return json({ error: "This account is timed out. Ask a mod or admin." }, 403);
  }
  const token_hash = await mintSession(admin, profile.id);
  return json({
    ok: true,
    created: false,
    token_hash,
    username: profile.username,
    credentials_pending: !!profile.discord_credentials_pending,
  });
}

async function createDiscordAccount(admin: Admin, discord: { discord_id: string; discord_username: string; login_source: string }, attempt = 0) {
  const username = await allocateUsername(admin, discord.login_source || discord.discord_username);
  const password = randomPassword();
  const { data: created, error } = await admin.auth.admin.createUser({
    email: username + FAKE_DOMAIN,
    password,
    email_confirm: true,
  });
  if (error || !created?.user) {
    const taken = /already|registered|exists/i.test(error?.message || "");
    if (taken && attempt < 5) return createDiscordAccount(admin, discord, attempt + 1);
    if (taken) return json({ error: "That login username is taken." }, 400);
    return json({ error: error?.message || "Could not create the account." }, 400);
  }

  const now = new Date().toISOString();
  const { error: pErr } = await admin.from("profiles").insert({
    id: created.user.id,
    username,
    mc_username: null,
    discord_id: discord.discord_id,
    discord_username: discord.discord_username,
    discord_linked_at: now,
    verified_at: null,
    must_change_password: false,
    discord_credentials_pending: true,
  });
  if (pErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    const raced = await profileByDiscord(admin, discord.discord_id);
    if (raced) return signInExisting(admin, raced);
    const taken = /duplicate|unique/i.test(pErr.message);
    return json({ error: taken ? "That Discord account or login username is already in use." : pErr.message }, 400);
  }

  const sent = await sendWelcomeDm(discord.discord_id);
  if (sent) {
    await admin.from("profiles").update({ welcome_dm_sent_at: new Date().toISOString() }).eq("id", created.user.id);
  }

  const token_hash = await mintSession(admin, created.user.id);
  return json({
    ok: true,
    created: true,
    token_hash,
    username,
    password,
    credentials_pending: true,
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only." }, 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!); // pragma: allowlist secret
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Bad JSON." }, 400);
  }
  const action = String(body.action || "");

  if (action === "start") {
    const redirectUri = normalizeRedirect(String(body.redirect_uri || ""));
    if (!redirectUri) return json({ error: "That redirect URL is not allowed." }, 400);
    const id = Deno.env.get("DISCORD_CLIENT_ID");
    if (!id) return json({ error: "Discord OAuth is not configured yet. Ask the head admin to add the Discord app secrets." }, 503);
    const state = await makeState(redirectUri);
    const url = new URL("https://discord.com/api/oauth2/authorize");
    url.searchParams.set("client_id", id);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "identify");
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("state", `discordauth.${state}`);
    url.searchParams.set("prompt", "consent");
    return json({ ok: true, url: url.toString() });
  }

  if (action === "finish") {
    const code = String(body.code || "");
    const stateRaw = String(body.state || "");
    const redirectUri = normalizeRedirect(String(body.redirect_uri || ""));
    if (!code || !stateRaw || !redirectUri) return json({ error: "Missing code, state, or redirect." }, 400);

    const dot = stateRaw.indexOf(".");
    if (dot < 0) return json({ error: "Bad state." }, 400);
    const prefix = stateRaw.slice(0, dot);
    const state = stateRaw.slice(dot + 1);
    if (prefix !== "discordauth") return json({ error: "Bad state." }, 400);
    const parsed = await readState(state);
    if (!parsed || parsed.r !== redirectUri) {
      return json({ error: "OAuth state expired or mismatched. Try again." }, 400);
    }

    try {
      const discord = await finishDiscord(code, redirectUri);
      const existing = await profileByDiscord(admin, discord.discord_id);
      if (existing) return await signInExisting(admin, existing);
      return await createDiscordAccount(admin, discord);
    } catch (e) {
      return json({ error: e instanceof Error ? e.message : "Discord login failed." }, 400);
    }
  }

  if (action === "set_credentials" || action === "dismiss_credentials") {
    const user = await bearerUser(admin, req);
    if (!user) return json({ error: "Not logged in." }, 401);
    const { data: profile } = await admin
      .from("profiles")
      .select("id, username, discord_credentials_pending, timed_out, timed_out_until")
      .eq("id", user.id)
      .maybeSingle();
    if (!profile) return json({ error: "No profile." }, 400);
    if (stillTimedOut(profile)) return json({ error: "This account is timed out. Ask a mod or admin." }, 403);
    if (!profile.discord_credentials_pending) {
      return json({ error: "That login screen is already finished." }, 400);
    }

    if (action === "dismiss_credentials") {
      const { error } = await admin.from("profiles").update({ discord_credentials_pending: false }).eq("id", user.id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true, username: profile.username });
    }

    const nextUsername = body.username == null ? "" : String(body.username).trim().toLowerCase();
    const nextPassword = body.password == null ? "" : String(body.password);
    const usernameChanged = !!nextUsername && nextUsername !== String(profile.username || "");
    const passwordChanged = !!nextPassword;
    if (!usernameChanged && !passwordChanged) {
      return json({ error: "Change the username, the password, or both. Or skip." }, 400);
    }
    if (usernameChanged && !USERNAME_RE.test(nextUsername)) {
      return json({ error: "Login username: 3-20 letters, numbers or _." }, 400);
    }
    if (passwordChanged && (nextPassword.length < 8 || nextPassword.length > 72)) {
      return json({ error: "Password needs 8-72 characters." }, 400);
    }
    if (usernameChanged && await usernameTaken(admin, nextUsername)) {
      return json({ error: "That login username is taken." }, 400);
    }

    if (usernameChanged) {
      const { error: pErr } = await admin.from("profiles").update({ username: nextUsername }).eq("id", user.id);
      if (pErr) {
        const taken = /duplicate|unique/i.test(pErr.message);
        return json({ error: taken ? "That login username is taken." : pErr.message }, 400);
      }
    }

    const authPatch: Record<string, unknown> = {};
    if (usernameChanged) {
      authPatch.email = nextUsername + FAKE_DOMAIN;
      authPatch.email_confirm = true;
    }
    if (passwordChanged) authPatch.password = nextPassword;
    if (Object.keys(authPatch).length) {
      const { error: aErr } = await admin.auth.admin.updateUserById(user.id, authPatch);
      if (aErr) {
        if (usernameChanged) {
          await admin.from("profiles").update({ username: profile.username }).eq("id", user.id);
        }
        const taken = /already|registered|exists/i.test(aErr.message);
        return json({ error: taken ? "That login username is taken." : aErr.message }, 400);
      }
    }

    const { error: doneErr } = await admin.from("profiles").update({
      discord_credentials_pending: false,
      ...(usernameChanged ? { username: nextUsername } : {}),
    }).eq("id", user.id);
    if (doneErr) return json({ error: doneErr.message }, 400);
    return json({ ok: true, username: usernameChanged ? nextUsername : profile.username });
  }

  return json({ error: "Unknown action." }, 400);
});
