(function () {
    const FAVORITES_KEY = "ces_favorites";

    function getFavorites() {
        try {
            return new Set(JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]").map(String));
        } catch {
            return new Set();
        }
    }

    function saveFavorites(set) {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify([...set]));
    }

    function isFavorite(movieId) {
        return getFavorites().has(String(movieId));
    }

    function toggleFavorite(movieId) {
        const favs = getFavorites();
        const key = String(movieId);
        if (favs.has(key)) {
            favs.delete(key);
        } else {
            favs.add(key);
        }
        saveFavorites(favs);
        return favs.has(key);
    }

    async function getSession() {
        try {
            const res = await fetch("/api/profile", { credentials: "include" });
            if (res.ok) return await res.json();
        } catch {}
        return null;
    }

    async function logout() {
        try {
            await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
        } catch {}
        window.location.href = "/login.html";
    }

    function injectNav(user) {
        const navLinks = document.querySelector(".nav-links");
        if (!navLinks) return;
        if (user) {
            const profileLink = document.createElement("a");
            profileLink.className = "nav-link";
            profileLink.href = "/profile.html";
            profileLink.textContent = `Hi, ${user.firstName}`;

            const logoutBtn = document.createElement("button");
            logoutBtn.className = "nav-btn-logout";
            logoutBtn.textContent = "Logout";
            logoutBtn.addEventListener("click", logout);

            navLinks.append(profileLink, logoutBtn);
        } else {
            const loginLink = document.createElement("a");
            loginLink.className = "nav-link";
            loginLink.href = "/login.html";
            loginLink.textContent = "Login";

            const registerLink = document.createElement("a");
            registerLink.className = "nav-link";
            registerLink.href = "/register.html";
            registerLink.textContent = "Register";

            navLinks.append(loginLink, registerLink);
        }
    }

    async function initNav() {
        const user = await getSession();
        injectNav(user);
        return user;
    }

    window.CES = { initNav, getSession, logout, isFavorite, toggleFavorite, getFavorites };

    initNav();
})();
