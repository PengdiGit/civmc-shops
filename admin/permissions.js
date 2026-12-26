const PERMISSION_GROUPS = [
  {
    "title": "Moderation",
    "items": [
      [
        "mod_reports",
        "Handle reports",
        "View and dismiss reports."
      ],
      [
        "mod_users",
        "Timeout accounts",
        "Timeout regular accounts and remove their timeouts."
      ],
      [
        "mod_shops",
        "Timeout shops",
        "Hide shops and restore them."
      ],
      [
        "mod_listings",
        "Timeout listings",
        "Hide listings and restore them."
      ],
      [
        "mod_comments",
        "Hide comments and reviews",
        "Hide and restore comments and reviews."
      ],
      [
        "mod_tips",
        "Clear tip votes",
        "View suspicious tip votes and clear them."
      ],
      [
        "mod_delete_comments",
        "Delete comments and reviews",
        "Permanently delete comments and reviews."
      ]
    ]
  },
  {
    "title": "Admin tabs and account actions",
    "items": [
      [
        "admin_accounts",
        "Accounts & shops",
        "Open the Accounts & shops tab to view accounts, shops, and listings."
      ],
      [
        "admin_edit_accounts",
        "Edit accounts",
        "Change login details and reset passwords of regular accounts."
      ],
      [
        "admin_delete_accounts",
        "Delete accounts",
        "Permanently delete regular accounts and their data."
      ],
      [
        "admin_delete_shops",
        "Delete shops and listings",
        "Permanently delete any shop or listing."
      ],
      [
        "admin_transfer_shops",
        "Transfer shops",
        "Move shops to another account."
      ],
      [
        "admin_create",
        "Create account",
        "Create regular user accounts."
      ],
      [
        "admin_create_shared",
        "Create shared accounts",
        "Create business and nation accounts."
      ],
      [
        "admin_alias",
        "Rewrite place aliases",
        "Change city and nation names across shops."
      ]
    ]
  },
  {
    "title": "Head admin tabs",
    "items": [
      [
        "admin_review",
        "Review signups",
        "Accept or deny new accounts. Denying deletes the account."
      ],
      [
        "admin_deletions",
        "Deletion requests",
        "Accept or deny requests to delete accounts."
      ],
      [
        "admin_deliveries",
        "Deliveries",
        "Manage P.O. boxes, couriers, courier applications, and warnings."
      ],
      [
        "admin_sales",
        "Sales",
        "Create and deactivate sales and notify shop owners."
      ],
      [
        "admin_analytics",
        "Analytics",
        "View site analytics and scan contributors."
      ],
      [
        "admin_compare",
        "Economy comparison",
        "Export economy data for cities and nations."
      ],
      [
        "admin_money",
        "Money",
        "View balances, orders, and transactions."
      ],
      [
        "admin_api",
        "API",
        "Create and revoke API keys, including keys with wallet access."
      ],
      [
        "admin_unknowns",
        "Unknowns",
        "View and delete unknown listings."
      ]
    ]
  },
  {
    "title": "Other tools",
    "items": [
      [
        "ads",
        "Directory ads",
        "Create, edit, and delete directory ads."
      ],
      [
        "logs",
        "Logs",
        "View delivery and courier logs."
      ],
      [
        "wallet",
        "Wallet requests",
        "Approve and reject deposits and withdrawals."
      ],
      [
        "delivery_override",
        "Override deliveries",
        "Cancel, start, or force-finish any delivery."
      ],
      [
        "delivery_seed",
        "Seed delivery test data",
        "Create or reset test accounts and test balances."
      ],
      [
        "mod_downloads",
        "Bulk mod downloads",
        "Download all archived Minecraft mod versions."
      ],
      [
        "impersonate",
        "Log into users",
        "Browse the site as a regular user."
      ]
    ]
  }
];
let accountPermissionMap = {};

const INHERITED_MOD_PERMISSIONS = ["mod_reports", "mod_users", "mod_shops", "mod_listings", "mod_comments", "mod_tips"];
const INHERITED_ADMIN_PERMISSIONS = INHERITED_MOD_PERMISSIONS.concat([
  "mod_delete_comments", "admin_accounts", "admin_edit_accounts", "admin_delete_shops",
  "admin_create", "admin_alias", "ads"
]);

function inheritedPermissions(a) {
  if (a.is_admin) return INHERITED_ADMIN_PERMISSIONS;
  if (a.is_mod) return INHERITED_MOD_PERMISSIONS;
  return [];
}

async function loadAccountPermissions() {
  if (!me?.is_head) return;
  const all = {};
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await sb.from("account_permissions").select("user_id, permissions")
      .order("user_id").range(offset, offset + 999);
    if (error) {
      setMsg(usermsg, "Couldn't load permissions: " + error.message, "err");
      return;
    }
    (data || []).forEach(r => { all[r.user_id] = r.permissions || []; });
    if (!data || data.length < 1000) break;
  }
  accountPermissionMap = all;
}

function permissionsButton(a) {
  if (!me?.is_head || !a || a.is_head) return "";
  const n = (accountPermissionMap[a.id] || []).length;
  return `<button type="button" class="small" data-permissions="${esc(a.id)}" aria-label="Set permissions for ${esc(userName(a))}">Permissions${n ? " (" + n + ")" : ""}</button>`;
}

async function openPermissions(id) {
  if (!me?.is_head) return;
  const a = accountById(id);
  if (!a || a.is_head) return;
  closeUiModal();
  const root = document.createElement("div");
  root.id = "ui-modal-root";
  root.className = "modal-overlay ui-modal-overlay";
  root.innerHTML = `<div class="modal ui-modal permissions-modal" role="dialog" aria-modal="true" aria-labelledby="permissions-title">
    <h2 id="permissions-title">Permissions</h2>
    <p class="meta">${esc(userName(a))} · ${esc(roleLabel(a))}</p>
    <p class="meta">Choose the extra permissions for this account. Permissions that come with their current role stay as they are. Only the head admin can change roles or assign permissions.</p>
    <form id="permissions-form">
      <div class="msg" id="permissions-msg">Loading permissions…</div>
      <div id="permissions-groups" class="permissions-groups"></div>
      <div class="ui-modal-actions row permissions-actions">
        <button type="button" class="small" data-perm-clear disabled>Clear all</button>
        <span style="flex:1"></span>
        <button type="button" class="small" data-perm-cancel>Cancel</button>
        <button type="submit" class="primary small" disabled>Save permissions</button>
      </div>
    </form>
  </div>`;
  document.body.appendChild(root);
  document.body.classList.add("ui-modal-open");
  const form = root.querySelector("form");
  const msgEl = root.querySelector("#permissions-msg");
  const save = form.querySelector('[type="submit"]');
  const clear = form.querySelector("[data-perm-clear]");
  let saving = false;
  const done = () => { if (!saving) closeUiModal(); };
  root.querySelector("[data-perm-cancel]").onclick = done;
  root.addEventListener("click", e => { if (e.target === root) done(); });
  root.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); done(); }
  });
  root.querySelector("[data-perm-cancel]").focus();

  const { data, error } = await sb.from("account_permissions").select("permissions").eq("user_id", a.id).maybeSingle();
  if (!root.isConnected) return;
  if (error) {
    setMsg(msgEl, "Couldn't load permissions: " + error.message, "err");
    return;
  }
  const current = new Set(data?.permissions || []);
  const inherited = new Set(inheritedPermissions(a));
  root.querySelector("#permissions-groups").innerHTML = PERMISSION_GROUPS.map((g, gi) => `
    <fieldset class="permissions-group">
      <legend>${esc(g.title)}</legend>
      <div class="permissions-group-tools">
        <button type="button" class="small" data-perm-group="${gi}">Select all</button>
      </div>
      ${g.items.map(([key, label, desc]) => `
        <label class="permission-option">
          <input type="checkbox" name="permission" value="${esc(key)}"${current.has(key) ? " checked" : ""}>
          <span><b>${esc(label)}</b>${inherited.has(key) ? ' <span class="tag">included in role</span>' : ""}
          <span class="meta">${esc(desc)}</span></span>
        </label>`).join("")}
    </fieldset>`).join("");
  setMsg(msgEl, "");
  save.disabled = false;
  clear.disabled = false;
  clear.onclick = () => form.querySelectorAll('input[name="permission"]').forEach(c => { c.checked = false; });
  form.querySelectorAll("[data-perm-group]").forEach(btn => {
    btn.onclick = () => {
      const boxes = [...btn.closest("fieldset").querySelectorAll('input[name="permission"]')];
      const check = !boxes.every(c => c.checked);
      boxes.forEach(c => { c.checked = check; });
    };
  });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (saving) return;
    saving = true;
    save.disabled = true;
    const selected = [...form.querySelectorAll('input[name="permission"]:checked')].map(c => c.value);
    setMsg(msgEl, "Saving…");
    const { data: saved, error: saveError } = await sb.rpc("set_account_permissions", {
      p_user: a.id,
      p_permissions: selected
    });
    saving = false;
    save.disabled = false;
    if (saveError) {
      setMsg(msgEl, saveError.message || "Couldn't save permissions.", "err");
      return;
    }
    accountPermissionMap[a.id] = saved || selected;
    closeUiModal();
    setMsg(usermsg, "Saved permissions for " + userName(a) + ".", "ok");
    paintLists();
  });
}

document.addEventListener("click", e => {
  const btn = e.target.closest("button[data-permissions]");
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();
  openPermissions(btn.dataset.permissions);
});
