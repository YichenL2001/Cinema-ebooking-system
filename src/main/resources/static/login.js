const form = document.getElementById("loginForm");
const submitBtn = document.getElementById("submitBtn");
const banner = document.getElementById("formBanner");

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

function clearAll() {
    showFieldError("email", "emailError", "");
    showFieldError("password", "passwordError", "");
    banner.className = "form-banner";
    banner.textContent = "";
}

// After login succeeds, submit any address/payment data saved during registration.
async function flushPendingProfileData() {
    const pendingAddress = sessionStorage.getItem("ces_pending_address");
    const pendingCard = sessionStorage.getItem("ces_pending_card");
    if (!pendingAddress && !pendingCard) return;

    try {
        if (pendingAddress) {
            const profileRes = await fetch("/api/profile", { credentials: "include" });
            if (profileRes.ok) {
                const p = await profileRes.json();
                await fetch("/api/profile", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                    body: JSON.stringify({
                        firstName: p.firstName,
                        lastName: p.lastName,
                        phone: p.phone || "",
                        promotionsOptIn: p.promotionsOptIn || false,
                        address: JSON.parse(pendingAddress)
                    })
                });
            }
            sessionStorage.removeItem("ces_pending_address");
        }

        if (pendingCard) {
            await fetch("/api/profile/cards", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: pendingCard
            });
            sessionStorage.removeItem("ces_pending_card");
        }
    } catch {}
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAll();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    let hasError = false;

    if (!email) { showFieldError("email", "emailError", "Email is required."); hasError = true; }
    if (!password) { showFieldError("password", "passwordError", "Password is required."); hasError = true; }
    if (hasError) return;

    submitBtn.disabled = true;
    submitBtn.textContent = "Signing in…";

    try {
        const res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ email, password })
        });

        if (res.ok) {
            await flushPendingProfileData();
            const redirect = new URLSearchParams(window.location.search).get("redirect");
            window.location.href = redirect || "/index.html";
        } else {
            const data = await res.json().catch(() => ({}));
            if (res.status === 403) {
                showBanner("error", "Please confirm your email address before signing in.");
            } else {
                showBanner("error", data.message || "Incorrect email or password.");
            }
        }
    } catch {
        showBanner("error", "Could not reach the server. Please try again.");
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Sign In";
    }
});
