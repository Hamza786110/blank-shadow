// The ONE place that talks to the backend. Every page loads this first.
// (It replaces the old api.js + auth.js pair, which each kept their own token.)

// Local dev: the API is on port 8000 of whatever host you opened the site from, so the refresh cookie stays same-site.
// Production: put your deployed FastAPI URL below.
const PROD_API = "https://YOUR-API.onrender.com";
const BS_API = ["localhost", "127.0.0.1"].includes(location.hostname) ? `http://${location.hostname}:8000` : PROD_API;

let accessToken = null;    // lives in memory only; restored on every page load from the HttpOnly refresh cookie
let currentUser = null;    // {id, name, email, role} once logged in

function errorMessage(data){
  if (!data || !data.detail) return "Something went wrong";
  if (typeof data.detail === "string") return data.detail;
  return data.detail.map(d => d.msg).join(", ");
}

// api("/paintings")                               public GET
// api("/orders", {method:"POST", body:{...}})     sends the token; on 401 it refreshes once and retries
async function api(path, {method = "GET", body, retry = true} = {}){
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const res = await fetch(BS_API + path, {method, headers, credentials: "include", body: body && JSON.stringify(body)});
  if (res.status === 401 && retry && accessToken && await refreshSession()) return api(path, {method, body, retry: false});
  if (!res.ok){
    const err = new Error(errorMessage(await res.json().catch(() => null)));
    err.status = res.status; throw err;
  }
  return res.status === 204 ? null : res.json();
}

// ---------- session ----------
let refreshing = null;
function refreshSession(){ return refreshing ??= doRefresh().finally(() => { refreshing = null; }); }
async function doRefresh(){
  try{
    const r = await fetch(`${BS_API}/auth/refresh`, {method: "POST", credentials: "include"});
    if (!r.ok) return false;
    accessToken = (await r.json()).access_token;
    currentUser = await api("/auth/me", {retry: false});
    return true;
  }catch{ accessToken = null; currentUser = null; return false; }
}

// Every page awaits this once. It resolves to the user object, or null for a guest.
const sessionReady = refreshSession().then(ok => ok ? currentUser : null);
const restoreSession = () => sessionReady;       // the login page uses this name
const isLoggedIn = () => !!currentUser;

async function login(email, password){
  const res = await fetch(`${BS_API}/auth/login`, {
    method: "POST", credentials: "include",
    body: new URLSearchParams({username: email, password}),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(errorMessage(data));
  accessToken = data.access_token;
  currentUser = await api("/auth/me", {retry: false});
  sessionStorage.removeItem("bs_show_login");
  return currentUser;
}

async function register(name, email, password){
  const res = await fetch(`${BS_API}/auth/register`, {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({name, email, password}),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(errorMessage(data));
  return data;
}

async function logout(){
  try{ await fetch(`${BS_API}/auth/logout`, {method: "POST", credentials: "include"}); }catch{}
  accessToken = null; currentUser = null;
  sessionStorage.removeItem("bs_show_login");
}

// ---------- paintings ----------
// Use the API; if the backend is down or /paintings isn't built yet, fall back to the local array.
async function loadPaintings(){
  try{ return await api("/paintings"); }
  catch(e){ console.warn("GET /paintings failed, using local data:", e.message); return window.PAINTINGS || []; }
}
async function loadPainting(slug){
  try{ return await api(`/paintings/${encodeURIComponent(slug)}`); }
  catch(e){ return (window.PAINTINGS || []).find(p => p.slug === slug) || null; }
}
