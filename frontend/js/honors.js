// Honors page: renders awards, education and the photo wall from honors-data.js
const entry = (year, title, org, text) => `<li class="entry">
  <span class="yr">${year || ""}</span>
  <div><h3>${title}</h3><p class="org">${org}</p><p class="txt">${text}</p></div></li>`;

document.getElementById("awards-list").innerHTML =
  AWARDS.map(a => entry(a.year, a.title, a.org, a.text)).join("");
document.getElementById("credentials-list").innerHTML =
  CREDENTIALS.map(c => entry(c.years, c.title, c.org, c.text)).join("");

// photo wall + lightbox
const photos = document.getElementById("photos");
photos.innerHTML = AWARD_PHOTOS.map((p, i) =>
  `<button class="photo" data-i="${i}" aria-label="View photo: ${p.alt}">
     <img src="${p.src}" alt="${p.alt}" width="${p.w}" height="${p.h}" loading="lazy"></button>`).join("");

const lb = document.getElementById("lightbox"), lbImg = document.getElementById("lb-img"), lbCap = document.getElementById("lb-cap");
let cur = 0;
function showPhoto(i){
  cur = (i + AWARD_PHOTOS.length) % AWARD_PHOTOS.length;
  const p = AWARD_PHOTOS[cur];
  lbImg.src = p.src; lbImg.alt = p.alt; lbCap.textContent = p.alt;
}
photos.onclick = e => { const b = e.target.closest(".photo"); if (b){ showPhoto(+b.dataset.i); lb.showModal(); } };
document.getElementById("lb-close").onclick = () => lb.close();
document.getElementById("lb-prev").onclick = () => showPhoto(cur - 1);
document.getElementById("lb-next").onclick = () => showPhoto(cur + 1);
lb.addEventListener("click", e => { if (e.target === lb) lb.close(); });          // click the dark area to close
lb.addEventListener("keydown", e => {                                              // Esc is built into <dialog>
  if (e.key === "ArrowLeft") showPhoto(cur - 1);
  if (e.key === "ArrowRight") showPhoto(cur + 1);
});