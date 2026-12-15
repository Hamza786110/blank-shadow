// One place that talks to the backend. Every page loads this before its own script.
const BS_API = "http://localhost:8000";   // change for production
let accessToken = null;                   // lives in memory only; restored via the refresh cookie

let refreshing = null;
function refreshSession(){ return refreshing ??= doRefresh().finally(() => { refreshing = null; }); }
async function doRefresh(){
  try{
    const r = await fetch(`${BS_API}/auth/refresh`, {method:"POST", credentials:"include"});
    if (!r.ok) return false;
    accessToken = (await r.json()).access_token;   // adjust key to match your /auth/refresh response
    return true;
  }catch{ return false; }
}

// api("/paintings")                              -> public GET
// api("/cart/items", {method:"POST", body:{...}}) -> sends the token; on 401 it refreshes once and retries
async function api(path, {method="GET", body, retry=true} = {}){
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const res = await fetch(BS_API + path, {method, headers, credentials:"include", body: body && JSON.stringify(body)});
  if (res.status === 401 && retry && await refreshSession()) return api(path, {method, body, retry:false});
  if (!res.ok){
    const err = new Error((await res.json().catch(() => ({}))).detail || `Request failed (${res.status})`);
    err.status = res.status; throw err;
  }
  return res.status === 204 ? null : res.json();
}

const isLoggedIn = () => !!accessToken;

// Paintings: use the API; if the backend is down or the endpoint isn't built yet, fall back to the local array.
async function loadPaintings(){
  try{ return await api("/paintings"); }
  catch(e){ console.warn("GET /paintings failed, using local data:", e.message); return window.PAINTINGS || []; }
}
async function loadPainting(slug){
  try{ return await api(`/paintings/${encodeURIComponent(slug)}`); }
  catch(e){ return (window.PAINTINGS || []).find(p => p.slug === slug) || null; }
}

// Every page awaits this once to know if the visitor is logged in.
const sessionReady = refreshSession();