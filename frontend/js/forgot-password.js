
const form = document.getElementById("forgot-form");
const message = document.getElementById("message");
const resetBtn = document.getElementById("reset-btn");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value.trim();

  message.textContent = "";
  message.className = "message";

  resetBtn.disabled = true;
  resetBtn.textContent = "Sending...";

  try {
    const res = await fetch(`${API_URL}/auth/forgot-password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email })
    });

    if (!res.ok) {
      throw new Error("Request failed");
    }

    message.textContent =
      "If that email is registered, a reset link has been sent.";

    message.classList.add("ok");

    form.reset();

  } catch (error) {
    message.textContent =
      "Something went wrong. Please try again.";

    message.classList.add("error");

  } finally {
    resetBtn.disabled = false;
    resetBtn.textContent = "Send reset link";
  }
});
