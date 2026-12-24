// Shared header, footer, login prompt and toast. Load order on every page: api.js, store.js, layout.js
const CONTACT_EMAIL = "blankshadow19@gmail.com";
const CONTACT_PHONE = "+91 82007 18011", CONTACT_TEL = "+918200718011";
const SOCIAL = [["Instagram","https://www.instagram.com/artist_amin72/"],["LinkedIn","https://www.linkedin.com/in/amin-nathwala-aba1b6178/"]];

// Tab icon on every page that loads this file
if (!document.querySelector('link[rel~="icon"]')){
  const ic = document.createElement("link");
  ic.rel = "icon"; ic.type = "image/png"; ic.href = "images/blankshadow2-removebg-preview.png";
  document.head.appendChild(ic);
}

const NAV = [["Home","index.html"],["About","about.html"],["Gallery","gallery.html"],["Honors &amp; Certifications","honors.html"]];
const here = location.pathname.split("/").pop() || "index.html";
const current = href => href === here ? ' aria-current="page"' : "";

// Nav rules:
//  - Guests see no Log in link. It appears only after they press "Add to cart" (that sets bs_show_login).
//  - Logged-in users see Cart (with a count) and Log out.
function navHTML(user){
  const showLogin = !user && sessionStorage.getItem("bs_show_login") === "1";
  const n = user ? getCart().length : 0;
  return NAV.map(([t, h]) => `<a href="${h}"${current(h)}>${t}</a>`).join("")
    + (user ? `<a href="cart.html"${current("cart.html")}>Cart<span class="cart-count" id="cart-count">${n || ""}</span></a>` : "")
    + (user?.role === "admin" ? `<a href="admin-orders.html"${current("admin-orders.html")}>Developer orders</a>` : "")
    + `<a href="index.html#contact">Contact Us</a>`
    + (user ? `<a href="#" id="logout">Log out</a>` : showLogin ? `<a href="login.html"${current("login.html")}>Log in</a>` : "");
}

function renderHeader(){
  document.getElementById("site-header").outerHTML = `
  <header class="site-header" id="site-header">
    <a class="brand" href="index.html">Blank Shadow</a>
    <button class="menu-btn" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav class="nav" id="nav" aria-label="Main"></nav>
  </header>`;
  const btn = document.querySelector(".menu-btn"), nav = document.getElementById("nav");
  btn.onclick = () => btn.setAttribute("aria-expanded", nav.classList.toggle("open"));
  updateNav(null);
}

function updateNav(user){
  const nav = document.getElementById("nav");
  nav.innerHTML = navHTML(user);
  const out = document.getElementById("logout");
  if (out) out.onclick = async e => {
    e.preventDefault();
    await logout();
    location.href = "index.html";
  };
}

function renderFooter(){
  document.getElementById("site-footer").outerHTML = `
  <footer class="site-footer" id="site-footer">
    <span>Blank Shadow · AminAhmad Nathwala · Kanodar, North Gujarat</span>
    <div style="display:flex;flex-wrap:wrap;gap:.5rem 1.75rem">
      <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>
      <a href="tel:${CONTACT_TEL}">${CONTACT_PHONE}</a>
      ${SOCIAL.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join("")}
    </div>
  </footer>`;
}

// Small message at the bottom of the screen
function toast(msg){
  let t = document.getElementById("toast");
  if (!t){ t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2800);
}

// A guest needs to sign in (pressed "Add to cart", or opened the cart): reveal the Log in link in the navbar
// and remember where to come back to, and which painting to add once they are in.
function revealLogin(pendingSlug){
  sessionStorage.setItem("bs_show_login", "1");
  sessionStorage.setItem("bs_return", location.href);
  if (pendingSlug) sessionStorage.setItem("bs_pending", pendingSlug);
  updateNav(null);
}

// ...and show the sign-in dialog on top of that.
function promptLogin(pendingSlug){
  revealLogin(pendingSlug);
  let d = document.getElementById("login-prompt");
  if (!d){
    d = document.createElement("dialog");
    d.id = "login-prompt";
    d.innerHTML = `
      <h2>Sign in to continue</h2>
      <p>Please sign in to buy original artwork. ${pendingSlug ? "This painting will be added to your cart as soon as you log in." : ""}</p>
      <div class="row">
        <a class="btn" href="login.html">Log in</a>
        <a class="btn ghost" href="login.html?mode=register">Create account</a>
        <button type="button" class="btn ghost" data-close>Not now</button>
      </div>`;
    document.body.appendChild(d);
    d.querySelector("[data-close]").onclick = () => d.close();
    d.addEventListener("click", e => { if (e.target === d) d.close(); });
  }
  d.showModal();
}

renderFooter();
renderHeader();                                   // guest header first, so the cart never flashes
sessionReady.then(user => { if (user) updateNav(user); });
document.addEventListener("cart:changed", () => {
  const c = document.getElementById("cart-count");
  if (c) c.textContent = getCart().length || "";
});
