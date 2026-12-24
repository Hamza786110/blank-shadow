const bsKey = name => `bs_${name}:${currentUser ? currentUser.id : "guest"}`;
const bsRead = name => { try{ return JSON.parse(localStorage.getItem(bsKey(name))) || []; }catch{ return []; } };
const bsWrite = (name, v) => { try{ localStorage.setItem(bsKey(name), JSON.stringify(v)); }catch{} };
const cartChanged = () => document.dispatchEvent(new Event("cart:changed"));

// ----- cart: a list of painting slugs. Every painting is one of a kind: it can be in the cart only ONCE -----
const getCart = () => currentUser ? [...new Set(bsRead("cart"))] : [];
const inCart = slug => getCart().includes(slug);

// A painting the buyer has already sent an order request for is "held": it cannot go into the cart again.
// (If they cancel, it is released here. Whether it is really free again is up to the studio.)
const isHeld = slug => !!currentUser && bsRead("orders").some(o => o.status === "Request sent" && o.items.some(i => i.slug === slug));

// Returns what happened: "added", "already" (in the cart), "ordered" (order request already sent), or "login" (guest).
function addToCart(slug){
  if (!currentUser) return "login";
  if (isHeld(slug)) return "ordered";
  const c = getCart();
  if (c.includes(slug)) return "already";
  c.push(slug); bsWrite("cart", c); cartChanged();
  return "added";
}
function removeFromCart(slug){ bsWrite("cart", getCart().filter(s => s !== slug)); cartChanged(); }
function clearCart(){ bsWrite("cart", []); cartChanged(); }

// ----- orders -----
const getOrders = () => currentUser ? bsRead("orders").sort((a, b) => b.placedAt.localeCompare(a.placedAt)) : [];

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

// What the backend needs to write the email to the studio (see POST /orders/notify).
// The backend sends it from the studio's own mail account to the studio inbox, with Reply going to the buyer.
function orderNotice(o, kind){
  const d = o.details || o.shipping || {};            // older orders used "shipping"
  return {
    kind, order_id: o.id, placed_at: o.placedAt,
    items: o.items.map(i => ({slug: i.slug, title: i.title, price: i.price, medium: i.medium || "", year: i.year ?? null})),
    details: {name: d.name || "", email: d.email || "", phone: d.phone || "", address: d.address || "", note: d.note || ""},
    method: o.method || "", total: o.total,
  };
}

// Emails the order request to the studio. Throws if it could not be sent, so the caller can keep the cart.
const sendOrderRequest = o => api("/orders/notify", {method: "POST", body: orderNotice(o, "order")});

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
const sendCancelRequest = o => api("/orders/notify", {method: "POST", body: orderNotice(o, "cancel")});

// Call this only after sendCancelRequest succeeded.
function markCancelRequested(id){
  const orders = bsRead("orders");
  const o = orders.find(x => x.id === id);
  if (o){ o.status = "Cancellation requested"; o.cancelRequestedAt = new Date().toISOString(); bsWrite("orders", orders); }
}