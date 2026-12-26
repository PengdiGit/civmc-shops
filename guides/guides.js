/* CivShops guides. Each entry is its own page under /guides/<slug>/. */
const GUIDE_ICONS = {
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m10.5 12.5 8-8"/><path d="M16 6h3v3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  filter: '<path d="M4 5h16"/><path d="M7 12h10"/><path d="M10 19h4"/>',
  columns: '<rect x="3" y="3" width="7" height="18" rx="1"/><rect x="14" y="3" width="7" height="18" rx="1"/>',
  store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 7v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7"/><path d="M10 12h4"/>',
  star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  bookmark: '<path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  basket: '<path d="m15 11-1 9"/><path d="m19 11-4-7"/><path d="M2 11h20"/><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4"/><path d="M4.5 15.5h15"/><path d="m5 11 4-7"/><path d="m9 11 1 9"/>',
  delivery: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  wallet: '<path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15v-5"/><path d="M18 12h4v4h-4a2 2 0 0 1 0-4z"/>',
  gem: '<path d="M6 3h12l4 6-10 12L2 9Z"/><path d="M2 9h20"/><path d="m12 21-4-12 4-6 4 6Z"/>',
  map: '<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  scan: '<path d="M4 7V5a1 1 0 0 1 1-1h2"/><path d="M17 4h2a1 1 0 0 1 1 1v2"/><path d="M20 17v2a1 1 0 0 1-1 1h-2"/><path d="M7 20H5a1 1 0 0 1-1-1v-2"/><path d="M7 12h10"/>',
  chart: '<path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 14 4-4 3 3 5-6"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2"/><path d="M12 19v2"/><path d="m5 5 1.5 1.5"/><path d="m17.5 17.5 1.5 1.5"/><path d="M3 12h2"/><path d="M19 12h2"/><path d="m5 19 1.5-1.5"/><path d="m17.5 6.5 1.5-1.5"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>'
};

const GUIDE_TONES = {
  "Start here": "green",
  "Buying": "gold",
  "Delivering": "teal",
  "Selling": "clay",
  "In game": "blue",
  "Account": "olive"
};

function guideIcon(name) {
  const body = GUIDE_ICONS[name] || GUIDE_ICONS.book;
  return `<svg class="ui-ico" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
function guideTone(group) {
  return GUIDE_TONES[group] || "green";
}
function shot(file, alt, caption) {
  return `<figure class="guide-shot"><img src="../img/${file}?v=2" alt="${alt}"><figcaption>${caption}</figcaption></figure>`;
}
function extShot(src, alt, caption) {
  return `<figure class="guide-shot"><img src="${src}" alt="${alt}"><figcaption>${caption}</figcaption></figure>`;
}
function toc(items) {
  return `<nav class="guide-toc" aria-label="On this page"><strong>On this page</strong><ol>${items.map(([id, label]) => `<li><a href="#${id}">${label}</a></li>`).join("")}</ol></nav>`;
}
function steps(items) {
  return `<ol class="guide-steps">${items.map(item => `<li>${item}</li>`).join("")}</ol>`;
}

const GUIDES = [
  {
    slug: "getting-started",
    group: "Start here",
    title: "Getting started",
    blurb: "What CivShops is, what needs an account, and which guide to open.",
    icon: "book",
    cover: "home.jpg",
    body: `
      <p class="guide-lead">CivShops is the shop directory for CivMC. You can search who is selling or buying an item, compare prices, and see where a shop is. Ordering delivery needs an account, Discord and Minecraft connected, and diamonds in the wallet.</p>
      ${shot("home.jpg", "CivShops Find shops page", "Find shops is the home page. Search is at the top. The shop list is underneath.")}
      ${toc([["without-account", "Without an account"], ["needs-account", "What needs an account"], ["first-hour", "A first hour on the site"], ["where-next", "Where to go next"]])}
      <h2 id="without-account">Without an account</h2>
      <p>You can use these pages while logged out:</p>
      <ul>
        <li>Search shops and listings on <a href="../../home/">Find shops</a>.</li>
        <li>Open a shop page and read its listings, reviews, comments, and location.</li>
        <li>Compare listings, open the <a href="../../market/">market</a>, and download the mod.</li>
        <li>Read these guides.</li>
      </ul>
      <p>Favourites, reports, comments, reviews, the wallet, shops, and ordering ask you to log in first.</p>
      <h2 id="needs-account">What needs an account</h2>
      <p>Create an account with Discord, or with a login username and password. Then connect Minecraft. Discord signup already connects Discord. Until Discord and Minecraft are both connected you can browse, favourite, and report. Shops, comments, reviews, the wallet, and ordering unlock after that.</p>
      ${shot("verify.jpg", "CivShops verify page", "Connect Discord and save your Minecraft name before the wallet and ordering unlock.")}
      <div class="guide-note">The wallet page asks you to log in. After you log in, it still asks you to link Discord and Minecraft before you can deposit, withdraw, or pay for an order. You cannot order delivery without that account and wallet.</div>
      <h2 id="first-hour">A first hour on the site</h2>
      ${steps([
        "Open <a href=\"../sign-up/\">Sign up</a>. Continue with Discord, or create a login username and password.",
        "Open <a href=\"../verify/\">Connect Discord and Minecraft</a>. If you signed up with Discord, Discord is already connected, so save your Minecraft name.",
        "If you want to buy, open <a href=\"../wallet/\">Wallet</a> and deposit diamonds. A head admin credits the deposit after the Monument Bank payment is checked.",
        "Search for the item on Find shops, open the shop, and add the listing to the basket.",
        "Choose the mailbox, read the quote, and place the order."
      ])}
      <h2 id="where-next">Where to go next</h2>
      <ul>
        <li><a href="../find-shops/">Find shops</a> and <a href="../filters/">Filters and sorting</a> if you are looking for a price.</li>
        <li><a href="../ordering/">Order from the basket</a> if you want delivery to a mailbox.</li>
        <li><a href="../run-a-shop/">Create a shop</a> or <a href="../import-a-shop/">Import a shop from a file</a> if you sell.</li>
        <li><a href="../become-courier/">Become a courier</a>, then <a href="../couriers/">Do a courier job</a>, if you want to deliver.</li>
        <li><a href="../shop-delivery/">Deliver your own shop orders</a> if you own a shop and want to bring the orders yourself.</li>
        <li><a href="../mod/">Install the CivShops mod</a> if you want the directory in game, or if you will claim or finish deliveries.</li>
      </ul>
      <p>The menu button in the top right opens the sidebar. Guides are in the Help section. On the home page, the Guides line sits under the search subtitle.</p>`
  },
  {
    slug: "sign-up",
    group: "Start here",
    title: "Sign up",
    blurb: "Create a CivShops login with Discord, or with a username and password.",
    icon: "userPlus",
    cover: "signup.jpg",
    body: `
      <p class="guide-lead">A CivShops account is the login you use on the website and in the mod. The login username is separate from your Minecraft name. You can sign up with Discord, or with a username and password.</p>
      ${shot("signup.jpg", "CivShops sign up form", "Continue with Discord, or pick a login username and a password.")}
      ${toc([["discord", "Sign up with Discord"], ["create", "Create a username and password"], ["after", "What you can do right after sign up"], ["next", "Next step"]])}
      <h2 id="discord">Sign up with Discord</h2>
      ${steps([
        "Open <a href=\"../../signup/\">Sign up</a>.",
        "Press <b>Continue with Discord</b> and approve the Discord login.",
        "On the next screen, copy the login username and generated password if you want them.",
        "Press <b>Change them</b> to pick your own username or password, or press <b>Skip</b>."
      ])}
      <div class="guide-note">The login username starts from your Discord username. If that name is taken or does not fit the login rules, CivShops picks a free username and shows it on that screen. The generated password is shown once. Discord login still works if you skip, and Forgot password can send a reset to Discord later.</div>
      <h2 id="create">Create a username and password</h2>
      ${steps([
        "Open <a href=\"../../signup/\">Sign up</a>.",
        "Choose a login username: 3 to 20 letters, numbers, or underscores.",
        "Choose a password of at least 8 characters.",
        "Press <b>Create account</b>."
      ])}
      <div class="guide-note">Write the login username down. Log in, password reset, and the mod all use this username. Your Minecraft name is saved later, on the verify page.</div>
      <h2 id="after">What you can do right after sign up</h2>
      <p>You are logged in as soon as the account is created. Until Discord and Minecraft are connected, you can browse, favourite shops, and report a shop or listing. You cannot use the wallet, place an order, comment, review, or open a shop yet.</p>
      <p>Discord signup connects Discord for you. The site still asks you to save your Minecraft name. Username and password signup asks you to connect both. That banner stays until both are linked.</p>
      <h2 id="next">Next step</h2>
      ${shot("verify.jpg", "CivShops verify page", "After sign up, connect Discord if needed and save your Minecraft Java username.")}
      <p>Open <a href="../verify/">Connect Discord and Minecraft</a>. If you already have an account, use <a href="../../login/">Log in</a> instead. If you forget the password later, see <a href="../password/">Log in and reset a password</a>.</p>`
  },
  {
    slug: "verify",
    group: "Start here",
    title: "Connect Discord and Minecraft",
    blurb: "Link both accounts so you can order, use the wallet, and open a shop.",
    icon: "check",
    cover: "verify.jpg",
    body: `
      <p class="guide-lead">Open <a href="../../verify/">Verify</a> while logged in. Both steps are required before the wallet, ordering, comments, reviews, and shops unlock. If you signed up with Discord, Discord is already connected.</p>
      ${shot("verify.jpg", "CivShops verify page", "Connect Discord, then save your Minecraft Java username.")}
      ${toc([["discord", "Connect Discord"], ["minecraft", "Save the Minecraft name"], ["unlocked", "When you are unlocked"], ["badge", "The verified badge"]])}
      <h2 id="discord">Connect Discord</h2>
      ${steps([
        "Press <b>Connect Discord</b>.",
        "Sign in to the Discord account that belongs to you.",
        "Come back to CivShops. The page should say Discord is connected."
      ])}
      <p>Password reset goes to that Discord. Order, delivery, and wallet pings can go there too. Use the Discord you actually read.</p>
      <h2 id="minecraft">Save the Minecraft name</h2>
      ${steps([
        "Type your Java username exactly, including capitals.",
        "Press <b>Save username</b>."
      ])}
      <p>The name is only reserved after a head admin verifies the account. Until then the page says a head admin still needs to verify it. You can still use the site once the name is saved and Discord is connected.</p>
      <h2 id="unlocked">When you are unlocked</h2>
      <p>Once both are connected you can create shops, comment, review, use the wallet, and place orders. If a page says to link your accounts, come back here. Nation and business accounts are set up by staff and follow their own rules.</p>
      <h2 id="badge">The verified badge</h2>
      <div class="guide-note">Saving a Minecraft name is not the same as the public verified badge. A head admin may add that badge later. The badge is visual. The wallet and basket unlock when Discord and Minecraft are connected.</div>
      <p>After this, deposit diamonds if you plan to order, or open <a href="../run-a-shop/">Create a shop</a> if you sell.</p>`
  },
  {
    slug: "password",
    group: "Start here",
    title: "Log in and reset a password",
    blurb: "Log in with Discord or your CivShops username, or get a reset button in Discord.",
    icon: "key",
    cover: "login.jpg",
    body: `
      <p class="guide-lead">Open <a href="../../login/">Log in</a>. Continue with Discord, or use the CivShops login username from sign up, not your Minecraft name.</p>
      ${shot("login.jpg", "CivShops log in form", "Log in with Discord, or with the CivShops username and password.")}
      ${toc([["login", "Log in"], ["forgot", "Forgot the password"], ["change", "Change a password while logged in"]])}
      <h2 id="login">Log in</h2>
      ${steps([
        "Press <b>Continue with Discord</b> if that Discord is linked to your account, or if you want a new account.",
        "Or enter the login username and password.",
        "Press <b>Log in</b> if you used the username form."
      ])}
      <p>The same username and password log you into the CivShops mod. If the site says the username or password is wrong, check that you typed the login username and not the Minecraft name. Discord login on the website does not replace the mod login. Use the username and password shown after Discord signup, or the ones you chose later.</p>
      <div class="guide-note">If that Discord is already linked, Continue with Discord opens the existing account and keeps its current username. It does not make a second account.</div>
      <h2 id="forgot">Forgot the password</h2>
      ${shot("forgot.jpg", "Forgot password form", "Enter the login username. The reset button is sent to Discord.")}
      ${steps([
        "Open <a href=\"../../forgot/\">Forgot password</a>.",
        "Enter the login username.",
        "Press <b>Send Discord reset</b>.",
        "If Discord is linked, CivShops sends a reset button to your Discord DMs.",
        "Open the button and set a new password of at least 8 characters.",
        "Log in with the new password."
      ])}
      <div class="guide-note">If Discord is not linked, the reset message cannot be sent. Connect Discord on the verify page, then try again. Check Discord DMs, including message requests, after you send the reset.</div>
      <h2 id="change">Change a password while logged in</h2>
      ${shot("settings.jpg", "CivShops settings page", "Change password is on Settings. It saves with its own button.")}
      <p>Open <a href="../../settings/">Settings</a>, enter a new password of at least 8 characters, and press <b>Change password</b>. You do not need the old password on that form. After the change, use the new password on the website and in the mod.</p>`
  },
  {
    slug: "find-shops",
    group: "Buying",
    title: "Find shops and listings",
    blurb: "Search by item, enchant, or shop name, and use your coords.",
    icon: "search",
    cover: "search.jpg",
    body: `
      <p class="guide-lead"><a href="../../home/">Find shops</a> is the directory. Press <kbd>/</kbd> to jump to the search box. Esc leaves the box.</p>
      ${shot("home.jpg", "Find a shop page", "Choose a search mode, type what you want, then press Search.")}
      ${toc([["modes", "Search modes"], ["run", "Run a search"], ["results", "Read a result"], ["coords", "Your coords"], ["share", "Share and favourites"]])}
      <h2 id="modes">Search modes</h2>
      <ul>
        <li><b>Who is selling</b> finds shops that sell the item. Use this when you want to buy.</li>
        <li><b>Who is buying</b> finds shops that buy the item. Use this when you want to sell to a shop.</li>
        <li><b>Shop name</b> finds a shop by its name.</li>
        <li><b>Enchants</b> finds listings by enchantment. Use the enchant box, not the normal search box.</li>
      </ul>
      <h2 id="run">Run a search</h2>
      ${steps([
        "Pick the mode.",
        "Type the item, enchant, or shop name.",
        "Press <b>Search</b>.",
        "Open Filters if you want to narrow the list. The home page starts with <b>In stock only</b> on.",
        "Press <b>Diamonds only</b> next to <b>Near me</b> to hide trades that do not involve diamonds. The same choice is in Filters."
      ])}
      ${shot("search.jpg", "Search results for diamond", "An item search lists matching exchanges. After you search, sort changes to Best deal.")}
      <h2 id="results">Read a result</h2>
      ${shot("shop.jpg", "A CivShops shop page", "Click a result to open the shop. The listing, rate, and stock are on that page.")}
      <p>Each result shows the exchange, the shop, the city, the coords, and the rate. Click a row to open the listing on the shop page. The link icon copies a share URL. The columns icon pins the listing to compare.</p>
      <p>The rate, such as 1 d/item, is diamonds per item for that exchange. Fair, High, and Low, when shown, compare that price with the market.</p>
      <h2 id="coords">Your coords</h2>
      <p>Enter X and Z in <b>Your coords</b>. Those coords are used for Closest sort and for the distance on results. <b>Near me</b> sorts by those coords. Coords save automatically, so the next visit can use the same spot.</p>
      <h2 id="share">Share and favourites</h2>
      <p><b>Share</b> copies a link to the current search. <b>Favourites</b> opens shops you starred and people you follow. Starring a shop needs a login.</p>
      <p>Filters are covered in <a href="../filters/">Filters and sorting</a>. Opening a shop is covered in <a href="../shop-page/">Read a shop page</a>. Pinning several listings is covered in <a href="../compare/">Compare listings</a>.</p>`
  },
  {
    slug: "filters",
    group: "Buying",
    title: "Filters and sorting",
    blurb: "Narrow results by place, stock, rating, deal rate, unit, and enchants.",
    icon: "filter",
    cover: "filters.jpg",
    body: `
      <p class="guide-lead">On Find shops, press <b>Filters</b>. The number on the button is how many filters are on. The home page starts with <b>In stock only</b> on.</p>
      ${shot("filters.jpg", "Top of the Find shops filter panel", "The top of Filters covers nation, city, rating, stock, and place.")}
      ${toc([["place", "Place and quality"], ["listing", "Listing and place"], ["deal", "Deal, unit, and enchants"], ["save", "Save, clear, and sort"]])}
      <h2 id="place">Place and quality</h2>
      <ul>
        <li><b>Nation</b> and <b>City</b> limit results to a place. The chips show how many shops are in each.</li>
        <li><b>Trusted traders only</b> hides shops that are not marked trusted.</li>
        <li><b>Min rating</b> can be Any, 3+, 4+, or 4.5+.</li>
      </ul>
      <h2 id="listing">Listing and place</h2>
      <ul>
        <li><b>In stock only</b> hides empty listings. Turn it off if you want to see sold-out rows too.</li>
        <li><b>Updated this week</b> keeps listings that changed recently.</li>
        <li><b>Has location (X/Z)</b> keeps shops with coords.</li>
        <li><b>Has directions</b> keeps shops with a Find me line.</li>
        <li><b>Exclude unknown listings</b> hides listings that came from a scan and were never claimed by the owner.</li>
      </ul>
      ${shot("filters-more.jpg", "Lower half of the Find shops filter panel", "Scroll Filters for deal rate, unit, and enchants.")}
      <h2 id="deal">Deal, unit, and enchants</h2>
      <p>These filters apply to item searches.</p>
      <ul>
        <li><b>Only listings that involve diamonds</b> hides trades that use some other item instead of diamonds. <b>Diamonds only</b> next to <b>Near me</b> turns on the same filter.</li>
        <li><b>Min d/item</b> and <b>Max d/item</b> set a deal-rate range in diamonds per item.</li>
        <li><b>Unit</b> limits results to each, CI, or CS.</li>
        <li><b>Contains</b> keeps listings whose enchants include the text you type.</li>
        <li><b>Enchanted only</b> hides listings with no enchants.</li>
      </ul>
      <p>For a named enchant such as Efficiency III, the Enchants mode in the search bar is the better lookup. Contains is useful when you only remember part of the enchant text.</p>
      <h2 id="save">Save, clear, and sort</h2>
      <ul>
        <li><b>Save filters as default</b> applies them the next time Find opens with a clean link.</li>
        <li><b>Clear filters</b> turns them off, including In stock only.</li>
        <li><b>Done</b> closes the panel and keeps the filters you set.</li>
      </ul>
      <p>Sort depends on the search:</p>
      <ul>
        <li>Item search: Best deal, Newest, Closest, Enchants A-Z.</li>
        <li>Shop name search: Featured, A-Z, Closest.</li>
      </ul>
      ${shot("search.jpg", "Search results for diamond", "After an item search, Sort can be Best deal, Newest, Closest, or Enchants A-Z.")}
      <p>Closest needs your coords. Enter X and Z on Find shops before you sort that way. A shared search link keeps the filters that were on when the link was copied.</p>`
  },
  {
    slug: "compare",
    group: "Buying",
    title: "Compare listings",
    blurb: "Pin up to four listings and look at them side by side.",
    icon: "columns",
    cover: "compare.jpg",
    body: `
      <p class="guide-lead">Compare is for choosing a listing. Ordering happens later, from the shop page and the basket. You can compare while logged out.</p>
      ${shot("compare.jpg", "Compare tray with two Ambrose listings", "The tray sits at the bottom of the page and shows each pinned listing.")}
      ${toc([["pin", "Pin listings"], ["read", "Read the tray"], ["copy", "Copy or clear"], ["order", "After you pick one"]])}
      <h2 id="pin">Pin listings</h2>
      ${steps([
        "Search for an item, or open a shop.",
        "Press the columns icon on a listing. The page says columns pins a deal to compare.",
        "Pin more listings. The tray holds up to 4.",
        "Press the columns icon again to unpin one listing."
      ])}
      <p>The tray stays with you as you move between Find shops and shop pages, so you can pin a listing from search and another from a shop.</p>
      <h2 id="read">Read the tray</h2>
      <p>Each card shows the shop, the exchange, the rate, stock, and the city. Use the rate to see which listing is the better deal, and use stock to see whether the shop can actually fill the order. Open the listing from the card if you want the full shop page.</p>
      <h2 id="copy">Copy or clear</h2>
      <ul>
        <li>The copy button copies markdown for Discord, so you can paste the comparison into chat.</li>
        <li>The link button copies a compare link. Anyone who opens it sees the same pinned listings.</li>
        <li>The x button clears the tray.</li>
      </ul>
      <h2 id="order">After you pick one</h2>
      ${shot("shop.jpg", "A CivShops shop page", "Open the shop from the compare card, then add the listing to the basket.")}
      <p>Open the shop, press <b>Add to basket</b>, and set the quantity. Ordering needs an account, linked Discord and Minecraft, and diamonds in the wallet. See <a href="../ordering/">Order from the basket</a>.</p>`
  },
  {
    slug: "shop-page",
    group: "Buying",
    title: "Read a shop page",
    blurb: "Listings, stock, groups, location, and how to start an order.",
    icon: "store",
    cover: "shop.jpg",
    body: `
      <p class="guide-lead">Open a shop from search or from the shop list. The top of the page shows the name, rating, stock, owner, nation, city, and coords.</p>
      ${shot("shop.jpg", "A CivShops shop page", "Groups are on the left. Each listing shows the exchange, the rate, and the stock.")}
      ${toc([["header", "The header"], ["listings", "Listings"], ["groups", "Groups and filters"], ["order", "Order from this shop"]])}
      <h2 id="header">The header</h2>
      <ul>
        <li>The stars are the shop rating. The number in brackets is how many reviews it has.</li>
        <li>Copy the coords from the header if you are going there in game.</li>
        <li>The Find me line, when the owner wrote one, tells you how to reach the chests.</li>
        <li><b>Reviews &amp; comments</b> jumps to the reviews and the comment thread.</li>
        <li>The star favourites the shop. The share icon copies the shop link. The flag reports it. Favouriting and reporting need a login.</li>
      </ul>
      ${shot("reviews.jpg", "Reviews and comments on a shop page", "Reviews and comments sit under the listings. Reviews & comments jumps there.")}
      <h2 id="listings">Listings</h2>
      <p>Each row is one exchange, shown as buy → sell. The page hint says: click a row to focus it, the link icon copies that listing's URL, and out-of-stock rows stay visible but faded.</p>
      <ul>
        <li>The rate on the right, such as 7 d/item, is diamonds per item for that exchange.</li>
        <li>Fair, High, and Low compare the price with the market when that info is available.</li>
        <li>Enchants, when the listing has them, sit under the exchange.</li>
        <li>The updated line tells you how recently that listing changed.</li>
      </ul>
      <h2 id="groups">Groups and filters</h2>
      <p>The group list on the left jumps to a group such as Repair Tools. Use the listing search box to find one item in a large shop. The stock filter can show all listings, only in-stock rows, or only out-of-stock rows.</p>
      <h2 id="order">Order from this shop</h2>
      <p>Press <b>Add to basket</b> on the listing and set the quantity. Ordering needs an account, linked Discord and Minecraft, and diamonds in the wallet. The basket button in the top bar shows how many items are waiting. See <a href="../ordering/">Order from the basket</a>.</p>
      <p>If you only want to visit the shop yourself, copy the coords and the Find me line and go in game. The website order is separate from walking to the chests.</p>`
  },
  {
    slug: "reviews",
    group: "Buying",
    title: "Reviews, comments, and reports",
    blurb: "Rate a shop, ask a question, or report a problem.",
    icon: "star",
    cover: "reviews.jpg",
    body: `
      <p class="guide-lead">Reviews and comments are on the shop page. Scroll to <b>Reviews</b>, or press <b>Reviews &amp; comments</b> at the top.</p>
      ${shot("reviews.jpg", "Reviews and comments on a shop page", "Reviews sit under the listings. Comments are the public thread below them.")}
      ${toc([["reviews", "Leave a review"], ["comments", "Comments"], ["reports", "Reports"]])}
      <h2 id="reviews">Leave a review</h2>
      ${steps([
        "Log in. A logged-out page says <b>Log in to review this shop</b>.",
        "Connect Discord and Minecraft if the site asks you to. Reviews unlock after that.",
        "Choose a rating from 1 to 5 stars.",
        "Tick <b>I traded here</b> if you actually traded with the shop.",
        "Write an optional review, up to 500 characters, and press <b>Post review</b>."
      ])}
      <p>You can leave one review per shop. Delete your review if you want to write a new one. The shop owner cannot review their own shop. They can reply to a review. Nation and business accounts cannot leave reviews.</p>
      <p>Sort reviews by newest, oldest, or rating. The shop rating on the card is the average of those reviews. A <b>traded here</b> tag means that reviewer marked the trade.</p>
      <h2 id="comments">Comments</h2>
      <p>Comments are the public thread on the shop. Use them for questions about stock, location, or an order. You need to be logged in. A logged-out page says <b>Log in to comment or report</b>. Commenting also needs Discord and Minecraft connected. A comment can be up to 500 characters, and you can attach a picture. Reply to a comment to keep the thread together. Nation and business accounts cannot comment.</p>
      <h2 id="reports">Reports</h2>
      <p>The flag button reports a shop, a listing, a review, or a comment. Log in first. Pick a reason and add details if you have them. Staff review reports on the moderation page. Report a player from their profile if the problem is the person rather than the shop.</p>
      <div class="guide-note">A report does not hide the shop by itself. Staff decide what to do after they read it. Use a comment if you only need to ask the owner a question.</div>`
  },
  {
    slug: "favourites",
    group: "Buying",
    title: "Favourites and follows",
    blurb: "Star shops and follow people. The list is private to you.",
    icon: "bookmark",
    cover: "favourites.jpg",
    body: `
      <p class="guide-lead">Favourites is your private list of starred shops and people you follow. Other players cannot see it. You need to be logged in.</p>
      ${shot("favourites.jpg", "CivShops favourites page", "Favourites holds starred shops and people you follow.")}
      ${toc([["star", "Star a shop"], ["follow", "Follow a person"], ["open", "Open the list later"], ["remove", "Remove one"]])}
      <h2 id="star">Star a shop</h2>
      ${shot("shop.jpg", "A CivShops shop page", "The star in the shop header favourites the shop.")}
      ${steps([
        "Log in.",
        "Open the shop, or find it in search.",
        "Press the star. On a shop page the star is in the header.",
        "Open <a href=\"../../favourites/\">Favourites</a> from the home page or the sidebar."
      ])}
      <p>The starred shop appears under <b>Shops</b>. The card shows the shop the same way the directory does, so you can open it again without searching. You can star your own shop too.</p>
      <h2 id="follow">Follow a person</h2>
      ${shot("profile-follow.jpg", "A CivShops profile with a Follow button", "Follow is on the other person's profile. Your follow list stays on Favourites.")}
      <p>Open their profile and follow them. They appear under <b>People you follow</b>. Follower counts on a profile are public. Your own follow list stays on Favourites. Following is a shortcut back to that person. It is not a public friend list.</p>
      <h2 id="open">Open the list later</h2>
      <p>Favourites is in the sidebar after you log in, and the Favourites button on Find shops opens the same page. If the list is empty, the page offers a button back to the shop directory.</p>
      <h2 id="remove">Remove one</h2>
      <p>Press the star again to unstar a shop, or unfollow the person from their profile. The shortcut leaves Favourites as soon as you do that.</p>`
  },
  {
    slug: "ordering",
    group: "Buying",
    title: "Order from the basket",
    blurb: "Add listings, choose a mailbox, and pay from the wallet.",
    icon: "basket",
    cover: "basket.jpg",
    body: `
      <p class="guide-lead">You need an account to order. Sign up, connect Discord and Minecraft, and put diamonds in the <a href="../wallet/">wallet</a>. The wallet needs an account too. You cannot place a delivery order while logged out.</p>
      ${shot("basket.jpg", "Basket asking to link accounts", "Ordering stays locked until Discord and Minecraft are connected.")}
      ${toc([["before", "Before checkout"], ["add", "Add items"], ["checkout", "Checkout"], ["fees", "What the quote includes"], ["shop", "Shop delivery and minimums"], ["after", "After you order"]])}
      <h2 id="before">Before checkout</h2>
      <ul>
        <li>Log in.</li>
        <li>Connect Discord and Minecraft. The basket stays locked until both are connected.</li>
        <li>Deposit diamonds if the wallet balance is too low. A head admin has to credit the deposit before you can spend it.</li>
        <li>Know the city and mailbox where you want the order dropped.</li>
      </ul>
      <h2 id="add">Add items</h2>
      ${shot("shop.jpg", "Listings on a CivShops shop page", "Open the shop and find the listing. Add to basket appears on an orderable listing after Discord and Minecraft are linked.")}
      ${steps([
        "Open a shop and find the listing.",
        "Press <b>Add to basket</b> and set the quantity.",
        "Repeat for other listings. The basket can hold more than one shop.",
        "Open the basket from the basket icon in the top bar to check the list."
      ])}
      <p>Out-of-stock listings cannot fill an order. If a shop has sold out since you added it, remove that line or lower the quantity before checkout.</p>
      <h2 id="checkout">Checkout</h2>
      ${shot("settings-lower.jpg", "Default delivery drop-off on Settings", "A default drop-off saved in Settings fills in at checkout. You can still change it in the basket.")}
      ${steps([
        "Open the basket.",
        "Enter the drop-off city. A default drop-off saved in Settings fills in here.",
        "Pick a P.O. box. If the city has no registered P.O., choose mailbox coords and enter X, Y, Z, and a label.",
        "Read the quote. Wait until it finishes updating before you place the order.",
        "Press <b>Place order</b>. The diamonds are held from the wallet."
      ])}
      <h2 id="fees">What the quote includes</h2>
      <p>The quote shows item cost, delivery, the PFA delivery cut, and the PFA order cut. The buyer pays the item cost, the 5% order fee, and the delivery fee. Delivery includes the PFA share and is capped at 25 diamonds per job. Shops in the same city share one courier job and one courier fee. Each city is a separate job, so an order from two cities is two jobs and two delivery fees.</p>
      <div class="guide-note">PFA keeps 5% of the goods. The buyer pays that fee on top of the item cost. It is not taken from the courier or the seller.</div>
      <h2 id="shop">Shop delivery and minimums</h2>
      <p>If a shop delivers its own orders, the quote says <b>Shop owner delivery</b>. Orders under that shop's delivery minimum go to a courier instead. The basket says how much more to spend to reach the minimum.</p>
      <p>When you order a shop-delivery listing on its own, you can give the owner 48 hours, 72 hours, or 7 days. The default is 48 hours. If that window ends, the order is refunded.</p>
      <h2 id="after">After you order</h2>
      <p>Track the job in <a href="../deliveries/">Track a delivery</a>. Store orders go to the mailbox you chose. You get a notification when the job changes, and a Discord ping if Discord is linked. Player delivery requests stay closed until post offices are set up.</p>`
  },
  {
    slug: "deliveries",
    group: "Buying",
    title: "Track a delivery",
    blurb: "Follow an order from the shop to your mailbox.",
    icon: "delivery",
    cover: "deliveries.jpg",
    body: `
      <p class="guide-lead">Open <a href="../../deliveries/">Deliveries</a> and sign in. <b>My deliveries</b> lists active and past jobs, and each job shows the courier once one is assigned. Deliveries is not available logged out.</p>
      ${shot("deliveries.jpg", "CivShops deliveries page", "My deliveries shows active and past orders. Store orders go to your mailbox.")}
      ${toc([["need", "What you need"], ["stages", "Stages"], ["job", "Open a job"], ["courier", "Courier jobs"], ["shop", "Shop deliveries"]])}
      <h2 id="need">What you need</h2>
      <ul>
        <li>An account. Sign in on Deliveries.</li>
        <li>The mailbox you chose at checkout. That is where a store order is delivered.</li>
        <li>A way to check the site or Discord. Job changes show in Notifications, and Discord can ping you too.</li>
      </ul>
      ${shot("notifications.jpg", "CivShops notifications page", "Delivery updates also land in Notifications. Open a note to jump back to the job.")}
      <h2 id="stages">Stages</h2>
      <ul>
        <li><b>Waiting for a courier</b> means nobody has claimed a courier job yet.</li>
        <li><b>Waiting for pickup</b> means the courier, or the shop owner, still needs to collect the items.</li>
        <li><b>On the way</b> means the order has been picked up and is heading to the drop-off.</li>
        <li>When the job is finished, the items should be in your mailbox. Check the mailbox you entered at checkout.</li>
      </ul>
      <h2 id="job">Open a job</h2>
      <p>Open a job to see the items, the mailbox, the cost, the PFA delivery cut, the PFA order cut, and who is delivering it. While the job is underway the page names the courier. After it is finished it names who delivered it. The job page also shows the current stage. Keep the mailbox clear enough for the delivery. If something is missing after a finish, use the job page and notifications as the record of what was ordered and delivered.</p>
      <h2 id="courier">Courier jobs</h2>
      <p>A courier has 30 minutes from the claim to reach the pickup, and a finish window that starts at 3 hours from the claim. You can watch the job. The courier is the one who presses Finish. If the courier marks short stock, you are refunded for the goods that were not delivered.</p>
      <h2 id="shop">Shop deliveries</h2>
      <p>A shop delivery means the owner is bringing it. The default shop-delivery window is 48 hours. A listing order can give the owner 72 hours or 7 days instead. If that window ends, the buyer is refunded. Player delivery requests stay closed until post offices are set up.</p>`
  },
  {
    slug: "wallet",
    group: "Buying",
    title: "Wallet, deposits, and withdrawals",
    blurb: "Put diamonds in, pay for orders, and withdraw.",
    icon: "wallet",
    cover: "wallet.jpg",
    body: `
      <p class="guide-lead">The <a href="../../wallet/">wallet</a> needs an account, with Discord and Minecraft linked. Logged out, the site asks you to log in. A head admin checks each deposit and withdrawal. You cannot hold order diamonds without this wallet.</p>
      ${shot("wallet.jpg", "Wallet locked until accounts are linked", "After login, the wallet stays locked until Discord and Minecraft are connected.")}
      ${toc([["deposit", "Deposit"], ["balances", "Diamonds and credit"], ["withdraw", "Withdraw"], ["transfer", "Transfer"], ["history", "History"]])}
      <h2 id="deposit">Deposit</h2>
      ${shot("verify.jpg", "CivShops verify page", "Connect Discord and Minecraft on Verify. The wallet unlocks after both are connected.")}
      ${steps([
        "Press <b>Deposit</b>.",
        "Enter the diamond amount. Decimals up to 2 places are fine.",
        "Press <b>Request deposit</b>.",
        "Send that many diamonds in Monument Bank to sort code <b>HS-1885</b>.",
        "Wait for a head admin to check the payment. The request stays waiting until then.",
        "When it is credited, the diamonds appear in the wallet."
      ])}
      <p>The history can show a credited amount that differs from the request, if the payment that arrived was different. You can cancel a request while it is still waiting. Send the diamonds only after the request exists, and use the sort code shown on the wallet.</p>
      <h2 id="balances">Diamonds and credit</h2>
      <p>Diamonds can be spent, withdrawn, or transferred. Credit is used first on orders and cannot be withdrawn or transferred. The credit balance only appears when it is above zero. Free-diamond rewards are credit. See <a href="../free-diamonds/">Free diamonds</a>.</p>
      <p>Placing an order holds the diamonds from the wallet. If the order is refunded, the refund returns to the wallet.</p>
      <h2 id="withdraw">Withdraw</h2>
      ${shot("settings-lower.jpg", "Monument Bank sort code on Settings", "A sort code saved in Settings fills in when you withdraw.")}
      ${steps([
        "Press <b>Withdraw</b>.",
        "Enter the amount, from 5 up to your diamond balance. Decimals up to 2 places are fine. Credit cannot be withdrawn.",
        "Enter your Monument Bank sort code. A sort code saved in Settings fills in here. If you have not saved one, type it each time.",
        "Press <b>Request withdrawal</b>.",
        "The diamonds are held until a head admin sends them and marks the withdrawal paid."
      ])}
      <h2 id="transfer">Transfer</h2>
      <p>A transfer sends diamonds from your wallet to another CivShops user. It does not need a head admin check.</p>
      ${steps([
        "Press <b>Transfer</b>.",
        "Enter the other player's CivShops username.",
        "Enter the amount, up to your diamond balance. Decimals up to 2 places are fine. Credit cannot be transferred.",
        "Press <b>Send diamonds</b>. The diamonds leave your wallet and arrive in theirs straight away."
      ])}
      <h2 id="history">History</h2>
      <p>Requests and history are on the same page. Statuses include Waiting, Credited, Paid, Rejected, and Cancelled. A staff note appears when a head admin leaves one. If a deposit stays waiting, the payment still needs a head admin check.</p>
      <p>A delivery payment, payout, refund, or PFA fee in the history lists the goods, the delivery, the PFA delivery cut, and the PFA order cut for that job.</p>`
  },
  {
    slug: "free-diamonds",
    group: "Buying",
    title: "Free diamonds",
    blurb: "Promo tasks for accounts created from 23 December, through 15 January.",
    icon: "gem",
    cover: "wallet.jpg",
    body: `
      <p class="guide-lead">Accounts created from 23 December can earn free diamonds through 15 January. Finished tasks add credit to the wallet. Credit pays for orders first and cannot be withdrawn.</p>
      ${shot("wallet.jpg", "Wallet page where promo tasks are listed", "The tasks appear on the wallet after you log in and link Discord and Minecraft.")}
      ${toc([["who", "Who can earn them"], ["tasks", "The tasks"], ["pay", "When they pay"], ["spend", "Spending the credit"]])}
      <h2 id="who">Who can earn them</h2>
      <ul>
        <li>The account must be created from 23 December.</li>
        <li>The promo runs through 15 January.</li>
        <li>You need to log in to see the tasks. The wallet still asks you to link Discord and Minecraft.</li>
        <li>Linking Discord and Minecraft is itself one of the tasks.</li>
      </ul>
      <h2 id="tasks">The tasks</h2>
      ${shot("verify.jpg", "CivShops verify page", "Linking Discord and Minecraft is the first promo task.")}
      <p>The wallet page lists each task, whether it is done, and any progress:</p>
      <ul>
        <li>Link Discord and Minecraft: 3 diamonds. See <a href="../verify/">Connect Discord and Minecraft</a>.</li>
        <li>Set up a shop: 2 diamonds. See <a href="../run-a-shop/">Create a shop</a>.</li>
        <li>Download the mod and scan 10 shops: 3 diamonds. The wallet shows the scan count out of 10. See <a href="../scan/">Scan shops with the mod</a>.</li>
        <li>Deposit 10 diamonds into your wallet: 2 diamonds. The wallet shows how many deposited diamonds count so far. A deposit counts after a head admin credits it.</li>
        <li>Order something on CivShops: 2 diamonds. See <a href="../ordering/">Order from the basket</a>.</li>
      </ul>
      <h2 id="pay">When they pay</h2>
      <p>Rewards are added automatically when the task is done. You do not press a claim button. The home page can show a free-diamonds banner while the promo is open, with a link to the wallet. If a task is done and the credit is not there yet, refresh the wallet.</p>
      <h2 id="spend">Spending the credit</h2>
      <p>Promo credit is used first when you place an order. It cannot be withdrawn. The credit line on the wallet appears once the balance is above zero. See <a href="../wallet/">Wallet, deposits, and withdrawals</a>.</p>`
  },
  {
    slug: "become-courier",
    group: "Delivering",
    title: "Become a courier",
    blurb: "Apply on the PFA Discord, then open the courier board.",
    icon: "delivery",
    cover: "courier-apply.jpg",
    body: `
      <p class="guide-lead">Courier applications are done on the PFA Discord. There is no application form on the website.</p>
      ${shot("courier-apply.jpg", "Apply to be a courier tab", "Deliveries points you to the Discord thread and the invite.")}
      ${toc([["before", "Before you apply"], ["apply", "Apply"], ["after", "After you are a courier"]])}
      <h2 id="before">Before you apply</h2>
      ${shot("verify.jpg", "CivShops verify page", "Link the same Discord you will apply with, and save your Minecraft name.")}
      ${steps([
        "Create a CivShops account.",
        "Connect Discord and Minecraft. The Discord you apply with must be the Discord linked to that CivShops account.",
        "Install the CivShops mod. You will need it to claim and finish jobs. See <a href=\"../mod/\">Install the CivShops mod</a>.",
        "Join CivMC with the mod logged in, so you already know the mod works before the first job."
      ])}
      ${shot("mod.jpg", "CivShops mod download page", "Download the jar for your Minecraft version before the first job.")}
      <h2 id="apply">Apply</h2>
      ${steps([
        "Join the Discord with the Discord button, or this invite: <a href=\"https://discord.com/invite/cNHvQb567c\">https://discord.com/invite/cNHvQb567c</a>.",
        "Open the <a href=\"https://discord.com/channels/1547194944253460501/1547194946044305426/1585309163666415708\">courier application thread</a>. The same link is on Deliveries, under <b>Apply to be a courier</b>.",
        "Apply in that thread.",
        "A head admin makes the linked CivShops account a courier and gives the Discord courier role."
      ])}
      <div class="guide-note">Apply with the Discord account that is linked on CivShops. A head admin matches the application to that link. If Discord is not linked, connect it before you apply.</div>
      <h2 id="after">After you are a courier</h2>
      <p>Open <a href="../../deliveries/">Deliveries</a>. The <b>Courier board</b> tab appears once the account is a courier. The Apply tab is hidden for couriers. Your courier rating is shown on Deliveries.</p>
      <p>Read <a href="../couriers/">Do a courier job</a> before you claim one. For a store order you also need diamonds in game to buy the goods. Pay is what the delivery earns. The job also shows Paid back for items, which is the amount you get back for buying the goods.</p>`
  },
  {
    slug: "couriers",
    group: "Delivering",
    title: "Do a courier job",
    blurb: "Claim a job, buy or collect the order, deliver it, and finish.",
    icon: "map",
    cover: "deliveries.jpg",
    body: `
      <p class="guide-lead">This guide is for CivShops couriers. Store orders are delivered to the buyer's mailbox. You buy or collect the order, carry it to the drop-off, and mark the job finished. Shop owners who deliver their own orders should use <a href="../shop-delivery/">Deliver your own shop orders</a>.</p>
      ${shot("deliveries.jpg", "Deliveries page", "Jobs live on Deliveries. After you are a courier, a Courier board tab appears next to My deliveries.")}
      ${toc([["before", "Before you start"], ["claim", "Find and claim a job"], ["job", "Do the job"], ["short", "Short stock"], ["cancel", "Cancel a job"], ["waypoints", "Waypoints"], ["tracking", "Tracking"], ["deadline", "If a finish deadline is missed"]])}
      <h2 id="before">Before you start</h2>
      ${steps([
        "Have a CivShops account with Discord and Minecraft linked.",
        "Apply to be a courier on the PFA Discord: <a href=\"https://discord.com/channels/1547194944253460501/1547194946044305426/1585309163666415708\">application thread</a>. Join the Discord first if you need to: <a href=\"https://discord.com/invite/cNHvQb567c\">https://discord.com/invite/cNHvQb567c</a>.",
        "Install the CivShops mod for your Minecraft version: <a href=\"../../mod/\">mod page</a>.",
        "Log in to the mod with the same CivShops account, and join CivMC with the mod running.",
        "For a store order, bring enough diamonds to buy the goods. Pay is what the delivery earns. The job also shows Paid back for items, which is the amount you get back for buying the goods. The Discord job post uses the same Pay and Paid back for items amounts. The 5% PFA order fee is paid by the buyer."
      ])}
      ${shot("mod.jpg", "CivShops mod download page", "Claim and finish need the mod running. Pick the jar for the Minecraft version you launch.")}
      <h2 id="claim">Find and claim a job</h2>
      ${steps([
        "Open <a href=\"../../deliveries/\">Deliveries</a> and sign in.",
        "Open the <b>Courier board</b> tab. That tab appears once your account is a courier.",
        "Each open job shows the Pay, the pickup, the drop-off city, the distance, and the items.",
        "Open the job page to see the full route, coordinates, and item list.",
        "You must be in game with the CivShops mod running to claim. If the site says the mod is offline, join CivMC with the mod logged in, wait a moment, and refresh.",
        "Press <b>Claim</b>. The job moves to your active jobs and the job page opens.",
        "You cannot claim a job you placed, a job you are receiving, or a job from your own shop."
      ])}
      <h2 id="job">Do the job</h2>
      <p>A claimed job has three stages. The job page shows the current stage and the deadline countdown.</p>
      <h3>Stage 1 — Reach pickup</h3>
      <p>You have 30 minutes from the claim to get within 150 blocks of the pickup, with the mod running. The site marks the pickup reached when you enter that range. You do not press a button for this.</p>
      <p>If you miss the 30 minutes, the job is released for another courier, you cannot reclaim it, and you receive a strike.</p>
      <h3>Stage 2 — Reach drop-off</h3>
      <p>After pickup, take the order to the drop-off. Get within 150 blocks of the drop-off with the mod running. The job page marks the drop-off reached when you enter that range.</p>
      <p>The finish deadline starts at 3 hours from the claim. If you reach pickup late in the 30-minute window, the deadline is extended so you still have 2 hours 30 minutes after pickup. Follow the countdown on the job page.</p>
      <h3>Stage 3 — Finish</h3>
      <p>Finish stays locked until the site has recorded both the pickup and the drop-off, and the mod is running. When the delivery is complete, press <b>Finish / delivered</b> on the job page or on the job in the mod.</p>
      <p>Keep the mod running until you press Finish. The site treats the mod as offline if it has not checked in for 3 minutes. Put the items in the buyer's mailbox before you finish.</p>
      <h2 id="short">Short stock</h2>
      <p>Use this only after you have reached pickup and drop-off, and only when the store did not have the full order.</p>
      ${steps([
        "Do not press <b>Finish / delivered</b>.",
        "Press <b>Short stock…</b>.",
        "If the job lists a pack count, enter how many packs you actually bought and delivered. The count must be at least 1 and no more than the packs ordered.",
        "If the job does not list packs, enter how many diamonds of goods you actually bought and delivered.",
        "Confirm. The buyer is refunded for the missing goods, and you are paid for what you delivered."
      ])}
      <p>If you could not get any of the order, cancel the job instead of finishing it.</p>
      <h2 id="cancel">Cancel a job</h2>
      ${steps([
        "On the job page, press <b>Cancel</b>.",
        "Choose a reason: <b>No items at pickup</b>, or <b>Other</b>. Other needs a short note.",
        "The job goes back on the board for another courier. You cannot reclaim it."
      ])}
      <p>You can cancel at any point while the job is yours. If you cancel for Other more than 15 minutes after claiming, a head admin is asked to review it and can change your courier rating. Your rating is shown on the deliveries page.</p>
      <h2 id="waypoints">Waypoints</h2>
      <p>On the job page in the mod, use Pickup and Drop-off to set waypoints. The mod uses Xaero's Minimap when it is installed, then CivModern. If neither can create the waypoint, the coordinates are copied so you can paste them.</p>
      <h2 id="tracking">Tracking</h2>
      <p>While you are on a claimed job, the mod sends your coordinates, inventory, and item drops to CivShops. The same tracking runs when you are a courier within 150 blocks of a registered post office. A red dot on screen means tracking is on.</p>
      <p>Outside those times, the mod only checks in so the site knows it is running. It does not send your coordinates then. Tracking only runs while you are connected to CivMC.</p>
      <h2 id="deadline">If a finish deadline is missed</h2>
      <p>If the finish deadline passes, you receive a strike and staff are alerted. Watch the countdown on the job page and finish before it runs out.</p>
      <p>Pay for a finished job goes to your wallet.</p>`
  },
  {
    slug: "shop-delivery",
    group: "Delivering",
    title: "Deliver your own shop orders",
    blurb: "Turn on shop delivery, set the fee, and finish the job yourself.",
    icon: "store",
    cover: "self-delivery.jpg",
    body: `
      <p class="guide-lead">A shop owner can deliver their own store orders instead of leaving them for a courier. This is separate from being a courier. You only deliver orders for your shops.</p>
      ${shot("self-delivery.jpg", "Shop delivery settings on My shops", "Turn on Deliver my store orders myself, then set the fee and the minimum.")}
      ${toc([["before", "Before you turn it on"], ["on", "Turn it on"], ["order", "When an order comes in"], ["finish", "Finish the delivery"]])}
      <h2 id="before">Before you turn it on</h2>
      <ul>
        <li>You need an account with Discord and Minecraft linked, and at least one shop.</li>
        <li>Install the CivShops mod and keep it running while you deliver. Finish stays locked while the mod is offline.</li>
        <li>These settings apply to every shop you own.</li>
      </ul>
      <h2 id="on">Turn it on</h2>
      ${steps([
        "Open <a href=\"../../dashboard/\">My shops</a>.",
        "Check <b>Deliver my store orders myself</b>.",
        "Choose the delivery fee. <b>Free</b> charges the buyer 0 diamonds. <b>Flat fee</b> charges the number you enter. <b>Formula %</b> uses the normal distance and base pay, multiplied by your percent. 100% is the standard rate.",
        "The delivery fee is capped at 25 diamonds.",
        "Set <b>Minimum cost for delivery</b>. Orders under that amount are delivered by a courier instead of you. 0 means you deliver every order.",
        "Press <b>Save delivery settings</b>."
      ])}
      <h2 id="order">When an order comes in</h2>
      ${shot("deliveries.jpg", "CivShops deliveries page", "Open the assigned job on Deliveries. Shop owners who deliver their own orders also get the Courier board.")}
      <ul>
        <li>You get a Discord ping that you are the courier.</li>
        <li>The job is assigned to you as soon as the order is placed. Another courier cannot claim it.</li>
        <li>Open it on <a href="../../deliveries/">Deliveries</a>. The Courier board tab also appears for shop owners who deliver their own orders.</li>
        <li>The default window is 48 hours. A listing order can give you 72 hours or 7 days. If the window ends, the buyer is refunded.</li>
      </ul>
      <p>Shop delivery does not use the courier 30-minute pickup race. You have the finish window to collect the order and deliver it. The buyer sees the quote as shop owner delivery when the order meets your minimum.</p>
      <h2 id="finish">Finish the delivery</h2>
      ${shot("mod.jpg", "CivShops mod download page", "Finish stays locked while the mod is offline. Keep the matching jar running until the delivery is recorded.")}
      ${steps([
        "Keep the CivShops mod running and logged in.",
        "Collect the order from your shop. Get within 150 blocks. The site marks the pickup when you enter that range.",
        "Take it to the buyer's mailbox, again within 150 blocks.",
        "Put the items in the mailbox.",
        "Press <b>Finish / delivered</b> on Deliveries or in the mod. Use <b>Short stock</b> if you could not supply the full order."
      ])}
      <p>The buyer sees the job as a shop delivery and can follow it on Deliveries. Keep the mod running until Finish is recorded. The site treats the mod as offline if it has not checked in for 3 minutes.</p>`
  },
  {
    slug: "run-a-shop",
    group: "Selling",
    title: "Create a shop",
    blurb: "Add a shop with a name, city, nation, and coords.",
    icon: "plus",
    cover: "new-shop.jpg",
    body: `
      <p class="guide-lead">Connect Discord and Minecraft first. Then open <a href="../../dashboard/">My shops</a>. A shop is the page buyers open. Listings are added after the shop exists, unless you import the shop and listings together.</p>
      ${shot("dashboard.jpg", "My shops page", "Shop settings are at the top. Import from a file sits below them, then New shop.")}
      ${toc([["ways", "Two ways to start"], ["form", "Fill in the shop"], ["after", "After the shop exists"]])}
      <h2 id="ways">Two ways to start</h2>
      <ul>
        <li>To create the shop and every listing at once, use <a href="../import-a-shop/">Import a shop from a file</a>. The import panel is on My shops, below Shop settings.</li>
        <li>To create the shop by hand, press <b>New shop</b>.</li>
      </ul>
      ${shot("new-shop.jpg", "New shop form", "Set the search name, city, nation, and coords. A fancy name is optional.")}
      <h2 id="form">Fill in the shop</h2>
      ${steps([
        "Enter the shop name people will search.",
        "Pick the city and nation.",
        "Enter X and Z for the shop. Auto stock updates need those coords.",
        "Optional: a fancy name and a description. Colour codes work, such as <code>&amp;6</code> for gold, <code>&amp;l</code> for bold, and <code>&amp;r</code> to reset. The form shows a preview.",
        "Optional: a Find me line, such as the floor or the entrance.",
        "Optional: use an item as the icon, or upload a PNG, JPEG, or WebP picture. The default icon is a chest. An upload replaces the item icon.",
        "Press <b>Create shop</b>."
      ])}
      <h2 id="after">After the shop exists</h2>
      <p>Add listings. That is <a href="../listings/">Listings, stock, and groups</a>. A shop with no listings does not show up as a useful search result. Shop settings at the top of My shops, including auto stock and self delivery, apply to every shop you own.</p>
      <p>Open the public shop page and check the name, coords, and icon. Buyers find the shop from Find shops once it has listings.</p>`
  },
  {
    slug: "listings",
    group: "Selling",
    title: "Listings, stock, and groups",
    blurb: "Add what the shop buys and sells, group the listings, and keep stock current.",
    icon: "table",
    cover: "dashboard.jpg",
    body: `
      <p class="guide-lead">On <a href="../../dashboard/">My shops</a>, open your shop. Each listing is one exchange: what you buy, then what you sell.</p>
      ${shot("dashboard.jpg", "My shops page", "Open My shops to add a shop, then add its listings, groups, and stock.")}
      ${toc([["add", "Add a listing"], ["prices", "Alternate prices"], ["groups", "Groups"], ["stock", "Stock"], ["coords", "Listing coords"]])}
      <h2 id="add">Add a listing</h2>
      ${steps([
        "Press <b>+</b> on the shop, or on a group.",
        "Set the amount and item you are buying, then the amount and item you are selling.",
        "Leave the unit blank for single items, or set CI or CS.",
        "Set stock to the number of exchanges left. Leave stock blank for unlimited.",
        "Press <b>Add listing</b>."
      ])}
      <p>The buy side is what the customer gives the shop. The sell side is what the customer receives. For a shop that sells diamond pickaxes for diamonds, the buy side is the diamonds and the sell side is the pickaxe. Check the public shop page after you save, so the exchange reads the way you meant.</p>
      <h2 id="prices">Alternate prices</h2>
      <p>A listing can have up to 3 prices in total. Use <b>+ Alt price</b> when the buyer can pay any one of those prices for the same item. Each price is a full buy side. The sell side stays the same.</p>
      <h2 id="groups">Groups</h2>
      ${steps([
        "Press <b>Add group</b> to split the shop, for example tools and food.",
        "Drag listings and groups into the order buyers should see.",
        "A group can have its own icon. You can rename a group or clear the icon."
      ])}
      <p>Groups are only a layout. They do not change the price or the stock. Buyers use the group list on the shop page to jump to a section.</p>
      ${shot("shop.jpg", "Groups and listings on a shop page", "Buyers see the groups on the left and each exchange, rate, and stock on the listing.")}
      <h2 id="stock">Stock</h2>
      <p>Edit stock on the listing when you restock or sell out. Blank stock means unlimited. Buyers see out-of-stock rows faded, and they can hide them with In stock only. An order needs the stock to cover the quantity.</p>
      <p>If <b>Auto stock updates</b> is on, the mod updates stock for your shops when you are near them. Auto stock needs the shop X and Z. The setting applies to every shop you own.</p>
      <h2 id="coords">Listing coords</h2>
      <p>A listing can have its own X and Z. Leave those blank to use the shop coords. Use listing coords when one chest is away from the shop sign. Search and the shop page use those coords for that listing.</p>`
  },
  {
    slug: "import-a-shop",
    group: "Selling",
    title: "Import a shop from a file",
    blurb: "Turn a Discord ad or price list into a shop and all its listings.",
    icon: "file",
    cover: "import.jpg",
    body: `
      <p class="guide-lead">Import creates the shop and the listings in one go. Discord and Minecraft must be connected. On <a href="../../dashboard/">My shops</a>, the import panel is below Shop settings. It opens <a href="../../import/">Import a shop</a>, which has the Gemini skill and the example file.</p>
      ${shot("dashboard.jpg", "Import from a file on My shops", "On My shops, Import from file sits below Shop settings.")}
      ${toc([["before", "Before you start"], ["file", "Make the file"], ["upload", "Upload it"], ["after", "After the import"]])}
      <h2 id="before">Before you start</h2>
      <ul>
        <li>Log in and connect Discord and Minecraft.</li>
        <li>Have a Google account for the Gemini skill.</li>
        <li>Collect the shop name, city, nation, coords, directions, and the full price list.</li>
        <li>Decide the buy and sell side of each exchange before you paste the list, so the skill has a clear price for each row.</li>
      </ul>
      <h2 id="file">Make the file</h2>
      ${shot("import.jpg", "Import a shop page", "Open the skill, give it your store info, then upload or paste the JSON.")}
      ${steps([
        "Press <b>Open the Gemini skill</b>. Add the CivShops Store Importer skill.",
        "Paste everything you have: Discord ad, price list, coordinates, directions.",
        "The skill replies with a JSON block. Save it as a <code>.json</code> file, or copy the block.",
        "If you want to see the format first, download the example file from the import page."
      ])}
      <h2 id="upload">Upload it</h2>
      ${steps([
        "Drop the file on the import page, press <b>Choose File</b>, or open <b>paste the JSON instead</b>.",
        "Review the shop and the listings. Fix anything the page flags.",
        "Create the shop."
      ])}
      <div class="guide-note">The review step is the place to catch a swapped buy and sell side, a missing city, or a listing the skill skipped. Fix those before you create the shop.</div>
      <h2 id="after">After the import</h2>
      <p><a href="../../import/example.json" download="civshops-example-shop.json">Download an example file</a> if you want the format on its own. After import, open My shops and check stock, groups, coords, and the public shop page. You can still edit any listing by hand. See <a href="../listings/">Listings, stock, and groups</a>.</p>`
  },
  {
    slug: "alerts",
    group: "Selling",
    title: "Shop alerts",
    blurb: "See stale listings, prices far above market, and restock needs.",
    icon: "bell",
    cover: "settings.jpg",
    body: `
      <p class="guide-lead">Owner alerts appear at the top of <a href="../../dashboard/">My shops</a>. They warn about stale listings, prices far above market, and restock needs. They are for the shop owner. Buyers do not see them.</p>
      ${shot("settings.jpg", "Owner alerts on the settings page", "Settings turns owner alerts on or off. Ignore snoozes one alert for 7 days.")}
      ${toc([["see", "Where alerts show"], ["toggle", "Turn alerts on or off"], ["ignore", "Ignore an alert"], ["fix", "What to do with an alert"]])}
      <h2 id="see">Where alerts show</h2>
      ${shot("dashboard.jpg", "My shops page", "Owner alerts appear at the top of My shops when a listing needs attention.")}
      <p>Open My shops while logged in as the owner. Alerts sit above the shop list when something needs attention. A stale listing has not been updated in a while. A price alert means the listing is far above the market rate. A restock alert means stock is low or empty.</p>
      <h2 id="toggle">Turn alerts on or off</h2>
      ${steps([
        "Open <a href=\"../../settings/\">Settings</a>.",
        "Find <b>Owner alerts</b>.",
        "Check or uncheck <b>Enable owner alerts on My shops</b>.",
        "Press <b>Save settings</b>."
      ])}
      <p>Turning alerts off hides the warnings. It does not change any listing.</p>
      <h2 id="ignore">Ignore an alert</h2>
      <p>Ignore snoozes one alert for 7 days. The alert comes back after that if the problem is still there, or when you edit the listing. You can also ignore every alert at once. Stale and price alerts come back after 7 days, or when you edit the listing.</p>
      <h2 id="fix">What to do with an alert</h2>
      <p>An alert does not change the listing. Fix the price or the stock on My shops, or update the listing so the stale warning clears. After the edit, the matching alert should leave the top of the page. See <a href="../listings/">Listings, stock, and groups</a>.</p>`
  },
  {
    slug: "mod",
    group: "In game",
    title: "Install the CivShops mod",
    blurb: "Download the Fabric jar for your Minecraft version and log in.",
    icon: "download",
    cover: "mod.jpg",
    body: `
      <p class="guide-lead">The mod adds the directory inside Minecraft. It needs Fabric and Fabric API. CivShops 1.1.8 is the current release, for Minecraft 1.21 through 26.4.1. CivMC uses 1.21.11 and Java 21. The 26.x jars need Java 25.</p>
      ${shot("mod.jpg", "CivShops mod download page", "Pick the Minecraft version, then download the jar. The table also shows the loader and Java version.")}
      ${toc([["install", "Install"], ["login", "Log in"], ["who", "Who needs it running"], ["can", "What the mod can do"]])}
      <h2 id="install">Install</h2>
      ${steps([
        "Install Fabric for your Minecraft version.",
        "Open the <a href=\"../../mod/\">mod page</a>.",
        "Pick that Minecraft version. One jar covers the range in its name.",
        "Download the CivShops jar and Fabric API.",
        "Put both jars in the mods folder.",
        "Start the game."
      ])}
      <div class="guide-note">Use the jar for the Minecraft version you actually launch. CivMC 1.21.11 uses the 1.21.11 jar and Java 21. A 26.x client needs the matching 26.x jar and Java 25.</div>
      <h2 id="login">Log in</h2>
      <p>Log in with your CivShops account from the mod menu. Use the same username and password as the website. The mod uses that account for favourites, shop edits, scans, and delivery jobs.</p>
      ${extShot("https://cdn.modrinth.com/data/cached_images/60cb2d6a24cdcea1930755df292b60fa5b70806e.png", "CivShops mod home page", "Inside Minecraft, the mod home page lists shops the same way the website does.")}
      <h2 id="who">Who needs it running</h2>
      <p>Couriers and shop owners who deliver orders need the mod running to claim or finish a job. The site treats the mod as offline if it has not checked in for 3 minutes. Join CivMC with the mod logged in, then refresh Deliveries. The website is still the easier place to set up a shop.</p>
      <h2 id="can">What the mod can do</h2>
      <p>You can search, open shops, view the market, set a waypoint, favourite, comment, review, and edit a shop. Scanning an item exchange is covered in <a href="../scan/">Scan shops with the mod</a>. Courier waypoints and tracking are covered in <a href="../couriers/">Do a courier job</a>.</p>`
  },
  {
    slug: "scan",
    group: "In game",
    title: "Scan shops with the mod",
    blurb: "Using an exchange updates stock, or creates an unknown listing.",
    icon: "scan",
    cover: "mod.jpg",
    body: `
      <p class="guide-lead">With the mod running and logged in, use an item exchange in game. CivShops reads the chat and your coordinates and matches that exchange to a listing.</p>
      ${extShot("https://cdn.modrinth.com/data/cached_images/84ce5bd24b9bb96230ee2a87a8fd42d70a2ec38a.png", "Item exchange chat used by the CivShops shop scanner", "The scanner uses the exchange chat and your coordinates.")}
      ${toc([["does", "What a scan does"], ["own", "Your own shops"], ["promo", "Free diamonds"], ["miss", "If a scan does not count"]])}
      <h2 id="does">What a scan does</h2>
      <ul>
        <li>If the listing exists, the stock updates.</li>
        <li>If nothing matches, CivShops creates an unknown listing. Unknown listings are not fully confirmed. They are deleted after 7 days with no update.</li>
        <li>A shop owner can replace an unknown listing by adding the real listing on My shops.</li>
      </ul>
      <p>Buyers can hide unknown listings with <b>Exclude unknown listings</b> in Filters. The market includes them by default, and those listings may skew the rate.</p>
      <h2 id="own">Your own shops</h2>
      <p>Auto stock updates, on My shops, let the mod update stock for your own shops when you are near them and use the exchange. The shop needs X and Z saved. The setting applies to every shop you own.</p>
      <h2 id="promo">Free diamonds</h2>
      <p>The free-diamond task asks you to download the mod and scan 10 shops. The wallet page shows how many scans are counted. Each accepted scan adds to that count. See <a href="../free-diamonds/">Free diamonds</a>.</p>
      <h2 id="miss">If a scan does not count</h2>
      ${shot("mod.jpg", "CivShops mod download page", "The scan needs the mod running and logged in, using the jar for your Minecraft version.")}
      <ul>
        <li>The mod must be running, and you must be logged in with the Minecraft name saved on the CivShops account.</li>
        <li>The exchange chat has to include the trade. Donations and exchanges with no output are ignored.</li>
        <li>Very old chat is ignored. Use the exchange while the mod is running.</li>
        <li>Stand at the exchange so the coordinates match the shop.</li>
      </ul>`
  },
  {
    slug: "market",
    group: "In game",
    title: "Market prices",
    blurb: "See unenchanted buy and sell rates for the server, a nation, or a city.",
    icon: "chart",
    cover: "market.jpg",
    body: `
      <p class="guide-lead"><a href="../../market/">Market</a> shows unenchanted rates from public shops. Enchanted listings are left out of these rates. Use the market to see whether a shop price is usual, then open Find shops to buy.</p>
      ${shot("market.jpg", "CivShops market page", "Pick a nation or city, filter items, and open an item for its rate.")}
      ${toc([["choose", "Choose the market"], ["lists", "Movers and market lists"], ["item", "Open an item"], ["unknown", "Unknown listings"]])}
      <h2 id="choose">Choose the market</h2>
      ${steps([
        "Set <b>Market for</b> to all nations, one nation, or one city.",
        "Filter by item name, such as bread or blaze rod.",
        "Show prices as diamonds per item, or diamonds per stack of 64."
      ])}
      <p>The item table lists the sell rate, the buy rate, the spread, and how many shops are behind the rate. Tap a column name to sort. On a phone, the spread and shop count sit under the item name. A dash means that side has no unenchanted listing in the current market.</p>
      <p>The usual range leaves out a price that is more than 4 times the median, or less than a quarter of it, when at least 3 shops remain. One unknown chest counts once, using its newest scan.</p>
      <h2 id="lists">Movers and market lists</h2>
      <p><b>Movers</b> on the market page shows the top 3 items whose sell rate changed. It uses about 7 days when that history was saved under the current rules. Until then, it compares with the earliest saved day that matches today's market, and the heading says which day that is. Press <b>Show all</b> to see the rest.</p>
      <p><a href="../../market/lists/">Wide spreads and thin markets</a> is a separate list. Wide spreads are items with a big gap between shop prices. Thin markets are items with fewer than 3 shops.</p>
      ${shot("market-item.jpg", "Market detail for chest", "An item shows the sell rate, the buy rate, and the shops behind it.")}
      <h2 id="item">Open an item</h2>
      <p>Open an item to see what shops are selling it for and what shops are buying it for, plus the usual range and the shop count. <b>Shops selling</b> and <b>Shops buying</b> open Find for that item. The same market is in the mod.</p>
      <p>The history graph keeps three controls apart. <b>History</b> picks 2 weeks, 30 days, 90 days, or all saved days. <b>Price</b> picks <b>Selling for</b>, <b>Buying at</b>, or <b>Both</b>. Selling and buying use separate scales. <b>Both</b> stacks the two graphs. <b>Compare listings</b> is a separate switch. It draws a line for each available listing on the side you are viewing. Shops with the same price share a line, and tapping that line shows the stores. The market price stays as a green line with a white outline.</p>
      <h2 id="unknown">Unknown listings</h2>
      <p>The market includes unknown listings by default. Those listings came from a scan and were never claimed by the owner. They may skew the rate. <b>Shops buying</b> and <b>Shops selling</b> open Find with those listings included. Open Filters and check <b>Exclude unknown listings</b> if you want prices only from shops that listed the item themselves.</p>`
  },
  {
    slug: "profile",
    group: "Account",
    title: "Your profile",
    blurb: "Picture, bio, shops, courier stats, and activity.",
    icon: "user",
    cover: "profile.jpg",
    body: `
      <p class="guide-lead">Open the sidebar and tap your name. That is your public profile. Other players can open it too.</p>
      ${shot("profile.jpg", "A CivShops profile", "The profile shows the name, linked accounts, and tabs for shops or courier stats.")}
      ${toc([["shows", "What the profile shows"], ["edit", "Edit it"], ["shops", "Shops and reviews"], ["courier", "Courier"], ["follow", "Follow"]])}
      <h2 id="shows">What the profile shows</h2>
      <ul>
        <li>Login username and Minecraft name.</li>
        <li>Discord, or not set.</li>
        <li>Pronouns, timezone, member since, and last seen.</li>
        <li>Shop or courier stats, depending on the tab.</li>
        <li>Tags such as verified or staff, when those apply.</li>
      </ul>
      <p>The verified tag is the public badge. It is separate from connecting Discord and Minecraft. A head admin adds the badge.</p>
      <h2 id="edit">Edit it</h2>
      ${shot("profile-edit.jpg", "CivShops profile editor", "The pencil opens the editor for bio, pronouns, and timezone.")}
      <p>You can set a picture, timezone, pronouns, and bio. Colour and format codes work in the bio. The pencil button on your own profile opens the editor. Other players see the saved profile. They do not see your settings, wallet, or favourites.</p>
      <h2 id="shops">Shops and reviews</h2>
      <p>The name, picture, and bio stay at the top. Below that, tabs switch the stats. <b>Shops</b> shows shop count, listing count, shop rating, and how quiet the listings have been. The profile lists the shops that account owns. Open a shop from there. <b>Reviews written</b> shows reviews that person left on other shops. A shop link opens the Shops tab. If the person has no public shops, visitors do not see that tab.</p>
      <h2 id="courier">Courier</h2>
      <p>If the person is a courier, or has finished courier jobs, the profile also has a <b>Courier</b> tab. It shows the courier rating and how many courier jobs they have delivered. A courier name on a delivery opens that tab. Job claiming and job details stay on Deliveries.</p>
      <h2 id="follow">Follow</h2>
      ${shot("profile-follow.jpg", "Follow button on a CivShops profile", "Other players use Follow on your profile. The follower count is public.")}
      <p>Other players can follow you. The follower count is public. Your own follow list stays on <a href="../../favourites/">Favourites</a>. Use the flag on a profile to report the person if the problem is the player rather than a shop.</p>`
  },
  {
    slug: "settings",
    group: "Account",
    title: "Settings",
    blurb: "Theme, password, sort code, drop-off, owner alerts, and deletion.",
    icon: "settings",
    cover: "settings.jpg",
    body: `
      <p class="guide-lead">Open <a href="../../settings/">Settings</a> from the sidebar. Press <b>Save settings</b> after you change the sort code, drop-off, or alerts. Password and colour mode save with their own buttons.</p>
      ${shot("settings.jpg", "CivShops settings page", "Settings holds appearance, password, sort code, drop-off, owner alerts, and deletion.")}
      ${toc([["appearance", "Appearance"], ["password", "Password"], ["sort", "Monument Bank sort code"], ["drop", "Default delivery drop-off"], ["alerts", "Owner alerts"], ["delete", "Account and data"]])}
      <h2 id="appearance">Appearance</h2>
      <p><b>Colour mode</b> switches dark and light. The choice stays on this browser.</p>
      <h2 id="password">Password</h2>
      <p>Enter a new password of at least 8 characters and press <b>Change password</b>. Use the new password on the website and in the mod. If you cannot log in at all, use <a href="../password/">Log in and reset a password</a>.</p>
      <h2 id="sort">Monument Bank sort code</h2>
      ${shot("settings-lower.jpg", "Lower half of CivShops settings", "Sort code, default drop-off, owner alerts, and account deletion are further down Settings.")}
      <p>This is optional. Saved here, it fills in when you withdraw. You can also type a sort code on the wallet page. Use your own sort code, the one a head admin should send diamonds to.</p>
      <h2 id="drop">Default delivery drop-off</h2>
      <p>This autofills checkout. Pick a city. If that city has a registered drop-off P.O., choose it. Otherwise enter mailbox coords. You can still change the drop-off in the basket before you place an order.</p>
      <h2 id="alerts">Owner alerts</h2>
      <p>Turn the warnings on My shops on or off. Ignore snoozes an alert for 7 days. See <a href="../alerts/">Shop alerts</a>. This setting only matters if you own a shop.</p>
      <h2 id="delete">Account and data</h2>
      <p><b>Request account and data deletion</b> asks an admin to remove the account, shops, listings, comments, reviews, and uploads. Nothing is deleted until an admin reviews the request. Use this only if you want the account removed.</p>`
  },
  {
    slug: "notifications",
    group: "Account",
    title: "Notifications",
    blurb: "Read order, wallet, sale, and shop alerts.",
    icon: "bell",
    cover: "notifications.jpg",
    body: `
      <p class="guide-lead">The bell in the top bar opens <a href="../../notifications/">Notifications</a>. The badge is the unread count. You need to be logged in.</p>
      ${shot("notifications.jpg", "CivShops notifications page", "Unread notes are marked until you open or clear them.")}
      ${toc([["read", "Read the inbox"], ["what", "What shows up"], ["discord", "Discord pings"]])}
      <h2 id="read">Read the inbox</h2>
      ${steps([
        "Open the bell.",
        "Use <b>Unread</b> or <b>All</b>.",
        "Open a note to jump to the job, the wallet, or the shop.",
        "Press <b>Mark all read</b> when you have caught up."
      ])}
      <p>An empty unread list says you are all caught up. <b>All</b> still shows notes you already opened.</p>
      <h2 id="what">What shows up</h2>
      <ul>
        <li>Delivery updates, such as a job being claimed, picked up, or finished.</li>
        <li>Sale invites.</li>
        <li>Wallet checks, such as a deposit being credited or a withdrawal being paid.</li>
        <li>Shop alerts for owners.</li>
      </ul>
      <p>Open the note when you need the job page or the wallet. The inbox is the site record. It does not replace checking the mailbox after a delivery is marked finished.</p>
      <h2 id="discord">Discord pings</h2>
      ${shot("verify.jpg", "CivShops verify page", "Connect Discord on Verify if you want order, delivery, and wallet pings there.")}
      <p>Some of the same events also go to Discord, if Discord is linked. Password reset goes to Discord as well. Connect Discord on the verify page if you want those pings. See <a href="../verify/">Connect Discord and Minecraft</a>.</p>
      <p>If a delivery note opens the wrong place, go to <a href="../../deliveries/">Deliveries</a> and open the job from My deliveries. If a wallet note is about a waiting deposit, the diamonds appear only after a head admin credits that deposit.</p>`
  },
  {
    slug: "account",
    group: "Account",
    title: "Account overview",
    blurb: "Where profile, settings, notifications, and login guides live.",
    icon: "user",
    cover: "profile.jpg",
    body: `
      <p class="guide-lead">Account pages are in the sidebar after you log in. Use this page to find the right guide. The wallet and ordering need an account. After login, connect Discord and Minecraft before you deposit or place an order.</p>
      ${shot("settings.jpg", "CivShops settings page", "Settings is one of the account pages in the sidebar.")}
      ${toc([["start", "Start the account"], ["pages", "Account pages"], ["money", "Wallet and orders"], ["help", "If something is locked"]])}
      <h2 id="start">Start the account</h2>
      <ul>
        <li><a href="../sign-up/">Sign up</a> creates the account with Discord, or with a login username and password.</li>
        <li><a href="../verify/">Connect Discord and Minecraft</a> unlocks shops, comments, reviews, the wallet, and ordering.</li>
        <li><a href="../password/">Log in and reset a password</a> covers Discord login, username login, and the Discord reset button.</li>
      </ul>
      <h2 id="pages">Account pages</h2>
      <ul>
        <li><a href="../profile/">Your profile</a> is the public page. Edit the picture, bio, pronouns, and timezone there.</li>
        <li><a href="../settings/">Settings</a> holds colour mode, password, sort code, default drop-off, owner alerts, and deletion.</li>
        <li><a href="../notifications/">Notifications</a> is the bell in the top bar.</li>
        <li><a href="../favourites/">Favourites and follows</a> is your private list of starred shops and people you follow.</li>
      </ul>
      ${shot("notifications.jpg", "CivShops notifications page", "The bell opens Notifications. The badge is the unread count.")}
      ${shot("profile.jpg", "A CivShops profile", "Your name in the sidebar opens the public profile.")}
      <h2 id="money">Wallet and orders</h2>
      <p><a href="../wallet/">Wallet</a> is where diamonds are deposited, spent, and withdrawn. <a href="../ordering/">Order from the basket</a> uses that wallet. <a href="../free-diamonds/">Free diamonds</a> lists the promo tasks for newer accounts.</p>
      <h2 id="help">If something is locked</h2>
      <p>If a page asks you to log in, use the login username. If it asks you to link accounts, open Verify and finish Discord and Minecraft. If the wallet says a deposit is waiting, a head admin still needs to check the Monument Bank payment.</p>`
  }
];

const GUIDE_KEYWORDS = {
  "getting-started": ["new", "start", "begin", "account", "browse", "help", "overview"],
  "sign-up": ["register", "create account", "username", "password", "join", "discord"],
  "verify": ["link", "discord", "minecraft", "connect", "unlock", "java"],
  "password": ["login", "log in", "forgot", "reset", "dm", "sign in", "discord"],
  "find-shops": ["search", "directory", "selling", "buying", "coords", "item", "enchant"],
  "filters": ["sort", "stock", "nation", "city", "rating", "closest", "deal"],
  "compare": ["pin", "side by side", "tray", "versus"],
  "shop-page": ["listing", "stock", "coords", "location", "groups"],
  "reviews": ["rating", "comment", "report", "flag", "stars", "feedback"],
  "favourites": ["star", "follow", "saved", "bookmark"],
  "ordering": ["basket", "cart", "checkout", "buy", "purchase", "mailbox", "order"],
  "deliveries": ["track", "mailbox", "status", "order", "parcel", "refund"],
  "wallet": ["deposit", "withdraw", "diamonds", "money", "hs-1885", "monument", "bank", "credit", "sort code", "refund"],
  "free-diamonds": ["promo", "reward", "credit", "tasks", "bonus"],
  "become-courier": ["apply", "pfa", "discord", "courier role", "application"],
  "couriers": ["claim", "pickup", "drop-off", "dropoff", "short stock", "strike", "waypoint", "tracking", "finish", "job", "deliver", "refund"],
  "shop-delivery": ["self delivery", "owner delivery", "fee", "minimum", "deliver myself", "refund"],
  "run-a-shop": ["create shop", "new shop", "coords", "sell", "owner"],
  "listings": ["stock", "groups", "price", "exchange", "restock", "ci", "cs"],
  "import-a-shop": ["gemini", "json", "file", "upload", "discord ad", "price list"],
  "alerts": ["stale", "restock", "warning", "owner alerts", "price alert"],
  "mod": ["fabric", "download", "jar", "minecraft", "install", "java"],
  "scan": ["exchange", "unknown listing", "chat", "stock update"],
  "market": ["prices", "rates", "spread", "movers"],
  "profile": ["bio", "avatar", "picture", "pronouns"],
  "settings": ["theme", "dark", "light", "sort code", "delete", "password"],
  "notifications": ["bell", "inbox", "ping", "unread"],
  "account": ["profile", "settings", "login", "overview"]
};

const GUIDE_SYNONYMS = {
  buy: ["order", "basket", "ordering"],
  cart: ["basket", "ordering"],
  purchase: ["order", "basket"],
  login: ["password", "log"],
  signin: ["password", "login"],
  signup: ["sign", "account"],
  register: ["sign-up", "account"],
  forgot: ["password", "reset"],
  reset: ["password"],
  link: ["verify", "discord", "minecraft"],
  dc: ["discord"],
  mc: ["minecraft"],
  money: ["wallet", "diamonds"],
  diamond: ["wallet", "diamonds"],
  pay: ["wallet", "courier"],
  refund: ["short stock", "wallet"],
  deliver: ["courier", "delivery", "deliveries"],
  delivery: ["deliveries", "courier"],
  job: ["courier", "couriers"],
  apply: ["courier", "become"],
  sell: ["shop", "listing", "listings"],
  price: ["listing", "market"],
  upload: ["import"],
  json: ["import"],
  gemini: ["import"],
  fabric: ["mod"],
  download: ["mod"],
  jar: ["mod"],
  bell: ["notifications"],
  inbox: ["notifications"],
  theme: ["settings"],
  report: ["reviews"],
  star: ["favourites", "reviews"],
  follow: ["favourites", "profile"],
  promo: ["free", "diamonds"],
  credit: ["wallet", "free"],
  withdraw: ["wallet"],
  deposit: ["wallet"],
  mailbox: ["ordering", "deliveries"],
  coords: ["find", "shop", "shops"]
};

function guideBySlug(slug) {
  return GUIDES.find(g => g.slug === slug) || null;
}

function guidePlain(html) {
  return String(html || "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}

function guideNorm(text) {
  return String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function guideEditClose(a, b) {
  if (a === b) return true;
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  if (a.slice(0, 3) !== b.slice(0, 3)) return false;
  let i = 0, j = 0, misses = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    misses++;
    if (misses > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return misses + (a.length - i) + (b.length - j) <= 1;
}

function guideHaystack(guide) {
  const words = guideNorm([
    guide.title,
    guide.blurb,
    guide.group,
    guide.slug.replace(/-/g, " "),
    (GUIDE_KEYWORDS[guide.slug] || []).join(" "),
    guidePlain(guide.body)
  ].join(" "));
  return { text: words, words: words.split(/\s+/).filter(Boolean) };
}

function guideTokenHits(hay, token, fuzzy) {
  if (!token) return false;
  if (hay.text.includes(token)) return true;
  return hay.words.some(word => word.startsWith(token) || (fuzzy && guideEditClose(word, token)));
}

function guideNarrowHay(guide) {
  const text = guideNorm([
    guide.title,
    guide.blurb,
    guide.group,
    guide.slug.replace(/-/g, " "),
    (GUIDE_KEYWORDS[guide.slug] || []).join(" ")
  ].join(" "));
  return { text, words: text.split(/\s+/).filter(Boolean) };
}

function guideQueryTokens(query) {
  return guideNorm(query).split(/\s+/).filter(Boolean);
}

function guideTokenOptions(token) {
  const extra = GUIDE_SYNONYMS[token] || [];
  return [token].concat(extra.map(guideNorm).filter(Boolean));
}

function scoreGuide(guide, query) {
  const tokens = guideQueryTokens(query);
  if (!tokens.length) return 1;
  const hay = guideHaystack(guide);
  const narrow = guideNarrowHay(guide);
  const title = guideNorm(guide.title);
  const keywords = guideNorm((GUIDE_KEYWORDS[guide.slug] || []).join(" "));
  const blurb = guideNorm(guide.blurb);
  let score = 0;
  for (const token of tokens) {
    const direct = guideTokenHits(hay, token, false) || guideTokenHits(narrow, token, true);
    const synonym = !direct && guideTokenOptions(token).slice(1).some(option => guideTokenHits(narrow, option, false));
    if (!direct && !synonym) return 0;
    if (title.includes(token) || title.split(" ").some(word => word.startsWith(token) || guideEditClose(word, token))) score += 50;
    else if (keywords.includes(token) || keywords.split(" ").some(word => word.startsWith(token) || guideEditClose(word, token))) score += 32;
    else if (blurb.includes(token)) score += 18;
    else if (direct) score += 8;
    else score += 4;
  }
  if (title.includes(guideNorm(query))) score += 30;
  return score;
}

function searchGuides(query) {
  return GUIDES
    .map(guide => ({ guide, score: scoreGuide(guide, query) }))
    .filter(row => row.score > 0)
    .sort((a, b) => b.score - a.score || GUIDES.indexOf(a.guide) - GUIDES.indexOf(b.guide))
    .map(row => row.guide);
}

function guideCardHtml(guide, showGroup) {
  return `
    <a class="guide-card" data-tone="${esc(guideTone(guide.group))}" href="${esc(guide.slug)}/">
      <span class="guide-mark">${guideIcon(guide.icon)}</span>
      <span class="guide-card-copy">
        ${showGroup ? `<span class="guide-card-group">${esc(guide.group)}</span>` : ""}
        <strong>${esc(guide.title)}</strong>
        <span class="guide-card-blurb">${esc(guide.blurb)}</span>
      </span>
      <img class="guide-card-cover" src="img/${esc(guide.cover)}?v=2" alt="">
    </a>`;
}

function guidePageHref(slug) {
  return pageHref("guides") + (slug ? slug + "/" : "");
}

function paintGuideGroups(root, guides, showGroup) {
  if (!guides.length) {
    root.innerHTML = `<p class="guide-search-empty">No guides match that. Try wallet, courier, refund, shop, or Minecraft.</p>`;
    return;
  }
  if (showGroup) {
    root.innerHTML = `
      <section class="guide-group" data-tone="green">
        <h2>Results</h2>
        <div class="guide-list">${guides.map(g => guideCardHtml(g, true)).join("")}</div>
      </section>`;
    return;
  }
  const groups = [];
  guides.forEach(g => {
    let group = groups.find(x => x.name === g.group);
    if (!group) {
      group = { name: g.group, items: [] };
      groups.push(group);
    }
    group.items.push(g);
  });
  root.innerHTML = groups.map(group => `
    <section class="guide-group" data-tone="${esc(guideTone(group.name))}">
      <h2>${esc(group.name)}</h2>
      <div class="guide-list">${group.items.map(g => guideCardHtml(g, false)).join("")}</div>
    </section>`).join("");
}

function renderGuidesIndex(root) {
  const hero = document.querySelector("main .page-hero");
  if (hero && !hero.querySelector(".guide-hero-row")) {
    const eyebrow = hero.querySelector(".page-eyebrow");
    const title = hero.querySelector("h1");
    const sub = hero.querySelector(".sub");
    hero.setAttribute("data-tone", "green");
    const row = document.createElement("div");
    row.className = "guide-hero-row";
    row.innerHTML = `<span class="guide-mark">${guideIcon("book")}</span><div class="guide-hero-copy"></div>`;
    const copy = row.querySelector(".guide-hero-copy");
    if (eyebrow) copy.appendChild(eyebrow);
    if (title) copy.appendChild(title);
    if (sub) copy.appendChild(sub);
    hero.appendChild(row);
  }

  const form = document.getElementById("guide-search");
  const input = document.getElementById("guide-q");
  const status = document.getElementById("guide-search-status");
  const apply = (query, push) => {
    const q = String(query || "").trim();
    const matches = q ? searchGuides(q) : GUIDES;
    paintGuideGroups(root, matches, !!q);
    if (status) {
      status.textContent = q
        ? (matches.length === 1 ? "1 guide" : matches.length + " guides")
        : "";
    }
    if (push) {
      const url = new URL(location.href);
      if (q) url.searchParams.set("q", q);
      else url.searchParams.delete("q");
      history.replaceState(null, "", url);
    }
  };

  const start = new URLSearchParams(location.search).get("q") || "";
  if (input) input.value = start;
  apply(start, false);

  if (form && input) {
    form.addEventListener("submit", e => {
      e.preventDefault();
      const matches = searchGuides(input.value);
      if (matches[0]) location.href = matches[0].slug + "/";
    });
    input.addEventListener("input", () => apply(input.value, true));
  }
  document.addEventListener("keydown", e => {
    if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || (e.target && e.target.isContentEditable)) return;
    e.preventDefault();
    if (input) input.focus();
  });
}

function renderGuidePage(root, slug) {
  const guide = guideBySlug(slug);
  if (!guide) {
    root.innerHTML = `<p>That guide is not here. <a href="${esc(guidePageHref(""))}">See all guides</a>.</p>`;
    document.title = "Guide not found - CivShops";
    return;
  }
  const i = GUIDES.indexOf(guide);
  const prev = GUIDES[i - 1];
  const next = GUIDES[i + 1];
  const tone = guideTone(guide.group);
  document.body.setAttribute("data-tone", tone);
  document.title = guide.title + " - CivShops guides";
  const hero = document.getElementById("guide-hero");
  if (hero) {
    hero.setAttribute("data-tone", tone);
    hero.innerHTML = `
      <a class="back" href="${esc(guidePageHref(""))}">&larr; All guides</a>
      <div class="guide-hero-row">
        <span class="guide-mark">${guideIcon(guide.icon)}</span>
        <div class="guide-hero-copy">
          <span class="page-eyebrow">${esc(guide.group)}</span>
          <h1>${esc(guide.title)}</h1>
          <p class="sub">${esc(guide.blurb)}</p>
        </div>
      </div>`;
  }
  root.innerHTML = `<article class="guide-article" data-tone="${esc(tone)}">${guide.body}</article>
    <nav class="guide-pager" aria-label="More guides">
      <span>${prev ? `<a href="${esc(guidePageHref(prev.slug))}">&larr; ${esc(prev.title)}</a>` : ""}</span>
      <span>${next ? `<a href="${esc(guidePageHref(next.slug))}">${esc(next.title)} &rarr;</a>` : ""}</span>
    </nav>`;
}

(function () {
  const slug = document.body.getAttribute("data-guide") || "";
  if (!slug) {
    const root = document.getElementById("guide-index");
    if (root) renderGuidesIndex(root);
  } else {
    const root = document.getElementById("guide-body");
    if (root) renderGuidePage(root, slug);
  }
  if (typeof pageReady === "function") pageReady();
  const hash = location.hash.slice(1);
  if (hash) {
    const target = document.getElementById(hash);
    if (target) target.scrollIntoView();
  }
})();
