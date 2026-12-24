// Home page: "Hello" front section, Big 4 (Karbala series), honors, rotating community words, reveal-on-scroll.
const QUOTE_MS = 6000;                                        // time each community quote stays on screen
const rupees = n => n > 0 ? "₹" + n.toLocaleString("en-IN") : "Price to be added";
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); }
}), {rootMargin:"0px 0px -8% 0px"});
const observeReveals = () => document.querySelectorAll(".reveal:not(.in)").forEach(el => io.observe(el));
document.querySelectorAll(".block").forEach(el => el.classList.add("reveal"));
observeReveals();

// "Hello," for guests, "Hello, Hamza." for logged-in visitors.
function setGreeting(user){
  const first = user && (user.name || "").trim().split(/\s+/)[0];
  const el = document.getElementById("hello");
  el.textContent = "Hello,";
  if (first){
    const em = document.createElement("em");
    em.textContent = " " + first;
    el.append(em, ".");
  }
}

// Front section: set the greeting, then play the entrance once the intro film has finished
// (or straight away when the intro is skipped). Mouse movement nudges the portrait layers.
function initFront(){
  const front = document.getElementById("front"), art = document.getElementById("portrait");
  const reveal = () => front.classList.add("go");
  const root = document.documentElement;
  const introPlaying = root.classList.contains("bs-lock") && document.getElementById("intro");

  sessionReady.then(setGreeting);                                          // fills in the name as soon as we know it
  Promise.race([sessionReady, new Promise(r => setTimeout(() => r(null), 900))]).then(user => {
    setGreeting(user);
    if (!introPlaying) return reveal();
    document.addEventListener("intro:done", reveal, {once: true});
    setTimeout(reveal, 15000);                                             // safety net: never leave the page blank
  });

  if (!reduceMotion && matchMedia("(hover: hover)").matches){
    front.addEventListener("pointermove", e => {
      const r = front.getBoundingClientRect();
      art.style.setProperty("--mx", ((e.clientX - r.left) / r.width - .5).toFixed(3));
      art.style.setProperty("--my", ((e.clientY - r.top) / r.height - .5).toFixed(3));
    });
    front.addEventListener("pointerleave", () => { art.style.setProperty("--mx", 0); art.style.setProperty("--my", 0); });
  }
}

// Big 4: the Karbala series only, two per row on tablets
function initBig4(list){
  const items = list.filter(p => p.category === "Karbala").slice(0, 4);
  const card = p => {
    const sold = p.status === "sold";
    return `<a class="pick" style="--g:${(p.width / p.height).toFixed(3)}" href="painting.html?slug=${encodeURIComponent(p.slug)}">
      <div class="frame" style="--ratio:${p.width}/${p.height}">
        <img src="${encodeURI(p.image)}" alt="${p.title}, ${p.medium}" width="${p.width}" height="${p.height}" loading="lazy">
      </div>
      <h3>${p.title}</h3>
      <div class="meta">
        <span>${p.medium}, ${p.year}</span>
        <span><span class="price ${sold ? "sold" : ""}">${rupees(p.price)}</span> <span class="status">${sold ? "Sold" : "Available"}</span></span>
      </div>
    </a>`;
  };
  const rows = [];
  for (let i = 0; i < items.length; i += 2) rows.push(`<div class="row">${items.slice(i, i + 2).map(card).join("")}</div>`);
  document.getElementById("picks").innerHTML = rows.join("");
}

function initHonors(){
  const top = (window.AWARDS || []).filter(a => a.featured).slice(0, 5);
  document.getElementById("honors-list").innerHTML =
    top.map(a => `<li><span>${a.title}</span><span class="yr">${a.year ?? ""}</span></li>`).join("");
}

// Words from the community: crossfades to the next quote every QUOTE_MS. Pauses on hover/focus; no auto-rotation for reduced motion.
function initCommunity(){
  const list = window.TESTIMONIALS || [];
  const box = document.getElementById("community");
  if (!list.length){ box.hidden = true; return; }
  const slidesEl = document.getElementById("tslides"), dots = document.getElementById("tdots");
  slidesEl.innerHTML = list.map(t => `<figure class="tslide">
      <blockquote class="quote">${t.quote}</blockquote>
      <figcaption><p class="who">— ${t.author}</p><p class="role">${t.role}</p></figcaption></figure>`).join("");
  dots.innerHTML = list.length > 1
    ? list.map((_, k) => `<button type="button" data-i="${k}" aria-label="Show quote ${k + 1} of ${list.length}"></button>`).join("") : "";
  const slides = slidesEl.querySelectorAll(".tslide"), btns = dots.querySelectorAll("button");
  let i = 0, timer = null;

  function show(next){
    i = (next + list.length) % list.length;
    slides.forEach((s, k) => { s.classList.toggle("on", k === i); s.setAttribute("aria-hidden", k !== i); });
    btns.forEach((b, k) => k === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
  }
  const stop = () => clearInterval(timer);
  const start = () => { stop(); if (list.length > 1 && !reduceMotion) timer = setInterval(() => show(i + 1), QUOTE_MS); };

  dots.onclick = e => { const b = e.target.closest("button"); if (b){ show(+b.dataset.i); start(); } };
  box.addEventListener("mouseenter", stop);  box.addEventListener("mouseleave", start);
  box.addEventListener("focusin", stop);     box.addEventListener("focusout", start);
  show(0); start();
}

initFront();
initHonors();
initCommunity();
loadPaintings().then(initBig4);
