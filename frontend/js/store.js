// Cart and order requests. Needs js/api.js first, and a signed-in user (call these after `await sessionReady`).
//
// For now both live in this browser (localStorage), one set per user, so the whole buying flow works end to end.
// Later, when POST /cart and POST /orders exist, change the BODIES of these functions to call api(...).
// The pages only use the function names, so they will not need to change.

const bsKey = name => `bs_${name}:${currentUser ? currentUser.id : "guest"}`;
const bsRead = name => { try{ return JSON.parse(localStorage.getItem(bsKey(name))) || []; }catch{ return []; } };
const bsWrite = (name, v) => { try{ localStorage.setItem(bsKey(name), JSON.stringify(v)); }catch{} };
const cartChanged = () => document.dispatchEvent(new Event("cart:changed"));

// ----- cart: a list of painting slugs (every painting is one of a kind, so there is no quantity) -----
const getCart = () => currentUser ? bsRead("cart") : [];
const inCart = slug => getCart().includes(slug);
function addToCart(slug){
  if (!currentUser) return false;
  const c = getCart();
  if (!c.includes(slug)){ c.push(slug); bsWrite("cart", c); cartChanged(); }
  return true;
}
function removeFromCart(slug){ bsWrite("cart", getCart().filter(s => s !== slug)); cartChanged(); }
function clearCart(){ bsWrite("cart", []); cartChanged(); }

// ----- orders -----
const getOrders = () => currentUser ? bsRead("orders").sort((a, b) => b.placedAt.localeCompare(a.placedAt)) : [];

// Where order requests are emailed. This is the same Formspree address the enquiry form uses,
// so the request lands in the studio's inbox (and is also kept in the Formspree dashboard).
// Later, when POST /orders exists on the backend, send the email from there instead.
const ORDER_EMAIL_ENDPOINT = "https://formspree.io/f/mnjojgqa";

// items: [{slug, title, price, image, medium, year}]   details: {name, email, phone, address, note}
// No payment is taken: the studio confirms the painting is available, then contacts the buyer to finish the payment.
function buildOrder(items, details, method){
  return {
    id: "BS-" + Date.now().toString(36).toUpperCase(),
    placedAt: new Date().toISOString(),
    items, details, method,
    total: items.reduce((s, i) => s + i.price, 0),
    status: "Request sent",
  };
}

// The email fields for an order (used for both "new order" and "cancel order" emails).
function orderEmail(o, subject, request){
  const rupees = n => "₹" + n.toLocaleString("en-IN");
  const folder = location.origin + location.pathname.replace(/[^/]*$/, "");
  const d = o.details || o.shipping || {};            // older orders used "shipping"
  const f = new FormData();
  f.append("_subject", `${subject} ${o.id} · ${d.name} · ${rupees(o.total)}`);
  f.append("_replyto", d.email || "");                // "Reply" in Gmail goes straight to the buyer
  f.append("request", request);
  f.append("order_id", o.id);
  f.append("placed_at", new Date(o.placedAt).toLocaleString("en-IN"));
  f.append("name", d.name || "");
  f.append("email", d.email || "");
  f.append("phone", d.phone || "");
  f.append("address", d.address || "");
  f.append("payment_option", o.method);
  f.append("paintings", o.items.map((i, k) =>
    `${k + 1}. ${i.title} (${i.medium || ""}, ${i.year || ""}) - ${rupees(i.price)}\n   ${folder}painting.html?slug=${encodeURIComponent(i.slug)}`).join("\n"));
  f.append("total", rupees(o.total));
  f.append("note", d.note || "(none)");
  f.append("account_email", currentUser ? currentUser.email : "");
  return f;
}

async function postToStudio(f){
  const res = await fetch(ORDER_EMAIL_ENDPOINT, {method: "POST", body: f, headers: {Accept: "application/json"}});
  if (!res.ok) throw new Error("email to studio failed: " + res.status);
}

// Emails the order request to the studio. Throws if it could not be sent, so the caller can keep the cart.
const sendOrderRequest = o => postToStudio(orderEmail(o, "Order request", "New order request. Please confirm availability and contact the buyer to complete the payment."));

// Call this only after sendOrderRequest succeeded: keeps a copy for "Your orders" and empties the cart.
function saveOrder(o){
  const orders = bsRead("orders"); orders.push(o); bsWrite("orders", orders);
  clearCart();
  return o;
}

// ----- cancelling: allowed for 24 hours after the order was placed -----
const CANCEL_WINDOW_MS = 24 * 60 * 60 * 1000;
const cancelMsLeft = o => CANCEL_WINDOW_MS - (Date.now() - new Date(o.placedAt).getTime());
const canCancel = o => o.status === "Request sent" && cancelMsLeft(o) > 0;

// Emails the studio asking them to cancel this order. Throws if it could not be sent.
const sendCancelRequest = o => postToStudio(orderEmail(o, "CANCEL REQUEST", "The buyer asks to CANCEL this order. Please cancel it and reply to confirm."));

// Call this only after sendCancelRequest succeeded.
function markCancelRequested(id){
  const orders = bsRead("orders");
  const o = orders.find(x => x.id === id);
  if (o){ o.status = "Cancellation requested"; o.cancelRequestedAt = new Date().toISOString(); bsWrite("orders", orders); }
}