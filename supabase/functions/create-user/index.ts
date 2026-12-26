// Admin-created accounts. Only the head admin can make mod, admin, business, or nation accounts.
// Player / mod / admin accounts start VERIFIED and get the "pick your own password" popup.
// Business and nation accounts are shared logins. They start verified with no password-change nag.
// Business needs username and password only. Nation also needs the nation it belongs to.
// Deploy: supabase functions deploy create-user
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { grantedPermissions, protectedTarget } from "../_shared/permissions.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

function cleanPlace(value: unknown): string | null {
  const s = String(value ?? "").trim();
  if (!s) return null;
  if (s.length > 60) return s; // caller rejects over-long values
  return s;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const token = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  const { data: caller } = await admin.auth.getUser(token);
  if (!caller?.user) return json({ error: "Not logged in." }, 401);

  const { data: prof } = await admin.from("profiles").select("is_admin, is_head, timed_out").eq("id", caller.user.id).single();
  if (!prof || prof.timed_out) return json({ error: "Admins only." }, 403);
  const granted = await grantedPermissions(admin, caller.user.id);
  if (!(prof.is_admin || prof.is_head || granted.includes("admin_create") || granted.includes("admin_create_shared"))) return json({ error: "Admins only." }, 403);

  const body = await req.json();
  const username = String(body.username || "").trim().toLowerCase();
  const password = String(body.password || "");
  const role = String(body.role || "user");
  const mc_username = String(body.mc_username || "").trim();
  const discord_username = String(body.discord_username || "").trim();

  if (!["user", "mod", "admin", "business", "nation"].includes(role)) return json({ error: "Bad account type." }, 400);
  const delegatedShared = (role === "business" || role === "nation") && granted.includes("admin_create_shared");
  if (role === "user" && !(prof.is_admin || prof.is_head || granted.includes("admin_create"))) {
    return json({ error: "You don't have permission to create user accounts." }, 403);
  }
  if (role !== "user" && !prof.is_head && !delegatedShared) {
    const headOnly: Record<string, string> = {
      business: "Only the head admin can create business accounts.",
      nation: "Only the head admin can create nation accounts.",
    };
    return json({ error: headOnly[role] || "Only the head admin can create mods or admins." }, 403);
  }
  if (!/^[a-z0-9_]{3,20}$/.test(username)) return json({ error: "Login username: 3-20 letters, numbers or _." }, 400);
  if (!password || password.length < 8 || password.length > 72) return json({ error: "Password needs 8-72 characters." }, 400);

  const business = role === "business";
  const nation = role === "nation";
  const shared = business || nation;
  let place_nation: string | null = null;
  if (nation) {
    const nationRaw = String(body.place_nation ?? "").trim();
    if (nationRaw.length > 60) return json({ error: "Nation can be at most 60 characters." }, 400);
    place_nation = cleanPlace(nationRaw);
    if (!place_nation) return json({ error: "Need a nation." }, 400);
  } else if (!shared && (!mc_username || mc_username.length > 32)) {
    return json({ error: "Need a Minecraft name (max 32 characters)." }, 400);
  }
  if (!shared && discord_username.length > 40) return json({ error: "Discord username is too long (max 40)." }, 400);

  if (!shared) {
    const { data: verifiedRows } = await admin.from("profiles").select("id, mc_username").not("verified_at", "is", null);
    const claimed = (verifiedRows || []).some((p) => p.mc_username && String(p.mc_username).toLowerCase() === mc_username.toLowerCase());
    if (claimed) return json({ error: "That Minecraft name is already on a verified account." }, 400);
  }

  const { data: created, error } = await admin.auth.admin.createUser({
    email: username + "@civmc.local", password, email_confirm: true,
  });
  if (error) return json({ error: error.message }, 400);

  const { error: pErr } = await admin.from("profiles").insert({
    id: created.user.id,
    username,
    mc_username: shared ? null : mc_username,
    discord_username: shared ? null : (discord_username.slice(0, 40) || null),
    is_mod: role === "mod",
    is_admin: role === "admin",
    is_business: business,
    is_nation: nation,
    place_city: null,
    place_nation,
    verified_at: new Date().toISOString(),
    must_change_password: !shared,
  });
  if (pErr) {
    await admin.auth.admin.deleteUser(created.user.id); // roll back
    return json({ error: pErr.message }, 400);
  }
  if (!shared) {
    const { data: others } = await admin.from("profiles").select("id, mc_username").is("verified_at", null).neq("id", created.user.id);
    const release = (others || []).filter((p) => p.mc_username && String(p.mc_username).toLowerCase() === mc_username.toLowerCase()).map((p) => p.id);
    if (release.length) {
      await admin.from("profiles").update({
        mc_uuid: null, mc_username: null, mc_linked_at: null, mc_link_method: null, civinfo_known: null,
      }).in("id", release);
    }
  }
  return json({ ok: true });
});
