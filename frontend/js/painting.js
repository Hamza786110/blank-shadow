// Painting detail page. "Add to cart" is where guests are asked to sign in.
(async () => {
  const root = document.getElementById("detail");
  const slug = new URLSearchParams(location.search).get("slug");
  const p = slug && await loadPainting(slug);
  if (!p){ root.innerHTML = `<p class="empty" style="padding:0">Painting not found. <a href="gallery.html" style="color:var(--gold)">Back to the gallery</a></p>`; return; }

  document.title = `${p.title} · Blank Shadow`;
  const sold = p.status === "sold";
  const price = p.price > 0 ? "₹" + p.price.toLocaleString("en-IN") : "Price to be added";
  root.innerHTML = `
    <figure><img src="${encodeURI(p.image)}" alt="${p.title}, ${p.medium}" width="${p.width}" height="${p.height}"></figure>
    <div class="info">
      <h1>${p.title}</h1>
      <p class="sub">${p.medium}, ${p.year}</p>
      <p class="big-price">${price}</p>
      <p class="sub">${sold ? "Sold" : "Available. One of a kind."}</p>
      <p class="desc">${p.description || "A fuller description of this work will be added soon."}</p>
      <div class="facts">
        <div><span>Medium</span><b>${p.medium}</b></div>
        <div><span>Year</span><b>${p.year}</b></div>
        <div><span>Size</span><b>${p.dimensions || "To be added"}</b></div>
        <div><span>Series</span><b>${(window.CATEGORY_LABELS && CATEGORY_LABELS[p.category]) || p.category}</b></div>
      </div>
      <div class="buy" id="buy"></div>
    </div>`;

  const buy = document.getElementById("buy");
  const enquire = `<a class="more" href="index.html?enquire=${encodeURIComponent(p.slug)}#contact">Enquire about this painting →</a>`;
  let user;                                       // undefined = still checking who is logged in, null = guest

  // Every painting is one of a kind, so a painting can be added once, and not again while its order request is open.
  function renderBuy(){
    let action = "", note = "";
    if (sold) action = `<button class="btn" disabled>Sold</button>`;
    else if (user === undefined) action = `<button class="btn" disabled>Add to cart</button>`;      // waiting for the login check
    else if (user && isHeld(p.slug)){
      action = `<button class="btn" disabled>Order requested</button>`;
      note = `<span class="hint">You have already sent an order request for this painting. <a href="cart.html" style="color:var(--gold)">See your orders</a>.</span>`;
    }
    else if (user && inCart(p.slug)) action = `<a class="btn ghost" href="cart.html">In your cart · View cart</a>`;
    else action = `<button class="btn" id="add">Add to cart</button>`;
    buy.innerHTML = action + note + enquire;
  }
  renderBuy();

  buy.addEventListener("click", async e => {
    if (!e.target.closest("#add")) return;
    user = await sessionReady;
    if (!user){ renderBuy(); promptLogin(p.slug); return; }    // guests: this is what reveals "Log in" in the navbar
    const result = addToCart(p.slug);
    if (result === "added") toast("Added to your cart");
    else if (result === "already") toast("This painting is already in your cart");
    else if (result === "ordered") toast("You have already sent an order request for this painting");
    renderBuy();
  });

  // Show the real state as soon as we know who is logged in (but never leave a guest waiting more than 3 seconds)
  user = await Promise.race([sessionReady, new Promise(r => setTimeout(() => r(null), 3000))]);
  renderBuy();
  user = await sessionReady;
  // Coming back from the login page with this painting waiting: add it now.
  if (user && sessionStorage.getItem("bs_pending") === p.slug){
    sessionStorage.removeItem("bs_pending");
    if (!sold && addToCart(p.slug) === "added") toast("Added to your cart");
  }
  renderBuy();
})();