const $ = (id) => document.getElementById(id);

const MODES = {
  login: { title: "Welcome back", prompt: "New here?", link: "Create an account" },
  register: { title: "Create an account", prompt: "Already have an account?", link: "Log in" },
};
let mode = "login";

function showMessage(text, isError = true) {
  $("message").textContent = text;
  $("message").className = isError ? "message error" : "message ok";
}

function setMode(next) {
  mode = next;
  const m = MODES[next];
  $("title").textContent = m.title;
  $("switch-text").textContent = m.prompt;
  $("switch-link").textContent = m.link;
  $("login-form").hidden = next !== "login";
  $("register-form").hidden = next !== "register";
  showMessage("");
}

function showUser(user) {
  $("guest-view").hidden = true;
  $("user-view").hidden = false;
  $("welcome").textContent = `Welcome, ${user.name}`;
  $("user-email").textContent = user.email;
}

async function signIn(email, password) {
  const user = await login(email, password);
  if (!user) throw new Error("Could not load your account. Please try again.");

  // Sent here from a painting or the cart? Go back there.
  const next = sessionStorage.getItem("bs_return");
  sessionStorage.removeItem("bs_return");
  if (next && new URL(next, location.href).origin === location.origin) {
    location.href = next;
    return;
  }
  location.href = "index.html";   // home greets them: "Hello, <first name>."
}

// Disables the button while the request runs, so users can't double-submit
async function withLoading(form, action) {
  const btn = form.querySelector("button[type=submit]");
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Please wait";
  try {
    await action();
  } catch (err) {
    showMessage(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}

$("switch-link").addEventListener("click", (e) => {
  e.preventDefault();
  setMode(mode === "login" ? "register" : "login");
});

document.querySelectorAll(".toggle").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = $(btn.dataset.target);
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.setAttribute("aria-pressed", String(show));
    btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
  });
});

$("login-form").addEventListener("submit", (e) => {
  e.preventDefault();
  withLoading(e.target, () => signIn($("login-email").value, $("login-password").value));
});

$("register-form").addEventListener("submit", (e) => {
  e.preventDefault();
  withLoading(e.target, async () => {
    const name = `${$("reg-first").value.trim()} ${$("reg-last").value.trim()}`.trim();
    const email = $("reg-email").value;
    const password = $("reg-password").value;
    await register(name, email, password);
    await signIn(email, password); // sign up logs the user straight in
  });
});

$("logout-btn").addEventListener("click", async () => {
  await logout();
  location.href = "login.html";
});

// login.html?mode=register opens the sign-up form directly
setMode(new URLSearchParams(location.search).get("mode") === "register" ? "register" : "login");

// If a valid refresh cookie exists, show the signed-in view
(async () => {
  const user = await restoreSession();
  if (user) showUser(user);
})();