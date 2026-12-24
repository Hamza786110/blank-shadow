const wall = document.getElementById("wall");
const filterBar = document.getElementById("filters");
const rupees = n => n > 0 ? "₹" + n.toLocaleString("en-IN") : "Price to be added";
let list = [];

function card(p){
  const sold = p.status === "sold";
  return `<a class="work reveal" href="painting.html?slug=${encodeURIComponent(p.slug)}">
    <div class="frame" style="--ratio:${p.width}/${p.height}">
      <img src="${encodeURI(p.image)}" alt="${p.title}, ${p.medium}" width="${p.width}" height="${p.height}" loading="lazy">
    </div>
    <h2>${p.title}</h2>
    <div class="meta">
      <span>${p.medium}, ${p.year}</span>
      <span><span class="price ${sold?"sold":""}">${rupees(p.price)}</span>
        <span class="status">${sold?"Sold":"Available"}</span></span>
    </div>
  </a>`;
}

const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); }
}), {rootMargin:"0px 0px -8% 0px"});

function show(cat){
  const items = list.filter(p => cat === "all" || p.category === cat);
  wall.innerHTML = items.length ? items.map(card).join("") : `<p class="empty">No works in this category yet.</p>`;
  wall.querySelectorAll(".reveal").forEach(el => io.observe(el));
  filterBar.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.cat === cat));
}

(async () => {
  wall.innerHTML = `<p class="empty">Loading paintings…</p>`;
  list = await loadPaintings();
  const cats = ["all", ...new Set(list.map(p => p.category))];
  filterBar.innerHTML = cats.map(c => {
    const n = c === "all" ? list.length : list.filter(p => p.category === c).length;
    return `<button data-cat="${c}">${CATEGORY_LABELS[c] || c} (${n})</button>`;
  }).join("");
  filterBar.onclick = e => { const b = e.target.closest("button"); if (b) show(b.dataset.cat); };
  show("all");
})();