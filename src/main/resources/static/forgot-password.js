const form = document.getElementById("forgotForm");
const submitBtn = document.getElementById("submitBtn");
const banner = document.getElementById("formBanner");
const emailInput = document.getElementById("email");
const emailError = document.getElementById("emailError");

function showBanner(type, message) {
    banner.className = `form-banner ${type}`;
    banner.textContent = message;
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    banner.className = "form-banner";
    banner.textContent = "";
    emailInput.classList.remove("error");
    emailError.textContent = "";
    emailError.classList.remove("visible");

    const email = emailInput.value.trim();
    if (!email) {
        emailInput.classList.add("error");
        emailError.textContent = "Email is required.";
        emailError.classList.add("visible");
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending…";

    try {
        await fetch("/api/auth/forgot-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ email })
        });
        // Always show the same message to avoid leaking whether the email exists.
        showBanner("success", "If an account exists for that email, a reset link has been sent. Check your inbox.");
        form.reset();
    } catch {
        showBanner("error", "Could not reach the server. Please try again.");
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Send Reset Link";
    }
});
