// shared stuff for every page
const THEME_KEY = "civmc_theme";
function getTheme() {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "light" ? "light" : "dark";
  } catch (e) { return "dark"; }
}
function applyTheme(theme) {
  const t = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", t);
  try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
  return t;
}
applyTheme(getTheme());

/* Inline icons for row actions (edit, delete, share, …). Stroke icons, currentColor. */
const UI_ICONS = {
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  refresh: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.5 13.5 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><path d="M2 2l20 20"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="m4.9 4.9 14.2 14.2"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>',
  table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/>',
  external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="m10 14 11-11"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98"/><path d="M15.41 6.51 8.59 10.49"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  starFill: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="currentColor" stroke="currentColor"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22V15"/>',
  reply: '<polyline points="9 17 4 12 9 7"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 16 14"/>',
  columns: '<rect x="3" y="3" width="7" height="18" rx="1"/><rect x="14" y="3" width="7" height="18" rx="1"/>',
  map: '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 7v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7"/><path d="M10 12h4"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>',
  bookmark: '<path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  logIn: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/>',
  userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  basket: '<path d="m15 11-1 9"/><path d="m19 11-4-7"/><path d="M2 11h20"/><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4"/><path d="M4.5 15.5h15"/><path d="m5 11 4-7"/><path d="m9 11 1 9"/>',
  delivery: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  wallet: '<path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15v-5"/><path d="M18 12h4v4h-4a2 2 0 0 1 0-4z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'
};
function uiIcon(name, size) {
  const body = UI_ICONS[name];
  if (!body) return "";
  const px = size || 16;
  return `<svg class="ui-ico" width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
/** Square icon button. opts: { tag, title, attrs, cls, danger, primary, on } */
function iconBtn(icon, opts) {
  const o = opts || {};
  const tag = o.tag === "a" ? "a" : "button";
  const cls = ["icon-btn", o.danger ? "danger" : "", o.primary ? "primary" : "", o.on ? "on" : "", o.cls || ""].filter(Boolean).join(" ");
  const title = o.title ? ` title="${esc(o.title)}" aria-label="${esc(o.title)}"` : "";
  const type = tag === "button" ? ' type="button"' : "";
  const extra = o.attrs ? " " + o.attrs : "";
  return `<${tag} class="${cls}"${type}${title}${extra}>${uiIcon(icon)}</${tag}>`;
}
function navDrawerLinkRow(icon, labelHtml) {
  return `<span class="nav-drawer-link-row">${uiIcon(icon)}<span class="nav-drawer-link-label">${labelHtml}</span></span>`;
}
function navDrawerLink(href, label, icon, extraCls, labelHtml) {
  const cls = ["nav-drawer-link", extraCls].filter(Boolean).join(" ");
  const lab = labelHtml != null ? labelHtml : esc(label);
  return `<a class="${cls}" href="${href}">${navDrawerLinkRow(icon, lab)}</a>`;
}
function navDrawerBtn(label, icon, extraCls, id) {
  const cls = ["nav-drawer-link", extraCls].filter(Boolean).join(" ");
  const idAttr = id ? ` id="${id}"` : "";
  return `<button type="button" class="${cls}"${idAttr}>${navDrawerLinkRow(icon, esc(label))}</button>`;
}
function navDrawerSep() {
  return '<div class="nav-drawer-sep" role="separator"></div>';
}
function navDrawerSection(title) {
  return `<div class="nav-drawer-section">${esc(title)}</div>`;
}
function navDrawerUserCard(profile, displayNameHtml, signedIn, href) {
  const avInner = profile
    ? avatarImg(profile, 32).replace('class="avatar"', 'class="avatar nav-drawer-avatar-img"')
    : '<span class="nav-drawer-avatar-fallback" aria-hidden="true">?</span>';
  const status = signedIn ? "Signed in" : "Guest";
  const inner = `<span class="slot md nav-drawer-avatar" aria-hidden="true">${avInner}</span>
    <div class="nav-drawer-card-meta">
      <span class="nav-drawer-card-label">${status}</span>
      <strong class="nav-drawer-card-name">${displayNameHtml}</strong>
    </div>`;
  // Signed in: the whole card is a link to your profile.
  if (href) return `<a class="nav-drawer-card nav-drawer-card-link" href="${href}" title="View your profile">${inner}</a>`;
  return `<div class="nav-drawer-card">${inner}</div>`;
}
function hydrateIcons(root) {
  const scope = root && root.querySelectorAll ? root : document;
  scope.querySelectorAll("[data-ico]").forEach(el => {
    if (el.querySelector(".ui-ico")) return;
    const svg = uiIcon(el.getAttribute("data-ico"));
    if (!svg) return;
    el.insertAdjacentHTML("afterbegin", svg);
    const label = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (label) el.classList.add("ico-label");
    else el.classList.add("icon-btn");
    if (!el.getAttribute("aria-label")) {
      const t = el.getAttribute("title") || label;
      if (t) el.setAttribute("aria-label", t);
    }
  });
}

function stillTimedOut(row) {
  if (!row || !row.timed_out) return false;
  if (!row.timed_out_until) return true;
  const t = new Date(row.timed_out_until).getTime();
  return Number.isFinite(t) && t > Date.now();
}
function timeoutUntilIso(hours) {
  if (hours == null) return null;
  const n = Number(hours);
  if (!(n > 0)) return null;
  return new Date(Date.now() + n * 3600000).toISOString();
}
function timeoutUntilLabel(row) {
  if (!stillTimedOut(row)) return "";
  if (!row.timed_out_until) return "until removed";
  return "until " + new Date(row.timed_out_until).toLocaleString();
}

/** Duration picker for timeouts. Returns { hours: number|null } or null if cancelled. null hours = until removed. */
function pickTimeoutDuration(opts) {
  const o = opts || {};
  closeUiModal();
  return new Promise(resolve => {
    const root = document.createElement("div");
    root.id = "ui-modal-root";
    root.className = "modal-overlay ui-modal-overlay";
    root.innerHTML = `<div class="modal ui-modal" role="dialog" aria-modal="true" aria-labelledby="ui-modal-title">
      <h2 id="ui-modal-title">${esc(o.title || "Timeout duration")}</h2>
      <p class="ui-modal-body">${esc(o.body || "How long should this stay timed out?")}</p>
      <div class="timeout-presets" role="group" aria-label="Duration">
        <button type="button" class="small" data-hours="1">1 hour</button>
        <button type="button" class="small" data-hours="24">1 day</button>
        <button type="button" class="small" data-hours="168">7 days</button>
        <button type="button" class="small primary" data-hours="">Until removed</button>
      </div>
      <div class="ui-modal-actions row">
        <button type="button" class="small" data-ui-cancel>${esc(o.cancelLabel || "Cancel")}</button>
      </div>
    </div>`;
    document.body.appendChild(root);
    document.body.classList.add("ui-modal-open");
    const done = v => { closeUiModal(); resolve(v); };
    root.querySelector("[data-ui-cancel]").onclick = () => done(null);
    root.addEventListener("click", e => {
      if (e.target === root) done(null);
      const btn = e.target.closest("[data-hours]");
      if (!btn) return;
      const raw = btn.getAttribute("data-hours");
      done({ hours: raw === "" ? null : Number(raw) });
    });
    root.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); done(null); }
    });
    root.querySelector("[data-ui-cancel]").focus();
  });
}

/** Clean folder URLs on GitHub Pages / custom domain (no *.html in the address bar). */
const PAGE_SLUGS = new Set([
  "home", "market", "buy-orders", "messages", "dashboard", "shops", "profile", "favourites",
  "settings", "moderation", "admin", "ads", "login", "signup", "welcome", "verify", "unknown",
  "deliveries", "basket", "wallet", "logs", "notifications", "import", "mod", "guides"
]);
const LEGACY_PAGE = {
  "index.html": "home",
  "market.html": "market",
  "dashboard.html": "dashboard",
  "shop.html": "shops",
  "profile.html": "profile",
  "favourites.html": "favourites",
  "settings.html": "settings",
  "mod.html": "moderation",
  "admin.html": "admin",
  "login.html": "login",
  "signup.html": "signup",
  "verify.html": "verify"
};
function siteBase() {
  const path = location.pathname || "/";
  if (path === "/civmc-shops" || path.startsWith("/civmc-shops/")) return "/civmc-shops";
  return "";
}
function currentPageSlug() {
  const parts = (location.pathname || "/").split("/").filter(Boolean);
  let i = 0;
  if (parts[0] === "civmc-shops") i = 1;
  let slug = (parts[i] || "home").toLowerCase();
  if (slug === "index.html") return "home";
  if (LEGACY_PAGE[slug]) return LEGACY_PAGE[slug];
  if (slug.endsWith(".html")) slug = slug.slice(0, -5);
  return PAGE_SLUGS.has(slug) ? slug : "home";
}
/** Build /home/, /shops/?id=1, etc. search: string|URLSearchParams|object; hash optional. */
function pageHref(slug, search, hash) {
  const s = String(slug || "home").replace(/^\/+|\/+$/g, "").toLowerCase();
  let q = "";
  if (search != null && search !== "") {
    if (typeof search === "string") q = search.startsWith("?") ? search : "?" + search;
    else {
      const ps = search instanceof URLSearchParams ? search : new URLSearchParams(search);
      const str = ps.toString();
      q = str ? "?" + str : "";
    }
  }
  let h = "";
  if (hash != null && hash !== "") h = String(hash).startsWith("#") ? String(hash) : "#" + hash;
  return siteBase() + "/" + s + "/" + q + h;
}
/** Canonical public site (custom domain). Used for share links + OG canonical URLs. */
const SITE_PUBLIC = "https://civshops.pengworld.net";
function sitePublicOrigin() {
  if (typeof location !== "undefined") {
    const h = location.hostname || "";
    if (h === "civshops.pengworld.net" || h === "pengdigit.github.io") {
      return h === "civshops.pengworld.net" ? SITE_PUBLIC : location.origin;
    }
  }
  return SITE_PUBLIC;
}
/** Absolute page URL on the live custom domain (always civshops.pengworld.net for shares). */
function absPageHref(slug, search, hash) {
  const rel = pageHref(slug, search, hash);
  if (/^https?:/i.test(rel)) return rel;
  // Strip project-page prefix so shares are /shops/?id=1 not /civmc-shops/shops/?id=1
  const path = rel.replace(/^\/civmc-shops(?=\/|$)/, "") || "/";
  return SITE_PUBLIC + (path.startsWith("/") ? path : "/" + path);
}
/** Login username for /profile/?name= URLs (lowercase). */
function profileUsername(p) {
  const u = String((p && (p.username || p.login_username)) || "").trim().toLowerCase();
  return /^[a-z0-9_]{3,20}$/.test(u) ? u : "";
}
function profileTabName(tab) {
  const t = String(tab || "").trim().toLowerCase();
  return t === "shops" || t === "courier" ? t : "";
}
/** Site-relative profile path. Uses the real /profile/ page so new accounts don't 404. */
function profilePath(p, idFallback, tab) {
  const search = {};
  const u = profileUsername(p);
  if (u) search.name = u;
  else {
    const id = (p && p.id) || idFallback;
    if (id) search.id = id;
  }
  const t = profileTabName(tab);
  if (t) search.tab = t;
  if (search.name || search.id) return pageHref("profile", search);
  return pageHref("profile");
}
/** Absolute share URL on civshops.pengworld.net */
function profileShareUrl(p, idFallback) {
  const u = profileUsername(p);
  if (u) return SITE_PUBLIC + "/profile/?name=" + encodeURIComponent(u);
  const id = (p && p.id) || idFallback;
  if (id) return SITE_PUBLIC + "/profile/?id=" + encodeURIComponent(String(id));
  return SITE_PUBLIC + "/profile/";
}
/** URL slug from a shop name: "PFA Exchange" → "pfa-exchange" */
function shopSlugBase(name) {
  let s = String(name || "");
  if (typeof stripCodes === "function") s = stripCodes(s);
  else s = s.replace(/[&§][0-9a-fk-or]/gi, "");
  s = s.toLowerCase().replace(/[''"`]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (!s || s === "index" || /^\d+$/.test(s)) return "";
  return s.slice(0, 48);
}
/** Public shop URL slug: always `{name-base}-{id}` so links never collide. */
function shopSlug(shop, peers) {
  if (!shop || shop.id == null) return "";
  const base = shopSlugBase(shop.name) || ("shop-" + shop.id);
  return base + "-" + shop.id;
}
/** Legacy bare name slug (no id suffix) for resolving old bookmarks. */
function shopSlugLegacyBase(shop) {
  if (!shop || shop.id == null) return "";
  return shopSlugBase(shop.name) || ("shop-" + shop.id);
}
let shopSlugPeerCache = null;
/** All non-archived shops (paginated) for legacy slug disambiguation. */
async function loadShopSlugPeers() {
  if (shopSlugPeerCache) return shopSlugPeerCache;
  const rows = [];
  const pageSize = 1000;
  let from = 0;
  while (true) {
    const { data, error } = await sb.from("shops")
      .select("id, name, city, nation, profiles!shops_owner_id_fkey(username, mc_username)")
      .eq("archived", false)
      .order("id")
      .range(from, from + pageSize - 1);
    if (error) break;
    const batch = data || [];
    rows.push(...batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }
  shopSlugPeerCache = rows;
  return shopSlugPeerCache;
}
/**
 * Site-relative shop path: /shops/pfa-exchange-1/
 * With a listing id: /shops/pfa-exchange-1/listing/25/ (static OG lander + deep link).
 */
function shopPath(shop, search, peers) {
  if (!shop || shop.id == null) return pageHref("shops");
  const slug = encodeURIComponent(shopSlug(shop, peers));
  const base = siteBase() + "/shops/" + slug + "/";
  if (search == null || search === "") return base;
  if (typeof search === "string") {
    return base + (search.startsWith("?") ? search : "?" + search);
  }
  const ps = search instanceof URLSearchParams ? new URLSearchParams(search) : new URLSearchParams(search);
  // Never put id in query when using slug path
  ps.delete("id");
  const listing = ps.get("listing");
  if (listing) {
    ps.delete("listing");
    let path = siteBase() + "/shops/" + slug + "/listing/" + encodeURIComponent(String(listing)) + "/";
    const str = ps.toString();
    if (str) path += "?" + str;
    return path;
  }
  const str = ps.toString();
  return str ? base + "?" + str : base;
}
function shopShareUrl(shop, search, peers) {
  if (!shop || shop.id == null) return SITE_PUBLIC + "/shops/";
  // Build from shopPath so listing deep links stay in sync (path form for OG landers).
  const rel = shopPath(shop, search, peers);
  if (rel.startsWith("http://") || rel.startsWith("https://")) return rel;
  return SITE_PUBLIC + (rel.startsWith("/") ? rel : "/" + rel);
}
/** Absolute listing share URL used by copy-link buttons + mod. */
function listingShareUrl(shop, listingId, peers) {
  if (!shop || shop.id == null || listingId == null || listingId === "") {
    return shopShareUrl(shop, null, peers);
  }
  return shopShareUrl(shop, { listing: listingId }, peers);
}
/**
 * Shareable URL on civshops.pengworld.net.
 * Shops: /shops/{name-slug}/ · Listings: /shops/{name-slug}/listing/{id}/ · Profiles: /profile/?name=
 * params: { shop, shopName, listing, profile, name, username, item, enchant, q, mode }
 */
function embedHref(params) {
  const p = params || {};
  if (p.shop != null && p.shop !== "" && typeof p.shop === "object") {
    return shopShareUrl(p.shop, p.listing != null ? { listing: p.listing } : null);
  }
  if (p.shopName || (p.shop != null && p.shop !== "" && isNaN(Number(p.shop)))) {
    const slug = shopSlugBase(p.shopName || p.shop) || String(p.shop);
    let url = SITE_PUBLIC + "/shops/" + encodeURIComponent(slug) + "/";
    if (p.listing != null && p.listing !== "") {
      url += "listing/" + encodeURIComponent(String(p.listing)) + "/";
    }
    return url;
  }
  if (p.shop != null && p.shop !== "") {
    const id = Number(p.shop);
    if (Number.isFinite(id)) {
      return shopShareUrl(
        { id, name: p.shopName || "" },
        p.listing != null ? { listing: p.listing } : null
      );
    }
    const slug = shopSlugBase(p.shopName || p.shop) || String(p.shop);
    let url = SITE_PUBLIC + "/shops/" + encodeURIComponent(slug) + "/";
    if (p.listing != null && p.listing !== "") {
      url += "listing/" + encodeURIComponent(String(p.listing)) + "/";
    }
    return url;
  }
  const uname = String(p.username || p.name || "").trim().toLowerCase();
  if (uname && /^[a-z0-9_]{3,20}$/.test(uname)) {
    return profileShareUrl({ username: uname });
  }
  if (p.profile) return profileShareUrl(null, p.profile);
  if (p.item) {
    const q = { item: p.item };
    if (p.enchant) q.enchant = p.enchant;
    return absPageHref("market", q);
  }
  if (p.q != null || p.mode) {
    const q = {};
    if (p.q) q.q = p.q;
    if (p.mode) q.mode = p.mode;
    return absPageHref("home", q);
  }
  return absPageHref("home");
}
/** Update <title> + Open Graph / Twitter tags for in-browser / some previews. */
function setPageMeta(opts) {
  const o = opts || {};
  if (o.title) document.title = o.title;
  const ensure = (attr, key, content) => {
    if (content == null || content === "") return;
    let el = document.head.querySelector("meta[" + attr + "=\"" + key + "\"]");
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  };
  if (o.title) {
    ensure("property", "og:title", o.title);
    ensure("name", "twitter:title", o.title);
  }
  if (o.description != null) {
    ensure("name", "description", o.description);
    ensure("property", "og:description", o.description);
    ensure("name", "twitter:description", o.description);
  }
  if (o.url) {
    ensure("property", "og:url", o.url);
    let link = document.head.querySelector("link[rel=\"canonical\"]");
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = o.url;
  }
  if (o.image) {
    ensure("property", "og:image", o.image);
    ensure("name", "twitter:image", o.image);
  }
  ensure("property", "og:type", "website");
  ensure("property", "og:site_name", "CivShops");
  ensure("name", "twitter:card", "summary");
  ensure("name", "theme-color", "#7fb35a");
}
function navPageKey() {
  const slug = currentPageSlug();
  if (slug === "home") return "find";
  if (slug === "market") return "market";
  if (slug === "buy-orders") return "buy-orders";
  if (slug === "deliveries") return "deliveries";
  if (slug === "basket") return "basket";
  if (slug === "wallet") return "wallet";
  if (slug === "mod") return "mod";
  return "";
}
const PFA_DISCORD_INVITE = "https://discord.com/invite/cNHvQb567c";
/** Store delivery, wallet, and courier jobs are open to signed-in players. */
function canUseDeliveries(p) {
  return !!p;
}
/** Pickup post offices and player delivery requests stay beta until the offices exist. */
function canUsePostOffices(p) {
  return !!(p && (p.is_head || p.deliveries_beta));
}
let _navProfileForLinks = null;
const PFA_PUBLIC = "https://pfa.pengworld.net";
function pfaBannerHtml() {
  const src = (typeof siteBase === "function" ? siteBase() : "") + "/pfa-banner.png";
  return `<a class="nav-pfa-banner" href="${PFA_PUBLIC}/" title="PFA"><img src="${src}" alt="PFA" width="200" height="400"></a>`;
}
function brandHtml() {
  return `<a class="brand" href="${pageHref("home")}"><span class="brand-mark" aria-hidden="true"></span><span class="brand-text">CivShops</span></a>`;
}
/** Icon-only nav links for Deliveries + Basket. `where` = "d" (desktop, in nav-left) or "m" (phone, top button row). */
function navDeliveryIconsHtml(where) {
  const k = navPageKey();
  const showDel = canUseDeliveries(_navProfileForLinks) || k === "deliveries" || k === "basket";
  if (!showDel) return "";
  const n = typeof basketCount === "function" ? basketCount() : 0;
  const cls = c => ["nav-ic", "nav-ic-" + where, c].filter(Boolean).join(" ");
  const delCls = cls(k === "deliveries" ? "nav-active" : "");
  const basketCls = cls([k === "basket" ? "nav-active" : "", n > 0 ? "has-items" : ""].filter(Boolean).join(" "));
  return (
    `<a href="${pageHref("deliveries")}" class="${delCls}" title="Deliveries" aria-label="Deliveries"${k === "deliveries" ? ' aria-current="page"' : ""}>${uiIcon("delivery", 20)}</a>` +
    `<a href="${pageHref("basket")}" class="${basketCls}" title="Basket" aria-label="Basket" data-basket-link${k === "basket" ? ' aria-current="page"' : ""}>${uiIcon("basket", 20)}` +
      `<span class="nav-ic-badge" data-basket-count${n <= 0 ? " hidden" : ""}>${n > 0 ? (n > 99 ? "99+" : n) : ""}</span></a>`
  );
}
function navBellHtml(unread) {
  const n = Number(unread) || 0;
  const badge = n > 0 ? `<span class="nav-note-badge" aria-hidden="true">${n > 9 ? "9+" : n}</span>` : "";
  const label = n > 0 ? `Notifications (${n} unread)` : "Notifications";
  return `<a class="nav-bell" href="${pageHref("notifications")}" title="${label}" aria-label="${label}">${uiIcon("bell", 20)}${badge}</a>`;
}
let buyOrdersNavAllowed = false;
let buyOrdersAccessCache = null;
async function refreshBuyOrdersAccess(session) {
  const uid = session?.user?.id || "";
  if (buyOrdersAccessCache && buyOrdersAccessCache.uid === uid && Date.now() - buyOrdersAccessCache.at < 30000) {
    buyOrdersNavAllowed = await buyOrdersAccessCache.promise;
    return;
  }
  const promise = (async () => {
    try {
      if (USE_MOCK) return false;
      const { data, error } = await sb.rpc("feature_access", { p_feature: "buy_orders" });
      return !error && !!data?.allowed;
    } catch (_) { return false; }
  })();
  buyOrdersAccessCache = { uid, at: Date.now(), promise };
  buyOrdersNavAllowed = await promise;
}
(function () {
  const style = document.createElement("style");
  style.textContent = ".nav-messages .nav-note-badge[hidden]{display:none!important}@media(max-width:640px){nav a.nav-messages{display:none}}";
  document.head.appendChild(style);
})();
UI_ICONS.messages = '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>';
let messagesNav = { uid: "", allowed: false, unread: 0, at: 0 };
let messagesNavTimer = null;
function messagesNavHref() { return pageHref("messages"); }
async function refreshMessagesAccess(session) {
  const uid = session?.user?.id || "";
  if (!uid || USE_MOCK) {
    messagesNav = { uid: "", allowed: false, unread: 0, at: 0 };
    return;
  }
  if (messagesNav.uid === uid && Date.now() - messagesNav.at < 15000) return;
  try {
    const { data, error } = await sb.rpc("feature_access", { p_feature: "messages" });
    const allowed = !error && !!data?.allowed;
    let unread = 0;
    if (allowed) {
      const r = await sb.rpc("chat", { p_action: "unread", p_data: {} });
      if (!r.error) unread = Number(r.data?.unread || 0);
    }
    const current = await getLocalSession();
    if ((current?.user?.id || "") !== uid) return;
    messagesNav = { uid, allowed, unread, at: Date.now() };
  } catch (_) {
    messagesNav = { uid, allowed: false, unread: 0, at: Date.now() };
  }
}
function navMessagesHtml() {
  if (!messagesNav.allowed) return "";
  const n = messagesNav.unread;
  const label = n ? `Messages (${n} unread)` : "Messages";
  return `<a class="nav-bell nav-messages" href="${esc(messagesNavHref())}" title="${label}" aria-label="${label}">${uiIcon("messages", 20)}<span class="nav-note-badge" aria-hidden="true"${n ? "" : " hidden"}>${n > 9 ? "9+" : n}</span></a>`;
}
function updateMessagesNav(unread) {
  messagesNav.unread = Number(unread) || 0;
  const n = messagesNav.unread;
  document.querySelectorAll(".nav-messages").forEach(el => {
    const label = n ? `Messages (${n} unread)` : "Messages";
    el.title = label;
    el.setAttribute("aria-label", label);
    const badge = el.querySelector(".nav-note-badge");
    if (badge) { badge.hidden = !n; badge.textContent = n > 9 ? "9+" : String(n); }
  });
  document.querySelectorAll("[data-messages-drawer]").forEach(el => {
    el.textContent = n ? `Messages (${n})` : "Messages";
  });
}
function startMessagesNavPolling() {
  if (messagesNavTimer) return;
  messagesNavTimer = setInterval(async () => {
    if (document.hidden || !messagesNav.allowed) return;
    try {
      const session = await getLocalSession();
      if (!session || session.user.id !== messagesNav.uid) {
        document.querySelectorAll(".nav-messages,.nav-messages-drawer").forEach(el => el.remove());
        messagesNav = { uid: "", allowed: false, unread: 0, at: 0 };
        return;
      }
      const { data, error } = await sb.rpc("chat", { p_action: "unread", p_data: {} });
      if (!error) updateMessagesNav(data?.unread || 0);
    } catch (_) {}
  }, 20000);
}

async function addProfileMessageActions(container, person) {
  if (!container || !person?.id) return;
  try {
    const session = await getLocalSession();
    if (!session || session.user.id === person.id || USE_MOCK) return;
    await refreshMessagesAccess(session);
    if (!messagesNav.allowed || messagesNav.uid !== session.user.id) return;
    const { data, error } = await sb.rpc("chat", { p_action: "contact", p_data: { user_id: person.id } });
    if (error || !data?.allowed || !container.isConnected) return;
    container.querySelectorAll("[data-profile-message]").forEach(el => el.remove());
    const discord = /^\d{15,22}$/.test(String(person.discord_id || ""))
      ? `<a class="small" data-profile-message href="https://discord.com/users/${esc(person.discord_id)}" target="_blank" rel="noopener noreferrer">Open Discord profile</a>` : "";
    container.insertAdjacentHTML("afterbegin",
      `<a class="primary small" data-profile-message href="${esc(pageHref("messages", { to: person.id }))}">Message</a> ${discord}`);
    container.hidden = false;
  } catch (_) {}
}

function navLeftHtml() {
  const k = navPageKey();
  return '<span class="nav-left">' +
    `<a href="${pageHref("home")}"${k === "find" ? ' class="nav-active" aria-current="page"' : ""}>Find shops</a>` +
    `<a href="${pageHref("market")}"${k === "market" ? ' class="nav-active" aria-current="page"' : ""}>Market</a>` +
    (buyOrdersNavAllowed ? `<a href="${pageHref("buy-orders")}"${k === "buy-orders" ? ' class="nav-active" aria-current="page"' : ""}>Buy orders</a>` : "") +
    `<a href="${pageHref("mod")}"${k === "mod" ? ' class="nav-active" aria-current="page"' : ""}>Mod</a>` +
    navDeliveryIconsHtml("d") +
    "</span>";
}
function navDiscordHtml() {
  const icon =
    '<svg class="nav-discord-icon" viewBox="0 0 127.14 96.36" aria-hidden="true" focusable="false">' +
      '<path fill="currentColor" d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.62,77.62,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z"/>' +
    '</svg>';
  return (
    `<a class="nav-discord-btn" href="${PFA_DISCORD_INVITE}" target="_blank" rel="noopener noreferrer" aria-label="Join Discord">` +
      icon +
      '<span class="nav-discord-label">Discord</span>' +
    '</a>'
  );
}
// Page-transition + prefetch niceties (progressive: browsers without support just skip them).
(function () {
  try {
    if ("onpagereveal" in window) document.documentElement.classList.add("has-vt");
    if (HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules")) {
      const sr = document.createElement("script");
      sr.type = "speculationrules";
      sr.textContent = JSON.stringify({
        prefetch: [{ where: { and: [{ href_matches: "/*" }, { not: { selector_matches: "[data-no-prefetch], [download], [target=_blank]" } }] }, eagerness: "moderate" }]
      });
      document.head.appendChild(sr);
    }
  } catch (e) {}
})();
/** Last known nav state for this user, so the first paint already has the final layout (no jump). */
function readNavHint() {
  try {
    const raw = localStorage.getItem("civshops_nav_hint");
    if (!raw || typeof SUPABASE_URL === "undefined") return null;
    const h = JSON.parse(raw);
    const key = "sb-" + new URL(SUPABASE_URL).hostname.split(".")[0] + "-auth-token";
    const tok = JSON.parse(localStorage.getItem(key) || "null");
    const uid = tok && ((tok.user && tok.user.id) || (tok.currentSession && tok.currentSession.user && tok.currentSession.user.id));
    if (!uid || uid !== h.uid || Date.now() - h.t > 7 * 86400000) return null;
    return h;
  } catch (e) { return null; }
}
function saveNavHint(uid, del, unread, drawer) {
  try { localStorage.setItem("civshops_nav_hint", JSON.stringify({ uid, del: !!del, unread: unread || 0, drawer, t: Date.now() })); } catch (e) {}
}
// Draw a basic nav straight away, so a page is never left without links even if something below fails.
(function () {
  const nav = document.getElementById("nav");
  if (!nav) return;
  const hint = readNavHint();
  if (hint) {
    _navProfileForLinks = { id: hint.uid, deliveries_beta: !!hint.del };
    nav.classList.add("nav-logged");
  } else {
    nav.classList.remove("nav-logged");
  }
  nav.innerHTML =
    brandHtml() +
    navLeftHtml() +
    '<span class="nav-right">' +
      navDeliveryIconsHtml("m") +
      (hint ? navBellHtml(hint.unread) : "") +
      navDiscordHtml() +
      '<button type="button" class="nav-menu-btn" id="nav-menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="nav-drawer">' +
        '<span class="nav-burger" aria-hidden="true"><span></span><span></span><span></span></span>' +
      '</button>' +
    '</span>';
  ensureNavChrome();
  paintNavDrawer(hint && hint.drawer ? hint.drawer : (
    navDrawerLink(pageHref("login"), "Log in", "logIn") +
    navDrawerLink(pageHref("signup"), "Sign up", "userPlus", "nav-drawer-primary") +
    navDrawerSep() +
    navDrawerSection("Help") +
    navDrawerLink(pageHref("guides"), "Guides", "book")
  ));
  wireNavMenu();
})();

function ensureNavChrome() {
  if (!document.getElementById("nav-backdrop")) {
    const backdrop = document.createElement("div");
    backdrop.id = "nav-backdrop";
    backdrop.className = "nav-backdrop";
    backdrop.hidden = true;
    document.body.appendChild(backdrop);
  }
  if (!document.getElementById("nav-drawer")) {
    const drawer = document.createElement("aside");
    drawer.id = "nav-drawer";
    drawer.className = "nav-drawer";
    drawer.setAttribute("aria-hidden", "true");
    drawer.setAttribute("aria-label", "Account menu");
    drawer.innerHTML =
      '<div class="nav-drawer-head">' +
        '<span class="nav-drawer-title">Menu</span>' +
        '<button type="button" class="nav-drawer-close" id="nav-drawer-close" aria-label="Close menu">&times;</button>' +
      '</div>' +
      '<div class="nav-drawer-body" id="nav-drawer-body"></div>';
    document.body.appendChild(drawer);
  }
}

function paintNavDrawer(html) {
  ensureNavChrome();
  const body = document.getElementById("nav-drawer-body");
  if (body) body.innerHTML = html;
}

function setNavMenuOpen(open) {
  const btn = document.getElementById("nav-menu-btn");
  const drawer = document.getElementById("nav-drawer");
  const backdrop = document.getElementById("nav-backdrop");
  if (!drawer || !backdrop) return;
  document.body.classList.toggle("nav-menu-open", open);
  drawer.classList.toggle("open", open);
  drawer.setAttribute("aria-hidden", open ? "false" : "true");
  backdrop.hidden = !open;
  backdrop.classList.toggle("open", open);
  if (btn) {
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    btn.classList.toggle("open", open);
  }
  if (open) {
    const close = document.getElementById("nav-drawer-close");
    if (close) close.focus();
  }
}

function wireNavMenu() {
  ensureNavChrome();
  const btn = document.getElementById("nav-menu-btn");
  const backdrop = document.getElementById("nav-backdrop");
  const close = document.getElementById("nav-drawer-close");
  if (btn && !btn.dataset.wired) {
    btn.dataset.wired = "1";
    btn.addEventListener("click", () => {
      setNavMenuOpen(!document.body.classList.contains("nav-menu-open"));
    });
  }
  if (backdrop && !backdrop.dataset.wired) {
    backdrop.dataset.wired = "1";
    backdrop.addEventListener("click", () => setNavMenuOpen(false));
  }
  if (close && !close.dataset.wired) {
    close.dataset.wired = "1";
    close.addEventListener("click", () => setNavMenuOpen(false));
  }
  if (!document.documentElement.dataset.navEscWired) {
    document.documentElement.dataset.navEscWired = "1";
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && document.body.classList.contains("nav-menu-open")) {
        e.preventDefault();
        setNavMenuOpen(false);
        const menuBtn = document.getElementById("nav-menu-btn");
        if (menuBtn) menuBtn.focus();
      }
    });
  }
}
const HEAD_SHARE_KEY = "civshops_head_share";
function headShareOn() {
  try { return localStorage.getItem(HEAD_SHARE_KEY) === "1"; } catch (e) { return false; }
}
function setHeadShare(on) {
  try {
    if (on) localStorage.setItem(HEAD_SHARE_KEY, "1");
    else localStorage.removeItem(HEAD_SHARE_KEY);
  } catch (e) {}
}
function authStorageKey() {
  try { return "sb-" + new URL(SUPABASE_URL).hostname.split(".")[0] + "-auth-token"; }
  catch (e) { return "sb-auth-token"; }
}
/** Shared pengworld.net login. CivShops only uses it for the head admin. */
function pengworldAuthStorage() {
  const host = typeof location !== "undefined" ? (location.hostname || "") : "";
  const shared = host === "pengworld.net" || host.endsWith(".pengworld.net");
  const CHUNK = 1400;
  const prefix = "pwauth.";
  const outName = "pwauth.out";
  function cookieGet(name) {
    const raw = "; " + (document.cookie || "");
    const parts = raw.split("; " + name + "=");
    if (parts.length < 2) return null;
    try { return decodeURIComponent(parts.pop().split(";").shift()); } catch (e) { return null; }
  }
  function cookieSet(name, value, maxAge) {
    let s = name + "=" + encodeURIComponent(value) + "; Path=/; SameSite=Lax";
    if (shared) s += "; Domain=.pengworld.net";
    if (location.protocol === "https:") s += "; Secure";
    if (maxAge != null) s += "; Max-Age=" + maxAge;
    document.cookie = s;
  }
  function cookieClear(name) {
    cookieSet(name, "", 0);
    if (shared) document.cookie = name + "=; Path=/; Max-Age=0; SameSite=Lax";
  }
  function clearChunks(key) {
    const n = Number(cookieGet(prefix + key + ".n") || "0");
    for (let i = 0; i < Math.max(n, 12); i++) cookieClear(prefix + key + "." + i);
    cookieClear(prefix + key + ".n");
  }
  function readChunks(key) {
    const n = Number(cookieGet(prefix + key + ".n") || "0");
    if (!n) return null;
    let out = "";
    for (let i = 0; i < n; i++) {
      const part = cookieGet(prefix + key + "." + i);
      if (part == null) return null;
      out += part;
    }
    return out;
  }
  function writeChunks(key, value) {
    clearChunks(key);
    const n = Math.max(1, Math.ceil(String(value).length / CHUNK));
    const ttl = 60 * 60 * 24 * 400;
    for (let i = 0; i < n; i++) cookieSet(prefix + key + "." + i, String(value).slice(i * CHUNK, (i + 1) * CHUNK), ttl);
    cookieSet(prefix + key + ".n", String(n), ttl);
  }
  window.pengworldWriteSession = function (key, value) {
    if (!shared || !value) return;
    try { writeChunks(key, value); cookieClear(outName); } catch (e) {}
  };
  window.pengworldClearSession = function (key) {
    if (!shared) return;
    try { clearChunks(key); cookieSet(outName, "1", 60 * 60 * 24 * 400); } catch (e) {}
  };
  return {
    getItem(key) {
      let local = null;
      try { local = localStorage.getItem(key); } catch (e) {}
      if (!shared) return local;
      try {
        if (headShareOn()) {
          if (cookieGet(outName) === "1") {
            try { localStorage.removeItem(key); } catch (e) {}
            return null;
          }
          const cookie = readChunks(key);
          if (cookie != null) {
            try { localStorage.setItem(key, cookie); } catch (e) {}
            return cookie;
          }
        } else if (!local && cookieGet(outName) !== "1") {
          const cookie = readChunks(key);
          if (cookie != null) {
            window._civshopsProvisionalShare = true;
            return cookie;
          }
        }
      } catch (e) {}
      return local;
    },
    setItem(key, value) {
      try { localStorage.setItem(key, value); } catch (e) {}
      if (shared && headShareOn()) {
        try { writeChunks(key, value); cookieClear(outName); } catch (e) {}
      }
    },
    removeItem(key) {
      try { localStorage.removeItem(key); } catch (e) {}
      if (shared && headShareOn()) {
        try { clearChunks(key); cookieSet(outName, "1", 60 * 60 * 24 * 400); } catch (e) {}
      }
      setHeadShare(false);
    }
  };
}
async function syncHeadShare(session, profile) {
  const head = !!(session && profile && profile.is_head && !stillTimedOut(profile));
  if (head) {
    setHeadShare(true);
    window._civshopsProvisionalShare = false;
    try {
      const key = authStorageKey();
      const raw = localStorage.getItem(key);
      if (raw && typeof window.pengworldWriteSession === "function") window.pengworldWriteSession(key, raw);
    } catch (e) {}
    return true;
  }
  if (window._civshopsProvisionalShare) {
    window._civshopsProvisionalShare = false;
    setHeadShare(false);
    try { await sb.auth.signOut({ scope: "local" }); } catch (e) {}
    try { localStorage.removeItem(authStorageKey()); } catch (e) {}
    return false;
  }
  setHeadShare(false);
  return true;
}
let sb;
try {
  sb = USE_MOCK ? mockClient() : supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { storage: pengworldAuthStorage(), persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
} catch (e) { console.error(e); }
// users log in with a username, supabase wants an email, so we fake one
const FAKE_DOMAIN = "@civmc.local";
const STALE_DAYS = 30;
const MAP_BASE = "https://map.civinfo.net/";
let hadSession = false;

function esc(s) {
  // escapes quotes too, so it's safe inside attributes like src="..."
  return String(s ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function norm(s) { return s.trim().toLowerCase().replace(/\s+/g, " "); }

function directoryAdDefaultDoc(kind) {
  const mod = kind === "mod";
  const w = mod ? 280 : 420;
  const h = mod ? 70 : 110;
  const imgW = mod ? 70 : 110;
  const contentW = w - imgW - 12;
  const pad = mod ? 2 : 4;
  return {
    w,
    h,
    bg: "transparent",
    elements: [
      { id: "bg", type: "box", x: pad, y: pad, w: w - pad * 2, h: h - pad * 2, fill: "#1E211C", stroke: "#4A5A3E" },
      { id: "hero", type: "image", x: w - imgW, y: 0, w: imgW, h, src: "", fill: "#242722", stroke: "#4A5A3E" },
      { id: "title", type: "text", x: 10, y: 10, w: contentW - 10, h: 18, text: "Advertise your shop", color: "#E6E4DA", size: mod ? 1 : 1.25 },
      { id: "body", type: "text", x: 10, y: 30, w: contentW - 10, h: 18, text: "Server events, markets, and shop specials.", color: "#AEB7A5", size: 1 },
      { id: "cta", type: "button", x: 10, y: mod ? 50 : 78, w: 82, h: 18, label: "Visit", href: "/home/", style: "primary" }
    ]
  };
}

function directoryAdColor(value, fallback) {
  const s = String(value || "").trim();
  return /^#[0-9a-f]{6}$/i.test(s) ? s : fallback;
}

function normalizeDirectoryAdDoc(raw, kind) {
  const base = directoryAdDefaultDoc(kind);
  const src = raw && typeof raw === "object" ? raw : {};
  const doc = {
    w: Math.max(80, Math.min(900, Number(src.w) || base.w)),
    h: Math.max(40, Math.min(500, Number(src.h) || base.h)),
    bg: directoryAdColor(src.bg, base.bg),
    elements: []
  };
  const els = Array.isArray(src.elements) ? src.elements : [];
  doc.elements = els.slice(0, 40).map((el, i) => {
    const type = ["text", "box", "button", "image"].includes(el && el.type) ? el.type : "text";
    return {
      id: String((el && el.id) || (type + "-" + i)), type,
      x: Number(el && el.x) || 0, y: Number(el && el.y) || 0,
      w: Math.max(4, Number(el && el.w) || (type === "button" ? 80 : 120)),
      h: Math.max(4, Number(el && el.h) || (type === "text" ? 16 : 24)),
      text: String((el && el.text) || ""), label: String((el && el.label) || "Button"),
      href: String((el && el.href) || ""), src: String((el && el.src) || ""),
      color: directoryAdColor(el && el.color, "#E6E4DA"),
      fill: directoryAdColor(el && el.fill, "#242722"),
      stroke: directoryAdColor(el && el.stroke, "#4A5A3E"),
      size: Math.max(.7, Math.min(3, Number(el && el.size) || 1)),
      style: (el && el.style) === "ghost" ? "ghost" : "primary"
    };
  });
  migrateDirectoryAdDocBg(doc);
  return doc;
}

/** Older layouts used doc.bg / full-bleed boxes; map to a resizable bg element. */
function migrateDirectoryAdDocBg(doc) {
  const hasBgEl = doc.elements.some(e => e && e.id === "bg" && e.type === "box");
  if (!hasBgEl && !directoryAdBgIsTransparent(doc.bg)) {
    doc.elements.unshift({
      id: "bg", type: "box", x: 0, y: 0, w: doc.w, h: doc.h,
      text: "", label: "Button", href: "", src: "",
      color: "#E6E4DA", fill: doc.bg, stroke: "#4A5A3E", size: 1, style: "primary"
    });
  }
  if (hasBgEl || !directoryAdBgIsTransparent(doc.bg)) doc.bg = "transparent";
}

function directoryAdElementPaintRank(el) {
  if (!el) return 3;
  if (el.id === "bg") return 0;
  if (el.type === "box") return 1;
  return 2;
}

function directoryAdElementsInPaintOrder(elements) {
  const list = Array.isArray(elements) ? elements.slice() : [];
  list.sort((a, b) => directoryAdElementPaintRank(a) - directoryAdElementPaintRank(b));
  return list;
}

function directoryAdHref(href) {
  const h = String(href || "").trim();
  if (!h) return "";
  try { const u = new URL(h, location.origin); return /^https?:$/.test(u.protocol) ? u.href : ""; }
  catch (e) { return ""; }
}

function directoryAdImageSrc(src) {
  const s = String(src || "").trim();
  if (!s) return "";
  if (!/^https?:\/\//i.test(s) && s.includes("/")) {
    try { return publicUrl(s.replace(/^uploads\//, "")); } catch (e) { /* fall through */ }
  }
  try { const u = new URL(s, location.origin); return /^https?:$/.test(u.protocol) ? u.href : ""; }
  catch (e) { return ""; }
}

function directoryAdBgIsTransparent(bg) {
  const s = String(bg || "").trim().toLowerCase();
  return !s || s === "transparent" || s === "none";
}

function renderDirectoryAdCanvas(target, rawDoc, opts = {}) {
  if (!target) return null;
  const doc = normalizeDirectoryAdDoc(rawDoc, opts.kind || "web");
  const onFind = target.classList.contains("find-directory-ad");
  target.innerHTML = "";
  target.classList.add("directory-ad-slot-ready");
  const fitW = Math.max(1, opts.fitWidth || target.clientWidth || doc.w);
  const fitH = Math.max(1, opts.fitHeight || target.clientHeight || doc.h);
  const scale = Math.min(fitW / doc.w, fitH / doc.h, opts.maxScale || 1.6);
  const outer = document.createElement("div");
  outer.className = "directory-ad-canvas";
  outer.style.width = doc.w + "px";
  outer.style.height = doc.h + "px";
  outer.style.background = directoryAdBgIsTransparent(doc.bg) ? "transparent" : doc.bg;
  outer.style.transform = "scale(" + scale + ")";
  outer.style.transformOrigin = "top left";
  target.style.minHeight = Math.ceil(doc.h * scale) + "px";
  target.style.height = Math.ceil(doc.h * scale) + "px";
  target.appendChild(outer);
  for (const el of directoryAdElementsInPaintOrder(doc.elements)) {
    if (onFind && el.type === "image" && !directoryAdImageSrc(el.src)) continue;
    const node = el.type === "button" ? document.createElement("a") : document.createElement("div");
    node.className = "directory-ad-el directory-ad-el-" + el.type + (el.style === "ghost" ? " is-ghost" : "");
    node.style.left = el.x + "px"; node.style.top = el.y + "px";
    node.style.width = el.w + "px"; node.style.height = el.h + "px";
    node.style.color = el.color; node.style.fontSize = (10 * el.size) + "px";
    if (el.type === "box") { node.style.background = el.fill; node.style.borderColor = el.stroke; }
    else if (el.type === "button") {
      node.textContent = el.label; node.href = directoryAdHref(el.href) || "#"; node.target = "_blank"; node.rel = "noopener noreferrer";
      if (!directoryAdHref(el.href)) node.setAttribute("aria-disabled", "true");
    } else if (el.type === "image") {
      const img = document.createElement("img"); img.alt = ""; img.src = directoryAdImageSrc(el.src); node.appendChild(img);
    } else node.textContent = el.text;
    if (opts.decorateElement) opts.decorateElement(node, el, doc);
    outer.appendChild(node);
  }
  return { doc, scale, outer };
}

async function fetchActiveDirectoryAds(limit = 3) {
  const now = new Date().toISOString();
  const { data, error } = await sb.from("directory_ads")
    .select("id,title,starts_at,ends_at,enabled,priority,layout_web,layout_mod,created_at,updated_at")
    .eq("enabled", true).lte("starts_at", now).gt("ends_at", now)
    .order("priority", { ascending: false }).order("created_at", { ascending: false }).limit(limit);
  if (error) throw error;
  return data || [];
}

async function loadDirectoryAdSlot(slot, kind = "web") {
  if (!slot) return;
  try {
    const ads = await fetchActiveDirectoryAds(3);
    if (!ads.length) { slot.innerHTML = ""; slot.hidden = true; return; }
    const ad = ads.length === 1 ? ads[0] : ads[Math.floor(Date.now() / 15000) % ads.length];
    slot.hidden = false;
    slot.title = ad.title || "Directory ad";
    const canvasOpts = { kind };
    if (slot.classList.contains("find-directory-ad")) {
      canvasOpts.fitHeight = 110;
      canvasOpts.maxScale = 1;
    }
    renderDirectoryAdCanvas(slot, kind === "mod" ? ad.layout_mod : ad.layout_web, canvasOpts);
  } catch (e) { console.warn("directory ads", e); slot.hidden = true; }
}

function daysAgo(ts) { return Math.floor((Date.now() - new Date(ts).getTime()) / 86400000); }
function agoText(ts) {
  const d = daysAgo(ts);
  if (d <= 0) return "today";
  if (d === 1) return "yesterday";
  return d + " days ago";
}
// Colour-coded "updated …" for listings: fresh = green, week+ = red
function updatedHtml(ts, opts) {
  if (!ts) return "";
  const d = daysAgo(ts);
  const cls = d <= 1 ? "fresh" : d < 7 ? "aging" : "stale-age";
  const prefix = (opts && opts.prefix === false) ? "" : "updated ";
  return `<span class="updated ${cls}" title="${esc(fmtDate(ts))}">${prefix}${agoText(ts)}</span>`;
}
function fmtDate(ts) { return ts ? new Date(ts).toLocaleString() : "never"; }

function fillItemList() {
  const dl = document.getElementById("items");
  if (!dl || typeof ITEMS === "undefined") return;
  dl.innerHTML = ITEMS.map(i => `<option value="${esc(i)}">`).join("");
}

// ------------------------------------------------------------ items, units, deals
// item textures: the item "oak boat" is Minecraft_Items/oak_boat.png (folder name must match EXACTLY, GitHub Pages is case-sensitive)
// Always resolve from the site root. Pretty URLs (/shops/{slug}/, /profile/{user}/) are two levels deep, so "../Minecraft_Items" would miss.
// Civ slang / compound spellings → Minecraft_Items file stem (spaces; turned into _ for the PNG).
// Keep in sync with mod ItemIcons.stackFor aliases.
const ITEM_IMG_ALIAS = {
  essence: "ender eye",
  player_essence: "ender eye",
  slime: "slime ball",
  slimeball: "slime ball",
  slime_ball: "slime ball",
  enderpearl: "ender pearl",
  ender_pearl: "ender pearl",
  sugarcane: "sugar cane",
  sugar_cane: "sugar cane",
  lapis: "lapis lazuli",
  lapis_lazuli: "lapis lazuli",
  grass: "grass block",
  grass_block: "grass block",
  empty_map: "map",
  fossil: "prismarine shard",
  fossils: "prismarine shard",
};
const itemImg = name => {
  const key = norm(String(name || "").replace(/ \(custom\)$/, ""));
  // Also match aliases keyed with underscores (DB sometimes stores slime_ball).
  const file = ITEM_IMG_ALIAS[key] || ITEM_IMG_ALIAS[key.replace(/ /g, "_")] || key;
  const filePart = encodeURIComponent(file.replace(/ /g, "_")) + ".png";
  const path = siteBase() + "/Minecraft_Items/" + filePart;
  try {
    return new URL(path, location.origin).href;
  } catch (e) {
    return path;
  }
};
function itemIcon(name, big) {
  // inventory-slot tile around the texture; missing textures just disappear
  const cls = big ? "icon-lg" : "icon";
  const slot = big ? "md" : "sm";
  return `<span class="slot ${slot}"><img class="${cls}" src="${esc(itemImg(name))}" alt="" loading="lazy" decoding="async" onerror="this.parentElement.remove()"></span>`;
}

// How many raw items one unit is.
// CI = 64 items (1 stack); CS = 64 CI = 4096 items (64 stacks).
const UNIT_MULT = { "": 1, ci: 64, cs: 4096 };
// What counts as money for the "best deal" sort / market rates. Diamonds only.
const CURRENCY = { "diamond": 1 };

const rawCount = (amount, unit) => Number(amount || 0) * (UNIT_MULT[String(unit || "").toLowerCase()] || 1);

/** Format a raw item count with CI/CS when it divides cleanly (for order summaries). */
function formatRawItems(raw) {
  const n = Math.round(Number(raw) || 0);
  if (n <= 0) return "0";
  if (n % 4096 === 0) return `${n / 4096} CS (${n})`;
  if (n % 64 === 0 && n >= 64) return `${n / 64} CI (${n})`;
  return String(n);
}

// "[icon] 2 CS diamond"
function itemText(amount, name, unit, big) {
  return `<span class="itemline">${itemIcon(name, big)}<b>${amount}${unit ? " " + esc(unit.toUpperCase()) : ""} ${esc(name)}</b></span>`;
}

/** Diamond pay line using a bare diamond PNG (no inventory-slot background). */
function diamondPayHtml(amount, opts) {
  const o = opts || {};
  const n = Number(amount);
  const s = Number.isFinite(n) ? String(Math.round(n * 10000) / 10000) : String(amount ?? "");
  const strong = o.strong ? "strong" : "span";
  const cls = o.big ? "dia-ico dia-ico-lg" : "dia-ico";
  return `<span class="dia-pay"><img class="${cls}" src="${esc(itemImg("diamond"))}" alt="" onerror="this.remove()"><${strong}>${esc(s)}d</${strong}></span>`;
}

function isBundleItem(name) {
  return /\bbundle\b/i.test(String(name || ""));
}

/** Items that can carry listing-level enchants (not bundles - those use per-slot enchants). */
function isEnchantableItem(name) {
  const n = String(name || "").toLowerCase().trim();
  if (!n || isBundleItem(n)) return false;
  if (n === "enchanted book" || n === "book") return true;
  // Word-boundary patterns: \baxe\b does not match inside "pickaxe".
  if (/\b(helmet|chestplate|leggings|boots|sword|pickaxe|axe|shovel|hoe)\b/.test(n)) return true;
  return /^(bow|crossbow|trident|mace|shield|elytra|fishing rod|shears|flint and steel|carrot on a stick|warped fungus on a stick|brush|turtle shell)$/.test(n);
}

function normalizeListingNotes(raw) {
  const t = String(raw == null ? "" : raw).trim();
  if (!t) return null;
  return t.length > 400 ? t.slice(0, 400) : t;
}

function normalizeListingEnchants(raw) {
  const t = String(raw == null ? "" : raw).trim().replace(/\s+/g, " ");
  if (!t) return null;
  return t.length > 300 ? t.slice(0, 300) : t;
}

/** Split listing.enchants blobs into individual tokens ("Protection IV, Silk Touch"). */
function parseEnchantTokens(raw) {
  return String(raw || "")
    .split(/\s*,\s*/)
    .map(s => s.trim().replace(/\s+/g, " "))
    .filter(Boolean);
}

// ---- market enchant modes (item detail filters on /market/)
// Matching: listing must include every required enchant (name + level as used on site)
// and none of the forbidden ones. Extra non-forbidden enchants are OK.
const _ENCHANT_ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };

/** Parse "Protection IV" / "protection 4" / "Silk Touch" → { name, level }. */
function parseEnchantEntry(token) {
  const t = String(token || "").trim().replace(/\s+/g, " ");
  if (!t) return null;
  const m = t.match(/^(.*?)(?:\s+(?:([ivxlcdm]+)|(\d+)))$/i);
  if (m) {
    const name = m[1].trim().toLowerCase();
    if (!name) return null;
    let level = 1;
    if (m[3]) level = parseInt(m[3], 10) || 1;
    else if (m[2]) level = _ENCHANT_ROMAN[m[2].toLowerCase()] || 1;
    return { name, level };
  }
  return { name: t.toLowerCase(), level: 1 };
}

/** Map of enchant name (lower) → max level found on the listing. */
function listingEnchantMap(listing) {
  const map = new Map();
  parseEnchantTokens(listing && listing.enchants).forEach(tok => {
    const e = parseEnchantEntry(tok);
    if (!e) return;
    const prev = map.get(e.name) || 0;
    if (e.level >= prev) map.set(e.name, e.level);
  });
  return map;
}

function listingHasEnchant(map, name, minLevel, exact) {
  const lv = map.get(String(name).toLowerCase());
  if (lv == null) return false;
  if (exact) return lv === (minLevel || 1);
  return minLevel == null || minLevel <= 1 ? true : lv >= minLevel;
}

/** True when the needle names a level, such as "Fortune III" or "efficiency 5". */
function enchantNeedleSpecifiesLevel(needle) {
  return /\s(?:[ivxlcdm]+|\d+)\s*$/i.test(String(needle || "").trim());
}

/**
 * Every comma-separated needle must be present.
 * A bare name matches any level. A named level must be at least that level.
 */
function listingMatchesEnchantNeedles(listing, raw) {
  const text = String(raw || "").trim();
  if (!text) return true;
  const needles = text.includes(",")
    ? text.split(",").map(s => s.trim()).filter(Boolean)
    : [text];
  const map = listingEnchantMap(listing);
  return needles.every(needle => {
    const parsed = parseEnchantEntry(needle);
    if (!parsed || !parsed.name) return false;
    const min = enchantNeedleSpecifiesLevel(needle) ? parsed.level : 1;
    return listingHasEnchant(map, parsed.name, min);
  });
}

function enchantTitleCase(name) {
  return String(name || "").replace(/\b\w/g, c => c.toUpperCase());
}

function enchantLevelLabel(level) {
  return ["", "", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][level] || String(level || "");
}

/** Base enchant name for an API search. Levels are checked after the rows load. */
function enchantApiTerm(needle) {
  const parsed = typeof parseEnchantEntry === "function" ? parseEnchantEntry(needle) : null;
  return (parsed && parsed.name) || String(needle || "").trim();
}

/** Find query text for a market mode, with the required levels. */
function enchantModeFindNeedles(mode) {
  return ((mode && mode.required) || []).map(r => {
    const name = enchantTitleCase(r.name);
    if (!r.level || r.level <= 1) return name;
    return name + " " + enchantLevelLabel(r.level);
  });
}

function listingHasAnyEnchant(map, names) {
  return (names || []).some(n => map.has(String(n).toLowerCase()));
}

/**
 * Build a mode matcher from required [{name, level?}] and forbidden name list.
 * required levels use site-typical max (Protection IV, Unbreaking III, …).
 */
function makeEnchantMode(id, label, required, forbidden) {
  const req = (required || []).map(r =>
    typeof r === "string"
      ? { name: r.toLowerCase(), level: 1, exact: false }
      : { name: String(r.name).toLowerCase(), level: r.level || 1, exact: !!r.exact }
  );
  const forbid = (forbidden || []).map(n => String(n).toLowerCase());
  return {
    id,
    label,
    required: req,
    forbidden: forbid,
    match(listing) {
      const map = listingEnchantMap(listing);
      if (!req.every(r => listingHasEnchant(map, r.name, r.level, r.exact))) return false;
      if (listingHasAnyEnchant(map, forbid)) return false;
      return true;
    }
  };
}

function plainEnchantMode() {
  return {
    id: "plain",
    label: "Unenchanted",
    required: [],
    forbidden: [],
    match(listing) {
      return !normalizeListingEnchants(listing && listing.enchants);
    }
  };
}

function itemEnchantKind(itemName) {
  const n = String(itemName || "").toLowerCase().trim();
  if (!n || !isEnchantableItem(n)) return null;
  if (/\bhelmet\b/.test(n) || n === "turtle shell") return "helmet";
  if (/\bchestplate\b/.test(n)) return "chestplate";
  if (/\bleggings\b/.test(n)) return "leggings";
  if (/\bboots\b/.test(n)) return "boots";
  if (/\bsword\b/.test(n)) return "sword";
  if (/\bpickaxe\b/.test(n)) return "pickaxe";
  if (/\bshovel\b/.test(n)) return "shovel";
  if (/\bhoe\b/.test(n)) return "hoe";
  if (/\baxe\b/.test(n)) return "axe"; // after pickaxe
  if (n === "bow") return "bow";
  if (n === "crossbow") return "crossbow";
  if (n === "trident") return "trident";
  if (n === "mace") return "mace";
  if (n === "shield") return "shield";
  if (n === "elytra") return "elytra";
  if (n === "fishing rod") return "fishing_rod";
  if (n === "shears") return "shears";
  if (n === "enchanted book" || n === "book") return "book";
  return "other";
}

/**
 * Enchant filter modes for a market item page.
 * Returns [{ id, label, match(listing) }, ...] - first is Unenchanted (default).
 *
 * Expected max sets (CivMC / site labels; "everything but X" = required max minus exclusions):
 * - Helmet: Prot IV, Unb III, Respiration III, Aqua Affinity - no Mending, no Thorns
 * - Chestplate: Prot IV, Unb III - no Mending, no Thorns
 * - Leggings: Prot IV, Unb III - no Mending, no Thorns, no Swift Sneak
 * - Boots: Prot IV, Unb III, Feather Falling IV, Depth Strider III - no Mending/Thorns/Frost Walker/Soul Speed
 * - Sword: Sharp V, Unb III, Looting III, Sweeping Edge III, Fire Aspect II - no Mending; KB mode adds Knockback II
 * - Pickaxe: Eff V + Unb III + Silk|Fortune III; debris = Eff III + Unb III (+ silk/fortune variants)
 * - Shovel/Axe: Eff V + Unb III + silk|fortune|neither; Hoe: Eff V + Unb III + Fortune III
 * - Else: sensible max without Mending; mace Density vs Breach; crossbow Multishot vs Piercing; etc.
 */
function marketEnchantModesForItem(itemName) {
  const kind = itemEnchantKind(itemName);
  if (!kind || kind === "book") return []; // books are free-form; no preset modes
  const modes = [plainEnchantMode()];
  const noMend = ["mending"];
  const armorNo = ["mending", "thorns"];

  if (kind === "helmet") {
    modes.push(makeEnchantMode("max", "Max enchants", [
      { name: "protection", level: 4 }, { name: "unbreaking", level: 3 },
      { name: "respiration", level: 3 }, { name: "aqua affinity", level: 1 }
    ], armorNo));
  } else if (kind === "chestplate") {
    modes.push(makeEnchantMode("max", "Max enchants", [
      { name: "protection", level: 4 }, { name: "unbreaking", level: 3 }
    ], armorNo));
  } else if (kind === "leggings") {
    modes.push(makeEnchantMode("max", "Max enchants", [
      { name: "protection", level: 4 }, { name: "unbreaking", level: 3 }
    ], [...armorNo, "swift sneak"]));
  } else if (kind === "boots") {
    modes.push(makeEnchantMode("max", "Max enchants", [
      { name: "protection", level: 4 }, { name: "unbreaking", level: 3 },
      { name: "feather falling", level: 4 }, { name: "depth strider", level: 3 }
    ], [...armorNo, "frost walker", "soul speed"]));
  } else if (kind === "sword") {
    const swordMax = [
      { name: "sharpness", level: 5 }, { name: "unbreaking", level: 3 },
      { name: "looting", level: 3 }, { name: "sweeping edge", level: 3 },
      { name: "fire aspect", level: 2 }
    ];
    modes.push(makeEnchantMode("max", "Max (no KB)", swordMax, [...noMend, "knockback"]));
    modes.push(makeEnchantMode("kb", "Max + Knockback", [
      ...swordMax, { name: "knockback", level: 2 }
    ], noMend));
  } else if (kind === "pickaxe") {
    // Max tool book = Eff V + Unb III + Silk|Fortune (no Mending; silk/fortune exclusive).
    const tools = [{ name: "efficiency", level: 5 }, { name: "unbreaking", level: 3 }];
    modes.push(makeEnchantMode("silk", "Max + Silk Touch", [...tools, { name: "silk touch", level: 1 }], [...noMend, "fortune"]));
    modes.push(makeEnchantMode("fortune", "Max + Fortune", [...tools, { name: "fortune", level: 3 }], [...noMend, "silk touch"]));
    // Debris picks are Efficiency III. Efficiency V stays on the max chips.
    const debris = [{ name: "efficiency", level: 3, exact: true }, { name: "unbreaking", level: 3 }];
    modes.push(makeEnchantMode("debris", "Debris miner", debris, [...noMend, "fortune", "silk touch"]));
    modes.push(makeEnchantMode("debris_silk", "Debris + Silk", [...debris, { name: "silk touch", level: 1 }], [...noMend, "fortune"]));
    modes.push(makeEnchantMode("debris_fortune", "Debris + Fortune", [...debris, { name: "fortune", level: 3 }], [...noMend, "silk touch"]));
  } else if (kind === "shovel") {
    const tools = [{ name: "efficiency", level: 5 }, { name: "unbreaking", level: 3 }];
    modes.push(makeEnchantMode("max", "Max (no silk/fortune)", tools, [...noMend, "silk touch", "fortune"]));
    modes.push(makeEnchantMode("silk", "Max + Silk Touch", [...tools, { name: "silk touch", level: 1 }], [...noMend, "fortune"]));
    modes.push(makeEnchantMode("fortune", "Max + Fortune", [...tools, { name: "fortune", level: 3 }], [...noMend, "silk touch"]));
  } else if (kind === "hoe") {
    modes.push(makeEnchantMode("fortune", "Max + Fortune", [
      { name: "efficiency", level: 5 }, { name: "unbreaking", level: 3 }, { name: "fortune", level: 3 }
    ], noMend));
  } else if (kind === "axe") {
    const tools = [{ name: "efficiency", level: 5 }, { name: "unbreaking", level: 3 }];
    modes.push(makeEnchantMode("silk", "Max + Silk Touch", [...tools, { name: "silk touch", level: 1 }], [...noMend, "fortune"]));
    modes.push(makeEnchantMode("fortune", "Max + Fortune", [...tools, { name: "fortune", level: 3 }], [...noMend, "silk touch"]));
  } else if (kind === "bow") {
    modes.push(makeEnchantMode("max", "Max enchants", [
      { name: "power", level: 5 }, { name: "unbreaking", level: 3 },
      { name: "punch", level: 2 }, { name: "flame", level: 1 }, { name: "infinity", level: 1 }
    ], noMend));
  } else if (kind === "crossbow") {
    const base = [{ name: "quick charge", level: 3 }, { name: "unbreaking", level: 3 }];
    modes.push(makeEnchantMode("multishot", "Max + Multishot", [...base, { name: "multishot", level: 1 }], [...noMend, "piercing"]));
    modes.push(makeEnchantMode("piercing", "Max + Piercing", [...base, { name: "piercing", level: 4 }], [...noMend, "multishot"]));
  } else if (kind === "trident") {
    const base = [{ name: "impaling", level: 5 }, { name: "unbreaking", level: 3 }];
    modes.push(makeEnchantMode("loyalty", "Max + Loyalty", [
      ...base, { name: "loyalty", level: 3 }, { name: "channeling", level: 1 }
    ], [...noMend, "riptide"]));
    modes.push(makeEnchantMode("riptide", "Max + Riptide", [...base, { name: "riptide", level: 3 }], [...noMend, "loyalty", "channeling"]));
  } else if (kind === "mace") {
    const base = [{ name: "unbreaking", level: 3 }, { name: "wind burst", level: 3 }];
    modes.push(makeEnchantMode("density", "Max + Density", [...base, { name: "density", level: 5 }], [...noMend, "breach"]));
    modes.push(makeEnchantMode("breach", "Max + Breach", [...base, { name: "breach", level: 4 }], [...noMend, "density"]));
  } else if (kind === "elytra" || kind === "shield") {
    modes.push(makeEnchantMode("max", "Max enchants", [{ name: "unbreaking", level: 3 }], noMend));
  } else if (kind === "fishing_rod") {
    modes.push(makeEnchantMode("max", "Max enchants", [
      { name: "luck of the sea", level: 3 }, { name: "lure", level: 3 }, { name: "unbreaking", level: 3 }
    ], noMend));
  } else if (kind === "shears") {
    modes.push(makeEnchantMode("max", "Max enchants", [
      { name: "efficiency", level: 5 }, { name: "unbreaking", level: 3 }
    ], noMend));
  } else {
    // Generic enchantable leftovers (brush, flint and steel, …): Unbreaking III, no Mending
    modes.push(makeEnchantMode("max", "Max enchants", [{ name: "unbreaking", level: 3 }], noMend));
  }
  return modes;
}

/** True if listing.enchants matches the given mode object (from marketEnchantModesForItem). */
function listingMatchesEnchantMode(listing, mode) {
  if (!mode) return true;
  if (typeof mode.match === "function") return !!mode.match(listing);
  return true;
}

/** Max presets for an item, excluding unenchanted and debris-miner modes. */
function maxEnchantModesForItem(itemName) {
  return marketEnchantModesForItem(itemName).filter(m => m.id !== "plain" && !String(m.id).startsWith("debris"));
}

/** True when the listing matches any max preset for that item. */
function listingIsMaxEnchanted(listing, itemName) {
  const modes = maxEnchantModesForItem(itemName);
  if (!modes.length) return false;
  return modes.some(m => listingMatchesEnchantMode(listing, m));
}

/** Common Minecraft enchant names (base + frequent levels) so Find has options even on an empty DB. */
const COMMON_MC_ENCHANTS = [
  "Aqua Affinity", "Bane of Arthropods", "Bane of Arthropods V", "Binding Curse", "Blast Protection",
  "Blast Protection IV", "Breach", "Channeling", "Density", "Depth Strider", "Depth Strider III",
  "Efficiency", "Efficiency V", "Feather Falling", "Feather Falling IV", "Fire Aspect", "Fire Aspect II",
  "Fire Protection", "Fire Protection IV", "Flame", "Fortune", "Fortune III", "Frost Walker",
  "Impaling", "Infinity", "Knockback", "Knockback II", "Looting", "Looting III", "Loyalty",
  "Luck of the Sea", "Lure", "Multishot", "Piercing", "Power", "Power V",
  "Projectile Protection", "Projectile Protection IV", "Protection", "Protection IV", "Punch",
  "Quick Charge", "Respiration", "Respiration III", "Riptide", "Sharpness", "Sharpness V",
  "Silk Touch", "Smite", "Smite V", "Soul Speed", "Sweeping Edge", "Swift Sneak", "Thorns",
  "Thorns III", "Unbreaking", "Unbreaking III", "Vanishing Curse", "Wind Burst"
].filter(e => !/^(mending|frost walker)\b/i.test(e));

let _enchantCatalog = null;

function mergeEnchantCatalog(extraTokens) {
  const map = new Map();
  COMMON_MC_ENCHANTS.forEach(e => map.set(e.toLowerCase(), e));
  (extraTokens || []).forEach(tok => {
    const t = String(tok || "").trim().replace(/\s+/g, " ");
    if (!t || /^(mending|frost walker)\b/i.test(t)) return;
    const k = t.toLowerCase();
    if (!map.has(k)) map.set(k, t);
  });
  return [...map.values()].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

/** Live distinct enchant tokens from listings, merged with COMMON_MC_ENCHANTS. */
async function loadEnchantCatalog(force) {
  if (_enchantCatalog && !force) return _enchantCatalog;
  const extras = [];
  try {
    let rows = null;
    const rpc = await sb.rpc("distinct_listing_enchants");
    if (!rpc.error && Array.isArray(rpc.data)) rows = rpc.data.map(v => (typeof v === "string" ? v : Object.values(v || {})[0]));
    if (!rows) {
      const { data } = await sb.from("listings").select("enchants").not("enchants", "is", null).limit(2000);
      rows = (data || []).map(r => r.enchants);
    }
    rows.forEach(e => parseEnchantTokens(e).forEach(t => extras.push(t)));
  } catch (e) {}
  _enchantCatalog = mergeEnchantCatalog(extras);
  return _enchantCatalog;
}

function getEnchantCatalog() {
  return _enchantCatalog || COMMON_MC_ENCHANTS.slice();
}

function filterEnchantSuggestions(term, limit) {
  const max = limit == null ? 16 : limit;
  const list = getEnchantCatalog();
  const needle = norm(term);
  if (!needle) return list.slice(0, max);
  const starts = [];
  const contains = [];
  for (const item of list) {
    const n = norm(item);
    if (n.startsWith(needle)) starts.push(item);
    else if (n.includes(needle)) contains.push(item);
    if (starts.length + contains.length >= max) break;
  }
  return starts.concat(contains).slice(0, max);
}

/** Normalize bundle slots: [{slot,item,amount,notes?}] length ≤ 27. */
function normalizeBundleContents(raw) {
  if (raw == null || raw === "") return null;
  let arr = raw;
  if (typeof raw === "string") {
    try { arr = JSON.parse(raw); } catch (e) { return null; }
  }
  if (!Array.isArray(arr)) return null;
  const out = [];
  const seen = new Set();
  arr.forEach(row => {
    if (!row || typeof row !== "object") return;
    const slot = Number(row.slot);
    if (!Number.isInteger(slot) || slot < 0 || slot > 26 || seen.has(slot)) return;
    const item = norm(row.item || "");
    if (!item || item.length > 60) return;
    const amount = Math.max(1, Math.min(64, parseInt(row.amount, 10) || 1));
    const notes = String(row.notes || "").trim().slice(0, 80) || null;
    const enchants = normalizeListingEnchants(row.enchants || "");
    seen.add(slot);
    const entry = { slot, item, amount };
    if (notes) entry.notes = notes;
    if (enchants) entry.enchants = enchants;
    out.push(entry);
  });
  out.sort((a, b) => a.slot - b.slot);
  return out.length ? out : null;
}

function bundleContentsPreviewHtml(contents, opts) {
  const o = opts || {};
  const slots = normalizeBundleContents(contents);
  if (!slots || !slots.length) return o.emptyHtml || "";
  const bySlot = {};
  slots.forEach(s => { bySlot[s.slot] = s; });
  let cells = "";
  for (let i = 0; i < 27; i++) {
    const s = bySlot[i];
    if (s) {
      const tip = [s.item, s.amount > 1 ? "x" + s.amount : "", s.enchants || "", s.notes || ""].filter(Boolean).join(" · ");
      cells += `<span class="bundle-slot filled" title="${esc(tip)}">${itemIcon(s.item, false)}${s.amount > 1 ? `<span class="bundle-qty">${s.amount}</span>` : ""}</span>`;
    } else {
      cells += `<span class="bundle-slot empty" aria-hidden="true"></span>`;
    }
  }
  return `<div class="bundle-gui${o.compact ? " compact" : ""}" title="Bundle contents">${cells}</div>`;
}

/** Extra payment options beyond primary want_* - max 2 → 3 prices total. */
function normalizeAltWants(raw) {
  if (raw == null || raw === "") return null;
  let arr = raw;
  if (typeof raw === "string") {
    try { arr = JSON.parse(raw); } catch (e) { return null; }
  }
  if (!Array.isArray(arr)) return null;
  const out = [];
  const seen = new Set();
  for (const row of arr) {
    if (!row || typeof row !== "object") continue;
    const item = norm(row.item || row.want_item || "");
    if (!item || item.length > 60) continue;
    const amount = parseInt(row.amount != null ? row.amount : row.want_amount, 10);
    if (!(amount > 0)) continue;
    let unit = String(row.unit != null ? row.unit : (row.want_unit || "")).toLowerCase();
    if (unit !== "ci" && unit !== "cs") unit = "";
    const key = item + "|" + unit;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ item, amount, unit });
    if (out.length >= 2) break;
  }
  return out.length ? out : null;
}

/** Primary want + alt_wants (1–3). */
function listingWantOptions(l) {
  if (!l) return [];
  const primary = {
    item: l.want_item,
    amount: l.want_amount,
    unit: l.want_unit || ""
  };
  const alts = normalizeAltWants(l.alt_wants) || [];
  const out = [primary];
  const seen = new Set([norm(primary.item) + "|" + (primary.unit || "")]);
  alts.forEach(a => {
    const key = norm(a.item) + "|" + (a.unit || "");
    if (seen.has(key)) return;
    seen.add(key);
    out.push(a);
  });
  return out.slice(0, 3);
}

function listingExtrasHtml(l) {
  if (!l) return "";
  const ench = String(l.enchants || "").trim();
  const notes = String(l.notes || "").trim();
  if (!ench && !notes) return "";
  let html = `<div class="listing-extras">`;
  if (ench) {
    html += `<div class="listing-enchants" title="Enchantments">${ench.split(/\s*,\s*/).filter(Boolean).map(e =>
      `<span class="enchant-chip">${esc(e)}</span>`).join("")}</div>`;
  }
  if (notes) html += `<div class="listing-notes">${esc(notes)}</div>`;
  html += `</div>`;
  return html;
}

/** Read-only bundle overlay (opened by clicking the bundle icon on a listing). */
function openBundlePeekOverlay(contents, title) {
  const slots = normalizeBundleContents(contents);
  if (!slots || !slots.length) return;
  const root = document.createElement("div");
  root.className = "modal-overlay bundle-peek-overlay";
  root.innerHTML = `<div class="modal bundle-peek" role="dialog" aria-modal="true" aria-labelledby="bundle-peek-title">
    <h2 id="bundle-peek-title" class="bundle-modal-title">${esc(title || "Bundle contents")}</h2>
    ${bundleContentsPreviewHtml(slots)}
    <div class="ui-modal-actions row" style="margin-top:12px">
      <button type="button" class="primary small" data-bundle-peek-close>Close</button>
    </div>
  </div>`;
  document.body.appendChild(root);
  document.body.classList.add("ui-modal-open");
  const close = () => {
    root.remove();
    document.body.classList.remove("ui-modal-open");
  };
  root.querySelector("[data-bundle-peek-close]").onclick = close;
  root.addEventListener("click", e => { if (e.target === root) close(); });
  root.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); close(); } });
}

/** Open Minecraft inventory-style 27-slot bundle editor. Resolves cleaned contents array or null if cancelled. */
function openBundleContentsEditor(initial) {
  return new Promise(resolve => {
    const slots = Array.from({ length: 27 }, () => null);
    (normalizeBundleContents(initial) || []).forEach(s => {
      slots[s.slot] = { item: s.item, amount: s.amount, notes: s.notes || "", enchants: s.enchants || "" };
    });
    const root = document.createElement("div");
    root.className = "modal-overlay bundle-editor-overlay";
    root.innerHTML = `<div class="modal bundle-editor" role="dialog" aria-modal="true" aria-labelledby="bundle-editor-title">
      <h2 id="bundle-editor-title" class="bundle-modal-title">Bundle contents</h2>
      <p class="meta bundle-modal-hint">Click a slot to set an item. Shift-click a filled slot to clear it.</p>
      <div class="bundle-gui bundle-gui-edit" id="bundle-grid"></div>
      <div class="ui-modal-actions row" style="margin-top:12px">
        <button type="button" class="small" data-bundle-clear>Clear all</button>
        <span style="flex:1"></span>
        <button type="button" class="small" data-bundle-cancel>Cancel</button>
        <button type="button" class="primary small" data-bundle-save>Save contents</button>
      </div>
    </div>`;
    document.body.appendChild(root);
    document.body.classList.add("ui-modal-open");
    const grid = root.querySelector("#bundle-grid");

    function paint() {
      grid.innerHTML = slots.map((s, i) => {
        if (!s) return `<button type="button" class="bundle-slot empty" data-slot="${i}" title="Empty slot ${i + 1}" aria-label="Empty slot ${i + 1}"></button>`;
        const tip = [s.item, "x" + s.amount, s.enchants, s.notes].filter(Boolean).join(" · ");
        return `<button type="button" class="bundle-slot filled" data-slot="${i}" title="${esc(tip)}" aria-label="${esc(tip)}">${itemIcon(s.item, false)}${s.amount > 1 ? `<span class="bundle-qty">${s.amount}</span>` : ""}</button>`;
      }).join("");
    }

    async function editSlot(i) {
      const cur = slots[i];
      openItemPicker(async name => {
        const amtRaw = await promptModal({
          title: "Stack size",
          label: "Amount (1–64)",
          defaultValue: String(cur && cur.item === name ? cur.amount : 1),
          inputType: "number",
          maxLength: 3,
          confirmLabel: "Next"
        });
        if (amtRaw == null) return;
        let amount = parseInt(amtRaw, 10);
        if (!(amount > 0)) amount = 1;
        amount = Math.min(64, amount);
        const ench = await promptModal({
          title: "Slot enchants (optional)",
          suggestions: "enchants",
          label: "e.g. Protection IV, Unbreaking III",
          defaultValue: cur && cur.item === name ? (cur.enchants || "") : "",
          maxLength: 300,
          confirmLabel: "Next"
        });
        if (ench == null) return;
        const notes = await promptModal({
          title: "Slot note (optional)",
          label: "e.g. random, undamaged",
          defaultValue: cur && cur.item === name ? (cur.notes || "") : "",
          maxLength: 80,
          confirmLabel: "Set slot"
        });
        if (notes == null) return;
        slots[i] = {
          item: name,
          amount,
          enchants: String(ench || "").trim(),
          notes: String(notes || "").trim()
        };
        paint();
      });
    }

    function done(v) {
      root.remove();
      document.body.classList.remove("ui-modal-open");
      resolve(v);
    }

    paint();
    grid.addEventListener("click", e => {
      const btn = e.target.closest("[data-slot]");
      if (!btn) return;
      const i = Number(btn.dataset.slot);
      if (slots[i] && e.shiftKey) {
        slots[i] = null;
        paint();
        return;
      }
      editSlot(i);
    });
    root.querySelector("[data-bundle-clear]").onclick = () => {
      for (let i = 0; i < 27; i++) slots[i] = null;
      paint();
    };
    root.querySelector("[data-bundle-cancel]").onclick = () => done(null);
    root.querySelector("[data-bundle-save]").onclick = () => {
      const packed = slots.map((s, slot) => s ? {
        slot, item: s.item, amount: s.amount,
        notes: s.notes || undefined,
        enchants: s.enchants || undefined
      } : null).filter(Boolean);
      done(normalizeBundleContents(packed));
    };
    root.addEventListener("click", e => { if (e.target === root) done(null); });
    root.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); done(null); } });
  });
}

function tradeWantSideHtml(wants, big) {
  const list = wants || [];
  if (list.length <= 1) {
    const w = list[0] || {};
    return `<div class="trade-side">${itemText(w.amount, w.item, w.unit, big)}</div>`;
  }
  const rows = list.map((w, i) => {
    const price = `<div class="trade-fork-price">${itemText(w.amount, w.item, w.unit, big)}</div>`;
    if (i === 0) return price;
    return `<div class="trade-fork-or" aria-hidden="true">or</div>${price}`;
  }).join("");
  const aria = `Pay any one of ${list.length} prices`;
  return `<div class="trade-fork-wants" role="group" aria-label="${aria}">
    <span class="trade-fork-hint" aria-hidden="true">pay one of</span>
    <div class="trade-fork-body">
      <div class="trade-fork-prices">${rows}</div>
      <div class="trade-fork-join" aria-hidden="true"></div>
    </div>
  </div>`;
}

function tradeSellSideHtml(l, big) {
  const bundle = isBundleItem(l.sell_item) ? normalizeBundleContents(l.bundle_contents) : null;
  const body = itemText(l.sell_amount, l.sell_item, l.sell_unit, big);
  if (!bundle || !bundle.length) return `<div class="trade-side">${body}</div>`;
  const payload = esc(JSON.stringify(bundle));
  return `<div class="trade-side trade-side-bundle">
    <button type="button" class="trade-bundle-btn" data-bundle-peek="${payload}" title="View bundle contents" aria-label="View bundle contents">
      ${body}
      <span class="trade-bundle-hint meta">view inside</span>
    </button>
  </div>`;
}

function tradeRow(l, opts) {
  const o = opts || {};
  const big = !!o.big;
  const buying = !!o.buying;
  const r = o.rate != null ? o.rate : dealRate(l, buying);
  const stale = o.stale;
  const tags = o.tags || "";
  const meta = o.meta || "";
  const extras = o.extras !== undefined ? o.extras : listingExtrasHtml(l);
  const btns = o.btns || "";
  const btnsEnd = o.btnsEnd || "";
  const idAttr = o.id ? ` id="${esc(o.id)}"` : "";
  const listingAttr = o.listingId != null ? ` data-listing="${esc(o.listingId)}"` : "";
  const href = o.href ? ` data-href="${esc(o.href)}"` : "";
  const wants = listingWantOptions(l);
  const multi = wants.length > 1;
  const cls = ["listing-row", o.cls, stale ? "stale" : "", o.hl ? "hl offer" : "", multi ? "has-fork" : ""].filter(Boolean).join(" ");
  const foot = (btns || btnsEnd)
    ? `<div class="btns">${btns ? `<div class="btns-start">${btns}</div>` : "<div></div>"}${btnsEnd ? `<div class="btns-end">${btnsEnd}</div>` : ""}</div>`
    : "";
  return `<div class="${cls}"${idAttr}${listingAttr}${href}>
    <div class="top">
      <div class="trade${multi ? " trade-fork" : ""}">
        ${tradeWantSideHtml(wants, big)}
        <span class="arrow">&rarr;</span>
        ${tradeSellSideHtml(l, big)}
        <div class="inline-actions">
          ${r != null ? `<span class="chip" title="diamonds per item">${fmtRate(r)}</span>` : ""}
          ${tags}
        </div>
      </div>
    </div>
    ${extras}
    ${meta ? `<div class="meta">${meta}</div>` : ""}
    ${foot}
  </div>`;
}

// diamonds per 1 raw item of the SEARCHED item, or null if the other side isn't diamonds
function dealRate(l, buying) {
  const [sa, su] = buying ? [l.want_amount, l.want_unit] : [l.sell_amount, l.sell_unit];
  const [oi, oa, ou] = buying ? [l.sell_item, l.sell_amount, l.sell_unit] : [l.want_item, l.want_amount, l.want_unit];
  const val = CURRENCY[oi];
  if (val == null) return null;
  return (rawCount(oa, ou) * val) / rawCount(sa, su);
}
function fmtRate(r) {
  return (r >= 10 ? r.toFixed(1) : +r.toFixed(3)) + " d/item";
}

// ------------------------------------------------------------ pictures, stars, help text
const PFA_CONTACT_CHANNEL = "https://discord.com/channels/1547194944253460501/1547194946044305426";
const PFA_HELP = "connect Discord and Minecraft on the verify page";
const HEAD_URL = "https://minotar.net/avatar/";   // default profile picture = the person's Minecraft head

const publicUrl = path => sb.storage.from("uploads").getPublicUrl(path).data.publicUrl;
function avatarUrl(p, size) {
  if (!p) return "";
  if (p.avatar_path) return publicUrl(p.avatar_path);
  const px = size || 64;
  return HEAD_URL + encodeURIComponent(p.mc_username || "steve") + "/" + px;
}
function avatarImg(p, size) {
  const px = size || 24;
  return `<img class="avatar" width="${px}" height="${px}" src="${esc(avatarUrl(p, px))}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`;
}
/** Primary site name = login username (Minecraft name stays for heads / secondary facts). */
function userName(p) {
  if (!p) return "?";
  return p.username || p.login_username || p.mc_username || "?";
}
/** Profile-hero display casing only - does not change stored login usernames. */
function profileDisplayName(p) {
  if (!p) return "?";
  const login = String(p.username || p.login_username || "").trim();
  const mc = String(p.mc_username || "").trim();
  // Prefer MC casing when it is the same identity (case-insensitive match).
  if (mc && login && mc.toLowerCase() === login.toLowerCase()) return mc;
  if (mc && !login) return mc;
  if (!login) return mc || "?";
  // Login is stored lowercase; capitalize for profile display.
  return login.replace(/(^|_)([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());
}

function mapUrl(x, z) {
  // CivInfo map: https://map.civinfo.net/#c=x,z
  return MAP_BASE + "#c=" + encodeURIComponent(x) + "," + encodeURIComponent(z);
}
/** @param {{ approx?: boolean }} [opts] Unknown listings: prefix label with ~ (player-approx coords). */
function coordsHtml(x, z, opts) {
  if (x == null || z == null) return "no coords";
  const label = (opts && opts.approx ? "~" : "") + x + ", " + z;
  return `<a class="maplink" href="${esc(mapUrl(x, z))}" target="_blank" rel="noopener" title="Open on CivInfo map">${esc(label)}</a>`;
}
function emptyState(text, actionHref, actionLabel) {
  const btn = actionHref
    ? `<a class="primary small" href="${esc(actionHref)}" style="padding:8px 14px;border-radius:4px;text-decoration:none;color:#12150f;background:var(--accent);border:1px solid var(--accent);font-weight:600">${esc(actionLabel || "Go")}</a>`
    : "";
  return `<div class="empty"><p>${text}</p>${btn}</div>`;
}
function businessTag(p) {
  if (!p) return "";
  if (p.is_nation) return ' <span class="tag role-nation">nation</span>';
  if (p.is_business) return ' <span class="tag role-business">business</span>';
  return "";
}
function ownerChip(p, ownerId) {
  if (!p || !ownerId) return '<span class="meta">owner: ?</span>';
  return `<a class="owner-chip" href="${profilePath(p, ownerId, "shops")}">${avatarImg(p, 22)} ${esc(userName(p))}</a>${businessTag(p)}`;
}
function shopMembersOf(shop) {
  const rows = Array.isArray(shop && shop.shop_members) ? shop.shop_members : [];
  const seen = new Set();
  const out = [];
  rows.forEach(m => {
    if (!m || m.user_id == null) return;
    const id = String(m.user_id);
    if (seen.has(id)) return;
    seen.add(id);
    out.push(m);
  });
  out.sort((a, b) => {
    const ar = a.role === "owner" ? 0 : 1;
    const br = b.role === "owner" ? 0 : 1;
    if (ar !== br) return ar - br;
    return String(a.created_at || "").localeCompare(String(b.created_at || ""));
  });
  return out;
}
function userOwnsShop(shop, userId) {
  if (!shop || userId == null) return false;
  if (String(shop.owner_id) === String(userId)) return true;
  return shopMembersOf(shop).some(m => String(m.user_id) === String(userId));
}
function memberProfile(shop, m) {
  return (m && m.profiles) || (shop && m && String(m.user_id) === String(shop.owner_id) ? shop.profiles : null);
}
function ownerChipsHtml(shop) {
  const members = shopMembersOf(shop);
  if (!members.length) return ownerChip(shop && shop.profiles, shop && shop.owner_id);
  return `<span class="owner-chips">${members.map(m => ownerChip(memberProfile(shop, m), m.user_id)).join("")}</span>`;
}
function ownerCollabHtml(shop, members) {
  const faces = members.slice(0, 3).map(m => {
    const p = memberProfile(shop, m);
    const name = userName(p);
    return `<a class="owner-face" href="${profilePath(p, m.user_id, "shops")}" title="${esc(name)}">${avatarImg(p, 22)}</a>`;
  }).join("");
  const extra = members.length - 3;
  const extraFace = extra > 0 ? `<span class="owner-face owner-face-more" title="${extra} more">+${extra}</span>` : "";
  const names = members.map(m => {
    const p = memberProfile(shop, m);
    return `<a href="${profilePath(p, m.user_id, "shops")}">${esc(userName(p))}</a>`;
  }).join('<span class="owner-amp">&</span>');
  const tags = members.map(m => businessTag(memberProfile(shop, m))).join("");
  return `<span class="owner-collab"><span class="owner-faces">${faces}${extraFace}</span><span class="owner-names">${names}</span>${tags}</span>`;
}
function cardOwnersHtml(shop, ownerIdFallback) {
  const members = shopMembersOf(shop);
  if (members.length >= 2) return ownerCollabHtml(shop, members);
  if (members.length === 1) return ownerChip(memberProfile(shop, members[0]), members[0].user_id);
  const id = (shop && shop.owner_id) || ownerIdFallback;
  if (shop && shop.profiles && id) return ownerChip(shop.profiles, id);
  return '<span class="meta">-</span>';
}
function shopInviteUrl(token) {
  return new URL(pageHref("shops", { invite: token }), location.origin).href;
}
// "Mount Augusta \u00b7 Commonwealth" style place line for cards / meta
// Soft city/nation aliases (display + filter matching without rewriting DB rows)
const PLACE_ALIASES = {
  "mt augusta": "Mount Augusta", "mount augusta": "Mount Augusta", "ma": "Mount Augusta",
  "new jersey": "New Jersey", "nj": "New Jersey",
  "icenia city": "Icenia", "icenia": "Icenia",
  "the commonwealth": "Commonwealth", "cw": "Commonwealth",
  "lex": "Lexington", "lexington": "Lexington",
  "portland": "Portland", "spawn": "Spawn",
  "imperial federation": "Imperial Federation", "if": "Imperial Federation",
  "alenarith": "Alenarith"
};
function canonicalPlace(name) {
  const raw = String(name || "").trim();
  if (!raw) return "";
  return PLACE_ALIASES[raw.toLowerCase()] || raw;
}
function placeEquals(a, b) {
  if (!a || !b) return false;
  return canonicalPlace(a).toLowerCase() === canonicalPlace(b).toLowerCase();
}
function placeHtml(s) {
  if (!s) return "";
  const city = canonicalPlace(s.city);
  const nation = canonicalPlace(s.nation);
  const bits = [];
  if (city) bits.push(esc(city));
  if (nation && nation !== city) bits.push(esc(nation));
  else if (nation && !city) bits.push(esc(nation));
  return bits.join(" \u00b7 ");
}
function placeFilterMatch(s, city, nation) {
  if (city && !placeEquals(s.city, city)) return false;
  if (nation && !placeEquals(s.nation, nation)) return false;
  return true;
}
/** Find, favourites, market, compare - not owner/staff preview. */
function shopListedPublicly(s, ownerProfile) {
  if (!s || stillTimedOut(s) || s.archived || s.is_open === false) return false;
  if (ownerProfile && stillTimedOut(ownerProfile)) return false;
  return true;
}

// ---- saved player coords (search “Closest” sort)
const HERE_KEY = "civmc_here";
function loadHereCoords() {
  try {
    const h = JSON.parse(localStorage.getItem(HERE_KEY) || "null");
    if (h && !isNaN(parseFloat(h.x)) && !isNaN(parseFloat(h.z))) return { x: parseFloat(h.x), z: parseFloat(h.z) };
  } catch (e) {}
  return null;
}
function saveHereCoords(x, z) {
  try { localStorage.setItem(HERE_KEY, JSON.stringify({ x, z })); } catch (e) {}
}
function distBlocks(a, b) {
  if (!a || !b || a.x == null || a.z == null || b.x == null || b.z == null) return null;
  return Math.hypot(a.x - b.x, a.z - b.z);
}

// Guest compare hash: #cmp=12s,45w (listingId + s|w for sell/want)
function encodeCompareHash(pins) {
  if (!pins || !pins.length) return "";
  return "#cmp=" + pins.map(p => {
    const mode = p.buying ? "w" : "s";
    return String(p.listing.id) + mode;
  }).join(",");
}
function parseCompareHash(hash) {
  const m = String(hash || location.hash || "").match(/#cmp=([^&]*)/);
  if (!m || !m[1]) return [];
  return m[1].split(",").map(tok => {
    const t = tok.trim();
    const mode = /w$/i.test(t) ? "w" : "s";
    const id = parseInt(t.replace(/[sw]$/i, ""), 10);
    return isNaN(id) ? null : { id, buying: mode === "w" };
  }).filter(Boolean);
}
function writeCompareHash(pins) {
  const next = encodeCompareHash(pins);
  const base = location.pathname + location.search;
  history.replaceState(null, "", next ? base + next : base + (location.hash && !location.hash.startsWith("#cmp=") ? location.hash : ""));
}

// Cross-page compare tray (sessionStorage + optional #cmp=)
const COMPARE_STORE_KEY = "civmc_compare_pins";
const COMPARE_LISTING_SELECT = "*, shops(owner_id, name, styled_name, icon_item, icon_path, city, nation, hours, find_note, transit_note, x, z, timed_out, archived, is_open, sale_name, sale_percent, sale_label, sale_starts_at, sale_ends_at, sale_active, profiles!shops_owner_id_fkey(username, mc_username, discord_username, avatar_path, timed_out, is_business, is_nation, self_delivery_enabled, self_delivery_pricing_mode, self_delivery_flat_fee, self_delivery_formula_pct))";
function loadCompareSpecs() {
  try {
    const arr = JSON.parse(sessionStorage.getItem(COMPARE_STORE_KEY) || "[]");
    if (!Array.isArray(arr)) return [];
    return arr.filter(s => s && !isNaN(Number(s.id))).slice(0, 4)
      .map(s => ({ id: Number(s.id), buying: !!s.buying }));
  } catch (e) { return []; }
}
function saveCompareSpecs(specs) {
  try { sessionStorage.setItem(COMPARE_STORE_KEY, JSON.stringify((specs || []).slice(0, 4))); } catch (e) {}
}
function pinsToCompareSpecs(pins) {
  return (pins || []).map(p => ({ id: p.listing.id, buying: !!p.buying }));
}
function syncCompareStore(pins) {
  saveCompareSpecs(pinsToCompareSpecs(pins));
  writeCompareHash(pins);
}
function compareShareUrl(pins) {
  const hash = encodeCompareHash(pins);
  return location.origin + pageHref("home", "", hash || "");
}
function mergeCompareSpecs(...lists) {
  const out = [], seen = new Set();
  lists.flat().forEach(s => {
    if (!s || isNaN(Number(s.id))) return;
    const id = Number(s.id);
    if (seen.has(id)) return;
    seen.add(id);
    out.push({ id, buying: !!s.buying });
  });
  return out.slice(0, 4);
}
async function fetchComparePins(specs) {
  if (!specs || !specs.length) return [];
  const { data, error } = await sb.from("listings").select(COMPARE_LISTING_SELECT).order("id");
  if (error) return [];
  const byId = {};
  (data || []).forEach(l => { byId[l.id] = l; });
  return specs.map(sp => {
    const l = byId[sp.id];
    if (!l || !l.shops || l.timed_out || !shopListedPublicly(l.shops, l.shops.profiles)) return null;
    return { listing: l, shop: l.shops, buying: sp.buying };
  }).filter(Boolean).slice(0, 4);
}
function toggleComparePin(pins, listing, shop, buying) {
  const list = pins || [];
  const ix = list.findIndex(p => String(p.listing.id) === String(listing.id));
  if (ix >= 0) { list.splice(ix, 1); return { ok: true }; }
  if (list.length >= 4) return { ok: false, error: "Compare tray is full (4 max). Remove one first." };
  list.push({ listing, shop, buying: !!buying });
  return { ok: true };
}
function paintCompareTray(pins, opts) {
  const o = opts || {};
  const tray = document.getElementById("compare");
  const body = document.getElementById("compare-body");
  const countEl = document.getElementById("compare-count");
  if (!tray || !body) return;
  if (countEl) countEl.textContent = pins.length + " / 4";
  tray.hidden = !pins.length;
  syncCompareStore(pins);
  const here = o.here || null;
  body.innerHTML = pins.map((p, i) => {
    const l = p.listing, s = p.shop || {};
    const r = dealRate(l, p.buying);
    const place = placeHtml(s);
    const dist = here && s.x != null && s.z != null
      ? " \u00b7 ~" + Math.round(distBlocks(here, s)) + " blocks away" : "";
    const dTag = listingDeliveryTagHtml(l, s.profiles || s);
    return `<div class="compare-card">
      <div class="meta">${shopIcon(s, "sm")} ${shopName(s)}</div>
      <div class="trade" style="margin:6px 0">${itemText(l.want_amount, l.want_item, l.want_unit)} <span class="arrow">&rarr;</span> ${itemText(l.sell_amount, l.sell_item, l.sell_unit)}</div>
      <div class="meta">${r != null ? fmtRate(r) : "barter"} \u00b7 ${stockHtml(l)}${dTag ? " \u00b7 " + dTag : ""} \u00b7 ${updatedHtml(l.updated_at, { prefix: false })}</div>
      <div class="meta">${place || "-"}${dist}</div>
      <div class="action-cluster" style="margin-top:8px">
        ${iconBtn("external", { tag: "a", title: "Open shop", attrs: `href="${l.shops ? shopPath(l.shops, { listing: l.id }) : pageHref("shops", { id: l.shop_id, listing: l.id })}"` })}
        ${s.x != null && s.z != null ? iconBtn("map", { tag: "a", title: "Open on map", attrs: `href="${esc(mapUrl(s.x, s.z))}" target="_blank" rel="noopener"` }) : ""}
        ${iconBtn("x", { title: "Remove from compare", attrs: `data-unpin="${i}"` })}
      </div>
    </div>`;
  }).join("");
}
function wireCompareTray(getPins, setPins, opts) {
  const o = opts || {};
  const msgEl = o.msgEl || null;
  const onChange = o.onChange || (() => {});
  const clearBtn = document.getElementById("compare-clear");
  const mdBtn = document.getElementById("compare-md");
  const shareBtn = document.getElementById("compare-share");
  const body = document.getElementById("compare-body");
  if (clearBtn && !clearBtn.dataset.wired) {
    clearBtn.dataset.wired = "1";
    clearBtn.onclick = () => { setPins([]); onChange(); };
  }
  if (mdBtn && !mdBtn.dataset.wired) {
    mdBtn.dataset.wired = "1";
    mdBtn.onclick = async () => {
      const pins = getPins();
      if (!pins.length) return;
      const ok = await copyText(compareMarkdown(pins));
      if (msgEl) setMsg(msgEl, ok ? "Compare list copied." : "Couldn't copy.", ok ? "ok" : "err");
    };
  }
  if (shareBtn && !shareBtn.dataset.wired) {
    shareBtn.dataset.wired = "1";
    shareBtn.onclick = async () => {
      const pins = getPins();
      if (!pins.length) return;
      syncCompareStore(pins);
      const ok = await copyText(compareShareUrl(pins));
      if (msgEl) setMsg(msgEl, ok ? "Compare link copied." : "Couldn't copy.", ok ? "ok" : "err");
    };
  }
  if (body && !body.dataset.wired) {
    body.dataset.wired = "1";
    body.addEventListener("click", e => {
      const b = e.target.closest("[data-unpin]");
      if (!b) return;
      const pins = getPins();
      pins.splice(Number(b.dataset.unpin), 1);
      setPins(pins);
      onChange();
    });
  }
}

// Stock honesty: reward fresh numeric stock; penalise quiet + still claiming in stock
function honestyInfo(listings) {
  const ls = (listings || []).filter(l => !l.timed_out && ("updated_at" in l || "stock" in l || "in_stock" in l));
  if (!ls.length) return null;
  let score = 70;
  const inStock = ls.filter(l => l.in_stock !== false && l.stock !== 0);
  const withCount = inStock.filter(l => l.stock != null && l.stock > 0);
  const quietClaim = inStock.filter(l => daysAgo(l.updated_at) >= 14);
  const fresh = inStock.filter(l => daysAgo(l.updated_at) <= 3);
  if (inStock.length) score += Math.round(20 * (withCount.length / inStock.length));
  if (inStock.length) score -= Math.round(35 * (quietClaim.length / inStock.length));
  if (inStock.length) score += Math.round(15 * (fresh.length / inStock.length));
  score = Math.max(0, Math.min(100, score));
  let label = "ok stock", cls = "ok";
  if (score >= 80) { label = "honest stock"; cls = "ok"; }
  else if (score < 45) { label = "stale stock?"; cls = "bad"; }
  else if (score < 65) { label = "mixed stock"; cls = "warn"; }
  const tip = `${withCount.length}/${Math.max(1, inStock.length)} counted \u00b7 ${quietClaim.length} quiet+in-stock \u00b7 ${fresh.length} fresh`;
  return { score, label, cls, tip };
}
function honestySparkline(scores) {
  const vals = (scores || []).map(Number).filter(n => !isNaN(n));
  if (vals.length < 2) return "";
  const w = 48, h = 14;
  const min = Math.min(...vals), max = Math.max(...vals);
  const span = Math.max(1, max - min);
  const pts = vals.map((s, i) => {
    const x = (i / (vals.length - 1)) * (w - 2) + 1;
    const y = h - 1 - ((s - min) / span) * (h - 2);
    return x.toFixed(1) + "," + y.toFixed(1);
  }).join(" ");
  const tip = "Honesty " + vals[0] + " → " + vals[vals.length - 1] + " (" + vals.length + " nights)";
  return `<svg class="honesty-spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(tip)}" title="${esc(tip)}"><polyline fill="none" stroke="currentColor" stroke-width="1.5" points="${pts}"/></svg>`;
}
function honestyBadge(listings, historyScores) {
  const h = honestyInfo(listings);
  if (!h) return "";
  const spark = honestySparkline(historyScores);
  return `<span class="honesty-wrap" title="${esc(h.tip + " \u00b7 score " + h.score)}"><span class="tag ${h.cls} honesty">${esc(h.label)}</span>${spark}</span>`;
}
let _honestyRowsP = null;
let _honestyRowsAt = 0;
/** Shared (60s) fetch of the recent honesty rows so repeated searches / page sections don't re-download them. */
function warmHonestyHistory() {
  if (_honestyRowsP && Date.now() - _honestyRowsAt < 60000) return _honestyRowsP;
  const since = new Date(Date.now() - 21 * 86400000).toISOString().slice(0, 10);
  _honestyRowsAt = Date.now();
  _honestyRowsP = sb.from("shop_honesty_history")
    .select("day, shop_id, score")
    .gte("day", since)
    .order("day", { ascending: true })
    .then(r => r.data || [], () => []);
  return _honestyRowsP;
}
let _tipVotesP = null;
let _tipVotesAt = 0;
function warmTipVotes() {
  if (_tipVotesP && Date.now() - _tipVotesAt < 60000) return _tipVotesP;
  _tipVotesAt = Date.now();
  _tipVotesP = Promise.resolve(sb.rpc("tip_vote_counts_by_shop")).then(r => (r && !r.error && r.data) ? r.data : null, () => null);
  return _tipVotesP;
}
async function loadHonestyHistory(shopIds) {
  const ids = new Set((shopIds || []).map(Number).filter(n => !isNaN(n)).map(String));
  const out = {}; // shopId -> scores oldest→newest
  if (!ids.size) return out;
  const rows = await warmHonestyHistory();
  rows.forEach(r => {
    const k = String(r.shop_id);
    if (!ids.has(k)) return;
    (out[k] = out[k] || []).push(r.score);
  });
  return out;
}

function tipDisplayForListing(listingId, serverVotes, me) {
  const votes = (serverVotes || []).slice();
  if (!me) return { votes, myVote: null };
  const mine = votes.find(v => String(v.user_id) === String(me.id));
  return { votes, myVote: mine ? mine.vote : null };
}

function tipSummary(votes) {
  const ok = votes || [];
  const fair = ok.filter(v => v.vote === "fair").length;
  const high = ok.filter(v => v.vote === "high").length;
  const low = ok.filter(v => v.vote === "low").length;
  return { fair, high, low, total: fair + high + low };
}
function tipVotesHtml(listingId, votes, myVote) {
  const s = tipSummary(votes);
  const btn = (v, label, title) =>
    `<button type="button" class="small tip-vote${myVote === v ? " primary" : ""}" data-tip="${v}" data-listing="${esc(listingId)}" title="${esc(title)}">${label}${s[v] ? " " + s[v] : ""}</button>`;
  return `<span class="tip-jar" title="Was this diamond rate fair?">
    ${btn("fair", "Fair", "Fair price")}
    ${btn("high", "High", "Too expensive")}
    ${btn("low", "Low", "Too cheap / good deal")}
  </span>`;
}

// Tip-jar brigading heuristics (staff tools)
function tipBrigadeFlags(votes, listings) {
  const list = votes || [];
  const now = Date.now();
  const HOUR = 3600000, DAY = 86400000;
  const flags = [];
  const byUser = {};
  const byListing = {};
  list.forEach(v => {
    (byUser[v.user_id] = byUser[v.user_id] || []).push(v);
    (byListing[v.listing_id] = byListing[v.listing_id] || []).push(v);
  });
  const shopOf = {};
  (listings || []).forEach(l => { shopOf[l.id] = l.shop_id; });

  Object.keys(byUser).forEach(uid => {
    const vs = byUser[uid];
    const day = vs.filter(v => now - new Date(v.created_at).getTime() < DAY);
    const hour = vs.filter(v => now - new Date(v.created_at).getTime() < HOUR);
    if (hour.length >= 6)
      flags.push({ kind: "burst", severity: "bad", user_id: uid, listing_id: null, n: hour.length, tip: hour.length + " tip votes in 1 hour" });
    else if (day.length >= 12)
      flags.push({ kind: "spam", severity: "warn", user_id: uid, listing_id: null, n: day.length, tip: day.length + " tip votes in 24 hours" });
    // Same vote across many listings of one shop
    const byShopVote = {};
    vs.forEach(v => {
      const sid = shopOf[v.listing_id];
      if (sid == null) return;
      const k = sid + ":" + v.vote;
      byShopVote[k] = (byShopVote[k] || 0) + 1;
    });
    Object.keys(byShopVote).forEach(k => {
      if (byShopVote[k] >= 5) {
        const shopId = k.split(":")[0];
        flags.push({ kind: "shop_sweep", severity: "warn", user_id: uid, listing_id: null, shop_id: shopId, n: byShopVote[k], tip: byShopVote[k] + " identical tip votes on one shop" });
      }
    });
  });

  Object.keys(byListing).forEach(lid => {
    const vs = byListing[lid];
    const hour = vs.filter(v => now - new Date(v.created_at).getTime() < HOUR);
    if (hour.length >= 5)
      flags.push({ kind: "listing_burst", severity: "bad", user_id: null, listing_id: lid, n: hour.length, tip: hour.length + " tip votes on one listing in 1 hour" });
  });

  return flags;
}

function stripHtml(s) { return String(s ?? "").replace(/<[^>]+>/g, ""); }
function shopPlainName(s) { return stripCodes((s && (s.name || s.styled_name)) || "?"); }
function compareMarkdown(pins) {
  const lines = ["**CivShops compare**", ""];
  (pins || []).forEach((p, i) => {
    const l = p.listing, s = p.shop || {};
    const r = dealRate(l, p.buying);
    const place = [s.city, s.nation && s.nation !== s.city ? s.nation : null].filter(Boolean).join(" \u00b7 ");
    lines.push(`${i + 1}. **${shopPlainName(s)}**${place ? ` (${place})` : ""}`);
    lines.push(`   - ${l.want_amount}${l.want_unit ? " " + l.want_unit.toUpperCase() : ""} ${l.want_item} → ${l.sell_amount}${l.sell_unit ? " " + l.sell_unit.toUpperCase() : ""} ${l.sell_item}`);
    if (r != null) lines.push(`   - ${fmtRate(r)}`);
    if (s.x != null && s.z != null) lines.push(`   - coords \`${s.x}, ${s.z}\` \u00b7 ${mapUrl(s.x, s.z)}`);
    lines.push(`   - shop: ${pageHref("shops", { id: l.shop_id, listing: l.id })}`);
    lines.push("");
  });
  return lines.join("\n").trim();
}

function shopCardHtml(s, opts) {
  const o = opts || {};
  const n = o.listingCount != null ? o.listingCount
    : (s.listings && s.listings[0] && s.listings[0].count != null ? s.listings[0].count : (s.listings || []).length);
  const actions = o.actions || "";
  const honesty = o.honestyHtml || "";
  const place = placeHtml(s);
  const where = (place || (s.x != null && s.z != null ? coordsHtml(s.x, s.z) : "no location")) + (o.distText || "");
  const owner = cardOwnersHtml(s, o.ownerId);
  const sale = saleBadgeHtml(s);
  return `<div class="card shop-card" data-href="${shopPath(s)}">
    <div class="cardrow">${shopIcon(s, "card")}<div class="grow">
      <div class="title">${shopName(s)}${sale ? " " + sale : ""}</div>
      <div class="meta meta-line">${ratingHtml(s.reviews)} \u00b7 ${n} listing${n === 1 ? "" : "s"}${honesty ? " \u00b7 " + honesty : ""}</div>
      <div class="meta meta-line loc-line">${where}</div>
      <div class="meta meta-line owner-line">${owner}</div>
      ${actions ? `<div class="inline-actions shop-card-actions">${actions}</div>` : ""}
    </div></div>
  </div>`;
}

// stars: 4 -> ★★★★☆
const starsText = n => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));
// reviews = [{rating, timed_out}], hidden (timed-out) ones don't count
function ratingSummary(reviews) {
  const ok = (reviews || []).filter(r => !r.timed_out);
  if (!ok.length) return null;
  const avg = ok.reduce((t, r) => t + r.rating, 0) / ok.length;
  return { avg, count: ok.length };
}
function ratingHtml(reviews) {
  const r = ratingSummary(reviews);
  return r ? `<span class="stars" title="${r.avg.toFixed(1)} out of 5">${starsText(r.avg)}</span> <span class="meta">${r.avg.toFixed(1)} (${r.count})</span>`
           : '<span class="meta">no reviews yet</span>';
}
// Trusted trader: enough reviews and a solid average
function isTrustedTrader(reviews) {
  const r = ratingSummary(reviews);
  return !!(r && r.count >= 3 && r.avg >= 4);
}
function tradedHereCount(reviews) {
  return (reviews || []).filter(r => !r.timed_out && r.traded).length;
}
function trustedBadge(reviews) {
  if (!isTrustedTrader(reviews)) return "";
  const n = tradedHereCount(reviews);
  const tip = "3+ reviews averaging 4★ or better" + (n ? " \u00b7 " + n + " marked traded here" : "");
  return `<span class="tag ok trusted" title="${esc(tip)}">trusted trader</span>`;
}
// Stock: null = in stock (no count), 0 = out, N = exchanges left. Keeps in_stock in sync.
function parseStockInput(raw) {
  if (raw == null || String(raw).trim() === "") return null;
  const n = parseInt(raw, 10);
  if (isNaN(n) || n < 0) return null;
  return n;
}
function inStockFromStock(stock) { return stock == null || stock > 0; }
function stockHtml(l) {
  if (!l || l.in_stock === false || l.stock === 0) return '<span class="tag bad">out of stock</span>';
  if (l.stock == null) return '<span class="tag ok">in stock</span>';
  return `<span class="tag ok">${l.stock} left</span>`;
}
/** Owner profile fields needed for delivery pricing tags on listings. */
const OWNER_DELIVERY_PROFILE_FIELDS =
  "self_delivery_enabled, self_delivery_pricing_mode, self_delivery_flat_fee, self_delivery_formula_pct";
/**
 * Resolve owner delivery prefs from a shop row, listing.shops, or a profiles object.
 * Returns "free" | "cheap" | "paid".
 * Cheap = self-delivery formula ≤ 30% of the usual courier formula (or free/0).
 * Shops without self-delivery use the normal courier rate → paid.
 */
function deliveryTierFromOwner(ownerOrShop) {
  if (!ownerOrShop) return "paid";
  const p = (ownerOrShop.self_delivery_enabled != null || ownerOrShop.self_delivery_pricing_mode != null)
    ? ownerOrShop
    : (ownerOrShop.profiles || null);
  if (!p || !p.self_delivery_enabled) return "paid";
  const mode = String(p.self_delivery_pricing_mode || "formula");
  if (mode === "free") return "free";
  if (mode === "flat") {
    const flat = Number(p.self_delivery_flat_fee);
    return Number.isFinite(flat) && flat <= 0 ? "free" : "paid";
  }
  let pct = Number(p.self_delivery_formula_pct);
  if (!Number.isFinite(pct)) pct = 100;
  if (pct <= 0) return "free";
  if (pct <= 30) return "cheap";
  return "paid";
}
/** Tag HTML for listing rows: free / cheap / paid delivery. */
function deliveryTagHtml(ownerOrShop) {
  const tier = deliveryTierFromOwner(ownerOrShop);
  if (tier === "free") {
    return '<span class="tag delivery-tag delivery-free" title="Shop owner delivers for free">free delivery</span>';
  }
  if (tier === "cheap") {
    return '<span class="tag delivery-tag delivery-cheap" title="Shop owner delivery ≤ 30% of the usual courier rate">cheap delivery</span>';
  }
  return '<span class="tag delivery-tag delivery-paid" title="Standard delivery fee">paid delivery</span>';
}
function stockMeta(listings) {
  const ls = (listings || []).filter(l => !l.timed_out);
  if (!ls.length) return null;
  const newest = ls.reduce((m, l) => (!m || (l.updated_at && l.updated_at > m) ? l.updated_at : m), null);
  return newest;
}
function shopFreshnessHtml(listings) {
  const newest = stockMeta(listings);
  if (!newest) return "";
  const d = daysAgo(newest);
  if (d <= 3) return "";
  if (d < 14) return `<span class="tag warn">quiet ${d}d</span>`;
  return `<span class="tag bad">quiet ${d}d</span>`;
}
function lastSeenHtml(ts) {
  if (!ts) return '<span class="meta">last seen unknown</span>';
  const d = daysAgo(ts);
  if (d <= 0) return '<span class="updated fresh">seen today</span>';
  if (d === 1) return '<span class="updated fresh">seen yesterday</span>';
  if (d < 7) return `<span class="updated aging">seen ${d} days ago</span>`;
  return `<span class="updated stale-age">seen ${d} days ago</span>`;
}
function linkMentions(text) {
  // turn @McName into profile search links (resolved later if we have a map); plain escaped with @Name as link to search
  const escText = esc(text);
  return escText.replace(/@([A-Za-z0-9_]{2,32})/g, (m, name) =>
    `<a class="mention" href="${pageHref("profile", { name: String(name).toLowerCase() })}">@${esc(name)}</a>`);
}
async function copyText(text) {
  const value = text == null ? "" : String(text);
  // Clipboard API needs a secure context; HTTP pages leave it undefined.
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch (e) { /* fall through to execCommand */ }
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = value;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return !!ok;
  } catch (e) {
    return false;
  }
}

// shrink a picked image to a small JPEG (keeps uploads tiny), then upload it. folder: "comments" | "avatars"
function resizeImage(file, max) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * k));
      c.height = Math.max(1, Math.round(img.height * k));
      const g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => b ? resolve(b) : reject(new Error("Couldn't read that image.")), "image/jpeg", 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That doesn't look like an image.")); };
    img.src = url;
  });
}
async function uploadImage(file, folder, uid) {
  if (!file.type.startsWith("image/")) return { ok: false, message: "Pick an image file (jpg, png or webp)." };
  let blob;
  try {
    const max = folder === "avatars" || folder === "shops" ? 256
      : folder === "directory-ads" ? 1200 : 900;
    blob = await resizeImage(file, max);
  } catch (e) { return { ok: false, message: e.message }; }
  const path = folder + "/" + uid + "/" + Date.now() + ".jpg";
  const { error } = await sb.storage.from("uploads").upload(path, blob, { contentType: "image/jpeg" });
  return error ? { ok: false, message: error.message } : { ok: true, path };
}

/** Discord + Minecraft OAuth both linked. */
function isLinked(p) {
  return !!(p && p.discord_id && p.mc_uuid);
}
/**
 * Full account perms (shops, comments, reviews, uploads).
 * Linked OAuth, public badge, staff, or shared/admin-created accounts.
 */
function hasAccountAccess(p) {
  if (!p || stillTimedOut(p)) return false;
  if (p.is_admin || p.is_mod || p.is_head || p.is_business || p.is_nation) return true;
  if (isLinked(p)) return true;
  if (p.verified_at) return true;
  return false;
}
/** Banner: signed up but not yet linked (and not staff/shared/admin-created). */
function needsVerification(p) {
  return !!(p && !isLinked(p) && !p.verified_at && !p.is_admin && !p.is_mod && !p.is_head && !p.is_business && !p.is_nation);
}

// ------------------------------------------------------------ Minecraft-style text + shop icons
// Colour codes like in the game: &6 gold, &l bold, &o italic, &n underline, &m strikethrough, &r reset.
// The text is always escaped first, so nobody can sneak in HTML.
const MC_COLORS = { 0: "#000000", 1: "#0000AA", 2: "#00AA00", 3: "#00AAAA", 4: "#AA0000", 5: "#AA00AA", 6: "#FFAA00", 7: "#AAAAAA",
                    8: "#555555", 9: "#5555FF", a: "#55FF55", b: "#55FFFF", c: "#FF5555", d: "#FF55FF", e: "#FFFF55", f: "#FFFFFF" };
function stripCodes(s) { return String(s ?? "").replace(/[&§][0-9a-fk-or]/gi, ""); }
function mcText(raw) {
  const s = String(raw ?? "");
  let out = "", buf = "", color = null, f = {};
  const flush = () => {
    if (!buf) return;
    const cls = ["mc"];
    if (color) cls.push("c" + color);
    for (const k in f) if (f[k]) cls.push("f" + k);
    out += `<span class="${cls.join(" ")}">${esc(buf)}</span>`;
    buf = "";
  };
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if ((ch === "&" || ch === "§") && i + 1 < s.length && /[0-9a-fk-or]/i.test(s[i + 1])) {
      flush();
      const c = s[++i].toLowerCase();
      if (/[0-9a-f]/.test(c)) { color = c; f = {}; }            // a colour clears formatting, like in the game
      else if (c === "r") { color = null; f = {}; }
      else if ("lonm".includes(c)) f[c] = true;                 // (&k "scrambled" is ignored)
      continue;
    }
    buf += ch;
  }
  flush();
  return out;
}
// Always render shop names in Minecraft font. Fancy styled_name (with & codes) wins when set.
const shopName = s => {
  if (!s) return '<span class="shopname">?</span>';
  return `<span class="shopname">${mcText(s.styled_name || s.name || "?")}</span>`;
};

// Colour-code palette buttons (shared by shop edit + profile bio)
function paletteHtml() {
  return Object.entries(MC_COLORS).map(([k, c]) =>
    `<button type="button" data-code="&${k}" style="background:${c};color:${"0189".includes(k) ? "#fff" : "#000"}" title="&amp;${k}">${k}</button>`
  ).join("") +
  [["l", "B"], ["o", "I"], ["n", "U"], ["m", "S"], ["r", "R"]].map(([k, t]) =>
    `<button type="button" data-code="&${k}" title="&amp;${k}">${t}</button>`
  ).join("");
}
function insertMcCode(field, code) {
  if (!field) return;
  const a = field.selectionStart, b = field.selectionEnd, v = field.value;
  field.value = v.slice(0, a) + code + v.slice(b);
  field.focus();
  field.selectionStart = field.selectionEnd = a + code.length;
  field.dispatchEvent(new Event("input"));
}
// shop picture: an uploaded one, else an item texture, else a chest
// size: number (px) | "card" | "hero" | "sm"
function normalizeGroupIcons(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return raw;
}
/** group_order jsonb: array of named group strings; [] / null = alpha fallback for leftovers. */
function normalizeGroupOrder(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (const x of raw) {
    const t = String(x || "").trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}
function collectNamedGroupKeys(listings, shop) {
  const named = new Set();
  Object.keys(normalizeGroupIcons(shop && shop.group_icons)).forEach(k => {
    const t = String(k || "").trim();
    if (t) named.add(t);
  });
  (listings || []).forEach(l => {
    const t = String(l.group_name || "").trim();
    if (t) named.add(t);
  });
  return named;
}
/** Named groups: group_order first (existing keys only), then leftover alpha. Ungrouped not included. */
function orderedNamedGroups(listings, shop) {
  const named = collectNamedGroupKeys(listings, shop);
  const order = normalizeGroupOrder(shop && shop.group_order);
  const remaining = new Set(named);
  const result = [];
  for (const k of order) {
    if (!remaining.has(k)) continue;
    result.push(k);
    remaining.delete(k);
  }
  [...remaining].sort((a, b) => a.localeCompare(b)).forEach(k => result.push(k));
  return result;
}
function appendGroupOrder(shop, name) {
  const t = String(name || "").trim();
  const order = normalizeGroupOrder(shop && shop.group_order);
  if (t && !order.includes(t)) order.push(t);
  return order;
}
function renameGroupOrderKey(shop, oldName, newName) {
  const from = String(oldName || "").trim();
  const to = String(newName || "").trim();
  const order = normalizeGroupOrder(shop && shop.group_order).map(k => (k === from ? to : k));
  if (to && !order.includes(to)) order.push(to);
  return normalizeGroupOrder(order);
}
function pruneGroupOrder(shop, listings) {
  const named = collectNamedGroupKeys(listings, shop);
  return normalizeGroupOrder(shop && shop.group_order).filter(k => named.has(k));
}
function groupIconEntry(shop, groupName) {
  const key = String(groupName || "").trim();
  const entry = normalizeGroupIcons(shop && shop.group_icons)[key];
  if (!entry || typeof entry !== "object") return null;
  const icon_item = entry.icon_item || null;
  const icon_path = entry.icon_path || null;
  if (!icon_item && !icon_path) return null;
  return { icon_item, icon_path };
}
function groupIconHtml(shop, groupName, size) {
  const meta = groupIconEntry(shop, groupName);
  return shopIcon(meta ? { icon_item: meta.icon_item, icon_path: meta.icon_path } : { icon_item: null, icon_path: null }, size);
}
function groupSectionId(groupName) {
  const k = String(groupName || "").trim();
  return "shop-group-" + (k ? encodeURIComponent(k) : "other");
}
function orderedListingGroupKeys(listings, shop) {
  const keys = [];
  const seen = new Set();
  sortListingsOwnerOrder(listings || [], shop).forEach(l => {
    const key = String(l.group_name || "").trim();
    if (seen.has(key)) return;
    seen.add(key);
    keys.push(key);
  });
  return keys;
}
function groupNavLabel(key) {
  return key ? key : "Other";
}

function shopIcon(s, size) {
  const custom = !!(s && s.icon_path);
  const url = custom ? publicUrl(s.icon_path) : itemImg((s && s.icon_item) || "chest");
  let slotCls = "card", px = 88;
  if (size === "hero") { slotCls = "hero"; px = 120; }
  else if (size === "sm") { slotCls = "md"; px = 32; }
  else if (typeof size === "number") {
    px = size;
    slotCls = size >= 100 ? "hero" : size >= 48 ? "card" : "md";
  }
  return `<span class="slot ${slotCls} shopicon-wrap"><img class="shopicon${custom ? "" : " pix"}" width="${px}" height="${px}" src="${esc(url)}" alt="" loading="lazy" decoding="async" onerror="this.parentElement.style.visibility='hidden'"></span>`;
}

// ------------------------------------------------------------ session + profile
const IMP_RESTORE_KEY = "civmc_imp_restore";
const IMP_LABEL_KEY = "civmc_imp_label";
const SAVED_ACCOUNTS_KEY = "civshops_saved_accounts";
const ADD_ACCOUNT_KEY = "civshops_add_account";

function isImpersonating() {
  try { return !!sessionStorage.getItem(IMP_RESTORE_KEY); } catch (e) { return false; }
}
function clearImpersonationStorage() {
  try {
    sessionStorage.removeItem(IMP_RESTORE_KEY);
    sessionStorage.removeItem(IMP_LABEL_KEY);
  } catch (e) {}
  document.body.classList.remove("impersonating");
  const bar = document.getElementById("impersonate-bar");
  if (bar) bar.remove();
  syncTopChromeOffset();
}

/** Keep body padding / fixed nav + sticky toolbar tops in sync with chrome heights. */
function syncTopChromeOffset() {
  const root = document.documentElement;
  const imp = document.getElementById("impersonate-bar");
  const verify = document.getElementById("verify-banner");
  const nav = document.getElementById("nav");
  // offsetHeight ignores visual transforms; ceil(rect) can double-count with zoom.
  const ih = imp ? Math.ceil(imp.offsetHeight) : 0;
  const vh = verify ? Math.ceil(verify.offsetHeight) : 0;
  const nh = nav ? Math.ceil(nav.offsetHeight) : 52;
  root.style.setProperty("--impersonate-h", ih + "px");
  root.style.setProperty("--verify-h", vh + "px");
  root.style.setProperty("--nav-h", (nh || 52) + "px");
}

let topChromeRo = null;
function observeTopChrome() {
  if (typeof ResizeObserver === "undefined") return;
  if (!topChromeRo) {
    topChromeRo = new ResizeObserver(() => syncTopChromeOffset());
  }
  topChromeRo.disconnect();
  const imp = document.getElementById("impersonate-bar");
  const verify = document.getElementById("verify-banner");
  const nav = document.getElementById("nav");
  if (imp) topChromeRo.observe(imp);
  if (verify) topChromeRo.observe(verify);
  if (nav) topChromeRo.observe(nav);
}

function renderImpersonateBar() {
  if (!isImpersonating()) {
    syncTopChromeOffset();
    return;
  }
  document.body.classList.add("impersonating");
  let bar = document.getElementById("impersonate-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "impersonate-bar";
    bar.className = "impersonate-bar";
    document.body.prepend(bar);
  }
  let label = "user";
  try { label = sessionStorage.getItem(IMP_LABEL_KEY) || label; } catch (e) {}
  bar.innerHTML = `<span>Impersonating <b>${esc(label)}</b>. Exit to return to your account.</span>` +
    `<button type="button" class="small" id="impersonate-exit" title="Return to your admin account">Exit</button>` +
    `<button type="button" class="small" id="impersonate-exit-x" title="Exit impersonation" aria-label="Exit">✕</button>`;
  const exit = () => exitImpersonation();
  bar.querySelector("#impersonate-exit").onclick = exit;
  bar.querySelector("#impersonate-exit-x").onclick = exit;
  syncTopChromeOffset();
  observeTopChrome();
}

// Head admin only (enforced again in manage-user). Switches the real auth session to the target
// user so RLS / owner checks work; Exit restores the saved admin tokens.
async function startImpersonation(userId) {
  if (isImpersonating()) return { ok: false, message: "Already impersonating someone. Exit first." };
  const session = await getSession();
  if (!session) return { ok: false, message: "Not logged in." };
  const me = await getProfile(session.user.id);
  if (!me || !canPerm(me, "impersonate") || me.timed_out) return { ok: false, message: "Only the head admin can log into users." };
  if (userId === me.id) return { ok: false, message: "Pick a different account." };

  const r = await callFn("manage-user", { action: "impersonate", user_id: userId });
  if (!r.ok) return r;

  const restore = USE_MOCK
    ? { access_token: session.user.id, refresh_token: "mock" }
    : { access_token: session.access_token, refresh_token: session.refresh_token };
  try {
    sessionStorage.setItem(IMP_RESTORE_KEY, JSON.stringify(restore));
    sessionStorage.setItem(IMP_LABEL_KEY, r.data.username || r.data.mc_username || "user");
  } catch (e) {
    return { ok: false, message: "Could not save admin session for exit." };
  }

  if (USE_MOCK || r.data.mock_user_id) {
    const { error } = await sb.auth.setSession({
      access_token: r.data.mock_user_id || r.data.user_id,
      refresh_token: "mock"
    });
    if (error) {
      clearImpersonationStorage();
      return { ok: false, message: error.message };
    }
  } else {
    const { error } = await sb.auth.verifyOtp({
      token_hash: r.data.token_hash,
      type: "email"
    });
    if (error) {
      clearImpersonationStorage();
      return { ok: false, message: error.message || "Could not open that user's session." };
    }
  }
  return { ok: true, data: r.data };
}

/** Head admin: switch into that account immediately. No second confirm. */
async function logIntoUser(userId) {
  const r = await startImpersonation(userId);
  if (!r.ok) return r;
  location.href = pageHref("home");
  return r;
}

async function exitImpersonation() {
  let restore = null;
  try { restore = JSON.parse(sessionStorage.getItem(IMP_RESTORE_KEY) || "null"); } catch (e) {}
  if (!restore || !restore.access_token) {
    clearImpersonationStorage();
    location.href = pageHref("admin");
    return;
  }
  const { error } = await sb.auth.setSession({
    access_token: restore.access_token,
    refresh_token: restore.refresh_token || "mock"
  });
  clearImpersonationStorage();
  if (error) {
    await sb.auth.signOut();
    location.href = pageHref("login");
    return;
  }
  location.href = pageHref("admin");
}

function slugFromPathname(pathname) {
  const parts = (pathname || "/").split("/").filter(Boolean);
  let i = 0;
  if (parts[0] === "civmc-shops") i = 1;
  let slug = (parts[i] || "").toLowerCase();
  if (!slug || slug === "index.html") return "home";
  if (LEGACY_PAGE[slug]) return LEGACY_PAGE[slug];
  if (slug.endsWith(".html")) {
    const mapped = LEGACY_PAGE[slug];
    if (mapped) return mapped;
    slug = slug.slice(0, -5);
  }
  return PAGE_SLUGS.has(slug) ? slug : null;
}

// Post-auth landing: honor ?next= / ?return= / ?redirect= for safe same-origin app pages.
function safeAuthReturn(raw) {
  if (!raw || typeof raw !== "string") return null;
  const s = raw.trim();
  if (!s || s.startsWith("//") || /[\\]/.test(s)) return null;
  try {
    const u = new URL(s, location.href);
    if (u.origin !== location.origin) return null;
    const base = siteBase();
    if (base && !(u.pathname === base || u.pathname.startsWith(base + "/"))) return null;
    if (!base && u.pathname.startsWith("/civmc-shops")) return null;
    const slug = slugFromPathname(u.pathname);
    if (!slug || slug === "login" || slug === "signup" || slug === "welcome") return null;
    return pageHref(slug, u.search, u.hash);
  } catch (e) {
    return null;
  }
}
function postAuthDest(fallback = "home") {
  const q = new URLSearchParams(location.search);
  return safeAuthReturn(q.get("next") || q.get("return") || q.get("redirect")) || pageHref(fallback || "home");
}
function goPostAuth(fallback = "home") {
  location.href = postAuthDest(fallback);
}
function loginHref(extraParams) {
  const params = new URLSearchParams(extraParams || {});
  if (params.has("next")) {
    const n = safeAuthReturn(params.get("next"));
    if (n) params.set("next", n);
    else params.delete("next");
  }
  if (!params.has("next")) {
    const slug = currentPageSlug();
    if (slug !== "login" && slug !== "signup") {
      params.set("next", pageHref(slug, location.search, location.hash));
    }
  }
  return pageHref("login", params);
}

/**
 * Local session only (may be expired). Prefer getSession() for auth gates.
 * Profiles are publicly readable, so a stale JWT still "looks logged in" via getProfile
 * while edge functions fall back to the anon key → "Not logged in."
 */
async function getLocalSession() {
  const { data } = await sb.auth.getSession();
  return data.session;
}

let _validatedSession = { at: 0, session: undefined, inflight: null };

/** Server-validated session (refreshes when possible). Clears dead local sessions. */
async function getSession() {
  const now = Date.now();
  if (_validatedSession.inflight) return _validatedSession.inflight;
  // Reuse a fresh validation for parallel callFn/nav (admin pages fire many at once).
  if (_validatedSession.session !== undefined && now - _validatedSession.at < 8000) {
    return _validatedSession.session;
  }
  _validatedSession.inflight = (async () => {
    try {
      const { data: userData, error } = await sb.auth.getUser();
      if (error || !userData?.user) {
        const local = await getLocalSession();
        if (local) {
          try {
            await sb.auth.signOut({ scope: "local" });
          } catch (_) {
            /* ignore */
          }
        }
        _validatedSession = { at: Date.now(), session: null, inflight: null };
        return null;
      }
      const session = await getLocalSession();
      _validatedSession = { at: Date.now(), session, inflight: null };
      return session;
    } catch (e) {
      _validatedSession = { at: 0, session: undefined, inflight: null };
      throw e;
    }
  })();
  return _validatedSession.inflight;
}

const _profileInflight = {};
async function getProfile(uid) {
  // renderNav and the page both ask for the profile at load; share one request (and only briefly,
  // so edits made right after still re-read fresh data).
  const hit = _profileInflight[uid];
  if (hit && Date.now() - hit.at < 1500) return hit.p;
  const perms = (async () => {
    try {
      const { data, error } = await sb.from("account_permissions").select("permissions").eq("user_id", uid).maybeSingle();
      return !error && data && Array.isArray(data.permissions) ? data.permissions : [];
    } catch (e) {
      return [];
    }
  })();
  const p = Promise.all([
    Promise.resolve(sb.from("profiles").select("*").eq("id", uid).single()),
    perms
  ]).then(([r, permissions]) => r.data ? { ...r.data, custom_permissions: permissions } : r.data);
  _profileInflight[uid] = { at: Date.now(), p };
  return p;
}
const isStaff = p => !!(p && (p.is_admin || p.is_mod) && !stillTimedOut(p));
const ADMIN_TAB_PERMISSIONS = {
  review: ["admin_review", "admin_deletions"],
  accounts: ["admin_accounts", "admin_edit_accounts", "admin_delete_accounts", "admin_delete_shops", "admin_transfer_shops", "impersonate"],
  create: ["admin_create", "admin_create_shared", "admin_alias"],
  deliveries: ["admin_deliveries"],
  sales: ["admin_sales"],
  analytics: ["admin_analytics"],
  compare: ["admin_compare"],
  money: ["admin_money"],
  api: ["admin_api"],
  unknowns: ["admin_unknowns"]
};
const MODERATION_PERMISSIONS = ["mod_reports", "mod_users", "mod_shops", "mod_listings", "mod_comments", "mod_tips", "mod_delete_comments"];
function grantedPerm(p, ...permissions) {
  return !!(p && !stillTimedOut(p) && Array.isArray(p.custom_permissions) && permissions.some(x => p.custom_permissions.includes(x)));
}
function canPerm(p, ...permissions) {
  return !!(p && !stillTimedOut(p) && (p.is_head || grantedPerm(p, ...permissions)));
}
function canModerate(p, permission) {
  return isStaff(p) || canPerm(p, permission);
}
function canOpenAdmin(p) {
  return !!(p && !stillTimedOut(p) && (p.is_admin || p.is_head || grantedPerm(p, ...Object.values(ADMIN_TAB_PERMISSIONS).flat())));
}
function canOpenModeration(p) {
  return isStaff(p) || canPerm(p, ...MODERATION_PERMISSIONS);
}
/** Public verified badge only (head admin Accept). Prefer hasAccountAccess for permissions. */
const isVerified = p => !!(p && p.verified_at && !stillTimedOut(p));

function loadSavedAccounts() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_ACCOUNTS_KEY) || "null");
    if (!raw || !Array.isArray(raw.accounts)) return { headUnlocked: false, accounts: [] };
    return {
      headUnlocked: !!raw.headUnlocked,
      accounts: raw.accounts.filter(a => a && a.id && a.access_token && a.refresh_token)
    };
  } catch (e) {
    return { headUnlocked: false, accounts: [] };
  }
}

function storeSavedAccounts(state) {
  try { localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(state)); } catch (e) {}
}

function savedAccountFor(id) {
  return loadSavedAccounts().accounts.find(a => a.id === id) || null;
}

function canSwitchAccounts(session) {
  if (!session || isImpersonating()) return false;
  const state = loadSavedAccounts();
  return state.headUnlocked && state.accounts.some(a => a.id === session.user.id);
}

// Test accounts 435 and jeffbobtest can also switch between accounts saved in this browser.
const SWITCH_TEST_ACCOUNT_IDS = [
  "c1b50103-210b-4ddf-88ad-51c1f0ba2377",
  "0356cb03-b7c0-4b8d-8a55-ae415124c0f2"
];
function isSwitchTestAccount(profile) {
  return !!(profile && SWITCH_TEST_ACCOUNT_IDS.includes(profile.id) && !stillTimedOut(profile));
}
/** Keep signed-in sessions so Switch account can restore them. */
async function rememberCurrentAccount(opts) {
  const force = !!(opts && opts.force);
  if (isImpersonating() || USE_MOCK) return;
  const session = await getLocalSession();
  if (!session || !session.user) return;
  const profile = await getProfile(session.user.id);
  const state = loadSavedAccounts();
  const known = state.accounts.some(a => a.id === session.user.id);
  const head = !!(profile && profile.is_head && !stillTimedOut(profile));
  const enabled = head || isSwitchTestAccount(profile);
  if (!enabled && !known && !(force && state.headUnlocked)) return;
  if (enabled) state.headUnlocked = true;
  const entry = {
    id: session.user.id,
    username: profile ? userName(profile) : (session.user.email || "account").split("@")[0],
    is_head: head,
    access_token: session.access_token,
    refresh_token: session.refresh_token
  };
  state.accounts = [entry, ...state.accounts.filter(a => a.id !== entry.id)].slice(0, 8);
  storeSavedAccounts(state);
}

async function switchToSavedAccount(id) {
  const saved = savedAccountFor(id);
  if (!saved) return { ok: false, message: "That account is not saved on this browser." };
  await rememberCurrentAccount({ force: true });
  const { error } = await sb.auth.setSession({
    access_token: saved.access_token,
    refresh_token: saved.refresh_token
  });
  if (error) {
    const state = loadSavedAccounts();
    state.accounts = state.accounts.filter(a => a.id !== id);
    storeSavedAccounts(state);
    return { ok: false, message: "That saved login expired. Log in again to add it back." };
  }
  _validatedSession = { at: 0, session: undefined, inflight: null };
  await rememberCurrentAccount({ force: true });
  return { ok: true };
}

async function beginAddAccount() {
  await rememberCurrentAccount({ force: true });
  try { sessionStorage.setItem(ADD_ACCOUNT_KEY, "1"); } catch (e) {}
  const next = pageHref(currentPageSlug() || "home", location.search, location.hash);
  location.href = pageHref("login", { add: "1", next });
}

function forgetSavedAccount(id) {
  const state = loadSavedAccounts();
  state.accounts = state.accounts.filter(a => a.id !== id);
  if (!state.accounts.some(a => a.is_head)) state.headUnlocked = state.accounts.length > 0 && state.headUnlocked;
  storeSavedAccounts(state);
}

async function openSwitchAccount() {
  if (isImpersonating()) return;
  await rememberCurrentAccount({ force: true });
  const session = await getSession();
  if (!canSwitchAccounts(session)) {
    const profile = session ? await getProfile(session.user.id) : null;
    if (!profile?.is_head && !isSwitchTestAccount(profile)) return;
  }
  const state = loadSavedAccounts();
  const currentId = session ? session.user.id : "";
  closeUiModal();
  const root = document.createElement("div");
  root.id = "ui-modal-root";
  root.className = "modal-overlay ui-modal-overlay";
  const rows = state.accounts.map(a => {
    const current = a.id === currentId;
    return `<div class="switch-account-row">
      <div>
        <div class="wallet-title">${esc(a.username || "account")}${a.is_head ? ' <span class="tag">head admin</span>' : ""}</div>
        <div class="meta">${current ? "Signed in now" : "Saved on this browser"}</div>
      </div>
      <div class="switch-account-actions">
        ${current ? "" : `<button type="button" class="small primary" data-switch="${esc(a.id)}">Switch</button>`}
        <button type="button" class="small" data-forget="${esc(a.id)}">Forget</button>
      </div>
    </div>`;
  }).join("") || `<p class="meta">No other saved accounts yet.</p>`;
  root.innerHTML = `<div class="modal ui-modal ui-modal-list" role="dialog" aria-modal="true" aria-labelledby="ui-modal-title">
    <h2 id="ui-modal-title">Switch account</h2>
    <p class="ui-modal-body">Accounts you sign into on this browser stay available here.</p>
    <div class="ui-modal-list-body">${rows}</div>
    <p class="msg" id="switch-account-msg"></p>
    <div class="ui-modal-actions row">
      <button type="button" class="small" data-ui-close>Close</button>
      <button type="button" class="primary small" data-add-account>Add account</button>
    </div>
  </div>`;
  document.body.appendChild(root);
  document.body.classList.add("ui-modal-open");
  const close = () => closeUiModal();
  root.querySelector("[data-ui-close]").onclick = close;
  root.addEventListener("click", e => { if (e.target === root) close(); });
  root.addEventListener("keydown", e => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
  });
  root.querySelector("[data-add-account]").onclick = () => beginAddAccount();
  root.querySelectorAll("[data-switch]").forEach(btn => {
    btn.onclick = async () => {
      const msg = root.querySelector("#switch-account-msg");
      setMsg(msg, "Switching...");
      const r = await switchToSavedAccount(btn.getAttribute("data-switch"));
      if (!r.ok) { setMsg(msg, r.message, "err"); return; }
      location.reload();
    };
  });
  root.querySelectorAll("[data-forget]").forEach(btn => {
    btn.onclick = async () => {
      const id = btn.getAttribute("data-forget");
      const current = session && session.user.id === id;
      forgetSavedAccount(id);
      if (!current) { close(); openSwitchAccount(); return; }
      const next = loadSavedAccounts().accounts[0];
      if (next) {
        const r = await switchToSavedAccount(next.id);
        if (r.ok) { location.reload(); return; }
      }
      await sb.auth.signOut();
      location.href = pageHref("login");
    };
  });
  root.querySelector("[data-add-account]").focus();
}

async function kickTimedOut() {
  // Prefer restoring the head admin over losing their session mid-impersonation.
  if (isImpersonating()) {
    await exitImpersonation();
    return;
  }
  await sb.auth.signOut();
  location.href = pageHref("login", { timedout: "1" });
}

// need = "admin" | "head" | "staff" | null.  returns {session, profile} or redirects
async function requireLogin(need = null) {
  const session = await getSession();
  if (!session) { location.href = loginHref(); return null; }
  const profile = await getProfile(session.user.id);
  if (profile && stillTimedOut(profile)) { await kickTimedOut(); return null; }
  const ok =
    need === null ||
    (need === "head" && profile && profile.is_head && !stillTimedOut(profile)) ||
    ((need === "admin" || need === true) && profile && profile.is_admin && !stillTimedOut(profile)) ||
    (need === "staff" && isStaff(profile)) ||
    (need === "admin-any" && canOpenAdmin(profile)) ||
    (need === "moderation" && canOpenModeration(profile)) ||
    (need === "logs" && canPerm(profile, "logs"));
  if (!ok) { location.href = pageHref("home"); return null; }
  return { session, profile };
}

let navUnreadForHint = 0;
async function renderNav() {
  const nav = document.getElementById("nav");
  if (!nav) return;
  let session = await getSession();
  let nagProfile = null;
  let drawer = "";
  let rightExtra = "";

  let unreadP = null;
  if (session) {
    unreadP = countUnreadNotifications(session.user.id).catch(() => 0);
    const profile = await getProfile(session.user.id);
    if (profile && stillTimedOut(profile)) { await kickTimedOut(); return; }
    const keepShare = await syncHeadShare(session, profile);
    if (!keepShare) {
      session = null;
      unreadP = null;
    }
  }
  if (session) {
    const profile = await getProfile(session.user.id);
    hadSession = true;
    nagProfile = profile;
    rememberCurrentAccount().catch(() => {});
    // bump last-seen (best effort, throttle in session) - skip while impersonating
    try {
      if (!isImpersonating() && !sessionStorage.getItem("seen_ping")) {
        sessionStorage.setItem("seen_ping", "1");
        sb.from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", session.user.id);
      }
    } catch (e) {}

    _navProfileForLinks = profile;
    const name = profile ? esc(userName(profile)) : "Account";
    const dashHref = pageHref("dashboard");
    let myShopsHref = dashHref;
    let myShopsLabelHtml = esc("My shops");
    drawer += navDrawerUserCard(profile, name, true, profilePath(profile, session.user.id));
    const unread = await unreadP;
    navUnreadForHint = unread;
    await refreshMessagesAccess(session);
    if (messagesNav.allowed && messagesNav.uid === session.user.id) {
      drawer += navDrawerLink(messagesNavHref(), "Messages", "messages", "nav-messages-drawer",
        `<span data-messages-drawer>Messages${messagesNav.unread ? " (" + Number(messagesNav.unread) + ")" : ""}</span>`);
      startMessagesNavPolling();
    }
    rightExtra += navDeliveryIconsHtml("m") + navMessagesHtml() + navBellHtml(unread);
    drawer += navDrawerLink(myShopsHref, "My shops", "store", "", myShopsLabelHtml);
    drawer += navDrawerLink(pageHref("favourites"), "Favourites", "star");
    drawer += navDrawerLink(pageHref("settings"), "Settings", "settings");
    if (canUseDeliveries(profile)) {
      drawer += navDrawerLink(pageHref("wallet"), "Wallet", "wallet");
    }
    if (needsVerification(profile)) {
      drawer += navDrawerLink(pageHref("verify"), "Verify account", "link", "nav-drawer-primary");
    }
    if (canOpenModeration(profile) || canOpenAdmin(profile) || grantedPerm(profile, "ads", "logs", "wallet", "delivery_override", "mod_downloads")) {
      drawer += navDrawerSep();
      drawer += navDrawerSection("Staff");
      if (canOpenModeration(profile)) drawer += navDrawerLink(pageHref("moderation"), "Moderation", "shield");
      if (canOpenAdmin(profile)) {
        drawer += navDrawerLink(pageHref("admin"), "Admin", "columns");
      }
      if (profile && (profile.is_admin || profile.is_head || grantedPerm(profile, "ads"))) {
        drawer += navDrawerLink(pageHref("ads"), "Directory ads", "bookmark");
      }
      if (canPerm(profile, "logs")) {
        drawer += navDrawerLink(pageHref("logs"), "Logs", "shield");
      }
      if (grantedPerm(profile, "delivery_override")) {
        drawer += navDrawerLink(pageHref("deliveries"), "Deliveries", "shield");
      }
      if (grantedPerm(profile, "mod_downloads")) {
        drawer += navDrawerLink(pageHref("mod"), "Mod downloads", "bookmark");
      }
    }
    drawer += navDrawerSep();
    drawer += navDrawerSection("Other sites");
    drawer += navDrawerLink("https://civjobs.pengworld.net/home/", "CivJobs", "store");
    drawer += navDrawerSep();
    drawer += navDrawerSection("Help");
    drawer += navDrawerLink(pageHref("guides"), "Guides", "book");
    drawer += navDrawerSep();
    if (!isImpersonating() && (canSwitchAccounts(session) || (profile && profile.is_head) || isSwitchTestAccount(profile))) {
      drawer += navDrawerBtn("Switch account", "userPlus", "", "switch-account");
    }
    if (isImpersonating()) {
      drawer += navDrawerBtn("Exit impersonation", "undo", "nav-drawer-danger", "logout");
    } else {
      drawer += navDrawerBtn("Log out", "logout", "nav-drawer-danger", "logout");
    }
  } else {
    drawer += navDrawerLink(pageHref("login"), "Log in", "logIn");
    drawer += navDrawerLink(pageHref("signup"), "Sign up", "userPlus", "nav-drawer-primary");
    drawer += navDrawerSep();
    drawer += navDrawerSection("Other sites");
    drawer += navDrawerLink("https://civjobs.pengworld.net/home/", "CivJobs", "store");
    drawer += navDrawerSep();
    drawer += navDrawerSection("Help");
    drawer += navDrawerLink(pageHref("guides"), "Guides", "book");
  }

  if (USE_MOCK) {
    rightExtra += `<span class="tag warn" title="add ?resetmock to the URL to wipe test data">local test mode</span>`;
  }

  await refreshBuyOrdersAccess(session);
  if (!session) messagesNav = { uid: "", allowed: false, unread: 0, at: 0 };
  const wasOpen = document.body.classList.contains("nav-menu-open");
  nav.classList.toggle("nav-logged", !!session);
  nav.innerHTML =
    brandHtml() +
    navLeftHtml() +
    pfaBannerHtml() +
    `<span class="nav-right">${rightExtra}` +
      navDiscordHtml() +
      `<button type="button" class="nav-menu-btn" id="nav-menu-btn" aria-label="Open menu" aria-expanded="false" aria-controls="nav-drawer">` +
        `<span class="nav-burger" aria-hidden="true"><span></span><span></span><span></span></span>` +
      `</button>` +
    `</span>`;

  paintNavDrawer(drawer);
  wireNavMenu();
  if (session) saveNavHint(session.user.id, canUseDeliveries(_navProfileForLinks), navUnreadForHint, drawer);
  else { try { localStorage.removeItem("civshops_nav_hint"); } catch (e) {} }
  if (wasOpen) setNavMenuOpen(true);
  renderImpersonateBar();
  renderVerifyBanner(session ? nagProfile : null);
  syncTopChromeOffset();
  observeTopChrome();

  const sw = document.getElementById("switch-account");
  if (sw) sw.onclick = () => { setNavMenuOpen(false); openSwitchAccount(); };
  const lo = document.getElementById("logout");
  if (lo) {
    lo.onclick = async () => {
      if (isImpersonating()) { await exitImpersonation(); return; }
      const session = await getLocalSession();
      if (session && canSwitchAccounts(session)) {
        await rememberCurrentAccount({ force: true });
        await sb.auth.signOut({ scope: "local" });
      } else {
        await sb.auth.signOut();
      }
      location.href = pageHref("home");
    };
  }
  // Don't nag the impersonated user to change "their" password.
  if (nagProfile && !isImpersonating()) maybeNagPassword(nagProfile);
  refreshBasketBadges();
}

/** Fixed top banner for logged-in accounts that still need Discord + Minecraft linking. */
function renderVerifyBanner(profile) {
  const existing = document.getElementById("verify-banner");
  const onVerifyPage = currentPageSlug() === "verify";
  if (!needsVerification(profile) || onVerifyPage) {
    if (existing) existing.remove();
    document.body.classList.remove("has-verify-banner");
    syncTopChromeOffset();
    observeTopChrome();
    return;
  }
  let bar = existing;
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "verify-banner";
    bar.className = "verify-banner";
    bar.setAttribute("role", "status");
    const imp = document.getElementById("impersonate-bar");
    const navEl = document.getElementById("nav");
    if (imp) document.body.insertBefore(bar, imp.nextSibling);
    else if (navEl) document.body.insertBefore(bar, navEl);
    else document.body.insertBefore(bar, document.body.firstChild);
  }
  document.body.classList.add("has-verify-banner");
  bar.innerHTML =
    `<span class="verify-banner-text">Connect Discord + Minecraft to unlock shops, comments, and reviews.</span>` +
    `<a class="primary small verify-banner-cta" href="${pageHref("verify")}">verify here</a>`;
  syncTopChromeOffset();
  observeTopChrome();
  requestAnimationFrame(() => {
    syncTopChromeOffset();
    requestAnimationFrame(syncTopChromeOffset);
  });
}

/** Same-origin verify URL for OAuth redirects (keeps the Supabase session). */
function oauthVerifyRedirectUri() {
  const path = pageHref("verify");
  return location.origin + (path.startsWith("/") ? path : "/" + path);
}

/** Start Discord or Minecraft OAuth linking; returns {ok, url} or {ok:false, message}. */
async function startOAuthLink(provider) {
  return callFn("link-oauth", { action: "start", provider, redirect_uri: oauthVerifyRedirectUri() });
}

/** Finish OAuth after redirect back to /verify/?code=&state= */
async function finishOAuthLink(code, state) {
  return callFn("link-oauth", { action: "finish", code, state, redirect_uri: oauthVerifyRedirectUri() });
}

const DISCORD_CREDS_KEY = "civshops_discord_creds";
const DISCORD_NEXT_KEY = "civshops_discord_next";

/** Discord login returns to the same /verify/ URL Connect Discord already uses. */
function oauthAuthRedirectUri() {
  return oauthVerifyRedirectUri();
}

function rememberDiscordNext() {
  const q = new URLSearchParams(location.search);
  const safe = safeAuthReturn(q.get("next") || q.get("return") || q.get("redirect"));
  try {
    if (safe) sessionStorage.setItem(DISCORD_NEXT_KEY, safe);
    else sessionStorage.removeItem(DISCORD_NEXT_KEY);
  } catch (e) {}
}

function takeDiscordNext() {
  try {
    const n = sessionStorage.getItem(DISCORD_NEXT_KEY);
    sessionStorage.removeItem(DISCORD_NEXT_KEY);
    return safeAuthReturn(n);
  } catch (e) {
    return null;
  }
}

function saveDiscordCreds(username, password) {
  try {
    sessionStorage.setItem(DISCORD_CREDS_KEY, JSON.stringify({
      username: username || "",
      password: password || "",
    }));
  } catch (e) {}
}

function loadDiscordCreds() {
  try {
    const raw = sessionStorage.getItem(DISCORD_CREDS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return { username: String(parsed.username || ""), password: String(parsed.password || "") };
  } catch (e) {
    return null;
  }
}

function clearDiscordCreds() {
  try { sessionStorage.removeItem(DISCORD_CREDS_KEY); } catch (e) {}
}

async function startDiscordAuth() {
  rememberDiscordNext();
  return callFn("link-oauth", { action: "login_start", redirect_uri: oauthAuthRedirectUri() });
}

async function finishDiscordAuth(code, state) {
  const r = await callFn("link-oauth", {
    action: "login_finish",
    code,
    state,
    redirect_uri: oauthAuthRedirectUri(),
  });
  if (!r.ok) return r;
  if (USE_MOCK) return r;
  const { error } = await sb.auth.verifyOtp({
    token_hash: r.data.token_hash,
    type: "email",
  });
  if (error) return { ok: false, message: error.message || "Discord login failed." };
  if (r.data.created && r.data.username && r.data.password) {
    saveDiscordCreds(r.data.username, r.data.password);
  }
  return r;
}

function goAfterDiscordAuth(data) {
  if (data && (data.created || data.credentials_pending)) {
    location.href = pageHref("welcome");
    return;
  }
  const next = takeDiscordNext();
  location.href = next || pageHref("home");
}

async function redirectIfDiscordCredsPending(session) {
  if (!session) return false;
  const profile = await getProfile(session.user.id);
  if (profile && profile.discord_credentials_pending) {
    location.href = pageHref("welcome");
    return true;
  }
  return false;
}

// every 20s: if the account got timed out while the page is open, log out
setInterval(async () => {
  const s = await getSession();
  if (!s) {
    if (isImpersonating()) { exitImpersonation(); return; }
    if (hadSession) location.href = pageHref("login", { timedout: "1" });
    return;
  }
  const p = await getProfile(s.user.id);
  if (p && stillTimedOut(p)) kickTimedOut();
}, 20000);

// Admin-created accounts get a popup suggesting their own password. "Later" hides it for this visit.
function maybeNagPassword(profile) {
  if (!profile || !profile.must_change_password) return;
  try { if (sessionStorage.getItem("pwnag")) return; } catch (e) {}
  const o = document.createElement("div");
  o.className = "modal-overlay";
  o.innerHTML = `
    <div class="modal" role="dialog">
      <h2>Pick your own password?</h2>
      <p class="meta">An admin chose your first password. It's a good idea to change it so only you know it.</p>
      <input type="password" id="nag-pw" placeholder="New password (8+ characters)" autocomplete="new-password" style="width:100%;margin-bottom:6px">
      <input type="password" id="nag-pw2" placeholder="Repeat it" autocomplete="new-password" style="width:100%">
      <div class="msg" id="nag-msg"></div>
      <div class="row">
        <button class="primary" type="button" id="nag-save">Change password</button>
        <button type="button" id="nag-later">Later</button>
      </div>
    </div>`;
  document.body.appendChild(o);
  const m = o.querySelector("#nag-msg");
  o.querySelector("#nag-later").onclick = () => {
    try { sessionStorage.setItem("pwnag", "1"); } catch (e) {}
    o.remove();
  };
  o.querySelector("#nag-save").onclick = async () => {
    const a = o.querySelector("#nag-pw").value, b = o.querySelector("#nag-pw2").value;
    if (a.length < 8) { setMsg(m, "Use at least 8 characters.", "err"); return; }
    if (a !== b) { setMsg(m, "Those don't match.", "err"); return; }
    const { error } = await sb.auth.updateUser({ password: a });
    if (error) { setMsg(m, error.message, "err"); return; }
    await sb.from("profiles").update({ must_change_password: false }).eq("id", profile.id);
    try { await sb.rpc("sync_own_viewable_password", { new_password: a }); } catch (e) {}
    o.remove();
  };
}

// ------------------------------------------------------------ helpers shared by pages
// call an edge function. returns {ok, data} or {ok:false, message}
async function callFn(name, body) {
  // Attach a validated user JWT when present. Without this, a stale local session can
  // make the UI look signed-in (public profiles) while invoke silently sends the anon key.
  const session = await getSession();
  const opts = { body };
  if (session?.access_token) {
    opts.headers = { Authorization: `Bearer ${session.access_token}` };
  }
  const { data, error } = await sb.functions.invoke(name, opts);
  if (!error && !(data && data.error)) return { ok: true, data };
  let m = data && data.error;
  if (!m && error && error.context && error.context.json) {
    try { m = (await error.context.json()).error; } catch (e) {}
  }
  if (!session && (m === "Not logged in." || /not logged in/i.test(String(m || "")))) {
    return { ok: false, message: "Not logged in. Refresh or log in again." };
  }
  return { ok: false, message: m || (error && error.message) || "Something went wrong." };
}

function setMsg(el, text, kind) {
  el.textContent = text;
  el.className = "msg" + (kind ? " " + kind : "");
}

// "Owner: <profile link> \u00b7 Discord: name" (plain meta line)
function ownerHtml(p, ownerId) {
  if (!p) return "owner: ?";
  const link = ownerId ? `<a href="${profilePath(p, ownerId, "shops")}">${esc(userName(p))}</a>` : esc(userName(p));
  return "owner: " + link + businessTag(p) + (p.discord_username ? " \u00b7 Discord: " + esc(p.discord_username) : "");
}

// timeout / untimeout a shop, listing, comment or review (mods + admins). returns error text or null
// hours: number of hours, or null/undefined for until removed (only used when on=true)
async function setTimeoutFlag(table, id, on, hours) {
  const patch = on
    ? { timed_out: true, timed_out_until: timeoutUntilIso(hours == null ? null : hours) }
    : { timed_out: false, timed_out_until: null };
  const { error } = await sb.from(table).update(patch).eq("id", id);
  return error ? error.message : null;
}

/** Ask for duration then apply content timeout. Returns error text, "" if cancelled, or null on success. */
async function applyContentTimeout(table, id, on) {
  if (!on) return setTimeoutFlag(table, id, false);
  const pick = await pickTimeoutDuration({ title: "Timeout duration" });
  if (!pick) return "";
  return setTimeoutFlag(table, id, true, pick.hours);
}

/** Ask for duration then timeout a user via manage-user. Returns { ok, message }. Cancelled → { ok: true, cancelled: true }. */
async function applyUserTimeout(userId, on) {
  if (!on) return callFn("manage-user", { action: "untimeout", user_id: userId });
  const pick = await pickTimeoutDuration({ title: "Timeout account", body: "How long should this account stay timed out?" });
  if (!pick) return { ok: true, cancelled: true };
  return callFn("manage-user", { action: "timeout", user_id: userId, hours: pick.hours });
}

// ---- shared modal confirm / report UI
const REPORT_REASONS = [
  { id: "inappropriate", label: "Inappropriate content" },
  { id: "duplicate", label: "Duplicate" },
  { id: "false_advertising", label: "False advertising" },
  { id: "other", label: "Other" }
];
const PLAYER_REPORT_REASONS = [
  { id: "harassment", label: "Harassment / toxic behavior" },
  { id: "impersonation", label: "Impersonation" },
  { id: "scam", label: "Scam / bad faith trading" },
  { id: "inappropriate_content", label: "Inappropriate content" },
  { id: "spam", label: "Spam" },
  { id: "other", label: "Other" }
];
/** Crowd-scanned unknowns. Not the shop/listing reasons. */
const UNKNOWN_REPORT_REASONS = [
  { id: "unk_wrong_trade", label: "Wrong trade" },
  { id: "unk_wrong_place", label: "Wrong location" },
  { id: "unk_already_listed", label: "Already a shop" },
  { id: "unk_gone", label: "Shop is gone" },
  { id: "unk_not_shop", label: "Not a shop" },
  { id: "other", label: "Other" }
];
function reportReasonLabel(id) {
  const r = REPORT_REASONS.find(x => x.id === id)
    || PLAYER_REPORT_REASONS.find(x => x.id === id)
    || UNKNOWN_REPORT_REASONS.find(x => x.id === id);
  return r ? r.label : (id || "Other");
}
function formatReportReason(category, details) {
  const label = reportReasonLabel(category || "other");
  const d = String(details || "").trim();
  return d ? (label + ": " + d).slice(0, 500) : label.slice(0, 500);
}
function parseReportReason(r) {
  const cat = r && r.reason_category;
  const known = REPORT_REASONS.concat(PLAYER_REPORT_REASONS, UNKNOWN_REPORT_REASONS);
  if (cat && known.some(x => x.id === cat)) {
    const label = reportReasonLabel(cat);
    let details = String(r.reason || "").trim();
    if (details === label) details = "";
    const pref = label + ": ";
    if (details.startsWith(pref)) details = details.slice(pref.length);
    return { category: cat, label, details };
  }
  const raw = String((r && r.reason) || "").trim();
  for (const opt of known) {
    if (raw === opt.label) return { category: opt.id, label: opt.label, details: "" };
    const pref = opt.label + ": ";
    if (raw.startsWith(pref)) return { category: opt.id, label: opt.label, details: raw.slice(pref.length) };
  }
  return { category: "other", label: "Other", details: raw };
}

function closeUiModal() {
  const el = document.getElementById("ui-modal-root");
  if (el) el.remove();
  document.body.classList.remove("ui-modal-open");
}

/** Centered confirm. Returns Promise<boolean>. */
function confirmModal(opts) {
  const o = opts || {};
  closeUiModal();
  return new Promise(resolve => {
    const root = document.createElement("div");
    root.id = "ui-modal-root";
    root.className = "modal-overlay ui-modal-overlay";
    root.innerHTML = `<div class="modal ui-modal" role="dialog" aria-modal="true" aria-labelledby="ui-modal-title">
      <h2 id="ui-modal-title">${esc(o.title || "Confirm")}</h2>
      <p class="ui-modal-body">${o.html ? (o.body || "") : esc(o.body || "Are you sure?")}</p>
      <div class="ui-modal-actions row">
        <button type="button" class="small" data-ui-cancel>${esc(o.cancelLabel || "Cancel")}</button>
        <button type="button" class="${o.danger ? "small danger" : "primary small"}" data-ui-ok>${esc(o.confirmLabel || "Confirm")}</button>
      </div>
    </div>`;
    document.body.appendChild(root);
    document.body.classList.add("ui-modal-open");
    const done = v => { closeUiModal(); resolve(v); };
    root.querySelector("[data-ui-cancel]").onclick = () => done(false);
    root.querySelector("[data-ui-ok]").onclick = () => done(true);
    root.addEventListener("click", e => { if (e.target === root) done(false); });
    const onKey = e => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); done(false); }
    };
    root.addEventListener("keydown", onKey);
    root.querySelector("[data-ui-ok]").focus();
  });
}

/** Info / list dialog (same overlay as confirmModal). Resolves when closed. */
function listModal(opts) {
  const o = opts || {};
  closeUiModal();
  return new Promise(resolve => {
    const root = document.createElement("div");
    root.id = "ui-modal-root";
    root.className = "modal-overlay ui-modal-overlay";
    root.innerHTML = `<div class="modal ui-modal ui-modal-list" role="dialog" aria-modal="true" aria-labelledby="ui-modal-title">
      <h2 id="ui-modal-title">${esc(o.title || "List")}</h2>
      <div class="ui-modal-list-body">${o.body || ""}</div>
      <div class="ui-modal-actions row">
        <button type="button" class="primary small" data-ui-ok>${esc(o.closeLabel || "Close")}</button>
      </div>
    </div>`;
    document.body.appendChild(root);
    document.body.classList.add("ui-modal-open");
    const done = () => { closeUiModal(); resolve(); };
    root.querySelector("[data-ui-ok]").onclick = done;
    root.addEventListener("click", e => { if (e.target === root) done(); });
    root.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); done(); }
    });
    root.querySelector("[data-ui-ok]").focus();
  });
}

/** Popup when an order costs more diamonds than the wallet holds. */
function walletShortfallModal(message) {
  const existing = document.getElementById("wallet-short-modal");
  if (existing) existing.remove();
  return new Promise(resolve => {
    const root = document.createElement("div");
    root.id = "wallet-short-modal";
    root.className = "modal-overlay ui-modal-overlay";
    root.style.zIndex = "120";
    root.innerHTML = `<div class="modal ui-modal" role="dialog" aria-modal="true" aria-labelledby="wallet-short-title">
      <h2 id="wallet-short-title">Not enough diamonds</h2>
      <p class="ui-modal-body">${esc(message || "Not enough diamonds in your wallet.")}</p>
      <div class="ui-modal-actions row">
        <button type="button" class="small" data-wallet-close>Close</button>
        <a class="primary small" href="${esc(pageHref("wallet"))}">Deposit money</a>
      </div>
    </div>`;
    document.body.appendChild(root);
    document.body.classList.add("ui-modal-open");
    const done = () => {
      root.remove();
      if (!document.getElementById("ui-modal-root")) document.body.classList.remove("ui-modal-open");
      resolve();
    };
    root.querySelector("[data-wallet-close]").onclick = done;
    root.addEventListener("click", e => { if (e.target === root) done(); });
    root.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); done(); }
    });
    root.querySelector("[data-wallet-close]").focus();
  });
}

function isWalletShortfall(message) {
  return /Not enough in your CivShops wallet/i.test(message || "");
}

/** Text input dialog. Returns string (maybe empty) or null if cancelled. */
function promptModal(opts) {
  const o = opts || {};
  closeUiModal();
  return new Promise(resolve => {
    const root = document.createElement("div");
    root.id = "ui-modal-root";
    root.className = "modal-overlay ui-modal-overlay";
    const inputId = "ui-prompt-input";
    const bodyHtml = o.html ? (o.body || "") : esc(o.body || "");
    const labelHtml = o.label
      ? `<label class="ui-prompt-label" for="${inputId}">${esc(o.label)}</label>`
      : "";
    root.innerHTML = `<div class="modal ui-modal" role="dialog" aria-modal="true" aria-labelledby="ui-modal-title">
      <h2 id="ui-modal-title">${esc(o.title || "Input")}</h2>
      ${bodyHtml ? `<p class="ui-modal-body">${bodyHtml}</p>` : ""}
      ${labelHtml}
      <input type="${esc(o.inputType || "text")}" id="${inputId}" class="ui-prompt-input" maxlength="${Number(o.maxLength) || 120}" value="${esc(o.defaultValue || "")}" placeholder="${esc(o.placeholder || "")}" style="width:100%;margin-top:8px">
      <div class="ui-modal-actions row">
        <button type="button" class="small" data-ui-cancel>${esc(o.cancelLabel || "Cancel")}</button>
        <button type="button" class="primary small" data-ui-ok>${esc(o.confirmLabel || "OK")}</button>
      </div>
    </div>`;
    const input = root.querySelector("#" + inputId);
    if (o.suggestions) window.bindSuggestions(input, o.suggestions);
    document.body.appendChild(root);
    document.body.classList.add("ui-modal-open");
    const done = v => { closeUiModal(); resolve(v); };
    root.querySelector("[data-ui-cancel]").onclick = () => done(null);
    root.querySelector("[data-ui-ok]").onclick = () => done(input.value);
    root.addEventListener("click", e => { if (e.target === root) done(null); });
    root.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); done(null); }
      if (e.key === "Enter" && e.target === input) { e.preventDefault(); done(input.value); }
    });
    input.focus();
    input.select();
  });
}

/** ---- Delivery basket (localStorage) ---- */
const BASKET_KEY = "civshops_delivery_basket_v1";
const BASKET_MAX_LINES = 40;

function readBasket() {
  try {
    const raw = JSON.parse(localStorage.getItem(BASKET_KEY) || "null");
    const items = Array.isArray(raw && raw.items) ? raw.items : [];
    return { items };
  } catch (_) {
    return { items: [] };
  }
}
function writeBasket(basket) {
  const items = (basket && basket.items) || [];
  try {
    localStorage.setItem(BASKET_KEY, JSON.stringify({ items, updated_at: Date.now() }));
  } catch (_) { /* ignore quota */ }
  refreshBasketBadges();
  return { items };
}
function basketCount() {
  return readBasket().items.reduce((n, it) => n + Math.max(1, Number(it.quantity) || 1), 0);
}
function clearBasket() {
  return writeBasket({ items: [] });
}
function basketLineKey(listingId) {
  return String(listingId);
}
/** Packs of a listing currently in the basket (0 if absent). */
function basketQuantity(listingId) {
  const line = readBasket().items.find(it => basketLineKey(it.listing_id) === basketLineKey(listingId));
  if (!line) return 0;
  return Math.max(1, Math.floor(Number(line.quantity) || 1));
}
/** Buyer pays diamonds (want side); not a diamond↔diamond barter. */
function listingPaysDiamonds(listing) {
  if (!listing) return false;
  const want = norm(listing.want_item || "");
  const sell = norm(listing.sell_item || "");
  return CURRENCY[want] != null && CURRENCY[sell] == null;
}
/** Max packs orderable from listed stock. Infinity when stock is uncounted. */
function listingOrderMaxQty(listing) {
  if (!listing || listing.timed_out || listing.in_stock === false || listing.stock === 0) return 0;
  if (listing.stock == null) return Number.POSITIVE_INFINITY;
  const n = Math.floor(Number(listing.stock));
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}
function canOrderListingForDelivery(listing) {
  return !!(listing && !listing.is_unknown && listingPaysDiamonds(listing) && listingOrderMaxQty(listing) > 0);
}
/**
 * Shop listing control: "Add to basket" or Amazon-style qty stepper + Remove.
 * Hidden entirely for barter / unknown / timed-out. OOS diamond listings only get Request bulk.
 */
function shopSelfDelivers(ownerOrShop) {
  if (!ownerOrShop) return false;
  const p = ownerOrShop.self_delivery_enabled != null ? ownerOrShop : (ownerOrShop.profiles || null);
  return !!(p && p.self_delivery_enabled);
}
function basketQtyControlHtml(listingId, listing, shop) {
  const id = esc(String(listingId));
  const l = listing || null;
  // Never show a dead Add button — require a real listing we can evaluate.
  if (!l || l.is_unknown || l.timed_out || !listingPaysDiamonds(l)) return "";
  // Courier shops wait for 3 couriers. Self-delivery shops stay orderable.
  if (!courierOrdersReady() && !shopSelfDelivers(shop)) return "";
  const max = listingOrderMaxQty(l);
  if (max <= 0) {
    return `<button type="button" class="small" data-act="bulk-request" data-id="${id}" title="Ask the seller for a bulk / restock delivery">Request bulk</button>`;
  }
  const qty = basketQuantity(listingId);
  if (qty <= 0) {
    return `<button type="button" class="small primary" data-act="add-basket" data-id="${id}" title="Add to delivery basket">Add to basket</button>`;
  }
  const maxAttr = Number.isFinite(max) ? ` max="${max}"` : "";
  const atMax = Number.isFinite(max) && qty >= max;
  return `<span class="basket-qty-control" data-listing-id="${id}">
    <button type="button" class="small basket-qty-btn" data-act="basket-dec" data-id="${id}" aria-label="Decrease quantity">−</button>
    <input type="number" class="basket-qty-input" min="1" step="1"${maxAttr} value="${qty}" data-id="${id}" aria-label="Basket quantity">
    <button type="button" class="small basket-qty-btn" data-act="basket-inc" data-id="${id}" aria-label="Increase quantity"${atMax ? " disabled" : ""}>+</button>
    <button type="button" class="small" data-act="basket-remove" data-id="${id}" title="Remove from basket">Remove</button>
    ${atMax ? `<button type="button" class="small" data-act="bulk-request" data-id="${id}" title="Ask seller for more than listed stock">Request bulk</button>` : ""}
  </span>`;
}
/** Delivery pricing tag only when this listing can be ordered (or is diamond + in stock). */
function deliveryUiAllowed() {
  if (canUseDeliveries(_navProfileForLinks)) return true;
  const h = typeof readNavHint === "function" ? readNavHint() : null;
  return !!(h && h.uid);
}
let _courierOrdersReady = false;
let _courierCapacityAt = 0;
async function refreshCourierCapacity() {
  if (Date.now() - _courierCapacityAt < 30000) return _courierOrdersReady;
  const r = await callFn("deliveries", { action: "delivery_capacity" });
  _courierCapacityAt = Date.now();
  _courierOrdersReady = !!(r.ok && r.data && r.data.courier_orders);
  return _courierOrdersReady;
}
function courierOrdersReady() {
  return _courierOrdersReady;
}
function listingDeliveryTagHtml(listing, ownerOrShop) {
  if (!deliveryUiAllowed()) return "";
  if (!listing || listing.is_unknown || listing.timed_out) return "";
  if (!listingPaysDiamonds(listing)) return "";
  if (listingOrderMaxQty(listing) <= 0) return "";
  const html = typeof deliveryTagHtml === "function" ? deliveryTagHtml(ownerOrShop) : "";
  if (!courierOrdersReady() && !shopSelfDelivers(ownerOrShop) && html.includes("delivery-paid")) return "";
  return html;
}
/**
 * Add a listing to the delivery basket. Returns { ok, message, basket }.
 */
function addToDeliveryBasket(listing, shop, quantity) {
  if (!listing || listing.id == null || !shop || shop.id == null) {
    return { ok: false, message: "Missing listing or shop." };
  }
  if (listing.is_unknown) return { ok: false, message: "Unknown listings can’t be ordered." };
  if (!listingPaysDiamonds(listing)) {
    return { ok: false, message: "Only diamond-priced listings can be ordered." };
  }
  const max = listingOrderMaxQty(listing);
  if (max <= 0) return { ok: false, message: "Out of stock — try Request bulk." };
  const addQty = Math.max(1, Math.floor(Number(quantity) || 1));
  const basket = readBasket();
  const key = basketLineKey(listing.id);
  const existing = basket.items.find(it => basketLineKey(it.listing_id) === key);
  const have = existing ? Math.max(1, Number(existing.quantity) || 1) : 0;
  const next = have + addQty;
  if (Number.isFinite(max) && next > max) {
    return {
      ok: false,
      message: `Only ${max} pack${max === 1 ? "" : "s"} in stock. Use Request bulk for more.`,
      at_stock_cap: true
    };
  }
  if (existing) {
    existing.quantity = next;
    existing.stock = listing.stock != null ? Number(listing.stock) : null;
  } else {
    if (basket.items.length >= BASKET_MAX_LINES) {
      return { ok: false, message: "Basket is full (max " + BASKET_MAX_LINES + " lines)." };
    }
    const wantAmount = Number(listing.want_amount) || 0;
    const wantUnit = String(listing.want_unit || "").toLowerCase();
    const unitPrice = typeof rawCount === "function" ? rawCount(wantAmount, wantUnit) : wantAmount;
    basket.items.push({
      listing_id: listing.id,
      quantity: addQty,
      shop_id: shop.id,
      shop_name: shop.name || "Shop",
      shop_city: shop.city || "",
      shop_x: shop.x ?? null,
      shop_z: shop.z ?? null,
      owner_id: shop.owner_id || null,
      delivery_opt_in: !!shop.delivery_opt_in,
      sell_item: listing.sell_item || "item",
      sell_amount: Number(listing.sell_amount) || 1,
      sell_unit: listing.sell_unit || "",
      want_item: listing.want_item || "diamond",
      want_amount: wantAmount,
      want_unit: wantUnit,
      unit_price_diamonds: unitPrice,
      stock: listing.stock != null ? Number(listing.stock) : null
    });
  }
  writeBasket(basket);
  return { ok: true, message: "Added to basket.", basket };
}
function updateBasketQuantity(listingId, quantity, maxStock) {
  const basket = readBasket();
  const key = basketLineKey(listingId);
  const line = basket.items.find(it => basketLineKey(it.listing_id) === key);
  if (!line) return basket;
  let qty = Math.floor(Number(quantity) || 0);
  const cap = maxStock != null ? maxStock : (line.stock != null ? Number(line.stock) : null);
  if (cap != null && Number.isFinite(cap) && qty > cap) qty = Math.floor(cap);
  if (qty <= 0) basket.items = basket.items.filter(it => basketLineKey(it.listing_id) !== key);
  else line.quantity = qty;
  return writeBasket(basket);
}
async function requestBulkOrder(listing, quantity, note) {
  const qty = Math.max(1, Math.floor(Number(quantity) || 1));
  return callFn("deliveries", {
    action: "request_bulk_order",
    listing_id: listing.id,
    quantity: qty,
    note: note || ""
  });
}
function removeFromBasket(listingId) {
  const basket = readBasket();
  basket.items = basket.items.filter(it => basketLineKey(it.listing_id) !== basketLineKey(listingId));
  return writeBasket(basket);
}
function refreshBasketBadges() {
  const n = basketCount();
  document.querySelectorAll("[data-basket-count]").forEach(el => {
    el.textContent = n > 0 ? String(n > 99 ? "99+" : n) : "";
    el.hidden = n <= 0;
  });
  document.querySelectorAll("[data-basket-link]").forEach(el => {
    el.classList.toggle("has-items", n > 0);
  });
}

/**
 * Multi-step store delivery order modal (qty + drop-off → quote → create).
 * Returns { ok, delivery, message } or { ok:false, cancelled:true }.
 */
async function openStoreDeliveryOrderModal(opts) {
  const o = opts || {};
  const listing = o.listing;
  const shop = o.shop;
  const profile = o.profile;
  if (!listing || !profile) return { ok: false, cancelled: true };
  if (listing.is_unknown) return { ok: false, message: "Unknown listings can’t be ordered." };
  if (!listingPaysDiamonds(listing)) {
    return { ok: false, message: "Only diamond-priced listings can be ordered." };
  }
  const stockMax = listingOrderMaxQty(listing);
  if (stockMax <= 0) {
    return { ok: false, message: "Out of stock — use Request bulk on the listing." };
  }

  const sellItem = listing.sell_item || listing.item_name || listing.item || "Item";
  const sellAmount = Number(listing.sell_amount ?? listing.sell_qty ?? listing.amount) || 1;
  const sellUnit = String(listing.sell_unit || "").toLowerCase();
  const wantItem = listing.want_item || "diamond";
  const wantAmount = Number(listing.want_amount ?? listing.want_qty ?? listing.price) || 0;
  const wantUnit = String(listing.want_unit || "").toLowerCase();
  const unitPriceDiamonds = rawCount(wantAmount, wantUnit); // per 1× listing, in diamonds when want is diamond
  const perListingRaw = rawCount(sellAmount, sellUnit);
  const storeDrop = !!(shop && shop.delivery_opt_in && canUsePostOffices(_navProfileForLinks));
  let ownerSelfDelivery = false;
  let selfDeliveryHours = 48;
  let orderType = storeDrop ? "STORE_DROP" : "STORE_BUY";
  let orderSlaHours = 48;

  closeUiModal();
  const root = document.createElement("div");
  root.id = "ui-modal-root";
  root.className = "modal-overlay ui-modal-overlay";
  root.innerHTML = `<div class="modal ui-modal" role="dialog" aria-modal="true" aria-labelledby="ui-modal-title" style="max-width:500px">
    <h2 id="ui-modal-title">Order</h2>
    <div class="ui-modal-body" style="margin-bottom:12px">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px">
        ${itemText(wantAmount, wantItem, wantUnit, true)}
        <span class="arrow">&rarr;</span>
        ${itemText(sellAmount, sellItem, sellUnit, true)}
      </div>
      <p class="meta" style="margin:8px 0 0" id="do-order-type">${esc(orderType.replace("_", " "))}</p>
    </div>
    <div id="del-order-step"></div>
    <p class="msg" id="del-order-msg" style="margin-top:10px"></p>
    <div class="ui-modal-actions row" id="del-order-actions"></div>
  </div>`;
  document.body.appendChild(root);
  document.body.classList.add("ui-modal-open");

  const stepEl = root.querySelector("#del-order-step");
  const msgEl = root.querySelector("#del-order-msg");
  const actionsEl = root.querySelector("#del-order-actions");

  const setMsgLocal = (t, kind) => {
    msgEl.textContent = t || "";
    msgEl.className = "msg" + (kind ? " " + kind : "");
  };

  let city = (profile.default_dropoff_city || "").trim();
  let dropPayload = null;
  let pickupPoId = null;
  let quote = null;
  let orderQty = 1;

  const finish = (result) => {
    closeUiModal();
    return result;
  };

  function receiveRaw() {
    return orderQty * perListingRaw;
  }

  function itemCostDiamonds() {
    return orderQty * unitPriceDiamonds;
  }

  function receiveLineHtml() {
    const raw = receiveRaw();
    return `<div class="itemline" style="margin-top:8px">${itemIcon(sellItem, true)}<b>You receive: ${esc(formatRawItems(raw))} ${esc(sellItem)}</b></div>
      <p class="meta" style="margin:4px 0 0">${esc(String(orderQty))} × ${esc(String(sellAmount))}${sellUnit ? " " + esc(sellUnit.toUpperCase()) : ""} = ${esc(String(raw))} items</p>`;
  }

  return await new Promise(resolve => {
    const cancel = () => resolve(finish({ ok: false, cancelled: true }));
    root.addEventListener("click", e => { if (e.target === root) cancel(); });
    root.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); cancel(); }
    });

    async function loadPickups() {
      // Only PO-drop shops need a registered pickup PO. Concierge / self-delivery use the store.
      if (!storeDrop) {
        pickupPoId = null;
        return;
      }
      const r = await callFn("deliveries", { action: "list_po_boxes", kind: "PICKUP" });
      const pubs = (r.ok && r.data.po_boxes) || [];
      if (pubs.length) pickupPoId = pubs[0].id;
    }

    function bindQtyInput() {
      const inp = stepEl.querySelector("#do-qty");
      const out = stepEl.querySelector("#do-receive");
      if (!inp || !out) return;
      const sync = () => {
        let n = Math.max(1, Math.floor(Number(inp.value) || 1));
        if (Number.isFinite(stockMax) && n > stockMax) n = stockMax;
        orderQty = n;
        if (String(inp.value) !== String(n)) inp.value = String(n);
        out.innerHTML = receiveLineHtml();
      };
      inp.addEventListener("input", sync);
      inp.addEventListener("change", sync);
      sync();
    }

    function renderDropoff() {
      setMsgLocal("");
      const cities = (typeof PLACES !== "undefined" && PLACES.cities) ? PLACES.cities : [];
      const maxAttr = Number.isFinite(stockMax) ? ` max="${stockMax}"` : "";
      const stockHint = Number.isFinite(stockMax)
        ? `<p class="meta" style="margin:4px 0 0">${stockMax} pack${stockMax === 1 ? "" : "s"} in stock</p>`
        : `<p class="meta" style="margin:4px 0 0">Stock uncounted on site</p>`;
      stepEl.innerHTML = `
        <label>How many (listing packs)
          <input id="do-qty" type="number" min="1" step="1"${maxAttr} value="${esc(String(Math.min(orderQty, Number.isFinite(stockMax) ? stockMax : orderQty)))}" style="width:100%;max-width:140px">
        </label>
        ${stockHint}
        <div id="do-receive">${receiveLineHtml()}</div>
        <hr style="border:none;border-top:1px solid var(--line);margin:14px 0">
        <label>Drop-off city
          <input id="do-city" type="text" list="do-city-list" value="${esc(city)}" placeholder="Brunsvik" autocomplete="off" style="width:100%">
        </label>
        <datalist id="do-city-list">${cities.map(c => `<option value="${esc(c)}"></option>`).join("")}</datalist>
        <label style="display:block;margin-top:10px">P.O. Box / mailbox
          <select id="do-po" style="width:100%"><option value="">Enter a city…</option></select>
        </label>
        <div id="do-custom" hidden style="margin-top:10px">
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
            <label>X <input id="do-x" type="number"></label>
            <label>Y <input id="do-y" type="number" value="64"></label>
            <label>Z <input id="do-z" type="number"></label>
          </div>
        </div>`;
      actionsEl.innerHTML = `
        <button type="button" class="small" data-ui-cancel>Cancel</button>
        <button type="button" class="primary small" data-ui-next>See quote</button>`;
      actionsEl.querySelector("[data-ui-cancel]").onclick = cancel;
      actionsEl.querySelector("[data-ui-next]").onclick = () => goQuote();
      bindQtyInput();
      const cityInput = stepEl.querySelector("#do-city");
      const refresh = () => refreshPoOptions(cityInput.value.trim());
      cityInput.addEventListener("change", refresh);
      cityInput.addEventListener("blur", refresh);
      stepEl.querySelector("#do-po").addEventListener("change", () => {
        stepEl.querySelector("#do-custom").hidden = stepEl.querySelector("#do-po").value !== "__custom__";
      });
      if (city) refresh();
      if (profile.default_dropoff_x != null && !profile.default_dropoff_po_box_id) {
        stepEl.querySelector("#do-x").value = profile.default_dropoff_x;
        stepEl.querySelector("#do-y").value = profile.default_dropoff_y ?? 64;
        stepEl.querySelector("#do-z").value = profile.default_dropoff_z;
      }
      stepEl.querySelector("#do-qty").focus();
    }

    async function refreshPoOptions(c) {
      city = c;
      const sel = stepEl.querySelector("#do-po");
      const custom = stepEl.querySelector("#do-custom");
      if (!c) {
        sel.innerHTML = `<option value="">Enter a city…</option>`;
        custom.hidden = true;
        return;
      }
      sel.innerHTML = `<option value="">Loading…</option>`;
      const r = await callFn("deliveries", { action: "list_po_boxes", kind: "DROPOFF", city: c });
      if (!r.ok) {
        setMsgLocal(r.message, "err");
        sel.innerHTML = `<option value="__custom__">Custom coords</option>`;
        custom.hidden = false;
        return;
      }
      const boxes = r.data.po_boxes || [];
      if (!boxes.length) {
        sel.innerHTML = `<option value="__custom__">No P.O. — custom coords</option>`;
        custom.hidden = false;
        return;
      }
      custom.hidden = false;
      let optsHtml = `<option value="__custom__" selected>My mailbox coords…</option>`;
      optsHtml += boxes.map(p =>
        `<option value="${p.id}">${esc(p.code)} — ${esc(p.name)} [${p.x},${p.y},${p.z}]</option>`
      ).join("");
      sel.innerHTML = optsHtml;
      sel.value = "__custom__";
    }

    function readDropoff() {
      const c = stepEl.querySelector("#do-city").value.trim();
      const po = stepEl.querySelector("#do-po").value;
      if (!c) return null;
      if (po && po !== "__custom__") return { dropoff_city: c, dropoff_po_box_id: po };
      const x = Number(stepEl.querySelector("#do-x").value);
      const y = Number(stepEl.querySelector("#do-y").value);
      const z = Number(stepEl.querySelector("#do-z").value);
      if (![x, y, z].every(Number.isFinite)) return null;
      return { dropoff_city: c, dropoff_x: x, dropoff_y: y, dropoff_z: z };
    }

    async function goQuote() {
      const qtyInp = stepEl.querySelector("#do-qty");
      orderQty = Math.max(1, Math.floor(Number(qtyInp && qtyInp.value) || 1));
      dropPayload = readDropoff();
      if (!dropPayload) {
        setMsgLocal("Choose a city and P.O. box (or valid x,y,z).", "err");
        return;
      }
      setMsgLocal("Getting quote…");
      actionsEl.querySelectorAll("button").forEach(b => { b.disabled = true; });
      await loadPickups();
      const quoteBody = {
        action: "quote",
        ...dropPayload,
        item_cost: itemCostDiamonds(),
        type: orderType
      };
      if (shop && shop.owner_id) quoteBody.shop_owner_id = shop.owner_id;
      // Always start from store coords so self-delivery quotes work without a PO.
      if (shop && shop.x != null && shop.z != null) {
        quoteBody.pickup_x = shop.x;
        quoteBody.pickup_z = shop.z;
        if (shop.city) quoteBody.pickup_city = shop.city;
      } else if (!(storeDrop && pickupPoId)) {
        setMsgLocal("Shop location missing for quote.", "err");
        actionsEl.querySelectorAll("button").forEach(b => { b.disabled = false; });
        return;
      }
      let qr = await callFn("deliveries", quoteBody);
      if (qr.ok && qr.data.quote && qr.data.quote.self_delivery) {
        ownerSelfDelivery = true;
      } else if (storeDrop) {
        ownerSelfDelivery = false;
        if (!pickupPoId) {
          setMsgLocal("No pickup P.O. boxes registered — ask a head admin.", "err");
          actionsEl.querySelectorAll("button").forEach(b => { b.disabled = false; });
          return;
        }
        delete quoteBody.pickup_x;
        delete quoteBody.pickup_z;
        quoteBody.pickup_po_box_id = pickupPoId;
        qr = await callFn("deliveries", quoteBody);
      }
      actionsEl.querySelectorAll("button").forEach(b => { b.disabled = false; });
      if (!qr.ok) { setMsgLocal(qr.message, "err"); return; }
      quote = qr.data.quote;
      ownerSelfDelivery = !!quote.self_delivery;
      if (ownerSelfDelivery) {
        orderType = "STORE_DROP";
        selfDeliveryHours = Number(qr.data.self_delivery_hours) || 48;
        orderSlaHours = selfDeliveryHours;
        const typeEl = root.querySelector("#do-order-type");
        if (typeEl) typeEl.textContent = "Shop owner delivery";
      }
      setMsgLocal("");
      renderConfirm();
    }

    function renderConfirm() {
      const deliveryAllIn = quote.delivery_fee != null ? quote.delivery_fee : quote.courier_payout;
      const slaBlock = ownerSelfDelivery
        ? `<label style="display:block;margin-top:12px">Time for the shop owner to deliver
            <select id="do-sla" style="width:100%;max-width:280px">
              <option value="${selfDeliveryHours}">${selfDeliveryHours} hours (default)</option>
              <option value="72">72 hours</option>
              <option value="168">7 days</option>
            </select>
          </label>
          <p class="meta" style="margin:6px 0 0">Optional: give them more time than the default ${selfDeliveryHours}h window.</p>`
        : "";
      stepEl.innerHTML = `
        <div style="padding:12px;border-radius:8px;background:color-mix(in srgb, var(--accent) 12%, transparent)">
          <p style="margin:0 0 8px"><strong>Order summary</strong></p>
          ${receiveLineHtml()}
          <p class="meta" style="margin:10px 0 0">Distance: ${esc(String(quote.blocks))} blocks</p>
          <p class="meta" style="margin:4px 0 0;display:flex;align-items:center;gap:6px;flex-wrap:wrap">Item cost: ${diamondPayHtml(quote.item_cost)}</p>
          <p class="meta" style="margin:4px 0 0;display:flex;align-items:center;gap:6px;flex-wrap:wrap">Delivery: ${diamondPayHtml(deliveryAllIn)} <span class="meta">(incl. PFA · max 25◆)</span></p>
          <p class="meta" style="margin:4px 0 0;display:flex;align-items:center;gap:6px;flex-wrap:wrap">PFA delivery cut: ${diamondPayHtml(quote.pfa_fee || 0)}</p>
          <p class="meta" style="margin:4px 0 0;display:flex;align-items:center;gap:6px;flex-wrap:wrap">PFA order cut: ${diamondPayHtml(quote.pfa_order_cut || 0)} <span class="meta">(5% of goods, paid by the buyer)</span></p>
          <p style="margin:10px 0 0;font-size:1.15rem;display:flex;align-items:center;gap:6px;flex-wrap:wrap"><strong>Total:</strong> ${diamondPayHtml(quote.total_charged, { strong: true })}</p>
          <p class="meta" style="margin:8px 0 0">Drop-off: ${esc(dropPayload.dropoff_city)}${dropPayload.dropoff_po_box_id ? "" : ` @ ${dropPayload.dropoff_x},${dropPayload.dropoff_y},${dropPayload.dropoff_z}`}</p>
          ${slaBlock}
        </div>`;
      actionsEl.innerHTML = `
        <button type="button" class="small" data-ui-back>Back</button>
        <button type="button" class="primary small" data-ui-accept>Order</button>`;
      actionsEl.querySelector("[data-ui-back]").onclick = () => renderDropoff();
      actionsEl.querySelector("[data-ui-accept]").onclick = () => placeOrder();
      const slaSel = stepEl.querySelector("#do-sla");
      if (slaSel) {
        slaSel.value = String(orderSlaHours);
        slaSel.onchange = () => { orderSlaHours = Number(slaSel.value) || selfDeliveryHours; };
      }
      actionsEl.querySelector("[data-ui-accept]").focus();
    }

    async function placeOrder() {
      setMsgLocal("Placing order…");
      actionsEl.querySelectorAll("button").forEach(b => { b.disabled = true; });
      const slaSel = stepEl.querySelector("#do-sla");
      if (slaSel) orderSlaHours = Number(slaSel.value) || selfDeliveryHours;
      const payload = {
        action: "create_store_order",
        listing_id: listing.id,
        quantity: orderQty,
        item_cost: itemCostDiamonds(),
        ...dropPayload
      };
      if (ownerSelfDelivery) payload.sla_hours = orderSlaHours;
      // PO id only for seller drop-off shops (not concierge store pickup / self-delivery).
      if (storeDrop && !ownerSelfDelivery && pickupPoId) payload.pickup_po_box_id = pickupPoId;
      const r = await callFn("deliveries", payload);
      if (!r.ok) {
        if (isWalletShortfall(r.message)) {
          setMsgLocal("");
          await walletShortfallModal(r.message);
        } else {
          setMsgLocal(r.message, "err");
        }
        actionsEl.querySelectorAll("button").forEach(b => { b.disabled = false; });
        return;
      }
      resolve(finish({ ok: true, delivery: r.data.delivery, quote: r.data.quote }));
    }

    renderDropoff();
  });
}

/** Report dialog with reason chips + details. Returns {text, kind} or null if cancelled. */
async function sendReport(type, id, reasons) {
  const session = await getSession();
  if (!session) { location.href = loginHref(); return null; }
  closeUiModal();
  const list = (reasons && reasons.length) ? reasons
    : type === "user" ? PLAYER_REPORT_REASONS
    : REPORT_REASONS;
  const title = type === "unknown" ? "Report this scan" : type === "user" ? "Report this user" : ("Report " + type);
  const picked = await new Promise(resolve => {
    const root = document.createElement("div");
    root.id = "ui-modal-root";
    root.className = "modal-overlay ui-modal-overlay";
    root.innerHTML = `<div class="modal ui-modal ui-modal-report" role="dialog" aria-modal="true" aria-labelledby="ui-modal-title">
      <h2 id="ui-modal-title">${esc(title)}</h2>
      <p class="meta" style="margin:0 0 8px">Pick a reason. A mod or admin will look at it.</p>
      <div class="report-reason-chips" id="report-chips">
        ${list.map((r, i) => `<button type="button" class="small report-chip${i === 0 ? " on" : ""}" data-reason="${r.id}">${esc(r.label)}</button>`).join("")}
      </div>
      <label class="meta" for="report-details">Details (optional, required for Other)</label>
      <textarea id="report-details" maxlength="500" rows="3" placeholder="Anything mods should know…"></textarea>
      <div class="ui-modal-actions row">
        <button type="button" class="small" data-ui-cancel>Cancel</button>
        <button type="button" class="primary small" data-ui-ok>Send report</button>
      </div>
      <p class="msg" id="report-modal-msg"></p>
    </div>`;
    document.body.appendChild(root);
    document.body.classList.add("ui-modal-open");
    let category = list[0].id;
    const chips = root.querySelector("#report-chips");
    const details = root.querySelector("#report-details");
    const errEl = root.querySelector("#report-modal-msg");
    chips.addEventListener("click", e => {
      const b = e.target.closest("[data-reason]");
      if (!b) return;
      category = b.dataset.reason;
      chips.querySelectorAll(".report-chip").forEach(x => x.classList.toggle("on", x === b));
    });
    const done = v => { closeUiModal(); resolve(v); };
    root.querySelector("[data-ui-cancel]").onclick = () => done(null);
    root.addEventListener("click", e => { if (e.target === root) done(null); });
    root.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); done(null); }
    });
    root.querySelector("[data-ui-ok]").onclick = () => {
      const d = details.value.trim();
      if (category === "other" && !d) {
        setMsg(errEl, "Add a short detail for Other.", "err");
        return;
      }
      done({ category, details: d });
    };
    details.focus();
  });
  if (!picked) return null;
  const reason = formatReportReason(picked.category, picked.details);
  const row = {
    reporter_id: session.user.id,
    target_type: type,
    target_id: String(id),
    reason,
    reason_category: picked.category
  };
  const { error } = await sb.from("reports").insert(row);
  return error ? { text: error.message, kind: "err" } : { text: "Report sent. Thanks!", kind: "ok" };
}

// ---- listings: owner order + groups
function listingIsOut(l) {
  return !!(l && (l.in_stock === false || l.stock === 0));
}
function sortListingsOwnerOrder(list, shop) {
  const named = shop ? orderedNamedGroups(list, shop) : null;
  const rank = new Map();
  if (named) named.forEach((k, i) => rank.set(k, i));
  return (list || []).slice().sort((a, b) => {
    const ga = String(a.group_name || "").trim();
    const gb = String(b.group_name || "").trim();
    if (ga !== gb) {
      if (!ga) return 1;   // ungrouped last (public + listing sort)
      if (!gb) return -1;
      if (named) {
        const ia = rank.has(ga) ? rank.get(ga) : 1e9;
        const ib = rank.has(gb) ? rank.get(gb) : 1e9;
        if (ia !== ib) return ia - ib;
      }
      return ga.localeCompare(gb);
    }
    const sa = a.sort_order != null ? a.sort_order : a.id;
    const sb = b.sort_order != null ? b.sort_order : b.id;
    if (sa !== sb) return sa - sb;
    return (a.id || 0) - (b.id || 0);
  });
}
function nextListingSortOrder(listings) {
  const n = (listings || []).reduce((m, l) => Math.max(m, l.sort_order != null ? l.sort_order : 0), 0);
  return n + 1;
}

// ---- market helpers (client-side recompute for nation filter; matches market_now maths)
function marketQuantile(sorted, q) {
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}
/** Read every unknown listing page. Supabase caps one response at 1000 rows. */
async function fetchUnknownListingPages(select, tweak) {
  const page = 1000;
  const make = (from, to, opts) => {
    let q = sb.from("unknown_listings").select(select, opts).order("updated_at", { ascending: false }).range(from, to);
    if (typeof tweak === "function") q = tweak(q);
    return q;
  };
  const countRes = await make(0, 0, { count: "exact", head: true });
  if (countRes.error) return { data: [], error: countRes.error };
  const total = Number(countRes.count) || 0;
  if (!total) return { data: [], error: null };
  const reqs = [];
  for (let from = 0; from < total && from < 20000; from += page) {
    reqs.push(make(from, from + page - 1));
  }
  const pages = await Promise.all(reqs);
  const out = [];
  for (const res of pages) {
    if (res.error) return { data: out, error: res.error };
    out.push(...(res.data || []));
  }
  return { data: out, error: null };
}

/** Map unknown_listings row for computeMarketNow (synthetic shop_id). */
function mapUnknownListingForMarket(u) {
  if (!u) return null;
  return {
    shop_id: "unk:" + u.id,
    want_item: u.want_item,
    want_amount: u.want_amount,
    want_unit: u.want_unit,
    sell_item: u.sell_item,
    sell_amount: u.sell_amount,
    sell_unit: u.sell_unit,
    in_stock: u.in_stock !== false,
    timed_out: false,
    enchants: u.enchants,
    notes: u.notes,
    group_name: u.group_name,
    bundle_contents: u.bundle_contents,
    x: u.x,
    y: u.y,
    z: u.z,
    updated_at: u.updated_at,
    id: u.id
  };
}

const MARKET_FILTERS_KEY = "civmc_market_filters";
function loadMarketFilterPrefs() {
  try {
    const o = JSON.parse(localStorage.getItem(MARKET_FILTERS_KEY) || "null");
    if (!o || typeof o !== "object") return { excludeUnknown: false };
    if (typeof o.excludeUnknown === "boolean") return { excludeUnknown: o.excludeUnknown };
    // Older saves used includeUnknown, and the old default was off.
    return { excludeUnknown: false };
  } catch (e) {
    return { excludeUnknown: false };
  }
}
function saveMarketFilterPrefs(p) {
  try {
    const excludeUnknown = !!(p && p.excludeUnknown);
    localStorage.setItem(MARKET_FILTERS_KEY, JSON.stringify({
      excludeUnknown,
      includeUnknown: !excludeUnknown
    }));
  } catch (e) {}
}


const MARKET_CIVMC_ITEMS = new Set(["advanced cauldron repair kit", "advanced frame", "advanced mechanical component", "advanced ore smelter repair kit", "aluminium ingot", "animal husbandry repair kit", "apollo's bow", "argon gas canister", "arid trim fragment", "armour repair kit", "barren trim fragment", "basic cauldron repair kit", "basic frame", "bastion", "bastion factory repair kit", "bauxite", "bauxite (compacted)", "bio factory repair kit", "bio-component", "book copy", "broken advanced oxygen tank", "broken basic oxygen tank", "casing", "city bastion", "cold biome bundle", "compact repair kit", "concrete mixer repair kit", "copper workshop repair kit", "crate", "crude oil", "crude oil factory repair kit", "cryolite", "egg of creation", "electricity capacitor", "electricity connector", "electricity pylon", "electrode", "elite ore smelter repair kit", "empty advanced oxygen tank", "empty basic oxygen tank", "energizer", "essence", "filled advanced oxygen tank", "filled basic oxygen tank", "forest trim fragment", "gearbox", "gem factory repair kit", "generator chassis", "grill factory repair kit", "heliodor gem", "hot biome bundle", "hoverpack", "hoverpack transmitter", "humid biome bundle", "imcando pickaxe", "infused fuel", "iron forge repair kit", "lithium", "lithium ingot", "lithium pickaxe", "meteoric iron axe", "meteoric iron axe silk", "meteoric iron boots", "meteoric iron chestplate", "meteoric iron helmet", "meteoric iron ingot", "meteoric iron leggings", "meteoric iron nugget", "meteoric iron pickaxe", "meteoric iron pickaxe silk", "meteoric iron sword", "meteoric iron sword knockback", "mining bundle", "mob bundle", "mob repellator", "nether bundle", "ore smelter repair kit", "oxygen bastion", "oxygen filters", "oxygen rebreather", "oxygen suit", "pamphlet", "plains trim fragment", "printer factory repair kit", "printing plate", "purified aluminium", "radar", "rail cleaner", "rail factory repair kit", "redstone factory repair kit", "refractor", "relic trim fragment", "research note", "research station repair kit", "rocket fuel", "rough heliodor gem", "salt", "salt (compacted)", "secure note", "small oxygen bladder", "space bundle", "space chemistry factory repair kit", "space factory repair kit", "space kelp (compacted)", "temperate biome bundle", "tricky trim fragment", "wayfinder armor trim", "wind essence"]);
const MARKET_STANDARD_ALIASES = ["block of coal", "block of copper", "block of emerald", "block of gold", "block of iron", "block of raw iron", "book and quill", "ender chest", "leather cap", "leather pants", "leather tunic", "raw salmon", "redstone comparator", "redstone dust", "vines"];
let marketStandardCache = null;
function marketStandardItems() {
  if (marketStandardCache) return marketStandardCache;
  if (typeof ITEMS === "undefined" || !Array.isArray(ITEMS)) return null;
  marketStandardCache = new Set(ITEMS.filter(i => !MARKET_CIVMC_ITEMS.has(i)).concat(MARKET_STANDARD_ALIASES));
  return marketStandardCache;
}

function marketItemVariant(item, other, notes, group, bundle) {
  if (item == null) return item;
  const base = String(item).trim().toLowerCase();
  const o = String(other || "").trim().toLowerCase();
  const g = String(group || "").trim().toLowerCase();
  const hasBundle = Array.isArray(bundle) && bundle.length > 0;
  const raw = String(notes || "");
  if (!raw.trim() && !g && !hasBundle && base !== "written book") return item;
  let n = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (base === "chest" && n === "crate") return "crate";
  if ((base === "eye of ender" || base === "ender eye") && (n === "essence" || n === "player essence")) return "essence";
  const standard = marketStandardItems();
  const isStandard = x => standard ? standard.has(x) : (!MARKET_CIVMC_ITEMS.has(x) && !/[\"“”]/.test(x));
  if (!isStandard(base)) return item;
  const custom = item + " (custom)";
  if (base === "written book" || hasBundle) return custom;

  n = raw.toLowerCase().split(/[;\n\r]+/).map(p => p.trim().replace(/\s+/g, " ")).filter(p =>
    p && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(p)
    && p !== "activity reward used to fuel pearls"
    && !/^group:/.test(p)
    && !/^(condition:\s*)?(un)?damaged\.?$/.test(p)
    && !/^repair level [0-9]+( or less)?\.?$/.test(p)
  ).join("; ");

  const otherStandard = o === "diamond" || isStandard(o);
  if ((base === "map" || base === "filled map") && n && !/^(empty|plain|normal|blank|vanilla)( map)?\.?$/.test(n)) return custom;
  if (otherStandard || !o) {
    if (/\bcopy protected by\b/.test(n)) return custom;
    if (n.includes("this world is unforgiving") && n.includes("be sure to get a good night")) return custom;
    if (/§[tuvwypq]/.test(n)) return custom;
  }
  if (n.includes("gift from the admins")) {
    if (base === "cookie" || o === "diamond" || !o) return custom;
    if (otherStandard && o !== "cookie") return custom;
  }
  const nn = n.replace(/\b(not|no|non)[ -]+(a )?(custom|renamed|token|tokens)\b/g, "");
  if (/\b(custom|renamed|nickname|nicknamed|token|tokens|voucher|vouchers|coupon|coupons|ticket|tickets|wordbank|map art|limited edition|redeem|redeemable|scavenger)\b/.test(nn)) {
    if (!(o !== "diamond" && /(token|ticket|voucher|coupon)/.test(o) && !/\b(custom|renamed)\b/.test(nn)) && (otherStandard || !o || /\b(custom|renamed|nickname|nicknamed)\b/.test(nn))) {
      return custom;
    }
  }
  const named = n.match(/^(.+?)\.\s*(?:condition:\s*)?(?:un)?damaged\b/);
  if (named && !["", "condition", "new", "brand new", "used", "fully repaired", "repaired"].includes(named[1].trim())) return custom;
  if (/^(custom name|item name|name|title|book title)\s*[:=]\s*\S/.test(n)) return custom;
  if (["book", "book and quill", "writable book"].includes(base) && /\b(author|written by|signed by|original|copy of)\b/.test(n)) return custom;
  if (base.endsWith("shulker box") && /\b(filled|contains|contents|packed|loaded)\b/.test(n) && !/\bempty\b/.test(n)) return custom;
  if (/\b(custom|tokens?|vouchers?|tickets?|map art)\b/.test(g)) return custom;
  return item;
}

function marketListingItem(l, side) {
  if (!l) return "";
  return side === "sell"
    ? marketItemVariant(l.sell_item, l.want_item, l.notes, l.group_name, l.bundle_contents)
    : marketItemVariant(l.want_item, l.sell_item, l.notes, l.group_name, l.bundle_contents);
}
function marketListingMatches(l, item) {
  return !!l && (marketListingItem(l, "sell") === item || marketListingItem(l, "buy") === item);
}
function marketBaseItem(item) {
  return String(item || "").replace(/ \(custom\)$/, "");
}

function marketPriceClusters(values) {
  const v = (values || []).slice().sort((a, b) => a - b);
  const out = [];
  v.forEach(x => {
    if (!out.length || x / out[out.length - 1][out[out.length - 1].length - 1] >= 4) out.push([x]);
    else out[out.length - 1].push(x);
  });
  return out;
}
function marketClusterCenter(values) {
  const cs = marketPriceClusters(values);
  if (!cs.length) return null;
  let best = cs[0];
  cs.forEach(c => { if (c.length > best.length) best = c; });
  return marketQuantile(best, 0.5);
}
function marketItemFamily(item) {
  const s = String(item || "");
  if (["egg", "brown egg", "blue egg"].includes(s)) return "* egg";
  if (["big dripleaf", "small dripleaf"].includes(s)) return "* dripleaf";
  let m = s.match(/^(light blue|light gray|white|orange|magenta|yellow|lime|pink|gray|cyan|purple|blue|brown|green|red|black) (wool|concrete|concrete powder|terracotta|carpet|stained glass|stained glass pane|candle|bed|banner|dye|glazed terracotta|shulker box)$/);
  if (m) return "* " + m[2];
  m = s.match(/^(pale oak|dark oak|oak|spruce|birch|jungle|acacia|mangrove|cherry|bamboo) (log|wood|planks|leaves|sapling|slab|stairs|fence|door|button|pressure plate)$/);
  return m ? "* " + m[2] : null;
}

const MARKET_CRAFT_REFERENCES = {"paper": [["sugar cane", 1.0]], "sugar": [["sugar cane", 1.0]], "book": [["sugar cane", 3.0]], "stick": [["oak log", 0.125], ["spruce log", 0.125], ["birch log", 0.125], ["jungle log", 0.125], ["acacia log", 0.125], ["dark oak log", 0.125]]};

function marketFilterRates(side, values, sources) {
  const v = (values || []).filter(x => x > 0 && isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return [];
  sources = sources || {};
  const other = sources.other || [], barter = sources.barter || [];
  const family = sources.family || [], craft = sources.craft || [];
  if (v.length === 1) {
    const direct = [other, barter, craft].filter(a => a.length);
    const count = direct.reduce((sum, a) => sum + a.length, 0);
    if (count >= 2 && direct.every(a => v[0] / marketClusterCenter(a) >= 32)) return [];
    return v;
  }
  const cs = marketPriceClusters(v);
  if (cs.length === 1) return marketKeptRates(v);
  if (v[v.length - 1] / v[0] < 8) {
    const existing = marketKeptRates(v);
    if (existing.length >= v.length / 2) return existing;
  }
  const scores = cs.map(c => c.length);
  const refs = [
    [other, other.length >= 2 ? 2 : 1, true],
    [barter, barter.length >= 2 ? 1.5 : .75, false],
    [family, .75, false],
    [craft, 2, false]
  ];
  refs.forEach(([arr, weight, opposite]) => {
    if (!arr.length) return;
    cs.forEach((c, k) => {
      let hits = 0;
      const cm = marketQuantile(c, .5);
      arr.forEach(ref => {
        let nearest = 0, bestD = Infinity;
        cs.forEach((cc, j) => {
          const lo = cc[0], hi = cc[cc.length - 1];
          const d = lo <= ref && ref <= hi ? 0 : Math.min(Math.abs(Math.log(ref / lo)), Math.abs(Math.log(ref / hi)));
          if (d < bestD) { bestD = d; nearest = j; }
        });
        if (nearest !== k || bestD > Math.log(4)) return;
        if (opposite && side === "buy" && cm > ref * 3) return;
        if (opposite && side === "sell" && cm < ref / 4) return;
        hits++;
      });
      scores[k] += weight * hits / arr.length;
    });
  });
  let best = 0, largest = 0;
  for (let k = 1; k < cs.length; k++) {
    if (scores[k] > scores[best] + 1e-9 ||
        (Math.abs(scores[k] - scores[best]) <= 1e-9 && cs[k].length > cs[best].length)) best = k;
    if (cs[k].length > cs[largest].length) largest = k;
  }
  if (cs[largest].length > v.length / 2 && cs[largest].length >= 3 && best !== largest) {
    if (cs[largest].length >= 2 * cs[best].length || scores[best] < scores[largest] + 1) best = largest;
  }
  const chosen = cs[best];
  if (chosen.length >= 3 && chosen[chosen.length - 1] / chosen[0] > 4) return marketKeptRates(chosen);
  return chosen;
}

function marketReferenceData(groups, rows) {
  const combined = new Map();
  Object.values(groups).forEach(g => {
    if (!combined.has(g.item)) combined.set(g.item, []);
    combined.get(g.item).push(...g.v);
  });
  const prices = new Map();
  ["iron ingot", "emerald", "essence", "gold ingot"].forEach(item => {
    if (combined.has(item)) prices.set(item, marketClusterCenter(combined.get(item)));
  });
  prices.set("diamond block", 9);

  const barter = new Map(), seen = new Set();
  (rows || []).forEach(entry => {
    const l = entry.l;
    if (!l || CURRENCY[l.sell_item] != null || CURRENCY[l.want_item] != null || l.sell_item === l.want_item) return;
    const sq = rawCount(l.sell_amount, l.sell_unit), wq = rawCount(l.want_amount, l.want_unit);
    if (!(sq > 0) || !(wq > 0)) return;
    for (const side of ["sell", "buy"]) {
      const other = side === "sell" ? l.want_item : l.sell_item;
      if (!prices.has(other)) continue;
      const rate = (side === "sell" ? wq / sq : sq / wq) * prices.get(other);
      if (!(rate > 0) || !isFinite(rate)) continue;
      const item = marketListingItem(l, side);
      const key = JSON.stringify([entry.sid, item, other, rate]);
      if (seen.has(key)) continue;
      seen.add(key);
      if (!barter.has(item)) barter.set(item, []);
      barter.get(item).push(rate);
    }
  });

  const families = new Map();
  combined.forEach((vals, item) => {
    const f = marketItemFamily(item);
    if (!f) return;
    const cs = marketPriceClusters(vals);
    const max = Math.max(...cs.map(c => c.length));
    if (cs.length > 1 && !(max >= 2 && cs.filter(c => c.length === max).length === 1)) return;
    if (!families.has(f)) families.set(f, []);
    families.get(f).push({ item, price: marketClusterCenter(vals) });
  });

  return (item, side) => {
    const opposite = Object.values(groups).find(g => g.item === item && g.side !== side);
    const f = marketItemFamily(item);
    const craft = [];
    (MARKET_CRAFT_REFERENCES[item] || []).forEach(([src, factor]) => {
      const vals = combined.get(src);
      if (vals && vals.length >= 2) craft.push(marketClusterCenter(vals) * factor);
    });
    return {
      other: opposite ? opposite.v : [],
      barter: barter.get(item) || [],
      family: f ? (families.get(f) || []).filter(x => x.item !== item).map(x => x.price) : [],
      craft
    };
  };
}

let marketLocalUnknownEnabled = false;
let marketLocalAccessPromise = null;
let marketPlacesPromise = null;
let marketPlaceIndexes = null;

function marketLocalAccess() {
  if (!marketLocalAccessPromise) {
    marketLocalAccessPromise = (async () => {
      try {
        const { data, error } = await sb.rpc("feature_access", { p_feature: "market_local_unknown" });
        marketLocalUnknownEnabled = !error && !!data?.allowed;
      } catch (_) {
        marketLocalUnknownEnabled = false;
      }
      return marketLocalUnknownEnabled;
    })();
  }
  return marketLocalAccessPromise;
}

async function prepareMarketLocalUnknown() {
  if (!await marketLocalAccess()) return false;
  if (typeof MARKET_PLACES !== "undefined") return true;
  if (!marketPlacesPromise) {
    marketPlacesPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = siteBase() + "/market-places.js?v=1";
      script.onload = () => resolve(true);
      script.onerror = () => {
        script.remove();
        marketPlacesPromise = null;
        reject(new Error("Couldn't load city and nation borders."));
      };
      document.head.appendChild(script);
    });
  }
  return marketPlacesPromise;
}

function marketPlaceKey(name) {
  return canonicalPlace(name).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

function findMarketPlace(kind, name) {
  if (typeof MARKET_PLACES === "undefined" || !name) return null;
  if (!marketPlaceIndexes) {
    marketPlaceIndexes = { cities: new Map(), nations: new Map() };
    for (const k of ["cities", "nations"]) {
      for (const [n, v] of Object.entries(MARKET_PLACES[k])) {
        const key = marketPlaceKey(n);
        if (!marketPlaceIndexes[k].has(key)) marketPlaceIndexes[k].set(key, v);
      }
    }
  }
  if (Object.prototype.hasOwnProperty.call(MARKET_PLACES[kind], name)) return MARKET_PLACES[kind][name];
  return marketPlaceIndexes[kind].get(marketPlaceKey(name)) || null;
}

function marketCoordinate(v) {
  if (v == null || typeof v === "boolean" || (typeof v === "string" && !v.trim())) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function marketBorderContains(borders, x, z) {
  for (const p of borders) {
    if (x < p[0] || x > p[2] || z < p[1] || z > p[3]) continue;
    let inside = false;
    for (const r of p[4]) {
      for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
        const ax = r[j], az = r[j + 1], bx = r[i], bz = r[i + 1];
        if ((bz > z) !== (az > z) && x < (ax - bx) * (z - bz) / (az - bz) + bx) inside = !inside;
        if (x >= Math.min(ax, bx) && x <= Math.max(ax, bx) && z >= Math.min(az, bz) && z <= Math.max(az, bz)
            && Math.abs((x - ax) * (bz - az) - (z - az) * (bx - ax)) < 1e-7) return true;
      }
    }
    if (inside) return true;
  }
  return false;
}

function marketPlaceArea(place, shops) {
  const city = String(place?.city || "").trim();
  const nation = String(place?.nation || "").trim();
  if (!city && !nation) return null;
  const kind = city ? "cities" : "nations";
  const name = city || nation;
  const entry = findMarketPlace(kind, name);
  const radius = city ? 500 : 1250;
  let centers = [];
  let borders = null;
  if (entry && entry.border != null) borders = MARKET_PLACES.borders[entry.border];
  else if (entry && entry.center) centers = [entry.center];
  else {
    const points = (shops || []).filter(s => s && placeFilterMatch(s, city, nation))
      .map(s => [marketCoordinate(s.x), marketCoordinate(s.z)])
      .filter(p => p[0] != null && p[1] != null);
    if (points.length) {
      centers = [[
        marketQuantile(points.map(p => p[0]).sort((a, b) => a - b), .5),
        marketQuantile(points.map(p => p[1]).sort((a, b) => a - b), .5)
      ]];
    }
  }

  let consistent = true;
  if (city && nation && entry) {
    const owners = entry.nations || [];
    const shopMatch = (shops || []).some(s => s && placeFilterMatch(s, city, nation));
    if (owners.length && !owners.some(n => marketPlaceKey(n) === marketPlaceKey(nation)) && !shopMatch) {
      const n = findMarketPlace("nations", nation);
      consistent = !!(n && n.border != null && entry.center
        && marketBorderContains(MARKET_PLACES.borders[n.border], entry.center[0], entry.center[1]));
    }
  }
  return { name, borders, centers, radius, consistent };
}

function marketUnknownPlaceMatcher(place, shops) {
  const city = String(place?.city || "").trim();
  const nation = String(place?.nation || "").trim();
  if (!city && !nation) return () => true;
  if (!marketLocalUnknownEnabled || typeof MARKET_PLACES === "undefined") return () => false;
  const area = marketPlaceArea({ city, nation }, shops);
  if (!area.consistent) return () => false;
  const cache = new Map();
  return l => {
    if (!l) return false;
    const x = marketCoordinate(l.x), z = marketCoordinate(l.z);
    if (x == null || z == null) return false;
    const key = x + "," + z;
    if (cache.has(key)) return cache.get(key);
    const match = area.borders
      ? marketBorderContains(area.borders, x, z)
      : area.centers.some(c => (x - c[0]) ** 2 + (z - c[1]) ** 2 <= area.radius ** 2);
    cache.set(key, match);
    return match;
  };
}

/** Client-side market_now(). Default skips enchanted listings; pass { unenchantedOnly: false } when the caller already filtered by enchant mode. */
function computeMarketNow(listings, shops, profiles, placeFilter, opts) {
  const unenchantedOnly = !(opts && opts.unenchantedOnly === false);
  const unknownRows = (opts && opts.unknownListings) || [];
  let city = "";
  let nation = "";
  if (placeFilter && typeof placeFilter === "object") {
    city = placeFilter.city || "";
    nation = placeFilter.nation || "";
  } else if (typeof placeFilter === "string") {
    nation = placeFilter;
  }
  const shopOk = {};
  (shops || []).forEach(s => {
    const p = (profiles || []).find(x => String(x.id) === String(s.owner_id));
    if (!s || !shopListedPublicly(s, p)) return;
    if (!placeFilterMatch(s, city, nation)) return;
    shopOk[String(s.id)] = true;
  });
  const per = {};
  const push = (item, side, shop, rate) => {
    const k = item + "|" + side + "|" + shop;
    (per[k] = per[k] || { item, side, rates: [] }).rates.push(rate);
  };
  for (const l of listings || []) {
    if (!(l.in_stock && !l.timed_out && shopOk[String(l.shop_id)])) continue;
    // Match market_now(): skip bundle sell/want (incl. colored "red bundle")
    if (isBundleItem(l.sell_item) || isBundleItem(l.want_item)) continue;
    // Match market_now(): unenchanted only (null / blank enchants), unless caller opted out
    if (unenchantedOnly && String(l.enchants || "").trim()) continue;
    const sellRate = marketTradeRate(l, "sell");
    const buyRate = marketTradeRate(l, "buy");
    if (sellRate != null) push(marketListingItem(l, "sell"), "sell", l.shop_id, sellRate);
    if (buyRate != null) push(marketListingItem(l, "buy"), "buy", l.shop_id, buyRate);
  }
  const unknownInPlace = marketUnknownPlaceMatcher({ city, nation }, shops);
  if (unknownRows.length) {
    for (const l of latestUnknownMarketVotes(unknownRows.filter(unknownInPlace), unenchantedOnly)) {
      const sid = unknownChestShopId(l);
      const sellRate = marketTradeRate(l, "sell");
      const buyRate = marketTradeRate(l, "buy");
      if (sellRate != null) push(marketListingItem(l, "sell"), "sell", sid, sellRate);
      if (buyRate != null) push(marketListingItem(l, "buy"), "buy", sid, buyRate);
    }
  }
  const groups = {};
  Object.values(per).forEach(g => {
    const r = g.rates.slice().sort((a, b) => a - b);
    const key = g.item + "|" + g.side;
    (groups[key] = groups[key] || { item: g.item, side: g.side, v: [] }).v.push(marketQuantile(r, 0.5));
  });
  const refListings = opts && opts.referenceListings ? opts.referenceListings : (listings || []);
  const refUnknown = opts && opts.referenceUnknown ? opts.referenceUnknown : unknownRows;
  let referenceGroups = groups;
  if (opts && (opts.referenceListings || opts.referenceUnknown)) {
    referenceGroups = {};
    const refPer = new Map();
    const addReference = (l, sid) => {
      if (!l || !l.in_stock || l.timed_out || isBundleItem(l.sell_item) || isBundleItem(l.want_item)) return;
      if (String(l.enchants || "").trim()) return;
      for (const side of ["sell", "buy"]) {
        const rate = marketTradeRate(l, side);
        if (rate == null) continue;
        const item = marketListingItem(l, side);
        const key = JSON.stringify([item, side, sid]);
        if (!refPer.has(key)) refPer.set(key, { item, side, rates: [] });
        refPer.get(key).rates.push(rate);
      }
    };
    refListings.forEach(l => { if (l && shopOk[String(l.shop_id)]) addReference(l, l.shop_id); });
    latestUnknownMarketVotes((refUnknown || []).filter(unknownInPlace), true).forEach(l => addReference(l, unknownChestShopId(l)));
    refPer.forEach(g => {
      const key = g.item + "|" + g.side;
      (referenceGroups[key] = referenceGroups[key] || { item: g.item, side: g.side, v: [] }).v.push(marketQuantile(g.rates.slice().sort((a, b) => a - b), .5));
    });
  }
  const referenceRows = [];
  const eligibleReference = l => l && l.in_stock && !l.timed_out
    && !isBundleItem(l.sell_item) && !isBundleItem(l.want_item) && !String(l.enchants || "").trim();
  refListings.forEach(l => {
    if (eligibleReference(l) && shopOk[String(l.shop_id)]) referenceRows.push({ l, sid: "s:" + l.shop_id });
  });
  (refUnknown || []).forEach(l => {
    if (eligibleReference(l) && unknownInPlace(l)) referenceRows.push({ l, sid: "u:" + unknownChestShopId(l) });
  });
  const references = marketReferenceData(referenceGroups, referenceRows);
  return Object.values(groups).map(g => {
    const v = g.v.slice().sort((a, b) => a - b);
    const kept = marketFilterRates(g.side, v, references(g.item, g.side));
    if (!kept.length) return null;
    return {
      item: g.item, side: g.side,
      median: marketQuantile(kept, 0.5), low: kept[0], high: kept[kept.length - 1],
      n: kept.length, outliers: v.length - kept.length
    };
  }).filter(Boolean);
}

function marketTradeRate(l, side) {
  if (!l) return null;
  const itemAmt = side === "sell" ? rawCount(l.sell_amount, l.sell_unit) : rawCount(l.want_amount, l.want_unit);
  const payAmt = side === "sell" ? rawCount(l.want_amount, l.want_unit) : rawCount(l.sell_amount, l.sell_unit);
  if (!(itemAmt > 0) || !(payAmt > 0)) return null;
  if (side === "sell") {
    if (CURRENCY[l.want_item] == null || CURRENCY[l.sell_item] != null) return null;
    const rate = payAmt * CURRENCY[l.want_item] / itemAmt;
    return rate > 0 && isFinite(rate) ? rate : null;
  }
  if (CURRENCY[l.sell_item] == null || CURRENCY[l.want_item] != null) return null;
  const rate = payAmt * CURRENCY[l.sell_item] / itemAmt;
  return rate > 0 && isFinite(rate) ? rate : null;
}

function unknownChestShopId(l) {
  if (l && l.x != null && l.y != null && l.z != null) return "chest:" + l.x + ":" + l.y + ":" + l.z;
  return (l && (l.shop_id || ("unk:" + l.id))) || "unk";
}

function unknownVoteNewer(a, b) {
  const ta = Date.parse(a && a.updated_at) || 0;
  const tb = Date.parse(b && b.updated_at) || 0;
  if (ta !== tb) return ta > tb;
  return Number(a && a.id || 0) > Number(b && b.id || 0);
}

/** One unknown chest counts once per item and side, using the newest live row. */
function latestUnknownMarketVotes(rows, unenchantedOnly) {
  const best = new Map();
  for (const l of rows || []) {
    if (!l || l.in_stock === false) continue;
    if (isBundleItem(l.sell_item) || isBundleItem(l.want_item)) continue;
    if (unenchantedOnly && String(l.enchants || "").trim()) continue;
    const side = marketTradeRate(l, "sell") != null ? "sell" : (marketTradeRate(l, "buy") != null ? "buy" : "");
    if (!side) continue;
    const item = marketListingItem(l, side);
    const key = unknownChestShopId(l) + "|" + item + "|" + side;
    const prev = best.get(key);
    if (!prev || unknownVoteNewer(l, prev)) best.set(key, l);
  }
  return [...best.values()];
}

function marketKeptRates(sorted) {
  const v = (sorted || []).slice().sort((a, b) => a - b);
  if (!v.length) return v;
  const q1 = marketQuantile(v, 0.25), med = marketQuantile(v, 0.5), q3 = marketQuantile(v, 0.75);
  const spread = Math.max(1.5 * (q3 - q1), 0.3 * med);
  const kept = v.filter(x => x >= q1 - spread && x <= q3 + spread);
  if (kept.length < 3) return kept;
  const bandMed = marketQuantile(kept.slice().sort((a, b) => a - b), 0.5);
  if (!(bandMed > 0)) return kept;
  const banded = kept.filter(x => x <= 4 * bandMed && x >= bandMed / 4);
  return banded.length ? banded : kept;
}
async function fetchMarketHistoryRows(select, build) {
  const page = 1000;
  const out = [];
  for (let from = 0; from < 20000; from += page) {
    let q = sb.from("market_history").select(select).range(from, from + page - 1);
    if (typeof build === "function") q = build(q);
    const { data, error } = await q;
    if (error) return { data: out, error };
    out.push(...(data || []));
    if (!data || data.length < page) break;
  }
  return { data: out, error: null };
}

function marketUtcDay(daysAgo) {
  return new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
}

function marketMoverLabel(day) {
  if (!day) return "Movers";
  const today = new Date().toISOString().slice(0, 10);
  const age = Math.round((Date.parse(today) - Date.parse(day)) / 86400000);
  if (age >= 6 && age <= 8) return "Movers (~7 days)";
  const when = new Date(day + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  return "Movers (since " + when + ")";
}

/** A prior day whose saved sell list is wide enough to compare with today's market. Prefer the day closest to a week ago. */
function marketMoverBaseline(hist, liveSellCount) {
  const target = Date.now() - 7 * 86400000;
  const today = new Date().toISOString().slice(0, 10);
  const byDay = {};
  (hist || []).forEach(h => {
    if (!h || h.side !== "sell" || !h.day || h.day >= today) return;
    (byDay[h.day] = byDay[h.day] || []).push(h);
  });
  const days = Object.keys(byDay).filter(day => {
    const rows = byDay[day] || [];
    return !(liveSellCount > 0 && rows.length < liveSellCount * 0.5);
  });
  if (!days.length) return { older: {}, comparable: false, day: "", label: "Movers" };
  days.sort((a, b) => Math.abs(Date.parse(a) - target) - Math.abs(Date.parse(b) - target) || a.localeCompare(b));
  const day = days[0];
  const older = {};
  (byDay[day] || []).forEach(h => { older[h.item] = { median: Number(h.median) }; });
  return { older, comparable: Object.keys(older).length > 0, day, label: marketMoverLabel(day) };
}

async function loadMarketMoverHistory() {
  return fetchMarketHistoryRows("day, item, side, median", q =>
    q.eq("side", "sell").gte("day", marketUtcDay(14)).lt("day", marketUtcDay(0))
      .order("day", { ascending: true }).order("item", { ascending: true })
  );
}

function marketSparkline(values, color) {
  const vals = (values || []).map(Number).filter(n => !isNaN(n));
  if (vals.length < 2) return '<span class="m-spark empty" title="Not enough history"></span>';
  const w = 56, h = 16;
  const min = Math.min(...vals), max = Math.max(...vals);
  const span = Math.max(1e-9, max - min);
  const pts = vals.map((s, i) => {
    const x = (i / (vals.length - 1)) * (w - 2) + 1;
    const y = h - 1 - ((s - min) / span) * (h - 2);
    return x.toFixed(1) + "," + y.toFixed(1);
  }).join(" ");
  const col = color || "#7fb35a";
  const tip = vals[0].toPrecision(3) + " → " + vals[vals.length - 1].toPrecision(3);
  return `<svg class="m-spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(tip)}" title="${esc(tip)}"><polyline fill="none" stroke="${esc(col)}" stroke-width="1.4" stroke-linejoin="round" points="${pts}"/></svg>`;
}
function marketSpread(sell, buy) {
  if (!sell || !buy || sell.median == null || buy.median == null) return null;
  return sell.median - buy.median;
}

// ---- owner alerts (stale 7d + overprice / restock)
const ALERT_STALE_DAYS = 7;
const PRICE_ALERT_MULT = 1.75;
function listingAlertClock(l) {
  const u = l && l.updated_at ? Date.parse(l.updated_at) : 0;
  const a = l && l.stale_acked_at ? Date.parse(l.stale_acked_at) : 0;
  return Math.max(u, a) || 0;
}
function listingStaleAlert(l) {
  if (!l || l.timed_out || listingIsOut(l)) return false;
  const t = listingAlertClock(l);
  if (!t) return false;
  return (Date.now() - t) / 86400000 >= ALERT_STALE_DAYS;
}
function listingPriceAlertAcked(l) {
  if (!l || !l.price_alert_acked_at) return false;
  const acked = Date.parse(l.price_alert_acked_at);
  const updated = Date.parse(l.updated_at || 0);
  if (acked < updated) return false;
  return (Date.now() - acked) / 86400000 < ALERT_STALE_DAYS;
}
function listingOverpriceAlert(l, sellMedian) {
  if (!l || l.timed_out || listingIsOut(l) || listingPriceAlertAcked(l)) return false;
  if (!sellMedian || CURRENCY[l.want_item] == null || CURRENCY[l.sell_item] != null) return false;
  const rate = dealRate(l, false);
  if (rate == null) return false;
  return rate >= sellMedian * PRICE_ALERT_MULT;
}
function listingRestockAlert(l) {
  if (!l || l.timed_out || listingPriceAlertAcked(l)) return false;
  if (listingIsOut(l)) return true;
  return l.stock != null && l.stock > 0 && l.stock <= 2;
}
function collectOwnerAlerts(shops, marketByItem) {
  const alerts = [];
  (shops || []).forEach(s => {
    (s.listings || []).forEach(l => {
      if (listingStaleAlert(l)) {
        alerts.push({
          kind: "stale", listing: l, shop: s,
          text: `${l.sell_item}: not updated in ${ALERT_STALE_DAYS}+ days`,
          key: "stale:" + l.id
        });
      }
      const med = marketByItem && marketByItem[l.sell_item] && marketByItem[l.sell_item].sell
        ? marketByItem[l.sell_item].sell.median : null;
      if (listingOverpriceAlert(l, med)) {
        const rate = dealRate(l, false);
        alerts.push({
          kind: "overprice", listing: l, shop: s,
          text: `${l.sell_item}: sell price ~${fmtRate(rate)} vs market ~${fmtRate(med)}`,
          key: "overprice:" + l.id
        });
      } else if (listingRestockAlert(l)) {
        alerts.push({
          kind: "restock", listing: l, shop: s,
          text: `${l.sell_item}: ${listingIsOut(l) ? "out of stock (needs restock)" : "stock nearly gone (" + l.stock + ")"}`,
          key: "restock:" + l.id
        });
      }
    });
  });
  return alerts;
}
async function ignoreOwnerAlert(alert) {
  if (!alert || !alert.listing) return { error: "no listing" };
  const now = new Date().toISOString();
  const patch = alert.kind === "stale"
    ? { stale_acked_at: now }
    : { price_alert_acked_at: now };
  const { error } = await sb.from("listings").update(patch).eq("id", alert.listing.id);
  return { error: error ? error.message : null };
}
/** Ignore every alert at once (same effect as pressing Ignore on each). */
async function ignoreAllOwnerAlerts(alerts) {
  const list = (alerts || []).filter(a => a && a.listing);
  if (!list.length) return { error: null, count: 0 };
  const now = new Date().toISOString();
  const staleIds = [...new Set(list.filter(a => a.kind === "stale").map(a => a.listing.id))];
  const priceIds = [...new Set(list.filter(a => a.kind !== "stale").map(a => a.listing.id))];
  if (staleIds.length) {
    const r = await sb.from("listings").update({ stale_acked_at: now }).in("id", staleIds);
    if (r.error) return { error: r.error.message };
  }
  if (priceIds.length) {
    const r = await sb.from("listings").update({ price_alert_acked_at: now }).in("id", priceIds);
    if (r.error) return { error: r.error.message };
  }
  return { error: null, count: list.length };
}
function alertsEnabled(profile) {
  return !(profile && profile.alerts_enabled === false);
}

// ---- sales + notifications
function shopSaleActive(s) {
  if (!s || !s.sale_active) return false;
  const now = Date.now();
  if (s.sale_starts_at && Date.parse(s.sale_starts_at) > now) return false;
  if (s.sale_ends_at && Date.parse(s.sale_ends_at) < now) return false;
  return true;
}
function shopSaleLabel(s) {
  return (s && (s.sale_name || s.sale_label)) || "Sale";
}
function saleBadgeHtml(s) {
  if (!shopSaleActive(s)) return "";
  const name = shopSaleLabel(s);
  const tip = s.sale_percent != null ? (s.sale_percent + "% off") : (s.sale_label || "On sale");
  return `<span class="tag sale" title="${esc(tip)}">(${esc(name)}) sale!</span>`;
}
function saleAdjustedWant(origWant, percentOff) {
  const o = Math.max(1, Math.floor(Number(origWant) || 1));
  const pct = Number(percentOff);
  if (!(pct > 0) || !(pct < 100)) return o;
  return Math.max(1, Math.round(o * (100 - pct) / 100));
}
/** Warn if diamond sell price is wildly above market median. Returns true to proceed. */
async function marketPriceWarnOk(f) {
  if (!f || CURRENCY[f.wi] == null || CURRENCY[f.si] != null) return true;
  let med = null;
  try {
    const { data } = await sb.rpc("market_now");
    const row = (data || []).find(m => m.item === f.si && m.side === "sell");
    if (row && row.median != null) med = Number(row.median);
  } catch (e) { return true; }
  if (!(med > 0)) return true;
  const rate = rawCount(f.wa, f.wu) * CURRENCY[f.wi] / rawCount(f.sa, f.su);
  if (!(rate >= med * PRICE_ALERT_MULT)) return true;
  const pct = ((rate - med) / med) * 100;
  return confirmModal({
    title: "Price above market",
    body: `This sell price (~${fmtRate(rate)}) is about ${pct.toFixed(0)}% above the market median (~${fmtRate(med)}).\n\nSave anyway?`,
    confirmLabel: "Save anyway"
  });
}
async function applySalePricesToShop(shopId, percentOff) {
  const { data: listings, error } = await sb.from("listings").select("id, want_item, want_amount, sale_orig_want_amount").eq("shop_id", shopId);
  if (error) return error.message;
  if (!(percentOff > 0)) return null;
  for (const l of listings || []) {
    if (CURRENCY[l.want_item] == null) continue; // diamonds-only sale pricing
    const orig = l.sale_orig_want_amount != null ? l.sale_orig_want_amount : l.want_amount;
    const next = saleAdjustedWant(orig, percentOff);
    const r = await sb.from("listings").update({
      sale_orig_want_amount: orig,
      want_amount: next,
      updated_at: new Date().toISOString()
    }).eq("id", l.id);
    if (r.error) return r.error.message;
  }
  return null;
}
async function restoreSalePricesOnShop(shopId) {
  const { data: listings, error } = await sb.from("listings").select("id, sale_orig_want_amount").eq("shop_id", shopId);
  if (error) return error.message;
  for (const l of listings || []) {
    if (l.sale_orig_want_amount == null) continue;
    const r = await sb.from("listings").update({
      want_amount: l.sale_orig_want_amount,
      sale_orig_want_amount: null,
      updated_at: new Date().toISOString()
    }).eq("id", l.id);
    if (r.error) return r.error.message;
  }
  return null;
}
async function startShopSale(shopId, opts) {
  const o = opts || {};
  const name = String(o.name || "").trim();
  if (!name) return { error: "Sale needs a name." };
  const percent = o.percent == null || o.percent === "" ? null : Number(o.percent);
  if (percent != null && (!(percent > 0) || !(percent < 100))) return { error: "Percent off must be between 0 and 100." };
  const errRestore = await restoreSalePricesOnShop(shopId);
  if (errRestore) return { error: errRestore };
  if (percent != null) {
    const errApply = await applySalePricesToShop(shopId, percent);
    if (errApply) return { error: errApply };
  }
  const patch = {
    sale_name: name.slice(0, 60),
    sale_percent: percent,
    sale_label: o.label ? String(o.label).trim().slice(0, 40) : null,
    sale_starts_at: o.starts_at || null,
    sale_ends_at: o.ends_at || null,
    sale_active: true,
    sale_admin_id: o.admin_id != null ? o.admin_id : null
  };
  const { error } = await sb.from("shops").update(patch).eq("id", shopId);
  return { error: error ? error.message : null };
}
async function endShopSale(shopId) {
  const err = await restoreSalePricesOnShop(shopId);
  if (err) return { error: err };
  const { error } = await sb.from("shops").update({
    sale_name: null, sale_percent: null, sale_label: null,
    sale_starts_at: null, sale_ends_at: null, sale_active: false, sale_admin_id: null
  }).eq("id", shopId);
  return { error: error ? error.message : null };
}
async function countUnreadNotifications(userId) {
  if (!userId) return 0;
  const { data, error } = await sb.from("notifications").select("id").eq("user_id", userId).is("read_at", null);
  if (error) return 0;
  return (data || []).length;
}
async function loadMyNotifications(userId, limit) {
  const { data, error } = await sb.from("notifications").select("*").eq("user_id", userId)
    .order("created_at", { ascending: false }).limit(limit || 20);
  return { data: data || [], error: error ? error.message : null };
}
async function markNotificationRead(id, extraPayload) {
  const patch = { read_at: new Date().toISOString() };
  if (extraPayload) patch.payload = extraPayload;
  const { error } = await sb.from("notifications").update(patch).eq("id", id);
  return { error: error ? error.message : null };
}
/** Head-admin: create admin sale + notify eligible shop owners. */
async function createAdminSaleAndNotify(opts) {
  const o = opts || {};
  const name = String(o.name || "").trim();
  if (!name) return { error: "Sale needs a name." };
  if (!["server", "nation"].includes(o.scope)) return { error: "Scope must be server or nation." };
  if (o.scope === "nation" && !String(o.nation || "").trim()) return { error: "Nation-wide sale needs a nation." };
  const percent = o.percent_off == null || o.percent_off === "" ? null : Number(o.percent_off);
  if (percent != null && (!(percent > 0) || !(percent < 100))) return { error: "Percent off must be between 0 and 100." };
  const session = await getSession();
  if (!session) return { error: "Not logged in." };
  const row = {
    name: name.slice(0, 60), scope: o.scope,
    nation: o.scope === "nation" ? String(o.nation).trim() : null,
    percent_off: percent,
    label: o.label ? String(o.label).trim().slice(0, 40) : null,
    active: o.active !== false,
    starts_at: o.starts_at || null,
    ends_at: o.ends_at || null,
    created_by: session.user.id
  };
  const { data: sale, error } = await sb.from("admin_sales").insert(row).select("*").single();
  if (error) return { error: error.message };
  if (!sale.active) return { data: sale, error: null, notified: 0 };

  const { data: shops } = await sb.from("shops").select("id, owner_id, nation, archived, timed_out");
  const owners = new Set();
  (shops || []).forEach(s => {
    if (s.archived || s.timed_out) return;
    if (sale.scope === "nation" && norm(s.nation || "") !== norm(sale.nation || "")) return;
    if (s.owner_id) owners.add(s.owner_id);
  });
  const notes = [...owners].map(uid => ({
    user_id: uid,
    type: "sale_invite",
    payload: {
      admin_sale_id: sale.id,
      name: sale.name,
      scope: sale.scope,
      nation: sale.nation,
      percent_off: sale.percent_off,
      label: sale.label,
      starts_at: sale.starts_at,
      ends_at: sale.ends_at
    }
  }));
  if (notes.length) {
    const { error: nerr } = await sb.from("notifications").insert(notes);
    if (nerr) return { data: sale, error: "Sale created but notifications failed: " + nerr.message, notified: 0 };
  }
  return { data: sale, error: null, notified: notes.length };
}
async function acceptSaleInvite(notification, myShops) {
  const p = (notification && notification.payload) || {};
  const saleId = p.admin_sale_id;
  if (!saleId) return { error: "Invalid invite." };
  const eligible = (myShops || []).filter(s => {
    if (s.archived || s.timed_out) return false;
    if (p.scope === "nation" && norm(s.nation || "") !== norm(p.nation || "")) return false;
    return true;
  });
  if (!eligible.length) return { error: "No eligible shops to join this sale." };
  for (const s of eligible) {
    const r = await startShopSale(s.id, {
      name: p.name,
      percent: p.percent_off,
      label: p.label,
      starts_at: p.starts_at,
      ends_at: p.ends_at,
      admin_id: saleId
    });
    if (r.error) return r;
  }
  await markNotificationRead(notification.id, { ...p, response: "accepted" });
  return { error: null, joined: eligible.length };
}
async function declineSaleInvite(notification) {
  const p = (notification && notification.payload) || {};
  return markNotificationRead(notification.id, { ...p, response: "declined" });
}

// Shared positioning for all suggestion dropdowns, including mobile keyboards.
function mobileSuggestionLayout() {
  return window.innerWidth <= 720 || window.matchMedia("(pointer: coarse)").matches;
}
function suggestionViewport(input) {
  const vv = window.visualViewport;
  const left = vv ? vv.offsetLeft : 0;
  const top = vv ? vv.offsetTop : 0;
  const width = vv ? vv.width : window.innerWidth;
  const height = vv ? vv.height : window.innerHeight;
  let visibleTop = top + 8;
  let visibleBottom = top + height - 8;
  if (!input.closest(".modal-overlay, .picker-overlay, .find-overlay, dialog")) {
    const inputRect = input.getBoundingClientRect();
    document.querySelectorAll("#nav, #impersonate-bar, #verify-banner").forEach(el => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if ((cs.position === "fixed" || cs.position === "sticky") && r.height && r.bottom > visibleTop && r.top <= top + 120) {
        visibleTop = r.bottom + 6;
      }
    });
    document.querySelectorAll(".stickybar").forEach(el => {
      if (el.contains(input)) return;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (cs.position === "sticky" && r.height && r.top <= visibleTop + 2 &&
          r.bottom > visibleTop && inputRect.top >= r.top) {
        visibleTop = r.bottom + 6;
      }
    });
    document.querySelectorAll(".compare-tray").forEach(el => {
      if (el.contains(input)) return;
      const r = el.getBoundingClientRect();
      if (r.height && r.top < visibleBottom && r.bottom > visibleTop &&
          r.top > visibleTop + (visibleBottom - visibleTop) / 2) {
        visibleBottom = r.top - 6;
      }
    });
  }
  return { left, top, width, height, visibleTop, visibleBottom };
}

const suggestionPopovers = new WeakSet();
function showSuggestionLayer(box) {
  if (typeof box.showPopover !== "function" || !box.isConnected) return;
  try {
    if (!suggestionPopovers.has(box)) {
      box.setAttribute("popover", "manual");
      suggestionPopovers.add(box);
      new MutationObserver(() => {
        if (box.hidden && box.matches(":popover-open")) box.hidePopover();
      }).observe(box, { attributes: true, attributeFilter: ["hidden"] });
    }
    if (box.hasAttribute("popover") && !box.matches(":popover-open")) box.showPopover();
  } catch (_) {
    box.removeAttribute("popover");
  }
}

function positionSuggestionDropdown(input, box) {
  if (!input || !box || box.hidden) return;
  showSuggestionLayer(box);
  const v = suggestionViewport(input);
  const r = input.getBoundingClientRect();
  const mobile = mobileSuggestionLayout();
  const margin = mobile ? 10 : 8;
  const width = mobile
    ? Math.max(0, v.width - margin * 2)
    : Math.min(Math.max(r.width, 200), v.width - margin * 2);
  const left = mobile ? v.left + margin
    : Math.max(v.left + margin, Math.min(r.left, v.left + v.width - width - margin));

  const set = (key, value) => box.style.setProperty(key, value, "important");
  set("position", "fixed");
  set("right", "auto");
  set("bottom", "auto");
  set("min-width", "0");
  set("max-width", "none");
  set("margin", "0");
  set("height", "auto");
  set("color", "var(--text)");
  set("box-sizing", "border-box");
  set("z-index", "10000");
  set("background", "var(--panel)");
  set("left", left + "px");
  set("width", width + "px");
  set("overscroll-behavior", "contain");
  set("touch-action", "pan-y");

  const below = Math.max(0, v.visibleBottom - r.bottom - 4);
  const above = Math.max(0, r.top - v.visibleTop - 4);
  const limit = mobile ? 220 : 280;
  const desired = Math.min(limit, Math.max(box.scrollHeight + 2, 44));
  const openAbove = below < desired && above > below;
  const available = openAbove ? above : below;
  set("max-height", Math.floor(Math.min(limit, available)) + "px");

  const h = box.getBoundingClientRect().height;
  let top = openAbove ? r.top - h - 4 : r.bottom + 4;
  top = Math.max(v.visibleTop, Math.min(top, v.visibleBottom - h));
  set("top", top + "px");

  // Compensate if an animated or transformed ancestor contains fixed elements.
  const actual = box.getBoundingClientRect();
  const dx = actual.left - left, dy = actual.top - top;
  if (Math.abs(dx) > .5) set("left", (left - dx) + "px");
  if (Math.abs(dy) > .5) set("top", (top - dy) + "px");

  const offscreen = r.bottom <= v.visibleTop || r.top >= v.visibleBottom || available < 44;
  set("visibility", offscreen ? "hidden" : "visible");
  box.classList.toggle("suggestion-mobile", mobile);
}

(function () {
  const style = document.createElement("style");
  style.textContent = `
    .ac-box.suggestion-mobile { -webkit-overflow-scrolling: touch; border-color: color-mix(in srgb, var(--accent) 45%, var(--line)); }
    .ac-box.suggestion-mobile .ac-item { min-height: 44px; padding: 10px 12px; font-size: 16px; line-height: 1.35; overflow-wrap: anywhere; }
    @media (hover: none) { .ac-box.suggestion-mobile .ac-item:hover:not(.on) { background: transparent; color: var(--text); } }
  `;
  document.head.appendChild(style);

  function activeDropdown() {
    const input = document.activeElement;
    if (!input) return null;
    const wrap = input.closest(".place-combo");
    if (wrap) {
      const box = wrap.querySelector(".place-combo-list");
      if (box && !box.hidden) return { input, box };
    }
    const shared = document.getElementById("shared-suggestions");
    if (shared && !shared.hidden && input.getAttribute("aria-controls") === shared.id) return { input, box: shared };
    const main = document.getElementById("ac-box");
    if (main && !main.hidden && input.id === "q") return { input, box: main };
    return null;
  }

  let frame = 0;
  function update() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const d = activeDropdown();
      if (d) positionSuggestionDropdown(d.input, d.box);
    });
  }

  let focusTimer = null;
  function revealInput() {
    const d = activeDropdown();
    if (!d || !mobileSuggestionLayout()) return;
    const { input } = d;
    const v = suggestionViewport(input);
    const r = input.getBoundingClientRect();
    const below = v.visibleBottom - r.bottom;
    const above = r.top - v.visibleTop;
    if (r.top < v.visibleTop || r.bottom > v.visibleBottom || (below < 150 && above < 150)) {
      const target = v.visibleTop + Math.max(8, Math.min(48, (v.visibleBottom - v.visibleTop) * .12));
      const delta = r.top - target;
      let scroller = input.parentElement;
      while (scroller && scroller !== document.body && scroller !== document.documentElement) {
        const cs = getComputedStyle(scroller);
        if (/(auto|scroll)/.test(cs.overflowY) && scroller.scrollHeight > scroller.clientHeight) break;
        scroller = scroller.parentElement;
      }
      if (scroller && scroller !== document.body && scroller !== document.documentElement) {
        scroller.scrollBy({ top: delta, behavior: "instant" });
      } else {
        window.scrollBy({ top: delta, behavior: "instant" });
      }
    }
    update();
  }

  document.addEventListener("focusin", () => {
    clearTimeout(focusTimer);
    focusTimer = setTimeout(revealInput, 350);
  });
  let lastHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  function viewportChanged() {
    const height = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    if (height < lastHeight - 80) {
      clearTimeout(focusTimer);
      focusTimer = setTimeout(revealInput, 100);
    }
    lastHeight = height;
    update();
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", viewportChanged);
    window.visualViewport.addEventListener("scroll", update);
  }
  window.addEventListener("resize", viewportChanged);
  window.addEventListener("scroll", e => {
    if (!(e.target instanceof Element && e.target.classList.contains("ac-box"))) update();
  }, true);
})();

// ---- find autocomplete (all modes); Tab accepts highlighted suggestion
function wireSearchAutocomplete(input, getSuggestions, opts) {
  const o = opts || {};
  let box = document.getElementById("ac-box");
  if (!box) {
    box = document.createElement("div");
    box.id = "ac-box";
    box.className = "ac-box";
    box.hidden = true;
    document.body.appendChild(box);
  }
  let items = [];
  let hi = 0;
  const reposition = () => {
    if (!box.hidden) positionSuggestionDropdown(input, box);
  };
  const hide = () => { box.hidden = true; items = []; };
  const paint = () => {
    if (!items.length) { hide(); return; }
    box.hidden = false;
    box.innerHTML = items.map((t, i) =>
      `<button type="button" class="ac-item${i === hi ? " on" : ""}" data-i="${i}">${esc(t)}</button>`).join("");
    reposition();
  };
  const refresh = () => {
    const q = input.value.trim();
    items = (getSuggestions(q) || []).slice(0, 8);
    hi = 0;
    paint();
  };
  const accept = i => {
    if (!items.length) return false;
    const t = items[Math.max(0, Math.min(items.length - 1, i == null ? hi : i))];
    if (!t) return false;
    input.value = t;
    hide();
    if (o.onAccept) o.onAccept(t);
    return true;
  };
  input.addEventListener("input", refresh);
  input.addEventListener("focus", refresh);
  input.addEventListener("blur", () => setTimeout(() => {
    if (document.activeElement !== input) hide();
  }, 250));
  input.addEventListener("keydown", e => {
    if (e.key === "Tab" && !e.shiftKey) {
      if (!items.length) refresh();
      if (accept(hi)) e.preventDefault();
      return;
    }
    if (box.hidden || !items.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); hi = (hi + 1) % items.length; paint(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); hi = (hi - 1 + items.length) % items.length; paint(); }
    else if (e.key === "Escape") { hide(); }
  });
  box.addEventListener("mousedown", e => {
    const b = e.target.closest("[data-i]");
    if (!b) return;
    e.preventDefault();
    accept(Number(b.dataset.i));
  });
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-i]");
    if (!b || box.hidden) return;
    e.preventDefault();
    accept(Number(b.dataset.i));
  });
  window.addEventListener("scroll", reposition, true);
  window.addEventListener("resize", reposition);
  return { refresh, hide, accept };
}

// Shop traction score for default All shops sort (heuristic - not a live feed)
function shopTractionScore(s, tipByShop) {
  const ls = (s.listings || []).filter(l => !l.timed_out);
  let score = 0;
  const week = 7;
  ls.forEach(l => {
    const d = daysAgo(l.updated_at);
    if (d <= 2) score += 5;
    else if (d <= week) score += 3;
    else if (d <= 14) score += 1;
    if (l.in_stock !== false && l.stock !== 0) score += 0.5;
  });
  const tips = (tipByShop && tipByShop[String(s.id)]) || 0;
  score += Math.min(8, tips);
  const revs = (s.reviews || []).filter(r => !r.timed_out);
  revs.forEach(r => {
    const d = daysAgo(r.created_at);
    if (d <= week) score += 2 + (r.traded ? 1 : 0);
    else if (d <= 30) score += 0.5;
  });
  return score;
}

function collapseStorageKey() {
  if (document.body.classList.contains("admin-page")) return "civmc_admin_collapse";
  if (document.body.classList.contains("mod-page")) return "civmc_mod_collapse";
  if (document.body.classList.contains("dash-page")) return "civmc_dash_shop_collapse";
  return null;
}

function readCollapseState() {
  const key = collapseStorageKey();
  if (!key) return {};
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch (e) {
    return {};
  }
}

function writeCollapseState(state) {
  const key = collapseStorageKey();
  if (!key) return;
  try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) {}
}

function setCollapseOpen(section, open) {
  const btn = section.querySelector(".collapse-toggle");
  const body = section.querySelector(".collapse-body");
  section.classList.toggle("is-collapsed", !open);
  if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
  if (body) body.hidden = !open;
}

function applyCollapseState(root) {
  const host = root || document;
  if (!host) return;
  const state = readCollapseState();
  host.querySelectorAll("[data-collapse]").forEach(section => {
    const id = section.getAttribute("data-collapse");
    const isOpen = state[id] == null ? true : !!state[id];
    setCollapseOpen(section, isOpen);
  });
}

function wireCollapsibleSections(root) {
  const host = root || document;
  if (!host) return;
  if (!host.dataset.collapseWired) {
    host.dataset.collapseWired = "1";
    host.addEventListener("click", e => {
      const btn = e.target.closest(".collapse-toggle");
      if (!btn || !host.contains(btn)) return;
      const section = btn.closest("[data-collapse]");
      if (!section) return;
      e.preventDefault();
      const id = section.getAttribute("data-collapse");
      const open = btn.getAttribute("aria-expanded") !== "true";
      setCollapseOpen(section, open);
      const next = readCollapseState();
      next[id] = open;
      writeCollapseState(next);
    });
  }
  applyCollapseState(host);
}

if (document.body.classList.contains("admin-page") || document.body.classList.contains("mod-page") || document.body.classList.contains("dash-page")) {
  wireCollapsibleSections(document.querySelector("main"));
}

// Bundle contents peek (click sell-side bundle icon / row)
document.addEventListener("click", e => {
  const btn = e.target.closest("[data-bundle-peek]");
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();
  let contents = null;
  try { contents = JSON.parse(btn.getAttribute("data-bundle-peek") || "null"); }
  catch (err) { contents = null; }
  openBundlePeekOverlay(contents, "Bundle contents");
});

// cards with data-href act like links, but can hold real links inside (like the owner name)
document.addEventListener("click", e => {
  const card = e.target.closest("[data-href]");
  if (!card || e.target.closest("a, button, input, select, textarea, [data-bundle-peek]")) return;
  location.href = card.dataset.href;
});

function pfaBannerCropTarget() {
  const y = window.scrollY || document.documentElement.scrollTop || 0;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  // A longer range than one wheel notch, so the crop eases instead of snapping.
  const range = maxScroll > 0 ? Math.min(420, maxScroll) : 420;
  const t = Math.max(0, Math.min(1, y / range));
  return t * t * (3 - 2 * t);
}
let pfaCropShown = 0;
let pfaCropFrame = 0;
let pfaCropPrev = 0;
const pfaCropReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
function writePfaBannerCrop(p) {
  document.documentElement.style.setProperty("--pfa-crop", p.toFixed(4));
}
function snapPfaBannerCrop() {
  pfaCropShown = pfaBannerCropTarget();
  writePfaBannerCrop(pfaCropShown);
  document.documentElement.classList.remove("pfa-cropping");
}
function tickPfaBannerCrop(now) {
  pfaCropFrame = 0;
  const target = pfaBannerCropTarget();
  if (pfaCropReduce.matches) {
    pfaCropShown = target;
    writePfaBannerCrop(pfaCropShown);
    document.documentElement.classList.remove("pfa-cropping");
    pfaCropPrev = 0;
    return;
  }
  const dt = pfaCropPrev ? Math.min(34, now - pfaCropPrev) : 16;
  pfaCropPrev = now;
  pfaCropShown += (target - pfaCropShown) * (1 - Math.exp(-dt / 80));
  if (Math.abs(target - pfaCropShown) < 0.0015) pfaCropShown = target;
  writePfaBannerCrop(pfaCropShown);
  const moving = pfaCropShown !== target;
  document.documentElement.classList.toggle("pfa-cropping", moving);
  if (moving) pfaCropFrame = requestAnimationFrame(tickPfaBannerCrop);
  else pfaCropPrev = 0;
}
function queuePfaBannerCrop() {
  if (pfaCropFrame) return;
  pfaCropFrame = requestAnimationFrame(tickPfaBannerCrop);
}
window.addEventListener("scroll", queuePfaBannerCrop, { passive: true });
window.addEventListener("resize", () => {
  syncTopChromeOffset();
  snapPfaBannerCrop();
});
snapPfaBannerCrop();

hydrateIcons();

renderNav().catch(e => {
  console.error(e);
  const n = document.getElementById("nav");
  if (n) n.insertAdjacentHTML("beforeend", '<span class="tag bad">can\'t reach the database: ' + esc(e.message) + ' (check config.js)</span>');
});
fillItemList();

// "/" focuses the main search box; Esc blurs it. Skip when typing in a field.
document.addEventListener("keydown", e => {
  if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    const modeEl = document.getElementById("mode");
    const enchantPick = document.getElementById("enchant-pick");
    const q = (modeEl && modeEl.value === "enchant" && enchantPick && !enchantPick.hidden)
      ? enchantPick
      : document.getElementById("q");
    if (!q || q.hidden) return;
    e.preventDefault();
    q.focus();
    q.select();
  }
});

function resolvePageLinks(root) {
  (root || document).querySelectorAll("a[data-page]").forEach(a => {
    a.setAttribute("href", pageHref(a.getAttribute("data-page")));
  });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => resolvePageLinks());
else resolvePageLinks();

function pageReady() {
  const m = document.querySelector("main.is-loading");
  if (m) m.classList.remove("is-loading");
}

const SITE_VISITOR_KEY = "civshops_visitor";
function siteVisitorId() {
  try {
    let id = localStorage.getItem(SITE_VISITOR_KEY);
    if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      id = crypto.randomUUID();
      localStorage.setItem(SITE_VISITOR_KEY, id);
    }
    return id;
  } catch (e) {
    return null;
  }
}
function siteVisitPath() {
  let path = location.pathname || "/";
  if (path.length > 180) path = path.slice(0, 180);
  return path;
}
async function pingSiteVisit(visit) {
  if (USE_MOCK || !sb) return;
  const visitor = siteVisitorId();
  if (!visitor) return;
  try {
    await sb.rpc("record_site_visit", {
      p_visitor_id: visitor,
      p_path: siteVisitPath(),
      p_visit: !!visit
    });
  } catch (e) {}
}
function startSiteAnalytics() {
  pingSiteVisit(true);
  setInterval(() => {
    if (document.visibilityState === "visible") pingSiteVisit(false);
  }, 30000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") pingSiteVisit(false);
  });
}
startSiteAnalytics();

// ---- Shared suggestions for fields backed by a known list ----
// Use data-suggestions="items|cities|nations|places|users|users-login|shops|enchants|mixed"
// or registerSuggestionSource() for a new list. Use data-suggestions="off" to disable.
(function () {
  const custom = new Map();
  const cache = new Map();
  const scripts = new Map();
  let input = null, box = null, choices = [], highlighted = -1, seq = 0, segment = null;
  let guideTitles = null;

  const normalize = s => String(s ?? "").toLowerCase().replace(/_/g, " ").trim();

  function loadScript(file, ready) {
    if (ready()) return Promise.resolve();
    if (!scripts.has(file)) {
      scripts.set(file, new Promise(resolve => {
        const script = document.createElement("script");
        script.src = siteBase() + "/" + file;
        script.onload = () => resolve();
        script.onerror = () => { scripts.delete(file); script.remove(); resolve(); };
        document.head.appendChild(script);
      }));
    }
    return scripts.get(file);
  }

  function cached(key, load) {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < 60000) return hit.promise;
    const promise = Promise.resolve().then(load).catch(() => {
      cache.delete(key);
      return [];
    });
    cache.set(key, { at: Date.now(), promise });
    return promise;
  }

  async function rows(table, columns) {
    if (typeof sb === "undefined" || !sb) return [];
    const all = [];
    for (let from = 0; from < 5000; from += 1000) {
      const { data, error } = await sb.from(table).select(columns).range(from, from + 999);
      if (error) throw new Error(error.message || "Could not load suggestions.");
      all.push(...(data || []));
      if (!data || data.length < 1000) break;
    }
    return all;
  }

  async function items() {
    await loadScript("items.js?v=2", () => typeof ITEMS !== "undefined");
    return typeof ITEMS !== "undefined" ? ITEMS : [];
  }
  async function places() {
    await loadScript("places.js", () => typeof CIVMC_PLACES !== "undefined");
    return typeof CIVMC_PLACES !== "undefined" ? CIVMC_PLACES : { cities: [], nations: [] };
  }
  const users = () => cached("users", () => rows("profiles", "username,mc_username"));
  const shops = () => cached("shops", () => rows("shops", "name"));
  const enchants = () => cached("enchants", () => loadEnchantCatalog());

  const sources = {
    items,
    "item-list": items,
    cities: async () => (await places()).cities || [],
    nations: async () => (await places()).nations || [],
    places: async () => { const p = await places(); return [...(p.cities || []), ...(p.nations || [])]; },
    users: async () => (await users()).flatMap(p => [p.username, p.mc_username]),
    "users-login": async () => (await users()).map(p => p.username),
    shops: async () => (await shops()).map(s => s.name),
    enchants,
    "enchants-optional": enchants,
    mixed: async () => {
      const lists = await Promise.all([items(), sources.places(), sources.users(), sources.shops()]);
      return lists.flat();
    },
    "shop-listings": async () => {
      if (typeof shop !== "undefined" && shop && Array.isArray(shop.listings)) {
        return shop.listings.flatMap(l => [l.sell_item, l.want_item, l.group_name]);
      }
      return items();
    },
    groups: async el => {
      if (typeof shopsData === "undefined") return [];
      const card = el.closest("[data-shop]");
      const entries = Object.values(shopsData || {});
      const selected = card ? entries.filter(s => String(s.id) === String(card.dataset.shop)) : entries;
      return (selected.length ? selected : entries).flatMap(s => [
        ...(Array.isArray(s.group_order) ? s.group_order : []),
        ...(s.listings || []).map(l => l.group_name)
      ]);
    },
    "buy-orders": async () => {
      const orders = await cached("buy-orders", () => rows("buy_orders", "title"));
      return [...orders.map(o => o.title), ...(await items())];
    },
    "message-users": async (el, query) => {
      const { data, error } = await sb.rpc("chat", { p_action: "search", p_data: { q: query } });
      return error ? [] : (data?.people || []).map(p => p.username);
    },
    conversations: async () => {
      const { data, error } = await sb.rpc("chat", { p_action: "inbox", p_data: {} });
      return error ? [] : (data?.conversations || []).flatMap(c => [c.person?.username, c.person?.mc_username]);
    },
    guides: async () => {
      const links = [...document.querySelectorAll("#guide-index a, noscript a")];
      const found = links.map(a => (a.querySelector("h2,h3,h4,strong,b") || a).textContent.trim()).filter(Boolean);
      if (!guideTitles || found.length > guideTitles.length) guideTitles = found;
      return guideTitles;
    }
  };

  window.registerSuggestionSource = function (name, getOptions) {
    sources[name] = getOptions;
  };
  window.bindSuggestions = function (el, source) {
    if (!el) return;
    if (typeof source === "function") {
      custom.set(el, source);
      el.dataset.suggestions = "custom";
    } else {
      custom.delete(el);
      el.dataset.suggestions = source;
    }
  };

  function detect(el) {
    if (!el || !(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return null;
    if (el.disabled || el.readOnly) return null;
    if (el instanceof HTMLInputElement && !["text", "search"].includes(el.type)) return null;
    if (el.dataset.suggestions === "off") return null;
    if (custom.has(el)) return "custom";
    if (el.dataset.suggestions) return el.dataset.suggestions;
    const page = currentPageSlug();
    const id = el.id || "";
    if ((page === "home" && id === "q") || el.closest(".place-combo") || (el.getAttribute("role") === "combobox" && !el.hasAttribute("data-shared-suggestions"))) return null;

    const list = el.getAttribute("list");
    if (list) {
      el.dataset.suggestionList = list;
      el.removeAttribute("list");
    }
    if (el.dataset.suggestionList) return "datalist";

    const specific = {
      admin: { "alias-to": "places", "po-owner": "users-login", "courier-user": "users-login", filter: "mixed" },
      moderation: { filter: "mixed" },
      market: { filter: "items" },
      shops: { lq: "shop-listings" },
      home: { "f-enchant": "enchants" },
      logs: { "player-filter": "users", "q-contains": "items", "q-quick": "log-query", "delivery-filter": "mixed" },
      settings: { "head-login-user": "users-login" },
      wallet: { "tf-user": "users-login" },
      "buy-orders": { "bo-q": "buy-orders" },
      messages: { "chat-search": "message-users", "chat-filter": "conversations" },
      deliveries: { "items-summary": "item-list" },
      guides: { "guide-q": "guides" }
    };
    if (specific[page]?.[id]) return specific[page][id];
    if (el.matches(".dash-enchants")) return "enchants";
    if (el.matches(".b-group")) return "groups";
    if (page === "buy-orders" && el.dataset.f === "item") return "items";
    if (page === "buy-orders" && el.dataset.f === "notes") return "enchants-optional";

    // Recognize common names used by newly added fields.
    if (el instanceof HTMLTextAreaElement) return null;
    if (["login", "signup", "forgot", "welcome", "verify"].includes(page)) return null;
    const key = [id, el.name, el.dataset.f, el.dataset.field].filter(Boolean).join("-")
      .replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
    const tokens = key.split(/[^a-z0-9]+/).filter(Boolean);
    if (tokens.some(t => ["password", "pw", "description", "notes", "note", "message", "title", "id", "uuid"].includes(t))) return null;
    if (tokens.some(t => ["city", "cities", "town"].includes(t))) return "cities";
    if (tokens.some(t => ["nation", "nations"].includes(t))) return "nations";
    if (tokens.some(t => ["item", "items", "material", "materials"].includes(t))) return "items";
    if (tokens.some(t => ["enchant", "enchants", "enchantment", "enchantments"].includes(t))) return "enchants";
    return null;
  }

  function close() {
    seq++;
    if (box) box.hidden = true;
    if (input) {
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
    }
    choices = [];
    highlighted = -1;
  }

  function position() {
    if (!box || box.hidden || !input) return;
    if (!input.isConnected) { close(); return; }
    positionSuggestionDropdown(input, box);
  }

  function getSegment(el, type) {
    const value = el.value;
    const cursor = el.selectionStart == null ? value.length : el.selectionStart;
    let start = 0, end = value.length;
    if (["enchants", "enchants-optional", "item-list"].includes(type)) {
      const re = /[,;\n]/g;
      let m;
      while ((m = re.exec(value))) {
        if (m.index < cursor) start = m.index + 1;
        else { end = m.index; break; }
      }
    } else if (type === "log-query") {
      const re = /\b(type|time|contains|player|min|exact)\s*:/ig;
      let m, last = null;
      while ((m = re.exec(value))) {
        if (m.index < cursor) last = { key: m[1].toLowerCase(), end: re.lastIndex };
        else { end = m.index; break; }
      }
      if (!last) return { start: 0, end: value.length, query: "", type: null };
      start = last.end;
      type = last.key === "contains" ? "items" : last.key === "player" ? "users" : null;
    }
    let raw = value.slice(start, end);
    const leading = raw.length - raw.trimStart().length;
    start += leading;
    raw = value.slice(start, end);
    if (type === "item-list") {
      const quantity = raw.match(/^\d+(?:\s*(?:x|×|stacks?|stacks? of|cs|ci))?\s+/i);
      if (quantity) start += quantity[0].length;
    }
    return { start, end, query: value.slice(start, end).trim(), type };
  }

  function rank(list, query) {
    const q = normalize(query);
    const alias = typeof PLACE_ALIASES !== "undefined" ? normalize(PLACE_ALIASES[q] || "") : "";
    const seen = new Set();
    const out = [];
    for (const raw of list || []) {
      if (raw == null) continue;
      const value = String(raw).trim();
      const n = normalize(value);
      if (!n || seen.has(n)) continue;
      seen.add(n);
      let score = -1;
      if (!q) score = 3;
      else if (n === q) score = 0;
      else if (n.startsWith(q)) score = 1;
      else if (n.split(/\s+/).some(w => w.startsWith(q))) score = 2;
      else if (n.includes(q) || q.split(/\s+/).every(w => n.includes(w))) score = 3;
      else if (alias && n === alias) score = 1;
      else {
        const singular = q.split(/\s+/).map(w => w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);
        if (singular.every(w => n.includes(w))) score = 4;
      }
      if (score >= 0) out.push({ value, score, order: out.length });
    }
    out.sort((a, b) => a.score - b.score || a.order - b.order);
    return out.slice(0, 8).map(x => x.value);
  }

  function paintHighlight() {
    if (!box) return;
    [...box.children].forEach((el, i) => {
      el.classList.toggle("on", i === highlighted);
      el.setAttribute("aria-selected", String(i === highlighted));
    });
    if (highlighted >= 0 && box.children[highlighted]) {
      input.setAttribute("aria-activedescendant", box.children[highlighted].id);
      box.children[highlighted].scrollIntoView({ block: "nearest" });
    } else if (input) input.removeAttribute("aria-activedescendant");
  }

  function accept(index) {
    if (!input || !segment || choices[index] == null) return;
    const el = input;
    const value = choices[index];
    const suffix = el.value.slice(segment.end);
    const trailing = el.value.slice(segment.start, segment.end).match(/\s*$/)[0];
    const next = el.value.slice(0, segment.start) + value + (suffix ? trailing : "") + suffix;
    if (el.maxLength >= 0 && next.length > el.maxLength) { close(); return; }
    const cursor = segment.start + value.length;
    el.value = next;
    close();
    el.focus({ preventScroll: true });
    try { el.setSelectionRange(cursor, cursor); } catch (_) {}
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    close();
  }

  let accepting = false;
  function choose(index) {
    accepting = true;
    try { accept(index); } finally { accepting = false; }
  }

  async function refresh(el, focused = false) {
    if (accepting) return;
    const type = detect(el);
    if (!type) {
      if (input && input !== el) close();
      return;
    }
    if (input && input !== el) close();
    input = el;
    const request = ++seq;
    const part = getSegment(el, type);
    segment = part;
    if (!part.type || (["enchants-optional", "item-list"].includes(type) && !part.query)) {
      close();
      return;
    }
    try {
      let list;
      if (part.type === "custom") list = await custom.get(el)(el, part.query);
      else if (part.type === "datalist") {
        const dl = document.getElementById(el.dataset.suggestionList);
        list = dl ? [...dl.options].filter(o => !o.disabled).map(o => o.value || o.textContent) : [];
        if (!list.length) {
          const key = (el.id + " " + el.name + " " + el.dataset.suggestionList).toLowerCase();
          if (/city|cities/.test(key)) list = await sources.cities();
          else if (/nation/.test(key)) list = await sources.nations();
          else if (/item/.test(key)) list = await sources.items();
        }
      } else if (sources[part.type]) {
        list = await sources[part.type](el, part.query);
      } else list = [];

      if (request !== seq || input !== el || document.activeElement !== el || !el.isConnected) return;
      let found = rank(list, part.query);
      if (type === "enchants" || type === "enchants-optional") {
        const existing = el.value.split(/[,;\n]/).map(normalize);
        found = found.filter(v => !existing.includes(normalize(v)));
      }
      if (found.length === 1 && normalize(found[0]) === normalize(part.query)) found = [];
      if (!found.length) { close(); return; }

      if (!box) {
        box = document.createElement("div");
        box.id = "shared-suggestions";
        box.className = "ac-box";
        box.setAttribute("role", "listbox");
        box.hidden = true;
        const style = document.createElement("style");
        style.textContent = "#shared-suggestions{z-index:10000;overscroll-behavior:contain}#shared-suggestions .ac-item{overflow-wrap:anywhere;margin:0}#shared-suggestions[hidden]{display:none!important}";
        document.head.appendChild(style);
      }
      const parent = el.closest("dialog") || document.body;
      if (box.parentNode !== parent) parent.appendChild(box);
      choices = found;
      highlighted = -1;
      box.replaceChildren(...found.map((value, i) => {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "ac-item";
        option.id = "shared-suggestion-" + i;
        option.tabIndex = -1;
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", "false");
        option.textContent = value;
        option.addEventListener("pointerdown", e => {
          if (e.pointerType !== "touch") e.preventDefault();
        });
        option.addEventListener("mousedown", e => e.preventDefault());
        option.addEventListener("click", e => {
          e.preventDefault();
          e.stopPropagation();
          choose(i);
        });
        return option;
      }));
      el.setAttribute("data-shared-suggestions", "");
      el.setAttribute("role", "combobox");
      el.setAttribute("aria-autocomplete", "list");
      el.setAttribute("aria-controls", box.id);
      el.setAttribute("aria-expanded", "true");
      if (!el.hasAttribute("autocomplete")) el.setAttribute("autocomplete", "off");
      box.hidden = false;
      position();
    } catch (_) {
      if (request === seq) close();
    }
  }

  document.addEventListener("focusin", e => { refresh(e.target, true); });
  document.addEventListener("input", e => {
    if (accepting || e.isComposing) return;
    refresh(e.target);
  });
  document.addEventListener("focusout", e => {
    if (e.target === input) {
      const previous = input;
      // Allow a tap on a suggestion to finish if the browser moves focus first.
      setTimeout(() => {
        if (input === previous && document.activeElement !== previous) close();
      }, 250);
    }
  });
  document.addEventListener("pointerdown", e => {
    if (box && !box.hidden && e.target !== input && !box.contains(e.target)) close();
  });
  document.addEventListener("keydown", e => {
    if (!input || e.target !== input || e.isComposing) return;
    if (!box || box.hidden) {
      if (e.key === "ArrowDown" && detect(input)) {
        e.preventDefault();
        refresh(input);
      }
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "ArrowDown") highlighted = (highlighted + 1) % choices.length;
      else highlighted = highlighted <= 0 ? choices.length - 1 : highlighted - 1;
      paintHighlight();
    } else if ((e.key === "Enter" || (e.key === "Tab" && !e.shiftKey)) && highlighted >= 0) {
      e.preventDefault();
      e.stopImmediatePropagation();
      choose(highlighted);
    } else if (e.key === "Enter") {
      close();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    }
  }, true);
  window.addEventListener("resize", position);
  window.addEventListener("scroll", e => {
    if (box && e.target !== box) position();
  }, true);
})();
