// Home page: rotating hero, selected works, reveal-on-scroll.
const HERO_MS = 5000;                                   // time each hero painting stays on screen
const PICKS = ["karbala-iv", "watercolour-04", "karbala-ii"];   // slugs shown under "Selected works"
const rupees = n => n > 0 ? "₹" + n.toLocaleString("en-IN") : "Price to be added";

document.getElementById("contact-mail").href = `mailto:${CONTACT_EMAIL}`;   // CONTACT_EMAIL lives in layout.js
document.getElementById("contact-mail").textContent = CONTACT_EMAIL;

const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); }
}), {rootMargin:"0px 0px -8% 0px"});
const observeReveals = () => document.querySelectorAll(".reveal:not(.in)").forEach(el => io.observe(el));
document.querySelectorAll(".block").forEach(el => el.classList.add("reveal"));
observeReveals();

function initHero(list){
  const slides = list.filter(p => p.category === "Karbala").slice(0, 4);
  if (!slides.length) return;
  const art = document.getElementById("hero-art"), stage = document.getElementById("stage");
  const dots = document.getElementById("dots"), cap = document.getElementById("caption");
  const n = slides.length, half = Math.floor(n / 2);
  art.style.setProperty("--hero-ms", HERO_MS + "ms");

  stage.innerHTML = slides.map(p =>
    `<img class="slide" src="${encodeURI(p.image)}" alt="${p.title}, ${p.medium}" width="${p.width}" height="${p.height}" draggable="false">`).join("")
    + (n > 1 ? `<button type="button" class="arrow prev" aria-label="Previous painting">‹</button>
                <button type="button" class="arrow next" aria-label="Next painting">›</button>` : "");
  dots.innerHTML = n > 1 ? slides.map((p, k) => `<button type="button" data-i="${k}" aria-label="Show ${p.title}"></button>`).join("") : "";
  const imgs = stage.querySelectorAll(".slide"), btns = dots.querySelectorAll("button");

  // Slides sit side by side. Each one's position is its distance from the current one, so the
  // gallery keeps turning the same way, also when it wraps from the last painting to the first.
  let i = 0; const last = [];
  function go(next){
    i = (next + n) % n;
    imgs.forEach((im, k) => {
      const o = ((k - i + n + half) % n) - half;           // -half .. n-half-1
      const jump = last[k] !== undefined && Math.abs(o - last[k]) > 1;   // off-screen to off-screen: no animation
      im.style.transition = jump ? "none" : "";
      im.style.transform = `translateX(${o * 100}%)`;
      im.setAttribute("aria-hidden", o !== 0);
      last[k] = o;
    });
    // removing and re-adding aria-current restarts the dot's 5 second fill animation
    btns.forEach(b => b.removeAttribute("aria-current"));
    void dots.offsetWidth;
    btns[i]?.setAttribute("aria-current", "true");
    const p = slides[i];
    cap.textContent = `${p.title} · ${p.medium}, ${p.year}`;
    cap.href = `painting.html?slug=${encodeURIComponent(p.slug)}`;
  }

  // The timer is the CSS animation: when the active dot finishes filling, show the next painting.
  // Hovering or focusing the gallery pauses the animation, so it also pauses this.
  dots.addEventListener("animationend", e => { if (e.animationName === "heroFill") go(i + 1); });
  dots.onclick = e => { const b = e.target.closest("button"); if (b) go(+b.dataset.i); };
  stage.addEventListener("click", e => {
    if (e.target.closest(".prev")) go(i - 1);
    if (e.target.closest(".next")) go(i + 1);
  });

  // swipe on touch screens
  let x0 = null;
  stage.addEventListener("pointerdown", e => { x0 = e.clientX; });
  stage.addEventListener("pointerup", e => {
    if (x0 !== null && Math.abs(e.clientX - x0) > 40 && !e.target.closest(".arrow")) go(i + (e.clientX < x0 ? 1 : -1));
    x0 = null;
  });

  go(0);
}

function initHonors(){
  const top = (window.AWARDS || []).filter(a => a.featured).slice(0, 5);
  document.getElementById("honors-list").innerHTML =
    top.map(a => `<li><span>${a.title}</span><span class="yr">${a.year ?? ""}</span></li>`).join("");
}

function initPicks(list){
  const items = PICKS.map(s => list.find(p => p.slug === s)).filter(Boolean);
  document.getElementById("picks").innerHTML = items.map(p => {
    const sold = p.status === "sold";
    return `<a class="pick reveal" href="painting.html?slug=${encodeURIComponent(p.slug)}">
      <div class="frame" style="--ratio:${p.width}/${p.height}">
        <img src="${encodeURI(p.image)}" alt="${p.title}, ${p.medium}" width="${p.width}" height="${p.height}" loading="lazy">
      </div>
      <h3>${p.title}</h3>
      <div class="meta">
        <span>${p.medium}, ${p.year}</span>
        <span><span class="price ${sold ? "sold" : ""}">${rupees(p.price)}</span> <span class="status">${sold ? "Sold" : "Available"}</span></span>
      </div>
    </a>`;
  }).join("");
  observeReveals();
}

initHonors();
(async () => {
  const list = await loadPaintings();
  initHero(list);
  initPicks(list);
})();