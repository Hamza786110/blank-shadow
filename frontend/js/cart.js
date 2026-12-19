// Cart page: cart lines -> delivery details -> (hardcoded) payment -> order confirmation, plus past orders.
// Cart and orders come from js/store.js. Payment is hardcoded: nothing is charged and no card details are collected.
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

  function ordersHTML(){
    const orders = getOrders();
    if (!orders.length) return "";
    return `<h2>Your orders</h2><ul class="orders">${orders.map(o => `
      <li><span class="oid">${o.id}</span><span class="price">${rupees(o.total)}</span>
        <span class="what">${o.items.map(i => esc(i.title)).join(", ")} · ${new Date(o.placedAt).toLocaleDateString("en-IN", {day: "numeric", month: "short", year: "numeric"})} · ${o.status}</span></li>`).join("")}</ul>`;
  }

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
        <p class="demo-note">Demo checkout. No payment is taken and no card details are collected.</p>
        <fieldset>
          <legend>Delivery</legend>
          <div class="form-group"><label class="form-label" for="c-name">Full name</label>
            <input class="form-input" id="c-name" name="name" autocomplete="name" value="${esc(user.name)}" required></div>
          <div class="form-group"><label class="form-label" for="c-phone">Phone</label>
            <input class="form-input" id="c-phone" name="phone" type="tel" autocomplete="tel" placeholder="+91" required></div>
          <div class="form-group"><label class="form-label" for="c-address">Delivery address</label>
            <textarea class="form-input" id="c-address" name="address" autocomplete="street-address" rows="3" required></textarea></div>
        </fieldset>
        <fieldset>
          <legend>Payment</legend>
          <label class="pay"><input type="radio" name="method" value="UPI" checked> UPI</label>
          <label class="pay"><input type="radio" name="method" value="Card"> Card</label>
          <label class="pay"><input type="radio" name="method" value="Net banking"> Net banking</label>
        </fieldset>
        <p class="form-note err" id="c-error" role="alert" style="text-align:left"></p>
        <button class="btn" type="submit" id="pay-btn">Pay ${rupees(total)} (demo)</button>
      </form>${ordersHTML()}`;

    root.querySelectorAll(".rm").forEach(b => b.onclick = () => { removeFromCart(b.dataset.slug); render(); });

    document.getElementById("checkout").addEventListener("submit", e => {
      e.preventDefault();
      const f = e.target, err = document.getElementById("c-error");
      const shipping = {name: f.name.value.trim(), phone: f.phone.value.trim(), address: f.address.value.trim()};
      if (!shipping.name || !shipping.phone || !shipping.address){ err.textContent = "Please fill in your name, phone and delivery address."; return; }
      err.textContent = "";
      const btn = document.getElementById("pay-btn");
      btn.disabled = true; btn.textContent = "Processing…";
      // HARDCODED PAYMENT: pretend to pay for a moment, then always succeed.
      setTimeout(() => {
        const order = placeOrder(items.map(p => ({slug: p.slug, title: p.title, price: p.price, image: p.image})), shipping, f.method.value);
        done(order);
      }, 1200);
    });
  }

  function done(o){
    root.innerHTML = `<section class="done">
      <p class="eyebrow">Order placed</p>
      <h1>Thank you, ${esc(o.shipping.name.split(" ")[0])}.</h1>
      <p class="big">${o.id} · ${rupees(o.total)} · ${o.status}</p>
      <p>${o.items.map(i => esc(i.title)).join(", ")}</p>
      <p>Paid by ${esc(o.method)}, delivering to ${esc(o.shipping.address).replace(/\n/g, ", ")}.</p>
      <p class="demo-note">This was a demo order. It is saved in this browser only, and the studio has not been notified.</p>
      <div class="actions"><a class="btn" href="gallery.html">Back to the gallery</a><a class="btn ghost" href="index.html#contact">Contact the studio</a></div>
    </section>${ordersHTML()}`;
    window.scrollTo({top: 0});
  }

  render();
})();
