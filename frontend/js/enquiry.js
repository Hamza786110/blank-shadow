// Enquiry form ("Begin the Conversation"). Posts to Formspree without leaving the page.
// If this script fails to load, the form still works as a normal POST to the same address.
const enqForm = document.getElementById("enquiry-form");
const enqNote = document.getElementById("enquiry-note");
const enqBtn = document.getElementById("enquiry-btn");

// direct contact details come from layout.js, so there is one place to change them
document.getElementById("contact-mail").href = `mailto:${CONTACT_EMAIL}`;
document.getElementById("contact-mail").textContent = CONTACT_EMAIL;
document.getElementById("contact-tel").href = `tel:${CONTACT_TEL}`;
document.getElementById("contact-tel").textContent = CONTACT_PHONE;

function say(text, kind){ enqNote.textContent = text; enqNote.className = "form-note " + (kind || ""); }

// Logged in? Save them typing their name and email.
sessionReady.then(user => {
  if (!user) return;
  const [first, ...rest] = (user.name || "").trim().split(/\s+/);
  const fill = (id, v) => { const el = document.getElementById(id); if (el && !el.value) el.value = v || ""; };
  fill("first_name", first); fill("last_name", rest.join(" ")); fill("email", user.email);
});

// Arrived from a painting page (index.html?enquire=slug#contact): start the message for them.
const wanted = new URLSearchParams(location.search).get("enquire");
if (wanted) loadPainting(wanted).then(p => {
  if (!p) return;
  document.getElementById("enquiry_type").value = "Purchase an Existing Work";
  document.getElementById("message").value = `I am interested in “${p.title}” (${p.medium}, ${p.year}). `;
});

enqForm.addEventListener("submit", async e => {
  e.preventDefault();
  say("");
  enqBtn.disabled = true; enqBtn.textContent = "Sending…";
  try{
    const res = await fetch(enqForm.action, {method: "POST", body: new FormData(enqForm), headers: {Accept: "application/json"}});
    if (!res.ok) throw new Error("bad status " + res.status);
    enqForm.reset();
    say("Enquiry sent — thank you. AminAhmad will reply personally.", "ok");
  }catch{
    say(`Sorry, that did not go through. Please try again, or email ${CONTACT_EMAIL}.`, "err");
  }finally{
    enqBtn.disabled = false; enqBtn.textContent = "Send Enquiry";
  }
});
