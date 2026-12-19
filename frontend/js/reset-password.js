// Reset-password page. The link in the email looks like reset-password.html#token=...
// Every outcome shows a message: success, expired/used link, bad password, server error, or no connection.
const form = document.getElementById("reset-form");
const message = document.getElementById("message");
const updateBtn = document.getElementById("update-btn");

// token is in the #fragment; read it, then hide it from the address bar
const token = new URLSearchParams(location.hash.slice(1)).get("token");
history.replaceState(null, "", location.pathname);

function say(text, kind) {
  message.textContent = text;
  message.className = "message" + (kind ? " " + kind : "");
}

if (!token) say("This reset link is invalid or incomplete. Please request a new one.", "error");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const password = document.getElementById("password").value;
  const confirmation = document.getElementById("confirm").value;

  if (!token) return say("This reset link is invalid or incomplete. Please request a new one.", "error");
  if (password !== confirmation) return say("Passwords do not match.", "error");

  say("");
  updateBtn.disabled = true;
  updateBtn.textContent = "Updating...";

  try {
    const res = await fetch(`${BS_API}/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, new_password: password }),
    });
    const data = await res.json().catch(() => null);   // a server crash can answer with plain text, not JSON

    if (res.ok) {
      say((data && data.message) || "Password updated. You can now log in.", "ok");
      form.reset();
      updateBtn.textContent = "Password updated";       // stays disabled: the link can only be used once
      setTimeout(() => (location.href = "login.html"), 2000);
      return;
    }

    say(
      res.status === 422 ? "That password does not meet the requirements."
        : typeof data?.detail === "string" ? data.detail
        : "Something went wrong. Please try again.",
      "error"
    );
  } catch {
    say("Could not reach the server. Please check your connection and try again.", "error");
  }

  updateBtn.disabled = false;
  updateBtn.textContent = "Update password";
});