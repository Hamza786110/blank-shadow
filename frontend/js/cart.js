// Cart page: cart lines -> buyer details + preferred payment option -> order request emailed to the studio -> confirmation.
// Nothing is charged here. The studio confirms availability and then contacts the buyer to complete the payment.
// Each order can be cancelled for 24 hours: the buyer confirms, and a cancellation request is emailed to the studio.
// Cart, orders and the emails come from js/store.js.
(async () => {
  const root = document.getElementById("cart");
  const rupees = n => "₹" + n.toLocaleString("en-IN");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const user = await sessionReady;

  // Guests: no cart. Point them to the login (this also reveals "Log in" in the navbar).
  if (!user){
    revealLogin();
    root.innerHTML = `<h1>Your cart</h1>
      <p class="sub">Please sign in to see your cart.</p>
      <div class="actions" style="display:flex;gap:.9rem;flex-wrap:wrap;margin-top:1.75rem">
        <a class="btn" href="login.html">Log in</a>
        <a class="btn ghost" href="login.html?mode=register">Create account</a>
      </div>`;
    return;
  }

  const all = await loadPaintings();
  const bySlug = Object.fromEntries(all.map(p => [p.slug, p]));
  // keep only paintings that still exist and are still available
  const lines = () => getCart().map(s => bySlug[s]).filter(p => p && p.status !== "sold");

  const fmtDate = (iso, time) => new Date(iso).toLocaleString("en-IN",
    time ? {day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit"} : {day: "numeric", month: "short", year: "numeric"});
  const timeLeft = ms => { const m = Math.max(1, Math.floor(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };

  function actionHTML(o){
    if (canCancel(o)) return `<span class="act"><button type="button" class="btn ghost small" data-cancel="${esc(o.id)}">Cancel this order</button>
      <span class="hint">You can cancel for another ${timeLeft(cancelMsLeft(o))}.</span></span>`;
    if (o.status === "Request sent") return `<span class="act"><span class="hint">The 24-hour cancellation window has closed. To change this order, email ${CONTACT_EMAIL}.</span></span>`;
    if (o.status === "Cancellation requested") return `<span class="act"><span class="hint">Cancellation requested. The studio will confirm by email.</span></span>`;
    return "";
  }

  function ordersInner(){
    const orders = getOrders();
    if (!orders.length) return "";
    return `<h2>Your orders</h2><ul class="orders">${orders.map(o => `
      <li><span class="oid">${esc(o.id)}</span><span class="price">${rupees(o.total)}</span>
        <span class="what">${o.items.map(i => esc(i.title)).join(", ")} · ${fmtDate(o.placedAt)} · ${esc(o.status)}</span>
        ${actionHTML(o)}</li>`).join("")}</ul>`;
  }
  const ordersHTML = () => `<div id="orders-wrap">${ordersInner()}</div>`;
  const refreshOrders = () => { const w = document.getElementById("orders-wrap"); if (w) w.innerHTML = ordersInner(); };

  // "Cancel this order": show everything about the order, and only email the studio when the buyer says Yes.
  function askCancel(id){
    const o = getOrders().find(x => x.id === id);
    if (!o || !canCancel(o)) return refreshOrders();
    const d = o.details || o.shipping || {};
    const dlg = document.createElement("dialog");
    dlg.id = "cancel-dialog";
    dlg.innerHTML = `
      <h2>Cancel this order?</h2>
      <p>The studio will be asked to cancel the order below, and will reply by email.</p>
      <dl class="odetails">
        <div><dt>Order</dt><dd>${esc(o.id)}<br>Placed ${fmtDate(o.placedAt, true)}</dd></div>
        <div><dt>Paintings</dt><dd>${o.items.map(i => `${esc(i.title)} · ${rupees(i.price)}`).join("<br>")}</dd></div>
        <div><dt>Total</dt><dd>${rupees(o.total)}</dd></div>
        <div><dt>Payment option</dt><dd>${esc(o.method)}</dd></div>
        <div><dt>Name</dt><dd>${esc(d.name)}</dd></div>
        <div><dt>Email</dt><dd>${esc(d.email)}</dd></div>
        <div><dt>Phone</dt><dd>${esc(d.phone)}</dd></div>
        <div><dt>Address</dt><dd>${esc(d.address).replace(/\n/g, "<br>")}</dd></div>
      </dl>
      <p class="form-note err" id="cancel-error" role="alert" style="text-align:left"></p>
      <div class="row">
        <button type="button" class="btn" id="cancel-yes">Yes, cancel this order</button>
        <button type="button" class="btn ghost" id="cancel-no">No, keep it</button>
      </div>`;
    document.body.appendChild(dlg);
    dlg.addEventListener("close", () => dlg.remove());
    const yes = dlg.querySelector("#cancel-yes"), no = dlg.querySelector("#cancel-no"), err = dlg.querySelector("#cancel-error");
    no.onclick = () => dlg.close();
    yes.onclick = async () => {
      yes.disabled = no.disabled = true; yes.textContent = "Sending…"; err.textContent = "";
      try{
        await sendCancelRequest(o);                    // email to the studio
      }catch{
        err.textContent = `We could not send the request. Please try again, or email ${CONTACT_EMAIL} with the order number ${o.id}.`;
        yes.disabled = no.disabled = false; yes.textContent = "Yes, cancel this order";
        return;
      }
      markCancelRequested(o.id);
      dlg.close(); refreshOrders();
      toast("Cancellation request sent to the studio");
    };
    dlg.showModal();
  }
  root.addEventListener("click", e => { const b = e.target.closest("[data-cancel]"); if (b) askCancel(b.dataset.cancel); });

  function render(){
    const items = lines();
    if (!items.length){
      root.innerHTML = `<h1>Your cart</h1>
        <p class="sub">Your cart is empty. Every painting here is one of a kind.</p>
        <a class="btn" href="gallery.html" style="margin-top:1.75rem">Browse the gallery</a>${ordersHTML()}`;
      return;
    }
    const total = items.reduce((s, p) => s + p.price, 0);
    root.innerHTML = `
      <h1>Your cart</h1>
      <div>${items.map(p => `
        <div class="line">
          <a href="painting.html?slug=${encodeURIComponent(p.slug)}"><img src="${encodeURI(p.image)}" alt="${p.title}"></a>
          <div>
            <h3><a href="painting.html?slug=${encodeURIComponent(p.slug)}">${p.title}</a></h3>
            <p class="sub">${p.medium}, ${p.year}</p>
            <button type="button" class="rm" data-slug="${p.slug}">Remove</button>
          </div>
          <span class="price">${rupees(p.price)}</span>
        </div>`).join("")}
      </div>
      <div class="total"><span>Total</span><span>${rupees(total)}</span></div>

      <form id="checkout" novalidate>
        <p class="demo-note">Nothing is charged now. Send your order request and the studio will confirm the painting is available, then contact you to complete the payment.</p>
        <fieldset>
          <legend>Your details</legend>
          <div class="form-group"><label class="form-label" for="c-name">Full name</label>
            <input class="form-input" id="c-name" name="name" autocomplete="name" value="${esc(user.name)}" required></div>
          <div class="form-group"><label class="form-label" for="c-email">Email</label>
            <input class="form-input" id="c-email" name="email" type="email" autocomplete="email" value="${esc(user.email)}" required></div>
          <div class="form-group"><label class="form-label" for="c-phone">Phone</label>
            <input class="form-input" id="c-phone" name="phone" type="tel" autocomplete="tel" placeholder="+91" required></div>
          <div class="form-group"><label class="form-label" for="c-address">Delivery address</label>
            <textarea class="form-input" id="c-address" name="address" autocomplete="street-address" rows="3" required></textarea></div>
          <div class="form-group"><label class="form-label" for="c-note">Anything you would like to add (optional)</label>
            <textarea class="form-input" id="c-note" name="note" rows="2"></textarea></div>
        </fieldset>
        <fieldset>
          <legend>Preferred payment method</legend>
          <label class="pay"><input type="radio" name="method" value="UPI" checked> UPI</label>
          <label class="pay"><input type="radio" name="method" value="Card"> Card</label>
          <label class="pay"><input type="radio" name="method" value="Net banking"> Net banking</label>
        </fieldset>
        <p class="form-note err" id="c-error" role="alert" style="text-align:left"></p>
        <button class="btn" type="submit" id="pay-btn">Send order request · ${rupees(total)}</button>
      </form>${ordersHTML()}`;

    root.querySelectorAll(".rm").forEach(b => b.onclick = () => { removeFromCart(b.dataset.slug); render(); });

    document.getElementById("checkout").addEventListener("submit", async e => {
      e.preventDefault();
      const f = e.target, err = document.getElementById("c-error"), btn = document.getElementById("pay-btn");
      const label = btn.textContent;
      const details = {name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(),
                       address: f.address.value.trim(), note: f.note.value.trim()};
      if (!details.name || !details.email || !details.phone || !details.address){ err.textContent = "Please fill in your name, email, phone and delivery address."; return; }
      if (!/^\S+@\S+\.\S+$/.test(details.email)){ err.textContent = "Please enter a valid email address."; return; }
      err.textContent = "";
      btn.disabled = true; btn.textContent = "Sending…";

      const order = buildOrder(items.map(p => ({slug: p.slug, title: p.title, price: p.price, image: p.image, medium: p.medium, year: p.year})), details, f.method.value);
      try{
        await sendOrderRequest(order);                 // email to the studio
      }catch{
        err.textContent = `We could not send your request. Please try again, or email ${CONTACT_EMAIL} with the painting names.`;
        btn.disabled = false; btn.textContent = label;   // cart stays as it was
        return;
      }
      saveOrder(order);
      done(order);
    });
  }

  function done(o){
    root.innerHTML = `<section class="done">
      <p class="eyebrow">Order request sent</p>
      <h1>Thank you, ${esc(o.details.name.split(" ")[0])}.</h1>
      <p class="big">${o.id} · ${rupees(o.total)}</p>
      <p>${o.items.map(i => esc(i.title)).join(", ")}</p>
      <p>Preferred payment: ${esc(o.method)}. Delivery to ${esc(o.details.address).replace(/\n/g, ", ")}.</p>
      <p class="demo-note">Nothing has been charged. AminAhmad will confirm the painting is available and contact you on ${esc(o.details.email)} or ${esc(o.details.phone)} to complete the payment. Questions? Write to ${CONTACT_EMAIL}.</p>
      <div class="actions"><a class="btn" href="gallery.html">Back to the gallery</a><a class="btn ghost" href="index.html#contact">Contact the studio</a></div>
    </section>${ordersHTML()}`;
    window.scrollTo({top: 0});
  }

  render();
})();