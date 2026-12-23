/* CivShops guides. Each entry is its own page under /guides/<slug>/. */
function shot(file, alt, caption) {
  return `<figure class="guide-shot"><img src="../img/${file}" alt="${alt}" loading="lazy"><figcaption>${caption}</figcaption></figure>`;
}

const GUIDES = [
  {
    slug: "getting-started",
    group: "Start here",
    title: "Getting started",
    blurb: "What CivShops is, and which guide to open first.",
    body: `
      <p>CivShops is the shop directory for CivMC. You can search who is selling or buying an item, compare prices, and see where a shop is. Ordering delivery needs an account, Discord and Minecraft connected, and diamonds in the wallet.</p>
      ${shot("home.jpg", "CivShops Find shops page", "Find shops is the home page. Search is at the top. The shop list is underneath.")}
      <h2>What you can do without an account</h2>
      <ul>
        <li>Search shops and listings.</li>
        <li>Open the market and the mod download page.</li>
        <li>Read these guides.</li>
      </ul>
      <h2>What needs an account</h2>
      <p>You need an account for the wallet and for ordering. Sign up, then connect Discord and Minecraft. Until both are connected you can browse, favourite, and report. Shops, comments, reviews, the wallet, and ordering unlock after that.</p>
      <h2>Where to go next</h2>
      <ul>
        <li><a href="../sign-up/">Sign up</a> and <a href="../verify/">verify</a> if you are new.</li>
        <li><a href="../find-shops/">Find shops</a> if you want to buy something.</li>
        <li><a href="../run-a-shop/">Run a shop</a> if you sell.</li>
        <li><a href="../become-courier/">Become a courier</a> if you want to deliver.</li>
        <li><a href="../shop-delivery/">Deliver your own shop orders</a> if you own a shop and want to bring the orders yourself.</li>
      </ul>
      <p>The menu button in the top right opens the sidebar. Guides are in the Help section.</p>`
  },
  {
    slug: "sign-up",
    group: "Start here",
    title: "Sign up",
    blurb: "Create a CivShops login.",
    body: `
      <p>Open <a href="../../signup/">Sign up</a>. The login username is what you type to log in. It is separate from your Minecraft name.</p>
      ${shot("signup.jpg", "CivShops sign up form", "Pick a login username and a password, then create the account.")}
      <ol>
        <li>Choose a login username: 3 to 20 letters, numbers, or underscores.</li>
        <li>Choose a password of at least 8 characters.</li>
        <li>Press <b>Create account</b>.</li>
        <li>Go to <a href="../verify/">Verify</a> and connect Discord and Minecraft.</li>
      </ol>
      <p>If you already have an account, use <a href="../../login/">Log in</a>.</p>`
  },
  {
    slug: "verify",
    group: "Start here",
    title: "Connect Discord and Minecraft",
    blurb: "Connect Discord and Minecraft so you can order, comment, and open a shop.",
    body: `
      <p>Open <a href="../../verify/">Verify</a> while logged in. Both steps are required.</p>
      ${shot("verify.jpg", "CivShops verify page", "Connect Discord, then save your Minecraft Java username.")}
      <h2>Discord</h2>
      <p>Press <b>Connect Discord</b> and sign in. This proves the Discord account is yours. Password reset and some order pings go to that Discord.</p>
      <h2>Minecraft</h2>
      <p>Type your Java username exactly and press <b>Save username</b>. The name is only reserved after a head admin verifies the account. A head admin may later add the public verified badge. The badge is visual.</p>
      <h2>After both are connected</h2>
      <p>You can create shops, comment, review, use the wallet, and place orders. If a page says to link your accounts, come back here.</p>`
  },
  {
    slug: "password",
    group: "Start here",
    title: "Log in and reset a password",
    blurb: "Log in, or get a reset button in Discord.",
    body: `
      <p>Open <a href="../../login/">Log in</a> and enter the login username and password from sign up.</p>
      ${shot("login.jpg", "CivShops log in form", "Log in with the CivShops username, not the Minecraft name.")}
      <h2>Forgot the password</h2>
      <ol>
        <li>Open <a href="../../forgot/">Forgot password</a>.</li>
        <li>Enter the login username.</li>
        <li>If Discord is linked, CivShops sends a reset button to your Discord DMs.</li>
        <li>Open the button and set a new password of at least 8 characters.</li>
      </ol>
      <p>If Discord is not linked, the reset message cannot be sent. Connect Discord on the verify page, then try again. You can also change a password from <a href="../../settings/">Settings</a> while you are logged in.</p>`
  },
  {
    slug: "find-shops",
    group: "Buying",
    title: "Find shops and listings",
    blurb: "Search by item, enchant, or shop name.",
    body: `
      <p><a href="../../home/">Find shops</a> lists the shops. Press <kbd>/</kbd> to jump to the search box. Esc leaves the box.</p>
      ${shot("home.jpg", "Find a shop page", "Find shops opens here. Choose a search mode, type what you want, then press Search.")}
      ${shot("search.jpg", "Search results for diamond", "An item search lists matching exchanges. Sort is Best deal after you search.")}
      <h2>Search modes</h2>
      <ul>
        <li><b>Who is selling</b> finds shops that sell the item.</li>
        <li><b>Who is buying</b> finds shops that buy the item.</li>
        <li><b>Shop name</b> finds a shop by its name.</li>
        <li><b>Enchants</b> finds listings by enchantment. Use the enchant box, not the normal search box.</li>
      </ul>
      <h2>Your coords</h2>
      <p>Enter X and Z in <b>Your coords</b>. Those coords are used for Closest sort and for the distance on results. <b>Near me</b> sorts by those coords. Coords save automatically.</p>
      <h2>Share</h2>
      <p><b>Share</b> copies a link to the current search, so you can paste it in Discord.</p>
      <p>Filters and sort are covered in <a href="../filters/">Filters and sorting</a>. Opening a result is covered in <a href="../shop-page/">Read a shop page</a>.</p>`
  },
  {
    slug: "filters",
    group: "Buying",
    title: "Filters and sorting",
    blurb: "Narrow results by place, stock, rating, and deal.",
    body: `
      <p>On Find shops, press <b>Filters</b>. The number on the button is how many filters are on.</p>
      ${shot("filters.jpg", "Top of the Find shops filter panel", "The top of Filters covers nation, city, rating, stock, and place.")}
      ${shot("filters-more.jpg", "Lower half of the Find shops filter panel", "Scroll Filters for deal rate, unit, and enchants. Save filters as default keeps them for the next clean visit.")}
      <h2>What the filters do</h2>
      <ul>
        <li><b>Nation</b> and <b>City</b> limit results to a place.</li>
        <li><b>Trusted traders only</b> and <b>Min rating</b> hide shops below that quality.</li>
        <li><b>In stock only</b> hides empty listings. The home page starts with this on.</li>
        <li><b>Updated this week</b> keeps listings that changed recently.</li>
        <li><b>Has location</b> keeps shops with X and Z.</li>
        <li><b>Has directions</b> keeps shops with a Find me line.</li>
        <li><b>Exclude unknown listings</b> hides listings that came from a scan and were never claimed by the owner.</li>
        <li><b>Deal rate</b> sets a minimum or maximum diamonds per item, for item searches.</li>
        <li><b>Unit</b> limits results to each, CI, or CS.</li>
        <li><b>Contains</b> keeps listings whose enchants include the text you type.</li>
        <li><b>Enchanted only</b> hides listings with no enchants.</li>
      </ul>
      <p><b>Save filters as default</b> applies them the next time Find opens with a clean link. <b>Clear filters</b> turns them off. <b>Done</b> closes the panel.</p>
      <h2>Sort</h2>
      <ul>
        <li>Item search: Best deal, Newest, Closest, Enchants A-Z.</li>
        <li>Shop name search: Featured, A-Z, Closest.</li>
      </ul>
      <p>Closest needs your coords.</p>`
  },
  {
    slug: "compare",
    group: "Buying",
    title: "Compare listings",
    blurb: "Put up to four listings side by side.",
    body: `
      <p>On a search result, the columns icon pins a listing to compare. On a shop page, the same icon is on the listing row. The tray holds up to 4 listings.</p>
      ${shot("compare.jpg", "Compare tray with two Ambrose listings", "The tray sits at the bottom of the page and shows each pinned listing side by side.")}
      <ol>
        <li>Press the columns icon on a listing. Press it again to unpin.</li>
        <li>Check the price, stock, shop, and distance in the tray.</li>
        <li>Use the copy button to copy markdown for Discord, or the link button to copy a compare link.</li>
        <li>Clear the tray when you are done.</li>
      </ol>
      <p>Compare is for choosing a listing. Ordering happens from the shop page and the basket.</p>`
  },
  {
    slug: "shop-page",
    group: "Buying",
    title: "Read a shop page",
    blurb: "Listings, stock, location, and the shop's groups.",
    body: `
      <p>Open a shop from search or from the shop list. The top of the page shows the name, rating, stock, owner, nation, city, and coords.</p>
      ${shot("shop.jpg", "A CivShops shop page", "Groups are on the left. Each listing shows what the shop buys and what it sells.")}
      <h2>Listings</h2>
      <p>Each row is one exchange, shown as buy → sell. Out-of-stock rows stay visible but faded.</p>
      <ul>
        <li>Filter listings with the search box, or show only in-stock or out-of-stock rows.</li>
        <li>Use the group list to jump to a group such as Repair Tools.</li>
        <li>Click a row to focus it. The link icon copies that listing's URL.</li>
        <li>Fair, High, and Low compare the price with the market when that info is available.</li>
      </ul>
      <h2>Location</h2>
      <p>Copy the coords from the shop header. If the owner wrote a Find me line, use that to get to the chests.</p>
      <p>To order, add the listing to the basket. That is covered in <a href="../ordering/">Order from the basket</a>.</p>`
  },
  {
    slug: "reviews",
    group: "Buying",
    title: "Reviews, comments, and reports",
    blurb: "Rate a shop, leave a comment, or report a problem.",
    body: `
      <p>Scroll to <b>Reviews</b> on a shop page, or press <b>Reviews &amp; comments</b> at the top.</p>
      <h2>Reviews</h2>
      <p>A verified account can leave a rating and a review. Sort reviews by newest, oldest, or rating. The shop rating on the card is the average of those reviews.</p>
      <h2>Comments</h2>
      <p>Comments are the public thread on the shop. Use them for questions about stock, location, or an order. A verified account is required to comment.</p>
      <h2>Reports</h2>
      <p>The flag button reports a shop or a listing. Pick a reason and add details if you have them. You can report without a fully verified account. Staff review reports on the moderation page.</p>
      <p>Report a player from their profile if the problem is the person rather than the shop.</p>`
  },
  {
    slug: "favourites",
    group: "Buying",
    title: "Favourites and follows",
    blurb: "Star shops and follow people.",
    body: `
      <p>Star a shop to save it. Follow a person from their profile. Both lists are on <a href="../../favourites/">Favourites</a>, and only you can see them.</p>
      ${shot("favourites.jpg", "CivShops favourites page", "Favourites holds starred shops and people you follow.")}
      <p>The Favourites button on Find shops opens the same page. Unstar or unfollow when you no longer need the shortcut.</p>`
  },
  {
    slug: "ordering",
    group: "Buying",
    title: "Order from the basket",
    blurb: "Add listings, choose a mailbox, and pay from the wallet.",
    body: `
      <p>You need an account to order. Sign up, connect Discord and Minecraft, and put diamonds in the <a href="../wallet/">wallet</a>. The wallet needs an account too.</p>
      <h2>Add items</h2>
      <ol>
        <li>Open a shop and find the listing.</li>
        <li>Press <b>Add to basket</b> and set the quantity.</li>
        <li>Repeat for other listings. The basket can hold more than one shop.</li>
      </ol>
      <h2>Checkout</h2>
      ${shot("basket.jpg", "Basket asking to link accounts", "Ordering stays locked until Discord and Minecraft are connected.")}
      <ol>
        <li>Open the basket from the basket icon.</li>
        <li>Enter the drop-off city and pick a mailbox. If the city has no registered P.O., enter the mailbox coords and a label.</li>
        <li>Read the quote. It shows item cost and delivery. Delivery includes the PFA share and is capped at 25 diamonds per job.</li>
        <li>Shops in the same city share one courier job and one courier fee. Each city is a separate job.</li>
        <li>Press <b>Place order</b>. The diamonds are held from the wallet.</li>
      </ol>
      <p>If a shop delivers its own orders, the quote says so. Orders under that shop's delivery minimum go to a courier instead. The basket tells you how much more to spend to reach the minimum.</p>
      <p>Track the order in <a href="../deliveries/">Track a delivery</a>.</p>`
  },
  {
    slug: "deliveries",
    group: "Buying",
    title: "Track a delivery",
    blurb: "Follow an order until it reaches your mailbox.",
    body: `
      <p>Open <a href="../../deliveries/">Deliveries</a>. <b>My deliveries</b> lists active and past jobs.</p>
      ${shot("deliveries.jpg", "CivShops deliveries page", "My deliveries shows active and past orders. Store orders go to your mailbox.")}
      <h2>What the stages mean</h2>
      <ul>
        <li><b>Waiting for a courier</b> means nobody has claimed the job yet.</li>
        <li><b>Waiting for pickup</b> means the courier, or the shop owner, still needs to collect the items.</li>
        <li>After pickup, the job is on the way to your mailbox.</li>
        <li>When it is finished, the items should be in the mailbox you chose.</li>
      </ul>
      <p>Open a job to see the items, the mailbox, and who is delivering it. A shop delivery means the owner is bringing it. The default shop-delivery window is 48 hours. When you order that listing, you can give the owner 72 hours or 7 days instead.</p>
      <p>Player delivery requests stay closed until post offices are set up. Notifications and Discord pings tell you when a job changes.</p>`
  },
  {
    slug: "wallet",
    group: "Buying",
    title: "Wallet, deposits, and withdrawals",
    blurb: "Put diamonds in, pay for orders, and withdraw.",
    body: `
      <p>The <a href="../../wallet/">wallet</a> needs an account, with Discord and Minecraft linked. A head admin checks each deposit and withdrawal.</p>
      ${shot("wallet.jpg", "Wallet locked until accounts are linked", "The wallet stays locked until Discord and Minecraft are connected.")}
      <h2>Deposit</h2>
      <ol>
        <li>Press <b>Deposit money</b> and enter a whole number of diamonds.</li>
        <li>Send that many diamonds in Monument Bank to sort code <b>HS-1885</b>.</li>
        <li>Wait for a head admin to check the payment. The request stays pending until then.</li>
        <li>When it is credited, the diamonds appear in the wallet. The credited amount can differ from the request if the payment did not match.</li>
      </ol>
      <h2>Diamonds and credit</h2>
      <p>Diamonds can be spent or withdrawn. Credit is used first on orders and cannot be withdrawn. The credit balance only appears when it is above zero.</p>
      <h2>Withdraw</h2>
      <ol>
        <li>Press <b>Withdraw</b>.</li>
        <li>Enter the amount, up to your diamond balance.</li>
        <li>Enter your Monument Bank sort code. A sort code saved in Settings fills in here.</li>
        <li>The diamonds are held until a head admin sends them and marks the withdrawal paid.</li>
      </ol>
      <p>Requests and history are on the same page. A credited deposit shows the amount that was added, which can differ from the request. You can cancel a request while it is still waiting.</p>`
  },
  {
    slug: "free-diamonds",
    group: "Buying",
    title: "Free diamonds",
    blurb: "Promo tasks for new accounts, through 15 January.",
    body: `
      <p>Accounts created from 23 December can earn free diamonds through 15 January. Finished tasks add credit to the wallet. Credit pays for orders first and cannot be withdrawn.</p>
      <p>The tasks are on the <a href="../../wallet/">wallet</a> page:</p>
      <ul>
        <li>Link Discord and Minecraft: 3 diamonds.</li>
        <li>Set up a shop: 2 diamonds.</li>
        <li>Download the mod and scan 10 shops: 3 diamonds.</li>
        <li>Deposit 10 diamonds into your wallet: 2 diamonds.</li>
        <li>Order something on CivShops: 2 diamonds.</li>
      </ul>
      <p>Rewards are added automatically when the task is done. The wallet page shows progress, such as scans or diamonds deposited.</p>`
  },
  {
    slug: "become-courier",
    group: "Delivering",
    title: "Become a courier",
    blurb: "Apply on the PFA Discord.",
    body: `
      <p>Courier applications are done on the PFA Discord, not with a form on the website.</p>
      ${shot("courier-apply.jpg", "Apply to be a courier tab", "Deliveries points you to the Discord thread and the invite.")}
      <ol>
        <li>Join the Discord with the Discord button, or the invite on the Deliveries page: <a href="https://discord.com/invite/cNHvQb567c">https://discord.com/invite/cNHvQb567c</a>.</li>
        <li>Open the <a href="https://discord.com/channels/1547194944253460501/1547194946044305426/1585309163666415708">courier application thread</a> linked from <b>Apply to be a courier</b>.</li>
        <li>Apply there. A head admin makes the linked CivShops account a courier and gives the Discord courier role.</li>
        <li>The Discord account must be linked to the CivShops account. If it is not, link it on the verify page first.</li>
      </ol>
      <p>After you are a courier, the courier board appears on Deliveries. Read <a href="../couriers/">Do a courier job</a> before you claim one.</p>`
  },
  {
    slug: "couriers",
    group: "Delivering",
    title: "Do a courier job",
    blurb: "Claim a job, pick it up, deliver it, or cancel it.",
    body: `
      <p>This guide is for couriers. Shop owners who deliver their own orders should use <a href="../shop-delivery/">Deliver your own shop orders</a>.</p>
      <p>Keep the CivShops mod running in CivMC. Download it from the <a href="../../mod/">mod page</a>. Claim stays locked while the mod is offline.</p>
      ${shot("deliveries.jpg", "CivShops deliveries page", "Jobs live on Deliveries. After you are a courier, a Courier board tab appears next to My deliveries.")}
      <h2>Claim</h2>
      <ol>
        <li>Open <a href="../../deliveries/">Deliveries</a> and the courier board.</li>
        <li>Read the pickup, the drop-off, the items, and the pay.</li>
        <li>Press <b>Claim</b>. You cannot claim a job you placed, receive, or sell.</li>
      </ol>
      <h2>Pickup and delivery</h2>
      <ol>
        <li>Go to the pickup. You need to be within 150 blocks with the mod running.</li>
        <li>Reach the pickup within 30 minutes, or the job is unclaimed and someone else can take it.</li>
        <li>Take the items to the drop-off mailbox, again within 150 blocks with the mod running.</li>
        <li>Finish within 3 hours of the claim.</li>
        <li>Press <b>Finish / delivered</b>. If the shop had less stock than ordered, use <b>Short stock</b> and enter what you actually delivered.</li>
      </ol>
      <p>The job page shows the current stage and what is still locking Finish. Your courier rating is on Deliveries.</p>
      <h2>Cancel</h2>
      <p>Press <b>Cancel</b> on a job you claimed. Choose <b>No items at pickup</b> or <b>Other</b>, and write what happened if you pick Other. The job goes back on the board, and you cannot reclaim it. A cancel with Other, more than 15 minutes after the claim, is sent to a head admin.</p>
      <p>Pay for a finished job goes to your wallet.</p>`
  },
  {
    slug: "shop-delivery",
    group: "Delivering",
    title: "Deliver your own shop orders",
    blurb: "Turn on shop delivery, set the fee, and finish the job.",
    body: `
      <p>A shop owner can deliver their own store orders instead of leaving them for a courier. This is separate from being a courier. You only deliver orders for your shops.</p>
      ${shot("self-delivery.jpg", "Shop delivery settings on My shops", "Turn on Deliver my store orders myself, then set the fee and the minimum.")}
      <h2>Turn it on</h2>
      <ol>
        <li>Open <a href="../../dashboard/">My shops</a>.</li>
        <li>Check <b>Deliver my store orders myself</b>.</li>
        <li>Choose the delivery fee: free, a flat fee, or a formula percent of the usual courier pay. 100% is the standard rate. The fee is capped at 25 diamonds.</li>
        <li>Set <b>Minimum cost for delivery</b>. Orders under that amount go to a courier. 0 means you deliver every order.</li>
        <li>Press <b>Save delivery settings</b>. These settings apply to every shop you own.</li>
      </ol>
      <h2>When an order comes in</h2>
      <ul>
        <li>You get a Discord ping that you are the courier.</li>
        <li>The job is assigned to you as soon as the order is placed. Another courier cannot claim it.</li>
        <li>Open it on <a href="../../deliveries/">Deliveries</a>.</li>
        <li>The default window is 48 hours. A listing order can give you 72 hours or 7 days. If the window ends, the buyer is refunded.</li>
      </ul>
      <h2>Finish the delivery</h2>
      <ol>
        <li>Keep the CivShops mod running.</li>
        <li>Collect the order from your shop. Be within 150 blocks.</li>
        <li>Take it to the buyer's mailbox, within 150 blocks.</li>
        <li>Press <b>Finish / delivered</b> on <a href="../../deliveries/">Deliveries</a>. Use <b>Short stock</b> if you could not supply the full order.</li>
      </ol>
      <p>The buyer sees the job as a shop delivery and can follow it on Deliveries.</p>`
  },
  {
    slug: "run-a-shop",
    group: "Selling",
    title: "Create a shop",
    blurb: "Add a shop with a name, place, and coords.",
    body: `
      <p>Connect Discord and Minecraft first. Then open <a href="../../dashboard/">My shops</a>.</p>
      ${shot("dashboard.jpg", "My shops page", "Import from a file is at the top. New shop is below shop settings.")}
      <p>To create the shop and every listing at once, use <a href="../import-a-shop/">Import a shop from a file</a>. To create it by hand, press <b>New shop</b>.</p>
      ${shot("new-shop.jpg", "New shop form", "Set the search name, city, nation, and coords. A fancy name is optional.")}
      <ol>
        <li>Enter the shop name people will search.</li>
        <li>Pick the city and nation.</li>
        <li>Enter X and Z for the shop.</li>
        <li>Optional: a fancy name and a description. Colour codes work, such as <code>&amp;6</code> for gold, <code>&amp;l</code> for bold, and <code>&amp;r</code> to reset.</li>
        <li>Optional: a Find me line, such as the floor or the entrance.</li>
        <li>Optional: use an item as the icon, or upload a picture. The default icon is a chest. An upload replaces the item icon.</li>
        <li>Press <b>Create shop</b>.</li>
      </ol>
      <p>Then add listings. That is <a href="../listings/">Listings, stock, and groups</a>.</p>`
  },
  {
    slug: "listings",
    group: "Selling",
    title: "Listings, stock, and groups",
    blurb: "Add what the shop buys and sells, and keep stock current.",
    body: `
      <p>On <a href="../../dashboard/">My shops</a>, open your shop. Each listing is one exchange: what you buy, then what you sell.</p>
      <h2>Add a listing</h2>
      <ol>
        <li>Press <b>+</b> on the shop, or on a group.</li>
        <li>Set the amount and item you are buying, then the amount and item you are selling.</li>
        <li>Set stock to the number of exchanges left. Leave stock blank for unlimited.</li>
        <li>Press <b>Add listing</b>.</li>
      </ol>
      <p>A listing can have up to 3 prices in total. Use <b>+ Alt price</b> when the buyer can pay any one of those prices for the same item.</p>
      <h2>Groups</h2>
      <p>Press <b>Add group</b> to split the shop, for example tools and food. Drag listings and groups into the order buyers should see. A group can have its own icon.</p>
      <h2>Stock</h2>
      <p>Edit stock on the listing when you restock or sell out. If <b>Auto stock updates</b> is on, the mod updates stock for your shops when you are near them and use the exchange. Buyers see out-of-stock rows faded, and they can hide them.</p>
      <p>Shop settings at the top of My shops apply to every shop you own.</p>`
  },
  {
    slug: "import-a-shop",
    group: "Selling",
    title: "Import a shop from a file",
    blurb: "Turn a Discord ad or price list into a shop and all its listings.",
    body: `
      <p>Import creates the shop and the listings in one go. Start from the import panel on <a href="../../dashboard/">My shops</a>, or open <a href="../../import/">Import a shop</a>. Discord and Minecraft must be connected.</p>
      ${shot("import.jpg", "Import a shop page", "Open the skill, give it your store info, then upload or paste the JSON.")}
      <ol>
        <li>Press <b>Open the Gemini skill</b>. You need a Google account. Add the CivShops Store Importer skill.</li>
        <li>Paste everything you have: Discord ad, price list, coordinates, directions.</li>
        <li>The skill replies with a JSON block. Save it as a <code>.json</code> file, or copy it.</li>
        <li>Drop the file on the import page, or paste the JSON and check it.</li>
        <li>Review the shop and the listings. Fix anything the page flags.</li>
        <li>Create the shop.</li>
      </ol>
      <p><a href="../../import/example.json" download="civshops-example-shop.json">Download an example file</a> if you want to see the format first. After import, open My shops and check stock, groups, and coords.</p>`
  },
  {
    slug: "alerts",
    group: "Selling",
    title: "Shop alerts",
    blurb: "See stale listings, odd prices, and restock needs.",
    body: `
      <p>Owner alerts appear on <a href="../../dashboard/">My shops</a>. They warn about stale listings, prices far above market, and restock needs.</p>
      <p>Turn them on or off in <a href="../../settings/">Settings</a>, under <b>Owner alerts</b>. Ignore snoozes one alert for 7 days. The alert comes back after that if the problem is still there.</p>
      <p>Alerts do not change the listing. Fix the price or the stock on My shops.</p>`
  },
  {
    slug: "mod",
    group: "In game",
    title: "Install the CivShops mod",
    blurb: "Download the Fabric jar for your Minecraft version.",
    body: `
      <p>The mod adds the directory inside Minecraft. It needs Fabric and Fabric API. CivShops 1.1.5 is the current release, for Minecraft 1.21 through 26.4.1. CivMC uses 1.21.11 and Java 21. The 26.x jars need Java 25.</p>
      ${shot("mod.jpg", "CivShops mod download page", "Pick the Minecraft version, then download the jar.")}
      <figure class="guide-shot"><img src="https://cdn.modrinth.com/data/cached_images/60cb2d6a24cdcea1930755df292b60fa5b70806e.png" alt="CivShops mod home page" loading="lazy"><figcaption>Inside Minecraft, the mod home page lists shops the same way the website does.</figcaption></figure>
      <ol>
        <li>Install Fabric for your Minecraft version.</li>
        <li>Open the <a href="../../mod/">mod page</a> and pick that version.</li>
        <li>Download the CivShops jar and Fabric API.</li>
        <li>Put both jars in the mods folder.</li>
        <li>Start the game and log in with your CivShops account from the mod menu.</li>
      </ol>
      <p>Couriers and shop owners who deliver orders need the mod running to claim or finish a job. The website is still the easier place to set up a shop.</p>`
  },
  {
    slug: "scan",
    group: "In game",
    title: "Scan shops with the mod",
    blurb: "Using an exchange updates stock, or creates an unknown listing.",
    body: `
      <p>With the mod running, use an item exchange in game. CivShops reads the chat and your coordinates and matches that exchange to a listing.</p>
      <figure class="guide-shot"><img src="https://cdn.modrinth.com/data/cached_images/84ce5bd24b9bb96230ee2a87a8fd42d70a2ec38a.png" alt="Item exchange chat used by the CivShops shop scanner" loading="lazy"><figcaption>The scanner uses the exchange chat and your coordinates.</figcaption></figure>
      <ul>
        <li>If the listing exists, the stock updates.</li>
        <li>If nothing matches, CivShops creates an unknown listing. Unknown listings are not fully confirmed. They are deleted after 7 days with no update.</li>
        <li>A shop owner can claim or replace an unknown listing by adding the real listing on My shops.</li>
      </ul>
      <p>Auto stock updates, on My shops, let the mod update stock for your own shops when you are near them.</p>
      <p>The free-diamond task asks you to download the mod and scan 10 shops. The wallet page shows how many scans are counted.</p>
      <p>The mod can also search, open the market, set a waypoint, and edit a shop. Those screens follow the website.</p>`
  },
  {
    slug: "market",
    group: "In game",
    title: "Market prices",
    blurb: "See unenchanted buy and sell rates, and open an item.",
    body: `
      <p><a href="../../market/">Market</a> shows unenchanted rates from public shops. Enchanted listings are left out of these rates.</p>
      ${shot("market.jpg", "CivShops market page", "Pick a nation or city, filter items, and open an item for its rate.")}
      <ul>
        <li><b>Market for</b> can be all nations, one nation, or one city.</li>
        <li>Filter by item name.</li>
        <li>Show prices as diamonds per item, or diamonds per stack of 64.</li>
        <li>Movers, wide spreads, and thin markets highlight items that changed, items with a big buy-sell gap, and items with few shops.</li>
      </ul>
      ${shot("market-item.jpg", "Market detail for chest", "An item shows the sell rate, the buy rate, and the shops behind it.")}
      <p>Open an item to see shops selling it and shops buying it. The same market is in the mod.</p>`
  },
  {
    slug: "profile",
    group: "Account",
    title: "Your profile",
    blurb: "Picture, bio, shops, and reviews.",
    body: `
      <p>Open the sidebar and tap your name. That is your public profile.</p>
      ${shot("profile.jpg", "A CivShops profile", "The profile shows the name, links, and the shops and activity for that account.")}
      <p>You can set a picture, timezone, pronouns, and bio. Colour and format codes work in the bio. Other people see your Minecraft name, Discord, shops, rating, listings, reviews, and tags such as verified or staff when those apply.</p>
      <p>Other players can follow you. Follower counts are public. Your own follow list stays on Favourites.</p>`
  },
  {
    slug: "settings",
    group: "Account",
    title: "Settings",
    blurb: "Theme, password, sort code, drop-off, and alerts.",
    body: `
      <p>Open <a href="../../settings/">Settings</a> from the sidebar.</p>
      ${shot("settings.jpg", "CivShops settings page", "Settings holds appearance, password, sort code, drop-off, owner alerts, and deletion.")}
      <ul>
        <li><b>Colour mode</b> switches dark and light.</li>
        <li><b>Change password</b> sets a new password of at least 8 characters.</li>
        <li><b>Monument Bank sort code</b> is optional. Saved here, it fills in when you withdraw.</li>
        <li><b>Default delivery drop-off</b> autofills checkout. Pick a city and a P.O., or enter mailbox coords.</li>
        <li><b>Owner alerts</b> turns the warnings on My shops on or off.</li>
        <li><b>Request account and data deletion</b> asks an admin to remove the account, shops, listings, comments, reviews, and uploads. Nothing is deleted until an admin reviews the request.</li>
      </ul>
      <p>Press <b>Save settings</b> after you change the sort code, drop-off, or alerts.</p>`
  },
  {
    slug: "notifications",
    group: "Account",
    title: "Notifications",
    blurb: "Read order, wallet, and shop alerts.",
    body: `
      <p>The bell in the top bar opens <a href="../../notifications/">Notifications</a>. The badge is the unread count.</p>
      ${shot("notifications.jpg", "CivShops notifications page", "Unread notes are marked until you open or clear them.")}
      <p>Orders, wallet checks, and shop alerts show up here. Some of the same events also go to Discord. Open a note to jump to the job, the wallet, or the shop. Mark notes read, or clear the ones you have finished with.</p>`
  },
  {
    slug: "account",
    group: "Account",
    title: "Account overview",
    blurb: "Profile, settings, notifications, and favourites.",
    body: `
      <p>These guides cover the account pages:</p>
      <ul>
        <li><a href="../profile/">Your profile</a></li>
        <li><a href="../settings/">Settings</a></li>
        <li><a href="../notifications/">Notifications</a></li>
        <li><a href="../favourites/">Favourites and follows</a></li>
        <li><a href="../verify/">Connect Discord and Minecraft</a></li>
        <li><a href="../password/">Log in and reset a password</a></li>
      </ul>`
  },
  {
    slug: "staff",
    group: "Staff",
    title: "Staff tools",
    blurb: "Moderation, admin, directory ads, and logs.",
    body: `
      <p>Staff links appear in the sidebar only for accounts that have the role.</p>
      <ul>
        <li><b>Moderation</b> is for moderators and admins. Review reports, shops, and listings there.</li>
        <li><b>Admin</b> is for admins and head admins. It covers accounts, money, and site tools.</li>
        <li><b>Directory ads</b> is where admins edit the ad on Find shops.</li>
        <li><b>Logs</b> is for head admins.</li>
      </ul>
      <p>Head admins check wallet deposits and withdrawals on the wallet page, and they verify Minecraft names. A head admin can also make someone a courier from Discord with <code>/courier-make</code>, if that Discord is linked to a CivShops account.</p>`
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
