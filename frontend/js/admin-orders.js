(async () => {
  const root = document.getElementById("admin-orders");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = n => "₹" + Number(n || 0).toLocaleString("en-IN");
  const when = value => value ? new Date(value).toLocaleString("en-IN", {dateStyle:"medium", timeStyle:"short"}) : "Date unavailable";
  const focusOrderId = new URLSearchParams(location.search).get("order");
  const user = await sessionReady;
  if (!user){ sessionStorage.setItem("bs_return", location.href); location.href = "login.html"; return; }
  if (user.role !== "admin"){
    root.innerHTML = "<h1>Access denied</h1><p class='intro'>Developer access is required to view orders.</p>";
    return;
  }

  let orders = [];
  async function load(){
    root.innerHTML = "<h1>Developer orders</h1><p class='intro'>Orders received by the studio.</p><p class='empty'>Loading orders…</p>";
    try{
      orders = await api("/orders/admin");
      render();
      if (focusOrderId){
        const card = document.getElementById(`order-${focusOrderId}`);
        if (card){
          card.scrollIntoView({behavior:"smooth", block:"center"});
          card.querySelector("[data-cancel]")?.focus({preventScroll:true});
        }else{
          const message = root.querySelector("#admin-message");
          message.textContent = `Order ${focusOrderId} was not found in the server records.`;
          message.classList.add("err");
        }
      }
    }catch(e){
      root.innerHTML = `<h1>Developer orders</h1><p class="intro">${esc(e.message)}</p><button class="btn ghost" id="reload">Try again</button>`;
      root.querySelector("#reload").onclick = load;
    }
  }

  function render(){
    root.innerHTML = `<h1>Developer orders</h1>
      <p class="intro">Orders received by the studio. Cancellation updates the server record and emails the buyer.</p>
      <p class="admin-message" id="admin-message" aria-live="polite"></p>
      ${orders.length ? orders.map(o => `<article class="admin-order" id="order-${esc(o.order_id)}">
        <div class="admin-order-head"><h2>${esc(o.order_id)}</h2><span>${when(o.placed_at)}</span></div>
        <p class="status ${o.status === "Cancelled" ? "cancelled" : ""}">${esc(o.status)}</p>
        <p><strong>${esc(o.details?.name)}</strong> · <a href="mailto:${encodeURIComponent(o.details?.email || "")}">${esc(o.details?.email)}</a> · ${esc(o.details?.phone)}</p>
        <p>${esc(o.details?.address)}</p>
        <p class="items">${(o.items || []).map(i => `${esc(i.title)} · ${money(i.price)}`).join("<br>")}</p>
        <p>Total ${money(o.total)} · Preferred payment: ${esc(o.method || "Not selected")}</p>
        ${o.details?.note ? `<p>Buyer note: ${esc(o.details.note)}</p>` : ""}
        ${o.status === "Cancelled" ? "" : `<button type="button" class="btn ghost small" data-cancel="${esc(o.order_id)}">Cancel this order</button>`}
      </article>`).join("") : "<p class='empty'>No server-recorded orders yet.</p>"}`;

    root.querySelectorAll("[data-cancel]").forEach(button => button.onclick = async () => {
      const id = button.dataset.cancel;
      const order = orders.find(o => o.order_id === id);
      if (!confirm(`Cancel order ${id} for ${order?.details?.name || "this buyer"}?`)) return;
      button.disabled = true; button.textContent = "Cancelling…";
      const message = root.querySelector("#admin-message");
      message.classList.remove("err"); message.textContent = "";
      try{
        const result = await api(`/orders/admin/${encodeURIComponent(id)}/cancel`, {method:"POST"});
        const confirmation = result.notification_sent ? `${id} cancelled. Buyer notified by email.` : `${id} cancelled, but buyer email failed. Contact them directly.`;
        await load();
        const refreshed = root.querySelector("#admin-message");
        refreshed.textContent = confirmation;
      }catch(e){
        message.classList.add("err"); message.textContent = e.message;
        button.disabled = false; button.textContent = "Cancel this order";
      }
    });
  }
  await load();
})();
