// Cart and orders. Needs js/api.js first, and a signed-in user (call these after `await sessionReady`).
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

// items: [{slug, title, price, image}]   shipping: {name, phone, address}
// Payment is hardcoded for now: every order is "paid (demo)" and nothing is charged.
function placeOrder(items, shipping, method){
  const orders = bsRead("orders");
  const order = {
    id: "BS-" + Date.now().toString(36).toUpperCase(),
    placedAt: new Date().toISOString(),
    items, shipping, method,
    total: items.reduce((s, i) => s + i.price, 0),
    status: "Paid (demo)",
  };
  orders.push(order); bsWrite("orders", orders);
  clearCart();
  return order;
}
