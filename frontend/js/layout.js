// Shared header/footer. Needs js/api.js loaded first.
const CONTACT_EMAIL = "blankshadow19@gmail.com";
const CONTACT_PHONE = "+91 82007 18011", CONTACT_TEL = "+918200718011";
const SOCIAL = [["Instagram","https://www.instagram.com/artist_amin72/"],["LinkedIn","https://www.linkedin.com/in/amin-nathwala-aba1b6178/"]];

// Tab icon on every page that loads this file
if (!document.querySelector('link[rel~="icon"]')){
  const ic = document.createElement("link");
  ic.rel = "icon"; ic.type = "image/png"; ic.href = "images/blankshadow2-removebg-preview.png";
  document.head.appendChild(ic);
}
const NAV = [["Home","index.html"],["About","about.html"],["Gallery","gallery.html"],["Honors & Certifications","honors.html"]];

function renderHeader(loggedIn, cartCount = 0){
  const here = location.pathname.split("/").pop() || "index.html";
  const link = ([t,h]) => `<a href="${h}" ${h===here?'aria-current="page"':""}>${t}</a>`;
  document.getElementById("site-header").outerHTML = `
  <header class="site-header" id="site-header">
    <a class="brand" href="index.html">Blank Shadow</a>
    <button class="menu-btn" aria-expanded="false" aria-controls="nav">Menu</button>
    <nav class="nav" id="nav">
      ${NAV.map(link).join("")}
      <a href="cart.html" ${loggedIn?"":"hidden"}>Cart<span class="cart-count">${cartCount||""}</span></a>
      <a href="index.html#contact">Contact Us</a>
      ${loggedIn ? `<a href="#" id="logout">Log out</a>` : `<a href="login.html">Log in</a>`}
    </nav>
  </header>`;
  const btn = document.querySelector(".menu-btn"), nav = document.getElementById("nav");
  btn.onclick = () => btn.setAttribute("aria-expanded", nav.classList.toggle("open"));
  const out = document.getElementById("logout");
  if (out) out.onclick = async e => {
    e.preventDefault();
    try{ await api("/auth/logout", {method:"POST"}); }catch{}
    accessToken = null; location.href = "index.html";
  };
}

function renderFooter(){
  document.getElementById("site-footer").outerHTML = `
  <footer class="site-footer" id="site-footer">
    <span>Blank Shadow · AminAhmad Nathwala · Kanodar, North Gujarat</span>
    <div style="display:flex;flex-wrap:wrap;gap:.5rem 1.75rem">
      <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>
      <a href="tel:${CONTACT_TEL}">${CONTACT_PHONE}</a>
      ${SOCIAL.map(([t,u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join("")}
    </div>
  </footer>`;
}

renderFooter();
renderHeader(false);                                  // guest header first, so the cart never flashes
sessionReady.then(ok => { if (ok) renderHeader(true, typeof getCart === "function" ? getCart().length : 0); });