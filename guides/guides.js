/* CivShops guides. Each entry is its own page under /guides/<slug>/. */
const GUIDES = [
  {
    slug: "getting-started",
    group: "Start here",
    title: "Getting started",
    blurb: "Make an account, connect Discord and Minecraft, and find your way around.",
    body: `
      <p>CivShops is the shop directory for CivMC. You can search listings, compare prices, and order delivery without an account. An account lets you favourite shops, comment, order, and run a shop.</p>
      <h2>Create an account</h2>
      <ol>
        <li>Open <a href="../../signup/">Sign up</a> and pick a login username and a password of at least 8 characters.</li>
        <li>Open <a href="../../verify/">Verify</a>. Connect Discord, then type your Minecraft Java username.</li>
        <li>The Minecraft name is reserved after a head admin verifies the account. Once Discord and Minecraft are both connected, shops, comments, and reviews unlock.</li>
      </ol>
      <p>Until then you can still browse, favourite, and report.</p>
      <h2>Log in and reset a password</h2>
      <p><a href="../../login/">Log in</a> with that username and password. If you forget the password, <a href="../../forgot/">Forgot password</a> sends a reset button to your Discord DMs when Discord is linked.</p>
      <h2>Where things are</h2>
      <ul>
        <li>The top bar has Find shops, Market, and Mod. The basket and deliveries icons appear when those are available to your account.</li>
        <li>The menu button opens the sidebar. Guides are in the Help section.</li>
        <li>The bell opens notifications.</li>
      </ul>`
  },
  {
    slug: "find-shops",
    group: "Buying",
    title: "Find shops and listings",
    blurb: "Search, filter, sort by distance, and compare listings.",
    body: `
      <p><a href="../../home/">Find shops</a> lists every shop. Press <kbd>/</kbd> to jump to the search box.</p>
      <h2>Search</h2>
      <ul>
        <li><b>Who is selling</b> finds shops selling an item.</li>
        <li><b>Who is buying</b> finds shops buying an item.</li>
        <li><b>Shop name</b> finds a shop by name.</li>
        <li><b>Enchants</b> finds listings by enchantment.</li>
      </ul>
      <h2>Coords, filters, and sort</h2>
      <p>Enter your X and Z so Closest sort and distances work. <b>Near me</b> sorts by those coords. Filters narrow nation, city, and other listing details. Saved filter defaults apply when Find opens with a clean link.</p>
      <h2>Compare and favourites</h2>
      <p>Add up to 4 listings to the compare tray, then copy the comparison for Discord or share the link. Star a shop to keep it on <a href="../../favourites/">Favourites</a>. Favourites also lists people you follow.</p>
      <p>Open a shop to see its listings, location, owner, reviews, and comments. A listing marked unknown came from a mod scan that did not match a listing the owner wrote. Unknown listings are removed after 7 days with no update.</p>`
  },
  {
    slug: "ordering",
    group: "Buying",
    title: "Order and get delivery",
    blurb: "Add listings to the basket, choose a mailbox, and pay from the wallet.",
    body: `
      <p>Open a shop, choose a listing, and press <b>Add to basket</b>. The basket holds items from one or more shops.</p>
      <h2>Checkout</h2>
      <ol>
        <li>Open the basket.</li>
        <li>Enter the drop-off city and pick a mailbox, or enter mailbox coordinates.</li>
        <li>Check the quote. It shows the item cost and the delivery fee, including the PFA share. Delivery is capped at 25 diamonds per job.</li>
        <li>Place the order. The diamonds come from your <a href="../../wallet/">wallet</a>.</li>
      </ol>
      <p>Some shops set a minimum order, or deliver their own orders. The quote says which. Track the job on <a href="../../deliveries/">Deliveries</a>. Store orders are delivered to your mailbox. Player delivery requests stay closed until post offices are set up.</p>`
  },
  {
    slug: "wallet",
    group: "Buying",
    title: "Wallet, deposits, and withdrawals",
    blurb: "Put diamonds in the wallet, spend them on orders, and withdraw.",
    body: `
      <p>The <a href="../../wallet/">wallet</a> holds diamonds for orders and withdrawals. A head admin checks each deposit and withdrawal.</p>
      <h2>Deposit</h2>
      <ol>
        <li>Press <b>Deposit money</b> and enter the amount.</li>
        <li>Send that many diamonds in Monument Bank to sort code <b>HS-1885</b>.</li>
        <li>A head admin checks the payment and adds the diamonds.</li>
      </ol>
      <h2>Credit and diamonds</h2>
      <p>Diamonds can be spent or withdrawn. Credit, when you have some, is used first on orders and cannot be withdrawn. The credit balance only shows when it is above zero.</p>
      <h2>Withdraw</h2>
      <p>Press <b>Withdraw</b>, enter the amount, and give your Monument Bank sort code. You can save that sort code in <a href="../../settings/">Settings</a> so it fills in next time. The diamonds are held until a head admin sends them and marks the withdrawal paid.</p>
      <h2>Free diamonds</h2>
      <p>Accounts created from 23 December can earn free diamonds through 15 January by finishing the tasks on the wallet page. Rewards go into the wallet automatically.</p>`
  },
  {
    slug: "deliveries",
    group: "Buying",
    title: "Track a delivery",
    blurb: "Follow an order from the shop to your mailbox.",
    body: `
      <p><a href="../../deliveries/">Deliveries</a> lists your active and past jobs. Open a job to see the items, the mailbox, the courier, and the pay.</p>
      <p>A store order waits for a courier, then the courier picks the items up and delivers them to the mailbox you chose. The CivShops mod has to be running for the courier to finish the job in game.</p>
      <p>If the shop delivers its own orders, the job is marked as a shop delivery and the owner brings it. The default window is 48 hours, and the buyer can offer more.</p>
      <p>Notifications and Discord pings tell you when a job changes.</p>`
  },
  {
    slug: "couriers",
    group: "Delivering",
    title: "Courier jobs",
    blurb: "Apply on Discord, claim a job, and finish it in game.",
    body: `
      <p>Courier applications are done on the PFA Discord. Join with the Discord button, then apply <a href="https://discord.com/channels/1547194944253460501/1547194946044305426/1585309163666415708" target="_blank" rel="noopener noreferrer">in the courier thread</a>.</p>
      <h2>Do a job</h2>
      <ol>
        <li>Keep the CivShops mod running. Download it from the <a href="../../mod/">mod page</a>.</li>
        <li>Open the courier board on <a href="../../deliveries/">Deliveries</a> and claim a job. You cannot claim a job you placed, receive, or sell.</li>
        <li>Reach the pickup within 150 blocks. If you are not there within 30 minutes, the job is unclaimed.</li>
        <li>Deliver to the drop-off within 150 blocks and press Finish before the window ends.</li>
      </ol>
      <h2>Cancel</h2>
      <p>A courier can cancel a claimed job and give a reason. The job goes back on the board, and that courier cannot reclaim it. A cancel more than 15 minutes after the claim is sent to a head admin.</p>
      <p>Shop owners who deliver their own orders use the same board and the same mod.</p>`
  },
  {
    slug: "run-a-shop",
    group: "Selling",
    title: "Run a shop",
    blurb: "Create a shop, add listings, and keep stock up to date.",
    body: `
      <p>Connect Discord and Minecraft first. Then open <a href="../../dashboard/">My shops</a>.</p>
      <h2>Create the shop</h2>
      <p>Press <b>New shop</b>. Set the name people will search, the city, the nation, and the X and Z. A fancy name and description can use Minecraft colour codes such as <code>&amp;6</code> for gold.</p>
      <p>To create the shop and every listing at once, use <a href="../import-a-shop/">Import a shop from a file</a>.</p>
      <h2>Listings</h2>
      <p>Each listing is something the shop buys or sells. Set the item, the price in diamonds, and the stock. You can group listings and drag them into order. Buyers see buy and sell on the shop page.</p>
      <h2>Stock and delivery</h2>
      <p>Turn on auto stock updates if you want the mod to update stock for your shops when you are near them. You can also deliver your own store orders. That sends you a Discord ping and puts the job on the courier board.</p>
      <p>Shop settings at the top of My shops apply to every shop you own.</p>`
  },
  {
    slug: "import-a-shop",
    group: "Selling",
    title: "Import a shop from a file",
    blurb: "Turn a Discord ad or price list into a shop and all its listings.",
    body: `
      <p>Import is the fast way to put a whole shop on CivShops. Start from the import panel on <a href="../../dashboard/">My shops</a>, or open <a href="../../import/">Import a shop</a>.</p>
      <ol>
        <li>Open the <a href="https://gemini.google.com/customize/skills/d/1-X03r_hqs-L79W38kqcGQIEWFJQb_4jt?usp=sharing" target="_blank" rel="noopener">CivShops Store Importer skill</a> in Gemini. You need a Google account.</li>
        <li>Paste your Discord ad, price list, coordinates, and directions. The skill replies with a JSON block.</li>
        <li>Save that as a <code>.json</code> file, or copy it.</li>
        <li>Upload the file, or paste the JSON, then review the shop and create it.</li>
      </ol>
      <p>You can <a href="../../import/example.json" download="civshops-example-shop.json">download an example file</a> to see the format first. You still need Discord and Minecraft connected before a shop can be created.</p>`
  },
  {
    slug: "mod",
    group: "In game",
    title: "CivShops mod",
    blurb: "Install the Fabric mod, scan shops, and use the in-game directory.",
    body: `
      <p>The CivShops mod adds the directory inside Minecraft. It needs Fabric and Fabric API. CivShops 1.1.5 is the current release, for Minecraft 1.21 through 26.4.1. CivMC uses the 1.21.11 jar.</p>
      <p>Download the jar for your version on the <a href="../../mod/">mod page</a> and put it in your mods folder with Fabric API.</p>
      <h2>What the mod does</h2>
      <ul>
        <li>Search listings, shops, and the market, and set a waypoint to a shop.</li>
        <li>Sign in, favourite shops, and edit your profile, shops, and listings. The website is still the easier place to set up a shop.</li>
        <li>When you use an item exchange, the mod reads the chat and your coordinates and updates that listing's stock. If nothing matches, it creates an unknown listing.</li>
        <li>Couriers and shop owners delivering orders need the mod running to finish a job.</li>
      </ul>
      <p>The menu button in the mod opens the same kind of sidebar as the website.</p>`
  },
  {
    slug: "market",
    group: "In game",
    title: "Market prices",
    blurb: "See what items sell and buy for, and open the price graph.",
    body: `
      <p><a href="../../market/">Market</a> shows unenchanted buy and sell rates from public shops. Prices are diamonds per item, and you can switch to diamonds per stack.</p>
      <ul>
        <li>Choose a nation or a city to limit the shops that set the rate, or leave both on all.</li>
        <li>Filter by item name.</li>
        <li>Open an item to see which shops trade it and the price graph.</li>
      </ul>
      <p>The same market is available in the mod.</p>`
  },
  {
    slug: "account",
    group: "Account",
    title: "Profile, settings, and notifications",
    blurb: "Edit your profile, change settings, and read notifications.",
    body: `
      <h2>Profile</h2>
      <p>Open the sidebar and tap your name to see your profile. You can set a picture, timezone, pronouns, and bio. Colour and format codes work in the bio. The profile also shows your Minecraft name, Discord, shops, rating, and reviews.</p>
      <h2>Settings</h2>
      <p><a href="../../settings/">Settings</a> has colour mode, password, Monument Bank sort code, saved drop-off, owner alerts, and account deletion.</p>
      <h2>Notifications</h2>
      <p>The bell opens <a href="../../notifications/">Notifications</a>. Unread notes are marked until you open or clear them. Orders, wallet checks, and shop alerts show up here, and some also go to Discord.</p>
      <h2>Favourites</h2>
      <p><a href="../../favourites/">Favourites</a> keeps shops you starred and people you follow. Only you can see that list.</p>`
  },
  {
    slug: "staff",
    group: "Staff",
    title: "Staff tools",
    blurb: "Moderation, admin, directory ads, and logs.",
    body: `
      <p>Staff links appear in the sidebar only for accounts that have the role.</p>
      <ul>
        <li><b>Moderation</b> is for moderators and admins. Use it to review reports and shops.</li>
        <li><b>Admin</b> is for admins and head admins. It covers accounts, money, and site tools.</li>
        <li><b>Directory ads</b> is where admins edit the ad on Find shops.</li>
        <li><b>Logs</b> is for head admins.</li>
      </ul>
      <p>Head admins check wallet deposits and withdrawals on the wallet page, and they verify Minecraft names.</p>`
  }
];

function guideBySlug(slug) {
  return GUIDES.find(g => g.slug === slug) || null;
}

function guidePageHref(slug) {
  return pageHref("guides") + (slug ? slug + "/" : "");
}

function renderGuidesIndex(root) {
  const groups = [];
  GUIDES.forEach(g => {
    let group = groups.find(x => x.name === g.group);
    if (!group) {
      group = { name: g.group, items: [] };
      groups.push(group);
    }
    group.items.push(g);
  });
  root.innerHTML = groups.map(group => `
    <section class="guide-group">
      <h2>${esc(group.name)}</h2>
      <div class="guide-list">
        ${group.items.map(g => `
          <a class="guide-card" href="${esc(g.slug)}/">
            <strong>${esc(g.title)}</strong>
            <span>${esc(g.blurb)}</span>
          </a>`).join("")}
      </div>
    </section>`).join("");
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
  document.title = guide.title + " - CivShops guides";
  const hero = document.getElementById("guide-hero");
  if (hero) {
    hero.innerHTML = `
      <a class="back" href="${esc(guidePageHref(""))}">&larr; All guides</a>
      <span class="page-eyebrow">${esc(guide.group)}</span>
      <h1>${esc(guide.title)}</h1>
      <p class="sub">${esc(guide.blurb)}</p>`;
  }
  root.innerHTML = `<article class="guide-article">${guide.body}</article>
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
})();
