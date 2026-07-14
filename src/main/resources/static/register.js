const form = document.getElementById("registerForm");
const submitBtn = document.getElementById("submitBtn");
const banner = document.getElementById("formBanner");

function getVal(id) {
    return document.getElementById(id).value.trim();
}

function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const error = document.getElementById(errorId);
    if (!input || !error) return !!message;
    input.classList.toggle("error", !!message);
    error.textContent = message || "";
    error.classList.toggle("visible", !!message);
    return !!message;
}

function showBanner(type, message) {
    banner.className = `form-banner ${type}`;
    banner.textContent = message;
}

function clearAll() {
    ["firstName", "lastName", "email", "password", "confirmPassword"].forEach(id => {
        setFieldError(id, id + "Error", "");
    });
    banner.className = "form-banner";
    banner.textContent = "";
}

function validate() {
    let hasError = false;

    if (!getVal("firstName")) {
        hasError = setFieldError("firstName", "firstNameError", "First name is required.") || hasError;
    } else {
        setFieldError("firstName", "firstNameError", "");
    }

    if (!getVal("lastName")) {
        hasError = setFieldError("lastName", "lastNameError", "Last name is required.") || hasError;
    } else {
        setFieldError("lastName", "lastNameError", "");
    }

    const email = getVal("email");
    if (!email) {
        hasError = setFieldError("email", "emailError", "Email is required.") || hasError;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        hasError = setFieldError("email", "emailError", "Enter a valid email address.") || hasError;
    } else {
        setFieldError("email", "emailError", "");
    }

    const password = document.getElementById("password").value;
    if (!password) {
        hasError = setFieldError("password", "passwordError", "Password is required.") || hasError;
    } else if (password.length < 8) {
        hasError = setFieldError("password", "passwordError", "Password must be at least 8 characters.") || hasError;
    } else {
        setFieldError("password", "passwordError", "");
    }

    const confirm = document.getElementById("confirmPassword").value;
    if (!confirm) {
        hasError = setFieldError("confirmPassword", "confirmPasswordError", "Please confirm your password.") || hasError;
    } else if (confirm !== password) {
        hasError = setFieldError("confirmPassword", "confirmPasswordError", "Passwords do not match.") || hasError;
    } else {
        setFieldError("confirmPassword", "confirmPasswordError", "");
    }

    return !hasError;
}

["firstName", "lastName", "email", "password", "confirmPassword"].forEach(id => {
    document.getElementById(id).addEventListener("blur", validate);
});

document.getElementById("confirmPassword").addEventListener("input", () => {
    const pw = document.getElementById("password").value;
    const confirm = document.getElementById("confirmPassword").value;
    if (confirm && confirm !== pw) {
        setFieldError("confirmPassword", "confirmPasswordError", "Passwords do not match.");
    } else {
        setFieldError("confirmPassword", "confirmPasswordError", "");
    }
});

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAll();
    if (!validate()) return;

    submitBtn.disabled = true;
    submitBtn.textContent = "Creating account…";

    const body = {
        email: getVal("email"),
        password: document.getElementById("password").value,
        firstName: getVal("firstName"),
        lastName: getVal("lastName"),
        phone: getVal("phone") || null,
        promotionsOptIn: document.getElementById("promotionsOptIn").checked
    };

    // Store optional address and payment in sessionStorage so login.js can
    // submit them to /api/profile after the user confirms their email and signs in.
    const streetLine1 = getVal("streetLine1");
    if (streetLine1) {
        sessionStorage.setItem("ces_pending_address", JSON.stringify({
            streetLine1,
            streetLine2: getVal("streetLine2") || null,
            city: getVal("city"),
            state: getVal("state"),
            postalCode: getVal("postalCode"),
            country: getVal("country") || "US"
        }));
    }
    const cardholderName = getVal("cardholderName");
    if (cardholderName) {
        sessionStorage.setItem("ces_pending_card", JSON.stringify({
            cardholderName,
            cardNumber: document.getElementById("cardNumber").value.replace(/\s/g, ""),
            expirationMonth: parseInt(document.getElementById("expirationMonth").value, 10) || 0,
            expirationYear: parseInt(document.getElementById("expirationYear").value, 10) || 0
        }));
    }

    try {
        const res = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(body)
        });

        if (res.ok) {
            showBanner("success", "Account created! Check your email to confirm before signing in.");
            form.reset();
        } else {
            const data = await res.json().catch(() => ({}));
            showBanner("error", data.message || "Registration failed. Please try again.");
        }
    } catch {
        showBanner("error", "Could not reach the server. Please try again.");
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Create Account";
    }
});
