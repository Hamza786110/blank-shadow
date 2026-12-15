(async () => {
  const root = document.getElementById("detail");
  const slug = new URLSearchParams(location.search).get("slug");
  const p = slug && await loadPainting(slug);
  if (!p){ root.innerHTML = `<p class="empty">Painting not found. <a href="gallery.html" style="color:var(--gold)">Back to the gallery</a></p>`; return; }

  document.title = `${p.title} · Blank—Shadow`;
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
        <div><span>Series</span><b>${p.category}</b></div>
      </div>
      <button class="btn" id="add" ${sold ? "disabled" : ""}>${sold ? "Sold" : "Add to cart"}</button>
    </div>`;

  const btn = document.getElementById("add");
  const markInCart = () => { btn.outerHTML = `<a class="btn ghost" href="cart.html">In your cart. View cart</a>`; };
  if (inCart(p.slug)) markInCart();

  const loggedIn = await sessionReady;
  // coming back from login with this painting pending: add it now
  if (loggedIn && sessionStorage.getItem("bs_pending") === p.slug){
    sessionStorage.removeItem("bs_pending"); addToCart(p.slug); markInCart();
  }

  document.getElementById("add")?.addEventListener("click", async () => {
    if (!(await sessionReady)){
      sessionStorage.setItem("bs_return", location.href);
      sessionStorage.setItem("bs_pending", p.slug);
      document.getElementById("login-prompt").showModal();
      return;
    }
    addToCart(p.slug); markInCart();
  });
  document.getElementById("close-prompt").onclick = () => document.getElementById("login-prompt").close();
})();