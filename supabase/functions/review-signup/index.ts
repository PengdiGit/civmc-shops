// HEAD ADMIN ONLY.
//   list   : every account + split queues (awaiting_links / ready_for_review)
//   accept : set public verified badge (verified_at) - only when Discord+MC linked
//   deny   : delete account and everything it made
//   delete : delete ANY account except the head's own
// Deploy: supabase functions deploy review-signup
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { grantedPermissions, protectedTarget } from "../_shared/permissions.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

type Admin = ReturnType<typeof createClient>;

function isStaffish(p: { is_admin?: boolean; is_mod?: boolean; is_head?: boolean; is_business?: boolean; is_nation?: boolean }) {
  return !!(p.is_admin || p.is_mod || p.is_head || p.is_business || p.is_nation);
}

function isLinked(p: { discord_id?: string | null; mc_uuid?: string | null }) {
  return !!(p.discord_id && p.mc_uuid);
}

async function removeFiles(admin: Admin, uid: string) {
  for (const folder of ["comments", "avatars", "shops"]) {
    const { data } = await admin.storage.from("uploads").list(`${folder}/${uid}`, { limit: 1000 });
    if (data && data.length) await admin.storage.from("uploads").remove(data.map((o) => `${folder}/${uid}/${o.name}`));
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const token = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  const { data: caller } = await admin.auth.getUser(token);
  if (!caller?.user) return json({ error: "Not logged in." }, 401);
  const { data: me } = await admin.from("profiles").select("is_head, timed_out").eq("id", caller.user.id).single();
  if (!me || me.timed_out) return json({ error: "Head admin only." }, 403);
  const granted = me.is_head ? [] : await grantedPermissions(admin, caller.user.id);
  const allowed = (permission: string) => !!me.is_head || granted.includes(permission);
  if (!me.is_head && !["admin_review", "admin_delete_accounts"].some((p) => granted.includes(p))) {
    return json({ error: "Head admin only." }, 403);
  }

  const { action, user_id } = await req.json();

  if (action === "list") {
    const { data: profiles, error } = await admin.from("profiles").select("*");
    if (error) return json({ error: error.message }, 400);
    const { data: list, error: lErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (lErr) return json({ error: lErr.message }, 400);
    const byId = new Map(list.users.map((u) => [u.id, u]));
    const accounts = profiles.map((p) => {
      const u = byId.get(p.id);
      return {
        ...p,
        login_username: p.username || (u?.email || "").replace("@civmc.local", ""),
        last_sign_in_at: u?.last_sign_in_at ?? null,
      };
    });

    const queue = accounts
      .filter((a) => !isStaffish(a) && !a.verified_at)
      .sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
    const awaiting_links = queue.filter((a) => !isLinked(a));
    const ready_for_review = queue.filter((a) => isLinked(a));

    if (!me.is_head) {
      return json({
        accounts: [],
        awaiting_links: allowed("admin_review") ? awaiting_links : [],
        ready_for_review: allowed("admin_review") ? ready_for_review : [],
      });
    }
    return json({ accounts, awaiting_links, ready_for_review });
  }

  if (action === "delete") {
    if (!allowed("admin_delete_accounts")) return json({ error: "Head admin only." }, 403);
    if (!user_id || user_id === caller.user.id) return json({ error: "Pick a different account." }, 400);
    const { data: target } = await admin.from("profiles").select("id, is_head, is_admin, is_mod").eq("id", user_id).single();
    if (!target) return json({ error: "No such account." }, 404);
    if (target.is_head) return json({ error: "The head admin account can't be deleted here." }, 403);
    if (!me.is_head && await protectedTarget(admin, target)) return json({ error: "Only the head admin can delete this staff account." }, 403);
    await removeFiles(admin, user_id);
    const { error } = await admin.auth.admin.deleteUser(user_id);
    if (error) return json({ error: error.message }, 400);
    return json({ ok: true });
  }

  if (action === "accept" || action === "deny") {
    if (!allowed("admin_review")) return json({ error: "Head admin only." }, 403);
    const { data: target } = await admin.from("profiles").select("*").eq("id", user_id).single();
    if (!target) return json({ error: "No such account." }, 404);
    if (target.verified_at) return json({ error: "That account already has the verified badge." }, 400);
    if (isStaffish(target)) return json({ error: "Staff / shared accounts can't be reviewed here." }, 403);
    if (!me.is_head && action === "deny" && await protectedTarget(admin, target)) {
      return json({ error: "Only the head admin can delete this staff account." }, 403);
    }

    if (action === "accept") {
      if (!isLinked(target)) {
        return json({ error: "They still need to connect Discord and Minecraft before you can Accept." }, 400);
      }
      const { data: verifiedRows } = await admin.from("profiles")
        .select("id, mc_uuid, mc_username")
        .not("verified_at", "is", null)
        .neq("id", user_id);
      const claimed = (verifiedRows || []).some((p) =>
        (target.mc_uuid && p.mc_uuid && p.mc_uuid === target.mc_uuid) ||
        (target.mc_username && p.mc_username && String(p.mc_username).toLowerCase() === String(target.mc_username).toLowerCase())
      );
      if (claimed) return json({ error: "That Minecraft name is already on another verified account." }, 400);
      const { error } = await admin.from("profiles").update({ verified_at: new Date().toISOString() }).eq("id", user_id);
      if (error) return json({ error: error.message }, 400);
      // Verifying reserves the name. Other unverified accounts lose it.
      const { data: others } = await admin.from("profiles").select("id, mc_uuid, mc_username").is("verified_at", null).neq("id", user_id);
      const release = (others || []).filter((p) =>
        (target.mc_uuid && p.mc_uuid && p.mc_uuid === target.mc_uuid) ||
        (target.mc_username && p.mc_username && String(p.mc_username).toLowerCase() === String(target.mc_username).toLowerCase())
      ).map((p) => p.id);
      if (release.length) {
        await admin.from("profiles").update({
          mc_uuid: null,
          mc_username: null,
          mc_linked_at: null,
          mc_link_method: null,
          civinfo_known: null,
        }).in("id", release);
      }
      return json({ ok: true });
    }
    await removeFiles(admin, user_id);
    const { error } = await admin.auth.admin.deleteUser(user_id);
    if (error) return json({ error: error.message }, 400);
    return json({ ok: true });
  }
  return json({ error: "Unknown action." }, 400);
});
