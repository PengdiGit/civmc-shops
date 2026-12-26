(function () {
  const app = document.getElementById("bo-app");
  const msg = document.getElementById("msg");
  const params = new URLSearchParams(location.search);
  let me = null, profile = null, access = null;
  let current = null, offers = [], comments = [], progress = {};
  let people = {};
  let busy = false;
  let messageContacts = new Set();
  function messageLink(id, label = "Message") {
    if (!me || !id || id === me || !current || current.status === "removed" || !messageContacts.has(id)) return "";
    return `<a class="small" href="${esc(pageHref("messages", { to: id, buy_order: current.id }))}">${esc(label)}</a>`;
  }
  let listState = null;

  const url = p => pageHref("buy-orders", p || {});
  const num = n => Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
  const dia = n => num(n) + "d";
  const date = t => new Date(t).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  const pay = m => m === "wallet" ? "Wallet payment" : "Physical diamonds";
  const statusText = s => ({ open: "Open", filled: "Filled", closed: "Closed", removed: "Removed", pending: "Pending", accepted: "Accepted", declined: "Declined", withdrawn: "Withdrawn", completed: "Completed", cancelled: "Cancelled" }[s] || s);
  const tag = s => `<span class="tag ${s === "open" || s === "completed" ? "ok" : s === "removed" || s === "cancelled" ? "bad" : ""}">${esc(statusText(s))}</span>`;
  const canWrite = () => !!(me && profile && !stillTimedOut(profile) && !needsVerification(profile));
  const preview = () => access && !access.released ? '<div class="bo-preview">Private preview. Only the head admin and test accounts can see buy orders.</div>' : "";

  function check(r) {
    if (r.error) throw new Error(r.error.message || "Something went wrong.");
    return r.data;
  }
  function person(id) {
    const p = people[id];
    if (!id || !p) return "Deleted account";
    return `<a href="${esc(profilePath(p, id))}">${esc(profileDisplayName(p))}</a>`;
  }
  async function loadPeople(ids) {
    const need = [...new Set(ids.filter(Boolean))].filter(id => !people[id]);
    for (let i = 0; i < need.length; i += 100) {
      const rows = check(await sb.from("profiles").select("id,username,mc_username,discord_username").in("id", need.slice(i, i + 100)));
      (rows || []).forEach(p => { people[p.id] = p; });
    }
  }
  async function loadProgress(ids) {
    const out = {};
    for (let i = 0; i < ids.length; i += 40) {
      const rows = check(await sb.rpc("buy_order_progress", { p_orders: ids.slice(i, i + 40) }));
      (rows || []).forEach(r => {
        if (!out[r.order_id]) out[r.order_id] = { items: {}, comments: Number(r.comment_count) };
        out[r.order_id].items[r.item_index] = Number(r.quantity);
      });
    }
    return out;
  }
  function covered(b, i) { return Number(progress[b.id]?.items?.[i] || 0); }
  function remaining(b, i) { return Math.max(0, Number(b.items[i].quantity) - covered(b, i)); }
  function qty(n) {
    n = Number(n);
    if (n >= 4096 && n % 4096 === 0) return `${num(n)} (${num(n / 4096)} CS)`;
    if (n >= 64 && n % 64 === 0) return `${num(n)} (${num(n / 64)} ${n === 64 ? "stack" : "stacks"})`;
    return num(n);
  }
  function itemsHtml(b) {
    return `<ul class="bo-items">${b.items.map((x, i) => `<li>${itemIcon(x.item)}<div><b>${esc(qty(x.quantity))} × ${esc(x.item)}</b>
      ${x.notes ? `<div class="meta">${esc(x.notes)}</div>` : ""}
      ${covered(b, i) ? `<div class="meta">${esc(num(covered(b, i)))} covered by accepted deals</div>` : ""}</div></li>`).join("")}</ul>`;
  }
  function go(p) { location.href = url(p); }
  function showError(e) {
    setMsg(msg, e && e.message ? e.message : String(e), "err");
  }
  function loginNote() {
    if (!me) return `<p><a class="primary" href="${esc(loginHref())}">Log in</a> <span class="meta">to post, comment, or make an offer.</span></p>`;
    if (!canWrite()) return `<p class="meta">${profile && stillTimedOut(profile) ? "Your account is timed out." : `<a href="${esc(pageHref("verify"))}">Connect Discord and Minecraft</a> to post, comment, or make an offer.`}</p>`;
    return "";
  }

  async function fetchOrders(build) {
    const all = [];
    for (let from = 0; ; from += 200) {
      const rows = check(await build().range(from, from + 199)) || [];
      all.push(...rows);
      if (rows.length < 200) break;
    }
    return all;
  }

  async function renderList() {
    const tab = ["mine", "offers"].includes(params.get("tab")) && me ? params.get("tab") : "browse";
    let myOffers = [];
    let orders;
    if (tab === "offers") {
      myOffers = await fetchOrders(() => sb.from("buy_order_offers").select("*").eq("seller_id", me).order("created_at", { ascending: false }));
      const ids = [...new Set(myOffers.map(o => o.order_id))];
      orders = [];
      for (let i = 0; i < ids.length; i += 100) {
        orders.push(...(check(await sb.from("buy_orders").select("*").in("id", ids.slice(i, i + 100))) || []));
      }
      orders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    } else if (tab === "mine") {
      orders = await fetchOrders(() => sb.from("buy_orders").select("*").eq("buyer_id", me).order("created_at", { ascending: false }));
    } else {
      orders = await fetchOrders(() => sb.from("buy_orders").select("*").eq("status", "open").order("created_at", { ascending: false }));
    }
    progress = await loadProgress(orders.map(o => o.id));
    await loadPeople(orders.map(o => o.buyer_id));
    const cities = [...new Set(orders.map(o => o.city).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    listState = { orders, tab, myOffers, limit: 24 };
    app.innerHTML = `${preview()}
      <header class="page-hero bo-head"><div><span class="page-eyebrow">Marketplace</span><h1>Buy orders</h1>
      <p class="sub">Post the items you need, or make an offer to someone looking for what you have.</p></div>
      ${canWrite() ? `<a class="primary" href="${esc(url({ new: "1" }))}">Post a buy order</a>` : ""}</header>
      ${loginNote()}
      <div class="bo-tabs">
        <a class="${tab === "browse" ? "on" : ""}" href="${esc(url())}">Browse</a>
        ${me ? `<a class="${tab === "mine" ? "on" : ""}" href="${esc(url({ tab: "mine" }))}">My buy orders</a>
        <a class="${tab === "offers" ? "on" : ""}" href="${esc(url({ tab: "offers" }))}">My offers</a>` : ""}
      </div>
      <div class="bo-filters">
        <div class="bo-search"><label for="bo-q">Search</label><input id="bo-q" type="search" placeholder="Item or buy order" value="${esc(params.get("q") || "")}"></div>
        <div><label for="bo-city-filter">City</label><select id="bo-city-filter"><option value="">All cities</option>${cities.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select></div>
        <div><label for="bo-pay-filter">Payment</label><select id="bo-pay-filter"><option value="">Any payment</option><option value="wallet">Wallet payment</option><option value="physical">Physical diamonds</option></select></div>
        <div><label for="bo-sort">Sort</label><select id="bo-sort"><option value="new">Newest</option><option value="high">Highest price</option><option value="low">Lowest price</option></select></div>
      </div>
      <p class="meta" id="bo-count"></p><div class="bo-grid" id="bo-list"></div><div class="bo-more" id="bo-more"></div>`;
    ["bo-q", "bo-city-filter", "bo-pay-filter", "bo-sort"].forEach(id => {
      document.getElementById(id).addEventListener(id === "bo-q" ? "input" : "change", () => { listState.limit = 24; paintList(); });
    });
    paintList();
  }

  function paintList() {
    const s = listState;
    const q = document.getElementById("bo-q").value.trim().toLowerCase();
    const city = document.getElementById("bo-city-filter").value;
    const payment = document.getElementById("bo-pay-filter").value;
    const sort = document.getElementById("bo-sort").value;
    const rows = s.orders.filter(b => {
      const hay = [b.title, b.description, b.city, ...b.items.flatMap(x => [x.item, x.notes])].join(" ").toLowerCase();
      return (!q || q.split(/\s+/).every(w => hay.includes(w))) && (!city || b.city === city || (b.receive_method === "meetup" && b.receive_details?.meetup === "anywhere")) && (!payment || b.payment_method === payment);
    });
    if (sort !== "new") rows.sort((a, b) => {
      if (a.price == null) return b.price == null ? 0 : 1;
      if (b.price == null) return -1;
      return sort === "high" ? b.price - a.price : a.price - b.price;
    });
    document.getElementById("bo-count").textContent = `${rows.length} buy order${rows.length === 1 ? "" : "s"}`;
    const box = document.getElementById("bo-list");
    if (!rows.length) {
      box.innerHTML = `<div class="card"><p>${q || city || payment ? "No buy orders match these filters." : s.tab === "mine" ? "You haven't posted any buy orders yet." : s.tab === "offers" ? "You haven't made any offers yet." : "No open buy orders yet."}</p></div>`;
    } else {
      box.innerHTML = rows.slice(0, s.limit).map(b => {
        const mine = s.myOffers.filter(o => o.order_id === b.id);
        return `<article class="card bo-card">
          <div class="bo-top"><h2><a href="${esc(url({ id: b.id }))}">${esc(b.title)}</a></h2><span class="bo-price">${b.price == null ? "Open to offers" : esc(dia(b.price))}</span></div>
          <div class="row"><span class="tag">${esc(pay(b.payment_method))}</span>${b.status !== "open" ? tag(b.status) : ""}${b.price != null ? '<span class="meta">Total for all items</span>' : ""}</div>
          <ul class="bo-items">${b.items.slice(0, 4).map(x => `<li>${itemIcon(x.item)}<div>${esc(qty(x.quantity))} × ${esc(x.item)}${x.notes ? `<div class="meta">${esc(x.notes)}</div>` : ""}</div></li>`).join("")}</ul>
          ${b.items.length > 4 ? `<div class="meta">+ ${b.items.length - 4} more items</div>` : ""}
          ${mine.length ? `<div class="meta">Your offers: ${mine.map(o => `${esc(dia(o.price))} ${tag(o.status)}`).join(" ")}</div>` : ""}
          <div class="meta">${b.receive_method ? `${esc(receiveName(b.receive_method))} · ` : ""}${esc(b.city || (b.receive_method === "meetup" && b.receive_details?.meetup === "anywhere" ? "Anywhere" : "Any city"))} · ${person(b.buyer_id)}</div>
          <div class="bo-foot"><span class="meta">${progress[b.id]?.comments || 0} comment${progress[b.id]?.comments === 1 ? "" : "s"} · ${esc(date(b.created_at))}</span>
          <a class="primary small" href="${esc(url({ id: b.id }))}">View buy order</a></div>
        </article>`;
      }).join("");
    }
    document.getElementById("bo-more").innerHTML = rows.length > s.limit ? '<button type="button" data-act="more">Load more</button>' : "";
  }

  function itemRow(x = {}) {
    let quantity = x.quantity || 64, unit = 1;
    if (quantity % 4096 === 0) { quantity /= 4096; unit = 4096; }
    else if (quantity % 64 === 0) { quantity /= 64; unit = 64; }
    return `<div class="bo-item-row">
      <div class="bo-field bo-item-name"><label>Item<div class="bo-item-pick"><input type="text" data-f="item" list="bo-item-options" required maxlength="100" value="${esc(x.item || "")}" placeholder="e.g. iron ingot"><button type="button" data-act="pick">Pick</button></div></label></div>
      <div class="bo-field"><label>Quantity<input type="number" data-f="quantity" min="1" step="1" max="10000000" required value="${esc(quantity)}"></label></div>
      <div class="bo-field"><label>Unit<select data-f="unit"><option value="1" ${unit === 1 ? "selected" : ""}>Items</option><option value="64" ${unit === 64 ? "selected" : ""}>Stacks (64)</option><option value="4096" ${unit === 4096 ? "selected" : ""}>CS (4096)</option></select></label></div>
      <button type="button" class="small bo-remove" data-act="remove-item">Remove</button>
      <div class="bo-field bo-wide"><label>Enchantments or other details (optional)<input type="text" data-f="notes" maxlength="200" value="${esc(x.notes || "")}" placeholder="e.g. Protection IV, Unbreaking III"></label></div>
    </div>`;
  }

  function coordInputs(prefix, d = {}) {
    d = d || {};
    return `<div class="bo-coords">${["x","y","z"].map(axis => `<div class="bo-field">
      <label for="bo-${prefix}-${axis}">${axis.toUpperCase()}${axis === "y" ? " (optional)" : ""}</label>
      <input id="bo-${prefix}-${axis}" name="${prefix}_${axis}" type="number" step="1" min="-30000000" max="30000000" value="${esc(d[axis])}"></div>`).join("")}</div>`;
  }

  function receiveName(method) {
    return { delivered: "Delivered", meetup: "Meet-up", other: "Other" }[method] || "";
  }

  function receiveHtml(b) {
    const d = b.receive_details || {};
    let location = "";
    if (b.receive_method === "delivered" || (b.receive_method === "meetup" && d.meetup === "location")) {
      location = d.y == null ? coordsHtml(d.x, d.z)
        : `<a class="maplink" href="${esc(mapUrl(d.x, d.z))}" target="_blank" rel="noopener" title="Open on CivInfo map">X ${esc(d.x)}, Y ${esc(d.y)}, Z ${esc(d.z)}</a>`;
    } else if (b.receive_method === "meetup" && d.meetup === "anywhere") {
      location = "Anywhere";
    }
    return `<div><b>${esc(receiveName(b.receive_method))}</b></div>
      ${location ? `<div>${b.receive_method === "delivered" ? "Box: " : ""}${location}</div>` : ""}
      ${d.notes ? `<div class="bo-text">${esc(d.notes)}</div>` : ""}`;
  }

  async function renderEditor(editId) {
    if (!canWrite()) {
      app.innerHTML = preview() + (loginNote() || "<p>You can't post a buy order.</p>");
      return;
    }
    let b = null;
    if (editId) {
      b = check(await sb.from("buy_orders").select("*").eq("id", editId).maybeSingle());
      if (!b || b.buyer_id !== me) throw new Error("Buy order not found.");
    }
    const v = b || { title: "", items: [{}], price: null, city: profile.default_dropoff_city || profile.place_city || "", handover: "", description: "", payment_method: "", allow_partial: true };
    if (!b && params.get("item")) v.items = [{ item: params.get("item").slice(0, 100), quantity: 64 }];
    app.innerHTML = `${preview()}<p><a class="back" href="${esc(b ? url({ id: b.id }) : url())}">← ${b ? "Back to buy order" : "All buy orders"}</a></p>
      <header class="page-hero"><h1>${b ? "Edit buy order" : "Post a buy order"}</h1></header>
      <form id="bo-editor" class="card bo-form bo-panel">
        <div class="bo-field"><label for="bo-title">Title (optional)</label><input id="bo-title" name="title" maxlength="120" value="${esc(b ? b.title : "")}" placeholder="Leave blank to use the item name"></div>
        <fieldset class="bo-fieldset"><legend>Items you need</legend>
          <div id="bo-editor-items">${v.items.map(itemRow).join("")}</div>
          <button type="button" data-act="add-item">Add another item</button>
          <datalist id="bo-item-options">${ITEMS.map(n => `<option value="${esc(n)}"></option>`).join("")}</datalist>
        </fieldset>
        <div class="bo-field"><label for="bo-price">Total price in diamonds (optional)</label><input id="bo-price" name="price" type="number" min="0.01" max="1000000" step="0.01" value="${v.price == null ? "" : esc(v.price)}">
          <div class="meta">The total you're offering for everything listed. Leave blank to ask sellers for prices. Sellers can propose a different price.</div></div>
        <fieldset class="bo-fieldset"><legend>How will you pay?</legend><div class="bo-payments">
          <label class="bo-payment"><input type="radio" name="payment_method" value="wallet" required ${v.payment_method === "wallet" ? "checked" : ""}><span><b>Wallet</b><span class="meta">When an offer is accepted, your diamonds are held in escrow. The seller receives them when you confirm receipt.</span></span></label>
          <label class="bo-payment"><input type="radio" name="payment_method" value="physical" required ${v.payment_method === "physical" ? "checked" : ""}><span><b>Physical diamonds</b><span class="meta">You pay the seller with diamonds in game.</span></span></label>
        </div></fieldset>
        <fieldset class="bo-fieldset"><legend>How will you receive the items?</legend>
          <div class="bo-receive-options">
            ${[["delivered","Delivered"],["meetup","Meet-up"],["other","Other"]].map(([key,label]) => `
              <label class="bo-payment"><input type="radio" name="receive_method" value="${key}" required ${v.receive_method === key ? "checked" : ""}><span><b>${label}</b></span></label>`).join("")}
          </div>
          ${b && !b.receive_method && b.handover ? `<p class="meta">Previous handover: ${esc(b.handover)}</p>` : ""}
          <div id="bo-receive-delivered" class="bo-receive-panel" hidden>
            <b>Location of your box</b>
            <div data-city-slot="delivered"></div>
            ${coordInputs("delivered", v.receive_method === "delivered" ? v.receive_details : !b ? { x: profile.default_dropoff_x, y: profile.default_dropoff_y, z: profile.default_dropoff_z } : {})}
            <div class="bo-field"><label for="bo-box-notes">Box details (optional)<input id="bo-box-notes" name="box_notes" maxlength="300" value="${esc(v.receive_method === "delivered" ? v.receive_details?.notes || "" : !b ? profile.default_dropoff_label || "" : "")}" placeholder="e.g. Mailbox next to the town hall"></label></div>
          </div>
          <fieldset id="bo-receive-meetup" class="bo-receive-panel bo-meetup-section" hidden>
            <legend>Where will you meet?</legend>
            <div class="bo-meetup-options">
              <label class="bo-payment"><input type="radio" name="meetup" value="location" required ${v.receive_details?.meetup === "location" ? "checked" : ""}><span><b>Specific location</b></span></label>
              <label class="bo-payment"><input type="radio" name="meetup" value="anywhere" required ${v.receive_details?.meetup === "anywhere" ? "checked" : ""}><span><b>Anywhere</b></span></label>
            </div>
            <div id="bo-meetup-location" class="bo-receive-panel" hidden>
              <div data-city-slot="meetup"></div>
              ${coordInputs("meetup", v.receive_method === "meetup" ? v.receive_details : {})}
            </div>
          </fieldset>
          <div id="bo-receive-other" class="bo-receive-panel" hidden>
            <div class="bo-field"><label for="bo-other-notes">How will you receive the items?<input id="bo-other-notes" name="other_notes" maxlength="300" value="${esc(v.receive_method === "other" ? v.receive_details?.notes || "" : b && !b.receive_method ? b.handover || "" : "")}" placeholder="Describe how the seller should give you the items"></label></div>
            <div data-city-slot="other"></div>
          </div>
          <div class="bo-field" id="bo-city-field" hidden><label for="bo-city" id="bo-city-label">City (optional)</label><input id="bo-city" name="city" maxlength="80" value="${esc(v.city)}" placeholder="Any city"></div>
        </fieldset>
        <div class="bo-field"><label for="bo-description">Description (optional)</label><textarea id="bo-description" name="description" maxlength="1500">${esc(v.description)}</textarea></div>
        <label class="bo-check"><input type="checkbox" name="allow_partial" ${v.allow_partial ? "checked" : ""}> Allow sellers to supply part of this order</label>
        ${b ? '<p class="meta">Saving changes declines pending offers. Sellers can send new offers for the updated order.</p>' : ""}
        <div class="bo-actions"><button class="primary" type="submit">${b ? "Save changes" : "Post buy order"}</button><a class="back" href="${esc(b ? url({ id: b.id }) : url())}">Cancel</a></div>
      </form>`;
    const city = document.getElementById("bo-city");
    if (window.bindSearchCombo) window.bindSearchCombo(city, () => (typeof CIVMC_PLACES !== "undefined" ? CIVMC_PLACES.cities : []));
    const editor = document.getElementById("bo-editor");
    function updateReceiving() {
      const method = editor.elements.receive_method.value;
      const meetup = editor.elements.meetup.value;
      ["delivered","meetup","other"].forEach(key => {
        const panel = document.getElementById("bo-receive-" + key);
        panel.hidden = method !== key;
      });
      document.getElementById("bo-meetup-location").hidden = !(method === "meetup" && meetup === "location");
      const cityField = document.getElementById("bo-city-field");
      const showCity = method === "delivered" || method === "other" || (method === "meetup" && meetup === "location");
      cityField.hidden = !showCity;
      if (showCity) {
        const slot = editor.querySelector(`[data-city-slot="${method}"]`);
        if (cityField.parentElement !== slot) slot.appendChild(cityField);
      }
      city.disabled = !showCity;
      city.required = method === "meetup" && meetup === "location";
      city.placeholder = city.required ? "Choose a city" : "Any city";
      document.getElementById("bo-city-label").textContent = city.required ? "City" : "City (optional)";
      editor.querySelectorAll('[name="meetup"]').forEach(el => { el.disabled = method !== "meetup"; });
      ["delivered","meetup"].forEach(prefix => {
        const active = prefix === "delivered" ? method === "delivered" : method === "meetup" && meetup === "location";
        ["x","y","z"].forEach(axis => {
          const input = editor.elements[prefix + "_" + axis];
          input.disabled = !active;
          input.required = active && axis !== "y";
        });
      });
      editor.elements.box_notes.disabled = method !== "delivered";
      editor.elements.other_notes.disabled = method !== "other";
      editor.elements.other_notes.required = method === "other";
    }
    editor.addEventListener("change", e => {
      if (e.target.name === "receive_method" || e.target.name === "meetup") updateReceiving();
    });
    updateReceiving();
    document.getElementById("bo-editor").addEventListener("submit", async e => {
      e.preventDefault();
      const f = e.target;
      try {
        const items = [...f.querySelectorAll(".bo-item-row")].map(r => {
          const q = Number(r.querySelector('[data-f="quantity"]').value);
          const u = Number(r.querySelector('[data-f="unit"]').value);
          const total = q * u;
          if (!Number.isInteger(q) || total < 1 || total > 10000000) throw new Error("Enter a quantity from 1 to 10,000,000 items.");
          return { item: r.querySelector('[data-f="item"]').value.trim(), quantity: total, notes: r.querySelector('[data-f="notes"]').value.trim() };
        });
        const method = f.elements.receive_method.value;
        const meetup = f.elements.meetup.value;
        let receiveDetails = {};
        if (method === "delivered" || (method === "meetup" && meetup === "location")) {
          ["x","y","z"].forEach(axis => {
            const value = f.elements[method + "_" + axis].value.trim();
            if (value === "" && axis === "y") receiveDetails[axis] = null;
            else {
              const n = Number(value);
              if (value === "" || !Number.isInteger(n) || Math.abs(n) > 30000000) throw new Error("Enter whole numbers for the location coordinates.");
              receiveDetails[axis] = n;
            }
          });
        }
        if (method === "delivered") receiveDetails.notes = f.elements.box_notes.value.trim();
        if (method === "meetup") receiveDetails.meetup = meetup;
        if (method === "other") {
          receiveDetails.notes = f.elements.other_notes.value.trim();
          if (!receiveDetails.notes) throw new Error("Describe how you will receive the items.");
        }
        const cityValue = method === "meetup" && meetup === "anywhere" ? "" : f.elements.city.value.trim();
        if (method === "meetup" && meetup === "location" && !cityValue) throw new Error("Enter the city for the meet-up.");
        const data = {
          title: f.elements.title.value.trim(), items, price: f.elements.price.value,
          city: cityValue, handover: "",
          receive_method: method, receive_details: receiveDetails,
          description: f.elements.description.value.trim(),
          payment_method: f.elements.payment_method.value,
          allow_partial: f.elements.allow_partial.checked
        };
        if (b) data.order_id = b.id;
        const r = await act(b ? "edit" : "create", data, false);
        if (r) go({ id: r.order_id });
      } catch (err) { showError(err); }
    });
  }

  function offerItems(o) {
    return `<ul class="bo-items">${o.items.map(x => `<li>${itemIcon(x.item)}<div>${esc(qty(x.quantity))} × ${esc(x.item)}${x.notes ? `<div class="meta">${esc(x.notes)}</div>` : ""}</div></li>`).join("")}</ul>`;
  }
  function btn(action, label, o, cls = "", confirmText = "") {
    return `<button type="button" class="small ${cls}" data-act="${action}" ${o ? `data-offer="${esc(o.id)}" data-revision="${o.revision}"` : ""} ${confirmText ? `data-confirm="${esc(confirmText)}"` : ""}>${esc(label)}</button>`;
  }

  function offerHtml(o) {
    const b = current;
    const buyer = b.buyer_id === me;
    const seller = o.seller_id === me;
    const participant = buyer || seller;
    const other = buyer ? o.seller_id : seller ? b.buyer_id : o.seller_id;
    let actions = "";
    if (o.status === "pending" && participant) {
      if (o.proposed_by !== me && b.status === "open" && canWrite()) {
        let confirmation = `Accept this offer for ${dia(o.price)}?`;
        if (o.payment_method === "wallet") confirmation += ` ${dia(o.price)} will be held from the buyer's wallet until the buyer confirms receipt.`;
        actions += btn("accept", `Accept ${dia(o.price)}`, o, "primary", confirmation);
        actions += btn("decline", "Decline", o);
      }
      if (seller && canWrite()) actions += btn("withdraw", "Withdraw", o, "", "Withdraw this offer?");
    }
    if (o.status === "accepted") {
      if (seller && !o.delivered_at) actions += btn("delivered", "Mark items as handed over", o, "primary");
      if (buyer) actions += btn("complete", "Confirm received", o, "primary",
        o.payment_method === "wallet" ? `Confirm you received the items and pay ${dia(o.price)} to the seller?` : "Confirm you received the items and paid the seller?");
      if (seller) actions += btn("cancel_deal", "Cancel deal", o, "danger",
        o.payment_method === "wallet" ? "Cancel this deal and refund the buyer?" : "Cancel this deal?");
      if (buyer) {
        if (o.cancel_requested_by && o.cancel_requested_by !== me) {
          actions += btn("cancel_deal", "Agree to cancel", o, "danger", "Cancel this deal?");
        } else if (!o.cancel_requested_by) {
          actions += btn("request_cancel", "Request cancellation", o);
        }
      }
      if (participant && o.cancel_requested_by) {
        actions += btn("reject_cancel", o.cancel_requested_by === me ? "Withdraw cancellation request" : "Keep deal", o);
      }
      if (profile?.is_head) {
        actions += btn("resolve_pay", "Admin: complete deal", o, "", "Complete this deal and release any held diamonds to the seller?");
        actions += btn("resolve_refund", "Admin: cancel and refund", o, "danger", "Cancel this deal and refund any held diamonds to the buyer?");
      }
    }
    if (participant) actions += messageLink(other, buyer ? "Message seller" : "Message buyer");
    const contact = (o.status === "accepted" || o.status === "completed") && participant && people[other]?.discord_username
      ? `<p class="meta">Discord: ${esc(people[other].discord_username)}</p>` : "";
    let note = "";
    if (o.status === "pending") note = o.proposed_by === me ? "Waiting for the other player." : participant ? "Waiting for your response." : "";
    if (o.status === "accepted") {
      note = o.payment_method === "wallet" ? `${dia(o.price)} held in escrow.` : "Pay with physical diamonds in game.";
      note += o.delivered_at ? " Seller marked the items as handed over." : " Arrange the handover in game.";
    }
    if (o.status === "completed") note = o.payment_method === "wallet" ? `${dia(o.price)} paid to the seller.` : "Completed with physical payment.";
    if (o.status === "cancelled" && o.payment_method === "wallet") note = `${dia(o.price)} refunded to the buyer.`;
    return `<article class="bo-entry">
      <div class="bo-top"><h3>${buyer || !participant ? "Seller: " + person(o.seller_id) : "Your offer"} ${tag(o.status)}</h3><span class="bo-price">${esc(dia(o.price))}</span></div>
      <div style="margin-top:10px">${offerItems(o)}</div>
      ${o.message ? `<p class="bo-text">${esc(o.message)}</p>` : ""}
      ${o.message_in_chat && participant ? `<p class="meta">Private message sent. <a href="${esc(pageHref("messages", { to: other }))}">Open conversation</a></p>` : ""}
      <p class="meta">${esc(pay(o.payment_method))}${note ? " · " + esc(note) : ""}</p>
      ${o.status === "accepted" && o.cancel_requested_by ? `<p class="meta">${person(o.cancel_requested_by)} requested cancellation.</p>` : ""}
      ${contact}
      ${actions ? `<div class="bo-actions">${actions}</div>` : ""}
      ${o.status === "pending" && participant && b.status === "open" && canWrite() ? `<details style="margin-top:10px"><summary>Propose a different price</summary>
        <form class="bo-offer-form" data-form="counter" data-offer="${esc(o.id)}" data-revision="${o.revision}">
          <div class="bo-field"><label>Total price in diamonds<input type="number" name="price" min="0.01" max="1000000" step="0.01" required value="${esc(o.price)}"></label></div>
          <div class="bo-field"><label>Message (optional)<input type="text" name="message" maxlength="500"></label>${messageContacts.has(other) ? '<div class="meta">This will be sent as a private message linked to this buy order.</div>' : ''}</div>
          <div><button type="submit" class="small">Send counteroffer</button></div>
        </form></details>` : ""}
    </article>`;
  }

  function commentHtml(c) {
    return `<article class="bo-entry ${c.parent_id ? "bo-reply" : ""}">
      <div class="bo-top"><h3>${person(c.author_id)} <span class="meta">${esc(date(c.created_at))}</span></h3>
      <div class="row">${current.buyer_id === me || c.author_id === me ? "" : current.buyer_id === c.author_id ? messageLink(c.author_id) : ""}
      ${current.buyer_id === me ? messageLink(c.author_id) : ""}
      ${canWrite() && current.status !== "removed" ? `<button type="button" class="small" data-act="reply" data-comment="${esc(c.parent_id || c.id)}">Reply</button>` : ""}
      ${me && (c.author_id === me || profile?.is_head) ? `<button type="button" class="small danger" data-act="delete_comment" data-comment="${esc(c.id)}" data-confirm="Delete this comment?">Delete</button>` : ""}</div></div>
      <p class="bo-text">${esc(c.body)}</p></article>`;
  }

  async function renderDetail(id) {
    current = check(await sb.from("buy_orders").select("*").eq("id", id).maybeSingle());
    if (!current) {
      app.innerHTML = `${preview()}<p>This buy order isn't available.</p><a href="${esc(url())}">All buy orders</a>`;
      return;
    }
    const b = current;
    const [offerRows, commentRows, pr] = await Promise.all([
      me ? fetchOrders(() => sb.from("buy_order_offers").select("*").eq("order_id", id).order("created_at", { ascending: false })) : Promise.resolve([]),
      fetchOrders(() => sb.from("buy_order_comments").select("*").eq("order_id", id).order("created_at", { ascending: true })),
      loadProgress([id])
    ]);
    offers = offerRows; comments = commentRows; progress = pr;
    messageContacts = new Set();
    if (me) {
      try {
        const allowed = await sb.rpc("feature_access", { p_feature: "messages" });
        if (!allowed.error && allowed.data?.allowed) {
          const r = await sb.rpc("chat", { p_action: "contacts", p_data: {
            user_ids: [...new Set([current.buyer_id, ...offers.map(o => o.seller_id), ...comments.map(c => c.author_id)].filter(Boolean))]
          } });
          if (!r.error) messageContacts = new Set(r.data?.user_ids || []);
        }
      } catch (_) {}
    }
    await loadPeople([b.buyer_id, ...offers.map(o => o.seller_id), ...comments.map(c => c.author_id)]);
    document.title = b.title + " - Buy orders - CivShops";
    const buyer = b.buyer_id === me;
    const hasDeals = offers.some(o => o.status === "accepted" || o.status === "completed");
    const pendingMine = offers.find(o => o.seller_id === me && o.status === "pending");
    let ownerActions = "";
    if (buyer) {
      if (b.status === "open" && !hasDeals && canWrite()) ownerActions += `<a class="primary small" href="${esc(url({ edit: b.id }))}">Edit</a>`;
      if ((b.status === "open" || b.status === "filled") && canWrite()) ownerActions += btn("close", "Close buy order", null, "", "Close this buy order? Pending offers will be declined. Accepted deals will continue.");
      if (b.status === "closed" && canWrite()) ownerActions += btn("reopen", "Reopen", null);
    }
    if ((buyer || profile?.is_head) && b.status !== "removed" && canWrite()) {
      ownerActions += btn("remove", "Remove", null, "danger", "Remove this buy order? Pending offers will be declined. Accepted deals will continue.");
    }

    let sellerForm = "";
    if (me && !buyer && b.status === "open" && canWrite()) {
      const initial = b.items.map((x, i) => {
        const prev = pendingMine?.items.find(y => y.index === i);
        return pendingMine ? (prev ? prev.quantity : 0) : remaining(b, i);
      });
      sellerForm = `<section class="card bo-panel"><h2>${pendingMine ? "Update your offer" : "Make an offer"}</h2>
        <p class="meta">${esc(pay(b.payment_method))}. Offers are private to the buyer, the seller, and the head admin.</p>
        <form class="bo-offer-form" data-form="offer">
        ${b.items.map((x, i) => remaining(b, i) > 0 ? `<div class="bo-offer-qty"><label for="bo-offer-${i}">${esc(x.item)}<span class="meta"> (${esc(num(remaining(b, i)))} needed)</span></label>
          <input id="bo-offer-${i}" data-offer-index="${i}" type="number" min="0" max="${remaining(b, i)}" step="1" required value="${initial[i]}" ${b.allow_partial ? "" : "readonly"}></div>` : "").join("")}
        <div class="bo-field"><label for="bo-offer-price">Total price in diamonds</label><input id="bo-offer-price" name="price" type="number" min="0.01" max="1000000" step="0.01" required value="${pendingMine ? esc(pendingMine.price) : b.price != null ? esc(b.price) : ""}"></div>
        <div class="bo-field"><label for="bo-offer-message">Message (optional)</label><textarea id="bo-offer-message" name="message" maxlength="500" placeholder="When and where can you hand over the items?">${esc(pendingMine?.message || "")}</textarea>${messageContacts.has(b.buyer_id) ? '<div class="meta">This will be sent as a private message to the buyer, linked to this buy order.</div>' : ''}</div>
        <div><button class="primary" type="submit">${pendingMine ? "Update offer" : "Send offer"}</button></div>
        </form></section>`;
    } else if (!me || (!canWrite() && !buyer)) sellerForm = `<section class="card bo-panel">${loginNote()}</section>`;

    const active = offers.filter(o => ["pending", "accepted"].includes(o.status));
    const past = offers.filter(o => !["pending", "accepted"].includes(o.status));
    const roots = comments.filter(c => !c.parent_id);
    app.innerHTML = `${preview()}<p><a class="back" href="${esc(url())}">← All buy orders</a></p>
      <header class="page-hero"><div class="bo-top"><div><h1>${esc(b.title)}</h1><div class="row">${tag(b.status)}<span class="tag">${esc(pay(b.payment_method))}</span></div></div>
      <div><div class="bo-price">${b.price == null ? "Open to offers" : esc(dia(b.price))}</div>${b.price != null ? '<div class="meta">Total for all items</div>' : ""}</div></div></header>
      <div class="bo-detail" style="margin-top:14px">
        <div class="bo-detail-main">
          <section class="card bo-panel"><h2>Items needed</h2>${itemsHtml(b)}
            <dl class="bo-facts"><dt>Buyer</dt><dd>${person(b.buyer_id)} ${messageLink(b.buyer_id, "Message buyer")}</dd>
            ${b.receive_method ? `<dt>Receiving items</dt><dd>${receiveHtml(b)}</dd>` : ""}
            <dt>City</dt><dd>${esc(b.city || "Any city")}</dd>
            ${b.handover ? `<dt>Handover</dt><dd>${esc(b.handover)}</dd>` : ""}
            <dt>Payment</dt><dd>${b.payment_method === "wallet" ? "Wallet. Diamonds are held when an offer is accepted and paid when the buyer confirms receipt." : "Physical diamonds, paid in game."}</dd>
            <dt>Partial orders</dt><dd>${b.allow_partial ? "Allowed" : "Not allowed"}</dd>
            <dt>Posted</dt><dd>${esc(date(b.created_at))}</dd></dl>
            ${b.description ? `<p class="bo-text">${esc(b.description)}</p>` : ""}
            ${ownerActions ? `<div class="bo-actions">${ownerActions}</div>` : ""}
          </section>
          ${buyer || offers.length ? `<section class="card bo-panel"><h2>${buyer || profile?.is_head && !offers.some(o => o.seller_id === me) ? "Offers and deals" : "Your offers and deals"}</h2>
            ${active.length ? active.map(offerHtml).join("") : '<p class="meta">No active offers or deals.</p>'}
            ${past.length ? `<details style="margin-top:12px"><summary>Past offers and deals (${past.length})</summary>${past.map(offerHtml).join("")}</details>` : ""}
          </section>` : ""}
          <section class="card bo-panel" id="bo-comments"><h2>Comments (${comments.length})</h2>
            ${roots.length ? roots.map(c => commentHtml(c) + comments.filter(r => r.parent_id === c.id).map(commentHtml).join("")).join("") : '<p class="meta">No comments yet.</p>'}
            ${canWrite() && b.status !== "removed" ? `<form class="bo-offer-form" data-form="comment" style="margin-top:14px">
              <input type="hidden" name="parent_id" value="">
              <div id="bo-reply-note" class="meta" hidden></div>
              <div class="bo-field"><label for="bo-comment">Add a comment</label><textarea id="bo-comment" name="body" maxlength="500" required></textarea></div>
              <div><button type="submit">Post comment</button></div></form>` : (!me ? loginNote() : "")}
          </section>
        </div>
        <aside>${sellerForm}</aside>
      </div>`;
    const form = app.querySelector('[data-form="offer"]');
    if (form) {
      let touched = !!pendingMine;
      form.elements.price.addEventListener("input", () => { touched = true; });
      const updatePrice = () => {
        if (touched || b.price == null) return;
        const inputs = [...form.querySelectorAll("[data-offer-index]")];
        const full = b.items.every((x, i) => {
          const input = inputs.find(el => Number(el.dataset.offerIndex) === i);
          return input && Number(input.value) === Number(x.quantity);
        });
        if (full) form.elements.price.value = Number(b.price).toFixed(2);
        else if (b.items.length === 1) {
          const p = Math.round(Number(b.price) * Number(inputs[0]?.value || 0) / Number(b.items[0].quantity) * 100) / 100;
          form.elements.price.value = p > 0 ? Math.max(.01, p).toFixed(2) : "";
        } else form.elements.price.value = "";
      };
      form.querySelectorAll("[data-offer-index]").forEach(el => el.addEventListener("input", updatePrice));
      updatePrice();
    }
  }

  async function act(action, data, reload = true) {
    if (busy) return null;
    busy = true;
    const controls = [...app.querySelectorAll("button")];
    controls.forEach(c => { c.disabled = true; });
    try {
      const result = check(await sb.rpc("buy_order_action", { p_action: action, p_data: data }));
      setMsg(msg, "", "");
      if (reload) {
        const y = window.scrollY;
        await render();
        window.scrollTo({ top: y, behavior: "instant" });
      }
      return result;
    } catch (e) {
      showError(e);
      return null;
    } finally {
      busy = false;
      controls.forEach(c => { c.disabled = false; });
    }
  }

  app.addEventListener("click", async e => {
    const el = e.target.closest("[data-act]");
    if (!el || busy) return;
    const action = el.dataset.act;
    if (action === "more") { listState.limit += 24; paintList(); return; }
    if (action === "add-item") {
      const box = document.getElementById("bo-editor-items");
      if (box.children.length >= 20) { showError(new Error("You can add up to 20 items.")); return; }
      box.insertAdjacentHTML("beforeend", itemRow());
      return;
    }
    if (action === "remove-item") {
      const box = document.getElementById("bo-editor-items");
      if (box.children.length === 1) { showError(new Error("Add at least one item.")); return; }
      el.closest(".bo-item-row").remove();
      return;
    }
    if (action === "pick") {
      const input = el.closest(".bo-item-row").querySelector('[data-f="item"]');
      openItemPicker(name => { input.value = name; });
      return;
    }
    if (action === "reply") {
      const f = app.querySelector('[data-form="comment"]');
      f.elements.parent_id.value = el.dataset.comment;
      const c = comments.find(x => x.id === el.dataset.comment);
      const note = document.getElementById("bo-reply-note");
      note.hidden = false;
      note.innerHTML = `Replying to ${person(c?.author_id)} <button type="button" class="small" data-act="cancel-reply">Cancel</button>`;
      f.elements.body.focus();
      return;
    }
    if (action === "cancel-reply") {
      app.querySelector('[data-form="comment"]').elements.parent_id.value = "";
      document.getElementById("bo-reply-note").hidden = true;
      return;
    }
    if (el.dataset.confirm && !confirm(el.dataset.confirm)) return;
    const data = { order_id: current?.id };
    if (el.dataset.offer) {
      data.offer_id = el.dataset.offer;
      data.revision = Number(el.dataset.revision);
    }
    if (action === "delete_comment") data.comment_id = el.dataset.comment;
    const r = await act(action, data, action !== "remove");
    if (r && action === "remove") go(current.buyer_id === me ? { tab: "mine" } : {});
  });

  app.addEventListener("submit", async e => {
    const f = e.target.closest("form[data-form]");
    if (!f) return;
    e.preventDefault();
    const type = f.dataset.form;
    if (type === "comment") {
      await act("comment", { order_id: current.id, body: f.elements.body.value.trim(), parent_id: f.elements.parent_id.value || null });
    } else if (type === "counter") {
      await act("counter", { offer_id: f.dataset.offer, revision: Number(f.dataset.revision), price: f.elements.price.value, message: f.elements.message.value.trim() });
    } else if (type === "offer") {
      const items = [...f.querySelectorAll("[data-offer-index]")]
        .filter(el => Number(el.value) > 0)
        .map(el => ({ index: Number(el.dataset.offerIndex), quantity: Number(el.value) }));
      if (!items.length) { showError(new Error("Enter a quantity for at least one item.")); return; }
      await act("offer", { order_id: current.id, order_revision: current.revision, items, price: f.elements.price.value, message: f.elements.message.value.trim() });
    }
  });

  async function render() {
    if (params.get("new")) return renderEditor(null);
    if (params.get("edit")) return renderEditor(params.get("edit"));
    if (params.get("id")) return renderDetail(params.get("id"));
    return renderList();
  }

  (async function init() {
    try {
      const session = await getSession();
      me = session?.user?.id || null;
      if (me) profile = await getProfile(me);
      access = check(await sb.rpc("feature_access", { p_feature: "buy_orders" }));
      if (!access?.allowed) {
        app.innerHTML = "<p>This page isn't available.</p>";
        return;
      }
      await render();
    } catch (e) {
      app.innerHTML = "";
      showError(e);
    }
  })();
})();
