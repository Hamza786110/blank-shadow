// ---------- Testimonials ----------
const testimonials = [
  { quote: "His portraits carry a kind of silence — as though the subject is still breathing inside the canvas. I have never seen anything like it.", author: "— Art Collector", role: "Gujarat, India" },
  { quote: "Every competition Amin enters, you feel a different voice speaking — not louder than the rest, but deeper. That is rare.", author: "— Fellow Artist", role: "National Art Contest, 2023" },
  { quote: "The gold medal was deserved, but the painting deserved more than a medal. It deserved a wall with a story behind it.", author: "— Jury Member", role: "Indian Art Factory, January 2023" }
];
let currentT = 0;

function changeTestimonial(i) {
  currentT = i;
  const qt = document.getElementById('quoteText'),
        qa = document.getElementById('quoteAuthor'),
        qr = document.getElementById('quoteRole');
  qt.style.opacity = '0'; qa.style.opacity = '0'; qr.style.opacity = '0';
  setTimeout(() => {
    qt.textContent = testimonials[i].quote;
    qa.textContent = testimonials[i].author;
    qr.textContent = testimonials[i].role;
    qt.style.opacity = '1'; qa.style.opacity = '1'; qr.style.opacity = '1';
  }, 300);
  document.querySelectorAll('.dot').forEach((d, idx) => d.classList.toggle('active', idx === i));
}

document.querySelectorAll('.testimonial-quote,.testimonial-author,.testimonial-role').forEach(el => {
  el.style.transition = 'opacity .3s';
});
setInterval(() => changeTestimonial((currentT + 1) % 3), 5000);

// ---------- Contact form (currently unused: the form posts straight to Formspree) ----------
function handleSubmit(e) {
  e.preventDefault();
  const btn = e.target.querySelector('.btn-submit');
  btn.textContent = 'Enquiry Sent — Thank You';
  btn.style.background = '#4a7a4a';
  btn.style.color = '#fff';
  setTimeout(() => {
    btn.textContent = 'Send Enquiry';
    btn.style.background = '';
    btn.style.color = '';
    e.target.reset();
  }, 3000);
}

// ---------- Scroll reveal ----------
const revealEls = document.querySelectorAll('.reveal');
const obs = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); }
  });
}, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
revealEls.forEach(el => obs.observe(el));

// ---------- Lightbox ----------
const awardImages = [
  'images/award1.jpeg', 'images/award2.jpeg', 'images/award3.jpeg', 'images/award4.jpeg',
  'images/award5.jpeg', 'images/award6.jpeg', 'images/award7.jpeg', 'images/award8.jpeg',
  'images/award9.jpeg', 'images/award10.jpeg', 'images/award11.jpeg', 'images/award12.jpeg'
];
let currentLightbox = 0;

function openLightbox(idx) {
  currentLightbox = idx;
  const lb = document.getElementById('lightbox');
  document.getElementById('lightboxImg').src = awardImages[idx];
  document.getElementById('lightboxCounter').textContent = (idx + 1) + ' / ' + awardImages.length;
  lb.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  document.getElementById('lightbox').classList.remove('active');
  document.body.style.overflow = '';
}

function lightboxNav(dir) {
  currentLightbox = (currentLightbox + dir + awardImages.length) % awardImages.length;
  document.getElementById('lightboxImg').src = awardImages[currentLightbox];
  document.getElementById('lightboxCounter').textContent = (currentLightbox + 1) + ' / ' + awardImages.length;
}

document.getElementById('lightbox').addEventListener('click', function (e) {
  if (e.target === this) closeLightbox();
});

document.addEventListener('keydown', function (e) {
  const lb = document.getElementById('lightbox');
  if (!lb.classList.contains('active')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') lightboxNav(-1);
  if (e.key === 'ArrowRight') lightboxNav(1);
});