const token = new URLSearchParams(window.location.search).get("token");
const form = document.getElementById("resetForm");
const submitBtn = document.getElementById("submitBtn");
const banner = document.getElementById("formBanner");

if (!token) {
    form.style.display = "none";
    document.getElementById("invalidToken").style.display = "block";
}

function showFieldError(inputId, errorId, message) {
    document.getElementById(inputId).classList.toggle("error", !!message);
    const el = document.getElementById(errorId);
    el.textContent = message || "";
    el.classList.toggle("visible", !!message);
}

function showBanner(type, message) {
    banner.className = `form-banner ${type}`;
    banner.textContent = message;
}

document.getElementById("confirmPassword").addEventListener("input", () => {
    const pw = document.getElementById("password").value;
    const confirm = document.getElementById("confirmPassword").value;
    if (confirm && confirm !== pw) {
        showFieldError("confirmPassword", "confirmPasswordError", "Passwords do not match.");
    } else {
        showFieldError("confirmPassword", "confirmPasswordError", "");
    }
});

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    banner.className = "form-banner";
    banner.textContent = "";
    showFieldError("password", "passwordError", "");
    showFieldError("confirmPassword", "confirmPasswordError", "");

    const password = document.getElementById("password").value;
    const confirm = document.getElementById("confirmPassword").value;
    let hasError = false;

    if (!password) {
        showFieldError("password", "passwordError", "Password is required.");
        hasError = true;
    } else if (password.length < 8) {
        showFieldError("password", "passwordError", "Password must be at least 8 characters.");
        hasError = true;
    }
    if (!confirm) {
        showFieldError("confirmPassword", "confirmPasswordError", "Please confirm your password.");
        hasError = true;
    } else if (confirm !== password) {
        showFieldError("confirmPassword", "confirmPasswordError", "Passwords do not match.");
        hasError = true;
    }
    if (hasError) return;

    submitBtn.disabled = true;
    submitBtn.textContent = "Resetting…";

    try {
        const res = await fetch("/api/auth/reset-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ token, newPassword: password })
        });

        if (res.ok) {
            showBanner("success", "Password reset successfully. Redirecting to sign in…");
            setTimeout(() => { window.location.href = "/login.html"; }, 2000);
        } else {
            const data = await res.json().catch(() => ({}));
            showBanner("error", data.message || "Reset failed. The link may have expired.");
        }
    } catch {
        showBanner("error", "Could not reach the server. Please try again.");
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Reset Password";
    }
});
