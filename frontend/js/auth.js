const API_URL = "http://localhost:8000";
let accessToken = null; // lives in memory only

function errorMessage(data) {
  if (!data || !data.detail) return "Something went wrong";
  if (typeof data.detail === "string") return data.detail;
  return data.detail.map((d) => d.msg).join(", ");
}

async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
  return fetch(`${API_URL}${path}`, { ...options, headers, credentials: "include" });
}

async function getMe() {
  const res = await apiFetch("/auth/me");
  return res.ok ? res.json() : null;
}

// Runs on page load: turns the refresh cookie into an access token
async function restoreSession() {
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (!res.ok) return null;
    accessToken = (await res.json()).access_token;
    return await getMe();
  } catch {
    return null;
  }
}

async function login(email, password) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    credentials: "include",
    body: new URLSearchParams({ username: email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(errorMessage(data));
  accessToken = data.access_token;
  return getMe();
}

async function register(name, email, password) {
  const res = await fetch(`${API_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(errorMessage(data));
  return data;
}

async function logout() {
  await fetch(`${API_URL}/auth/logout`, { method: "POST", credentials: "include" });
  accessToken = null;
}