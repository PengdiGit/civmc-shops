(function () {
  const app = document.getElementById("chat-app");
  const notice = document.getElementById("msg");
  let me = null, profile = null, stopped = false;
  let conversations = [], active = null, generation = 0;
  let inboxHtml = "", searchTimer = null, searchSeq = 0, polling = false;
  let connectionError = false;
  const drafts = new Map();
  const $ = id => document.getElementById(id);
  const name = p => p ? profileDisplayName(p) : "Deleted account";
  const time = t => new Date(t).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  const day = t => new Date(t).toLocaleDateString(undefined, { dateStyle: "medium" });

  function stopForAccountChange() {
    stopped = true;
    generation++;
    drafts.clear();
    active = null;
    app.innerHTML = '<p>Your signed-in account changed. <button type="button" id="chat-reload">Reload messages</button></p>';
    $("chat-reload").onclick = () => location.reload();
  }
  async function sameAccount() {
    const s = await getLocalSession();
    if (stopped) return false;
    if ((s?.user?.id || null) !== me) {
      stopForAccountChange();
      return false;
    }
    return true;
  }
  async function call(action, data = {}) {
    if (!(await sameAccount())) throw new Error("Your signed-in account changed.");
    const r = await sb.rpc("chat", { p_action: action, p_data: data });
    if (!(await sameAccount())) throw new Error("Your signed-in account changed.");
    if (r.error) throw new Error(r.error.message || "Something went wrong.");
    return r.data;
  }
  function showError(e) {
    if (!stopped) setMsg(notice, e?.message || String(e), "err");
  }
  function discordHtml(p) {
    if (!p) return "";
    if (/^\d{15,22}$/.test(String(p.discord_id || ""))) {
      return `<a class="small" href="https://discord.com/users/${esc(p.discord_id)}" target="_blank" rel="noopener noreferrer" title="${esc(p.discord_username ? "Discord: " + p.discord_username : "Open Discord profile")}">Open Discord profile</a>`;
    }
    return p.discord_username ? `<span class="meta">Discord: ${esc(p.discord_username)}</span>` : "";
  }
  function contextHtml(m) {
    let html = "";
    if (m.buy_order) {
      const label = m.buy_order.offer_kind === "counter" ? "Counteroffer from buy order" : m.buy_order.offer_kind === "offer" ? "Offer from buy order" : "Buy order";
      html += `<a class="chat-context-link" href="${esc(pageHref("buy-orders", { id: m.buy_order.id }))}">${label}: ${esc(m.buy_order.title)}</a>`;
    }
    if (m.shop) html += `<a class="chat-context-link" href="${esc(shopPath(m.shop))}">Shop: ${esc(stripCodes(m.shop.name || ""))}</a>`;
    return html;
  }
  function target(s = active) {
    return s.conversationId ? { conversation_id: s.conversationId } : { user_id: s.userId };
  }
  function setUrl(p, replace = false) {
    const href = pageHref("messages", p);
    if (location.pathname + location.search !== href) history[replace ? "replaceState" : "pushState"](null, "", href);
  }

  async function loadInbox() {
    const data = await call("inbox");
    conversations = data.conversations || [];
    paintInbox();
    const total = conversations.reduce((n, c) => n + Number(c.unread || 0), 0);
    if (typeof updateMessagesNav === "function") updateMessagesNav(total);
  }

  function paintInbox() {
    const box = $("chat-list");
    if (!box) return;
    const q = $("chat-filter").value.trim().toLowerCase();
    const rows = conversations.filter(c => !q || [c.person?.username, c.person?.mc_username].some(v => String(v || "").toLowerCase().includes(q)));
    const html = rows.length ? rows.map(c => {
      const last = c.last_message;
      const selected = active && active.userId === c.person?.id;
      const text = !last ? "" : last.deleted ? "Message deleted" : (last.sender_id === me ? "You: " : "") + last.body;
      return `<a class="chat-item ${selected ? "on" : ""} ${c.unread ? "unread" : ""}" href="${esc(pageHref("messages", { c: c.id }))}" data-conversation="${esc(c.id)}" ${selected ? 'aria-current="true"' : ""}>
        ${avatarImg(c.person, 38)}
        <span class="chat-item-main"><span class="chat-item-top"><b>${esc(name(c.person))}</b><time class="meta">${last ? esc(new Date(last.created_at).toDateString() === new Date().toDateString() ? time(last.created_at) : new Date(last.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })) : ""}</time></span>
        <span class="chat-item-top"><span class="chat-preview">${esc(text)}</span>${c.unread ? `<span class="chat-unread" aria-label="${Number(c.unread)} unread">${Number(c.unread)}</span>` : ""}</span></span>
      </a>`;
    }).join("") : `<p class="meta chat-empty-list">${q ? "No conversations match your search." : "No conversations yet. Start a new message to contact another player."}</p>`;
    if (html !== inboxHtml) {
      box.innerHTML = html;
      inboxHtml = html;
    }
  }

  async function searchPeople() {
    const seq = ++searchSeq;
    const box = $("chat-people");
    try {
      const data = await call("search", { q: $("chat-search").value.trim() });
      if (seq !== searchSeq) return;
      box.innerHTML = data.people.length ? data.people.map(p =>
        `<a class="chat-item" href="${esc(pageHref("messages", { to: p.id }))}" data-person="${esc(p.id)}">${avatarImg(p, 32)}<span class="chat-item-main"><b>${esc(name(p))}</b>${p.mc_username && p.mc_username.toLowerCase() !== String(p.username || "").toLowerCase() ? `<span class="meta">Minecraft: ${esc(p.mc_username)}</span>` : ""}</span></a>`
      ).join("") : '<p class="meta chat-empty-list">No players found.</p>';
    } catch (e) { showError(e); }
  }

  function closeSearch() {
    $("chat-new").hidden = true;
    $("chat-inbox").hidden = false;
    searchSeq++;
  }

  function writable(s) {
    return s.canSend && !stillTimedOut(profile) && !needsVerification(profile);
  }

  function headerHtml(s) {
    const p = s.person;
    return `<a class="chat-back" href="${esc(pageHref("messages"))}" data-back>← All messages</a>
      <div class="chat-header-row">
        <a class="chat-person" href="${esc(profilePath(p, p.id))}">${avatarImg(p, 40)}<span><b>${esc(name(p))}</b><span class="meta">${p.discord_username ? "Discord: " + esc(p.discord_username) : "View profile"}</span></span></a>
        <div class="chat-header-actions">${discordHtml(p)}
          <button type="button" class="small" data-block>${s.blocked ? "Unblock" : "Block"}</button>
        </div>
      </div>`;
  }

  function composerHtml(s) {
    if (!s.canSend) {
      return `<p class="meta chat-disabled">${s.blocked ? "You blocked this player. Unblock them to send messages." : "You cannot send messages to this player."}</p>`;
    }
    if (stillTimedOut(profile)) return '<p class="meta chat-disabled">Your account is timed out.</p>';
    if (needsVerification(profile)) return `<p class="meta chat-disabled"><a href="${esc(pageHref("verify"))}">Connect Discord and Minecraft</a> to send messages.</p>`;
    return `<div id="chat-context" class="chat-context" hidden></div>
      <form id="chat-form" class="chat-form">
        <label class="chat-sr" for="chat-input">Message</label>
        <textarea id="chat-input" maxlength="2000" rows="2" placeholder="Write a message…" required></textarea>
        <button type="submit" class="primary" id="chat-send">Send</button>
      </form>
      <div class="chat-compose-foot meta"><span class="chat-keyboard">Enter to send · Shift + Enter for a new line</span><span id="chat-length"></span></div>`;
  }

  function paintContext() {
    const box = $("chat-context");
    if (!box || !active) return;
    box.hidden = !active.context;
    box.innerHTML = active.context ? `<span>${contextHtml(active.context)}</span><button type="button" class="small" data-remove-context aria-label="Remove attached listing">Remove</button>` : "";
  }

  function paintState(s) {
    const header = headerHtml(s);
    if (s.header !== header) {
      $("chat-header").innerHTML = header;
      s.header = header;
    }
    const mode = String(writable(s)) + ":" + String(s.blocked);
    if (s.mode !== mode) {
      $("chat-compose").innerHTML = composerHtml(s);
      s.mode = mode;
      const input = $("chat-input");
      if (input) {
        input.value = drafts.get(s.userId) || "";
        paintContext();
      }
    }
  }

  function paintMessages(mode = "update") {
    const s = active;
    const box = $("chat-messages");
    if (!s || !box) return;
    let previousDay = "";
    let html = s.hasMore ? '<div class="chat-older"><button type="button" class="small" data-older>Load earlier messages</button></div>' : "";
    s.messages.forEach((m, i) => {
      const d = day(m.created_at);
      if (d !== previousDay) {
        html += `<div class="chat-day"><span>${esc(d)}</span></div>`;
        previousDay = d;
      }
      const mine = m.sender_id === me;
      html += `<article class="chat-message ${mine ? "mine" : ""}" data-message="${Number(m.id)}">
        ${contextHtml(m)}
        <div class="chat-body ${m.deleted ? "deleted" : ""}">${m.deleted ? "This message was deleted." : esc(m.body)}</div>
        <div class="chat-message-meta"><time datetime="${esc(m.created_at)}">${esc(time(m.created_at))}</time>
          ${mine && !m.deleted ? `<span>${m.read_at ? "Seen" : "Sent"}</span><button type="button" class="chat-delete" data-delete="${Number(m.id)}">Delete</button>` : ""}
        </div>
      </article>`;
    });
    if (!s.messages.length) html = `<div class="chat-placeholder"><p>Send a message to ${esc(name(s.person))} to start the conversation.</p></div>`;
    if (s.rendered === html) return;
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    const oldHeight = box.scrollHeight, oldTop = box.scrollTop;
    box.innerHTML = html;
    s.rendered = html;
    if (mode === "older") box.scrollTop = oldTop + box.scrollHeight - oldHeight;
    else if (mode === "bottom" || nearBottom) box.scrollTop = box.scrollHeight;
    else box.scrollTop = oldTop;
  }

  async function markRead(s) {
    if (document.hidden || !s.conversationId || isImpersonating()) return;
    const unread = s.messages.filter(m => m.sender_id !== me && !m.read_at);
    if (!unread.length) return;
    const last = unread[unread.length - 1].id;
    await call("read", { conversation_id: s.conversationId, last_id: last });
    try {
      const count = await countUnreadNotifications(me);
      if (!stopped) {
        document.querySelectorAll('#nav a.nav-bell:not(.nav-messages)').forEach(el => {
          el.outerHTML = navBellHtml(count);
        });
      }
    } catch (_) {}
    const now = new Date().toISOString();
    s.messages.forEach(m => {
      if (m.sender_id !== me && !m.read_at && m.id <= last) m.read_at = now;
    });
  }

  function merge(s, data) {
    const latest = data.messages || [];
    s.conversationId = data.conversation_id || s.conversationId;
    s.person = data.person;
    s.userId = data.person.id;
    s.blocked = !!data.blocked_by_me;
    s.canSend = !!data.can_send;
    if (!s.loaded) {
      s.messages = latest;
      s.hasMore = !!data.has_more;
      s.loaded = true;
    } else {
      const map = new Map(s.messages.map(m => [m.id, m]));
      latest.forEach(m => map.set(m.id, m));
      s.messages = [...map.values()].sort((a, b) => a.id - b.id);
    }
  }

  async function loadContext(params) {
    try {
      if (params.get("buy_order")) {
        const r = await sb.from("buy_orders").select("id,title").eq("id", params.get("buy_order")).maybeSingle();
        if (r.error || !r.data) throw new Error("The buy order for this message isn't available.");
        return { buy_order: { id: r.data.id, title: r.data.title } };
      }
      if (params.get("shop")) {
        const r = await sb.from("shops").select("id,name").eq("id", params.get("shop")).maybeSingle();
        if (r.error || !r.data) throw new Error("The shop for this message isn't available.");
        return { shop: { id: r.data.id, name: r.data.name } };
      }
    } catch (e) { showError(e); }
    return null;
  }

  async function openRoute() {
    const gen = ++generation;
    const params = new URLSearchParams(location.search);
    const c = params.get("c"), to = params.get("to");
    active = null;
    const layout = $("chat-layout");
    const panel = $("chat-panel");
    layout.classList.toggle("chat-open", !!(c || to));
    paintInbox();
    if (!c && !to) {
      panel.innerHTML = '<div class="chat-placeholder"><h2>Your messages</h2><p class="meta">Choose a conversation or start a new message.</p></div>';
      return;
    }
    panel.innerHTML = '<div class="chat-placeholder"><p class="meta">Loading conversation…</p></div>';
    try {
      const [data, context] = await Promise.all([
        call("open", c ? { conversation_id: c } : { user_id: to }),
        loadContext(params)
      ]);
      if (gen !== generation || stopped) return;
      const s = { conversationId: data.conversation_id, userId: data.person.id, messages: [], context, sending: false, retry: null };
      merge(s, data);
      active = s;
      panel.innerHTML = '<header id="chat-header" class="chat-header"></header><div id="chat-messages" class="chat-messages" role="region" aria-label="Conversation" tabindex="0"></div><div id="chat-compose" class="chat-compose"></div>';
      paintState(s);
      paintMessages("bottom");
      paintInbox();
      await markRead(s);
      if (gen === generation) await loadInbox();
    } catch (e) {
      if (gen !== generation || stopped) return;
      if (!active) {
        panel.innerHTML = `<div class="chat-placeholder"><p>${esc(e.message)}</p><a href="${esc(pageHref("messages"))}" data-back>Back to messages</a></div>`;
      } else showError(e);
    }
  }

  async function refreshActive(forceBottom = false) {
    const s = active, gen = generation;
    if (!s) return;
    const data = await call("open", target(s));
    if (gen !== generation || active !== s) return;
    let latest = data.messages || [];
    let more = data.has_more;
    const previousLast = s.messages.length ? s.messages[s.messages.length - 1].id : 0;
    while (more && latest.length && previousLast && latest[0].id > previousLast) {
      const older = await call("older", { conversation_id: data.conversation_id, before: latest[0].id });
      if (gen !== generation || active !== s) return;
      latest = [...older.messages, ...latest];
      more = older.has_more;
    }
    merge(s, { ...data, messages: latest });
    paintState(s);
    paintMessages(forceBottom ? "bottom" : "update");
    await markRead(s);
  }

  async function poll() {
    if (stopped || polling || document.hidden || !$("chat-layout")) return;
    polling = true;
    try {
      await refreshActive();
      await loadInbox();
      if (connectionError) {
        setMsg(notice, "", "");
        connectionError = false;
      }
    } catch (e) {
      connectionError = true;
      showError(e);
    } finally { polling = false; }
  }

  function requestId() {
    if (window.crypto?.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === "x" ? r : (r & 3 | 8)).toString(16);
    });
  }

  function navigate(p) {
    setMsg(notice, "", "");
    connectionError = false;
    setUrl(p);
    closeSearch();
    openRoute();
  }

  app.addEventListener("click", async e => {
    if (stopped) return;
    const link = e.target.closest("a[data-conversation],a[data-person],a[data-back]");
    if (link) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (link.hasAttribute("data-conversation")) navigate({ c: link.dataset.conversation });
      else if (link.hasAttribute("data-person")) navigate({ to: link.dataset.person });
      else navigate({});
      return;
    }
    const s = active, gen = generation;
    try {
      if (e.target.closest("#chat-new-btn")) {
        $("chat-inbox").hidden = true;
        $("chat-new").hidden = false;
        $("chat-search").value = "";
        $("chat-search").focus();
        await searchPeople();
        return;
      }
      if (e.target.closest("#chat-new-cancel")) { closeSearch(); return; }
      if (!s) return;
      if (e.target.closest("[data-remove-context]")) {
        s.context = null;
        paintContext();
      } else if (e.target.closest("[data-older]")) {
        const button = e.target.closest("[data-older]");
        if (button.disabled || !s.messages.length) return;
        button.disabled = true;
        try {
          const data = await call("older", { conversation_id: s.conversationId, before: s.messages[0].id });
          if (gen !== generation) return;
          const map = new Map([...data.messages, ...s.messages].map(m => [m.id, m]));
          s.messages = [...map.values()].sort((a, b) => a.id - b.id);
          s.hasMore = !!data.has_more;
          paintMessages("older");
        } finally { button.disabled = false; }
      } else if (e.target.closest("[data-delete]")) {
        const id = Number(e.target.closest("[data-delete]").dataset.delete);
        if (!confirm("Delete this message for both of you?")) return;
        await call("delete", { message_id: id });
        s.messages = s.messages.map(m => m.id === id ? { ...m, body: "", deleted: true, buy_order: null, shop: null } : m);
        if (gen === generation) paintMessages();
        await loadInbox();
      } else if (e.target.closest("[data-block]")) {
        if (!s.blocked && !confirm(`Block ${name(s.person)}? Neither of you will be able to send messages in this conversation until you unblock them.`)) return;
        await call(s.blocked ? "unblock" : "block", target(s));
        await refreshActive();
      }
    } catch (err) { showError(err); }
  });

  app.addEventListener("input", e => {
    if (e.target.id === "chat-filter") paintInbox();
    if (e.target.id === "chat-search") {
      clearTimeout(searchTimer);
      searchSeq++;
      searchTimer = setTimeout(searchPeople, 200);
    }
    if (e.target.id === "chat-input" && active) {
      drafts.set(active.userId, e.target.value);
      $("chat-length").textContent = e.target.value.length > 1800 ? `${e.target.value.length}/2000` : "";
    }
  });

  app.addEventListener("keydown", e => {
    if (e.target.id === "chat-input" && e.key === "Enter" && !e.shiftKey && !e.isComposing && !matchMedia("(pointer: coarse)").matches) {
      e.preventDefault();
      $("chat-form").requestSubmit();
    }
  });

  app.addEventListener("submit", async e => {
    if (e.target.id !== "chat-form") return;
    e.preventDefault();
    const s = active, gen = generation;
    if (!s || s.sending || stopped) return;
    const input = $("chat-input");
    const body = input.value.trim();
    if (!body) return;
    const payload = { ...target(s), body };
    if (s.context?.buy_order) payload.buy_order_id = s.context.buy_order.id;
    if (s.context?.shop) payload.shop_id = s.context.shop.id;
    const signature = JSON.stringify(payload);
    if (!s.retry || s.retry.signature !== signature) s.retry = { signature, id: requestId() };
    payload.client_id = s.retry.id;
    s.sending = true;
    $("chat-send").disabled = true;
    try {
      const result = await call("send", payload);
      s.conversationId = result.conversation_id;
      s.retry = null;
      if ((drafts.get(s.userId) || "").trim() === body) drafts.delete(s.userId);
      s.context = null;
      if (gen === generation && active === s) {
        const currentInput = $("chat-input");
        if (currentInput && currentInput.value.trim() === body) currentInput.value = "";
        if (!s.messages.some(m => m.id === result.message.id)) s.messages.push(result.message);
        s.messages.sort((a, b) => a.id - b.id);
        paintContext();
        paintMessages("bottom");
        setUrl({ c: s.conversationId }, true);
        setMsg(notice, "", "");
      }
      await loadInbox();
    } catch (err) { showError(err); }
    finally {
      s.sending = false;
      if (gen === generation && active === s && $("chat-send")) {
        $("chat-send").disabled = false;
        if (!matchMedia("(pointer: coarse)").matches) $("chat-input")?.focus({ preventScroll: true });
      }
    }
  });

  function fitLayout() {
    const layout = $("chat-layout");
    if (!layout) return;
    const top = layout.getBoundingClientRect().top + window.scrollY;
    layout.style.height = Math.max(360, window.innerHeight - top - 20) + "px";
  }

  window.addEventListener("popstate", () => {
    if (me && !stopped && $("chat-layout")) {
      setMsg(notice, "", "");
      closeSearch();
      openRoute();
    }
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) poll(); });
  window.addEventListener("focus", poll);
  window.addEventListener("storage", () => { if (me && !stopped) sameAccount().catch(() => {}); });

  (async function init() {
    try {
      const session = await getSession();
      me = session?.user?.id || null;
      if (!me) {
        app.innerHTML = `<p><a class="primary" href="${esc(loginHref())}">Log in</a></p>`;
        return;
      }
      const r = await sb.rpc("feature_access", { p_feature: "messages" });
      if (r.error) throw new Error(r.error.message);
      if (!r.data?.allowed) {
        app.innerHTML = "<p>This page isn't available.</p>";
        return;
      }
      profile = await getProfile(me);
      if (!profile) throw new Error("Account not found.");
      app.innerHTML = `<header class="chat-title"><h1>Messages</h1>${r.data.released ? "" : '<span class="meta">Private preview: head admin and test accounts only</span>'}</header>
        <div id="chat-layout" class="chat-layout">
          <aside class="chat-sidebar">
            <div class="chat-sidebar-top"><h2>Conversations</h2><button type="button" class="primary small" id="chat-new-btn">New message</button></div>
            <div id="chat-inbox">
              <div class="chat-filter"><label class="chat-sr" for="chat-filter">Search conversations</label><input id="chat-filter" type="search" placeholder="Search conversations"></div>
              <div id="chat-list" class="chat-list"></div>
            </div>
            <div id="chat-new" hidden>
              <div class="chat-filter"><label for="chat-search">Find a player</label><input id="chat-search" type="search" placeholder="Username or Minecraft name" autocomplete="off"><button type="button" class="small" id="chat-new-cancel">Back to conversations</button></div>
              <div id="chat-people" class="chat-list"></div>
            </div>
          </aside>
          <section id="chat-panel" class="chat-panel" aria-label="Conversation"></section>
        </div>`;
      fitLayout();
      window.addEventListener("resize", fitLayout);
      await loadInbox();
      await openRoute();
      fitLayout();
      setInterval(poll, 4000);
    } catch (e) { showError(e); }
  })();
})();
