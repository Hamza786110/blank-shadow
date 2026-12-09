const form = document.getElementById("reset-form");
const message = document.getElementById("message");

// token is in the #fragment; read it, then hide it from the address bar
const token = new URLSearchParams(location.hash.slice(1)).get("token");
history.replaceState(null, "", location.pathname);

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const password = document.getElementById("password").value;
  const confirm = document.getElementById("confirm").value;

  if (!token) {
    message.textContent = "This reset link is invalid.";
    return;
  }
  if (password !== confirm) {
    message.textContent = "Passwords do not match.";
    return;
  }

  const res = await fetch(`${API_URL}/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, new_password: password }),
  });
  const data = await res.json();

  if (res.ok) {
    message.textContent = data.message;
    setTimeout(() => (window.location.href = "login.html"), 1500);
  } else {
    message.textContent =
      typeof data.detail === "string" ? data.detail : "Password does not meet the requirements.";
  }
});