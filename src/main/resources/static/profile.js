let profile = null;
const root = document.getElementById("profileRoot");

// ── Utilities ─────────────────────────────────────────────────────────────────

function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
        if (k === "className") node.className = v;
        else if (k === "textContent") node.textContent = v;
        else if (k === "innerHTML") node.innerHTML = v;
        else if (k.startsWith("on")) node.addEventListener(k.slice(2).toLowerCase(), v);
        else node.setAttribute(k, v);
    });
    children.flat().forEach(c => c && node.appendChild(typeof c === "string" ? document.createTextNode(c) : c));
    return node;
}

function input(id, type, value, placeholder = "") {
    const i = document.createElement("input");
    i.className = "text-input";
    i.id = id;
    i.type = type;
    i.value = value || "";
    if (placeholder) i.placeholder = placeholder;
    return i;
}

function label(forId, text) {
    return el("label", { className: "field-label", for: forId, textContent: text });
}

function field(labelText, forId, inputEl) {
    const wrap = document.createElement("div");
    wrap.append(label(labelText, forId), inputEl);
    return wrap;
}

function banner(type, message) {
    return el("div", { className: `form-banner ${type}`, textContent: message, role: "alert" });
}

async function apiJson(url, opts = {}) {
    const res = await fetch(url, { credentials: "include", ...opts });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.message || `Request failed (${res.status})`);
    return body;
}

// ── Load & render ─────────────────────────────────────────────────────────────

async function loadProfile() {
    try {
        const res = await fetch("/api/profile", { credentials: "include" });
        if (res.status === 401) {
            window.location.href = "/login.html?redirect=/profile.html";
            return;
        }
        if (!res.ok) throw new Error();
        profile = await res.json();
        renderAll();
    } catch {
        root.innerHTML = '<div class="error-state">Could not load profile. Please try again.</div>';
    }
}

function renderAll() {
    root.innerHTML = "";
    root.append(
        renderInfoSection(),
        renderPasswordSection(),
        renderAddressSection(),
        renderCardsSection(),
        renderFavoritesSection()
    );
}

// ── Account info ──────────────────────────────────────────────────────────────

function renderInfoSection() {
    const section = el("div", { className: "profile-section" });
    let editing = false;
    let errorBanner = null;

    function build() {
        section.innerHTML = "";

        const header = el("div", { className: "profile-section-header" });
        header.append(el("h2", { textContent: "Account Info" }));

        if (!editing) {
            const editBtn = el("button", { className: "button secondary sm", textContent: "Edit" });
            editBtn.addEventListener("click", () => { editing = true; build(); });
            header.appendChild(editBtn);
            section.appendChild(header);

            const body = el("div", { className: "profile-section-body" });
            const grid = el("div", { className: "profile-field-grid" });

            [
                ["First name", profile.firstName],
                ["Last name", profile.lastName],
                ["Email", profile.email],
                ["Phone", profile.phone || "—"],
                ["Promotions", profile.promotionsOptIn ? "Yes" : "No"]
            ].forEach(([lbl, val]) => {
                grid.appendChild(el("div", {},
                    el("p", { className: "field-label", textContent: lbl }),
                    el("p", { className: "read-value", textContent: val })
                ));
            });

            body.appendChild(grid);
            section.appendChild(body);
        } else {
            const cancelBtn = el("button", { className: "button secondary sm", textContent: "Cancel" });
            cancelBtn.addEventListener("click", () => { editing = false; build(); });
            header.appendChild(cancelBtn);
            section.appendChild(header);

            const body = el("div", { className: "profile-section-body" });
            const form = el("form", { className: "form-stack" });

            const firstInput = input("pi-firstName", "text", profile.firstName);
            const lastInput = input("pi-lastName", "text", profile.lastName);
            const phoneInput = input("pi-phone", "tel", profile.phone, "555-555-5555");
            const promoCheck = el("input", { type: "checkbox", id: "pi-promo" });
            if (profile.promotionsOptIn) promoCheck.checked = true;

            const nameRow = el("div", { className: "form-row" });
            nameRow.append(
                field("First name *", "pi-firstName", firstInput),
                field("Last name *", "pi-lastName", lastInput)
            );

            const emailReadWrap = el("div", {},
                el("label", { className: "field-label", for: "pi-email", textContent: "Email" }),
                el("p", { className: "read-value muted", textContent: profile.email, id: "pi-email" })
            );

            const promoRow = el("label", { className: "checkbox-row" },
                promoCheck,
                el("span", { className: "checkbox-label", textContent: "Receive promotions and special offers" })
            );

            if (errorBanner) form.appendChild(errorBanner);

            const saveBtn = el("button", { className: "button", type: "submit", textContent: "Save Changes" });

            form.append(nameRow, emailReadWrap, field("Phone *", "pi-phone", phoneInput), promoRow, saveBtn);

            form.addEventListener("submit", async (ev) => {
                ev.preventDefault();
                if (errorBanner) { errorBanner.remove(); errorBanner = null; }

                const firstName = firstInput.value.trim();
                const lastName = lastInput.value.trim();
                const phone = phoneInput.value.trim();

                if (!firstName || !lastName || !phone) {
                    errorBanner = banner("error", "First name, last name, and phone are required.");
                    form.prepend(errorBanner);
                    return;
                }

                saveBtn.disabled = true;
                saveBtn.textContent = "Saving…";
                try {
                    profile = await apiJson("/api/profile", {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            firstName,
                            lastName,
                            phone,
                            promotionsOptIn: promoCheck.checked,
                            address: profile.address ? {
                                streetLine1: profile.address.streetLine1,
                                streetLine2: profile.address.streetLine2 || null,
                                city: profile.address.city,
                                state: profile.address.state,
                                postalCode: profile.address.postalCode,
                                country: profile.address.country
                            } : null
                        })
                    });
                    editing = false;
                    build();
                } catch (err) {
                    errorBanner = banner("error", err.message || "Could not save changes.");
                    form.prepend(errorBanner);
                    saveBtn.disabled = false;
                    saveBtn.textContent = "Save Changes";
                }
            });

            body.appendChild(form);
            section.appendChild(body);
        }
    }

    build();
    return section;
}

// ── Change password ───────────────────────────────────────────────────────────

function renderPasswordSection() {
    const section = el("div", { className: "profile-section" });
    let open = false;

    function build() {
        section.innerHTML = "";
        const header = el("div", { className: "profile-section-header" });
        header.appendChild(el("h2", { textContent: "Password" }));
        const toggleBtn = el("button", {
            className: "button secondary sm",
            textContent: open ? "Cancel" : "Change Password"
        });
        toggleBtn.addEventListener("click", () => { open = !open; build(); });
        header.appendChild(toggleBtn);
        section.appendChild(header);

        if (!open) return;

        const body = el("div", { className: "profile-section-body" });
        const form = el("form", { className: "form-stack" });
        const currentInput = input("pw-current", "password", "");
        const newInput = input("pw-new", "password", "");
        const confirmInput = input("pw-confirm", "password", "");
        let errBanner = null;

        const saveBtn = el("button", { className: "button", type: "submit", textContent: "Update Password" });

        form.append(
            field("Current password *", "pw-current", currentInput),
            field("New password * (min. 8 characters)", "pw-new", newInput),
            field("Confirm new password *", "pw-confirm", confirmInput),
            saveBtn
        );

        form.addEventListener("submit", async (ev) => {
            ev.preventDefault();
            if (errBanner) { errBanner.remove(); errBanner = null; }

            const currentPassword = currentInput.value;
            const newPassword = newInput.value;
            const confirm = confirmInput.value;

            if (!currentPassword || !newPassword || !confirm) {
                errBanner = banner("error", "All password fields are required.");
                form.prepend(errBanner);
                return;
            }
            if (newPassword.length < 8) {
                errBanner = banner("error", "New password must be at least 8 characters.");
                form.prepend(errBanner);
                return;
            }
            if (newPassword !== confirm) {
                errBanner = banner("error", "New passwords do not match.");
                form.prepend(errBanner);
                return;
            }

            saveBtn.disabled = true;
            saveBtn.textContent = "Updating…";
            try {
                await apiJson("/api/auth/change-password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ currentPassword, newPassword })
                });
                open = false;
                build();
                const okNote = banner("success", "Password updated successfully.");
                section.appendChild(el("div", { className: "profile-section-body" }, okNote));
            } catch (err) {
                errBanner = banner("error", err.message || "Could not update password.");
                form.prepend(errBanner);
                saveBtn.disabled = false;
                saveBtn.textContent = "Update Password";
            }
        });

        body.appendChild(form);
        section.appendChild(body);
    }

    build();
    return section;
}

// ── Address ───────────────────────────────────────────────────────────────────

function renderAddressSection() {
    const section = el("div", { className: "profile-section" });
    let editing = false;

    function build() {
        section.innerHTML = "";
        const header = el("div", { className: "profile-section-header" });
        header.appendChild(el("h2", { textContent: "Billing Address" }));

        const addr = profile.address;

        if (!editing) {
            const editBtn = el("button", {
                className: "button secondary sm",
                textContent: addr ? "Edit" : "Add Address"
            });
            editBtn.addEventListener("click", () => { editing = true; build(); });
            header.appendChild(editBtn);

            if (addr) {
                const delBtn = el("button", { className: "button danger sm", textContent: "Delete" });
                delBtn.addEventListener("click", async () => {
                    if (!confirm("Remove your saved address?")) return;
                    delBtn.disabled = true;
                    try {
                        await apiJson("/api/profile/address", { method: "DELETE" });
                        profile.address = null;
                        build();
                    } catch (err) {
                        alert(err.message || "Could not delete address.");
                        delBtn.disabled = false;
                    }
                });
                header.appendChild(delBtn);
            }

            section.appendChild(header);
            const body = el("div", { className: "profile-section-body" });

            if (addr) {
                const lines = [
                    addr.streetLine1,
                    addr.streetLine2,
                    `${addr.city}, ${addr.state} ${addr.postalCode}`,
                    addr.country
                ].filter(Boolean);
                const grid = el("div", { className: "profile-field-grid" });
                lines.forEach(line => grid.appendChild(el("p", { className: "read-value", textContent: line })));
                body.appendChild(grid);
            } else {
                body.appendChild(el("p", { className: "read-value muted", textContent: "No address saved." }));
            }

            section.appendChild(body);
        } else {
            const cancelBtn = el("button", { className: "button secondary sm", textContent: "Cancel" });
            cancelBtn.addEventListener("click", () => { editing = false; build(); });
            header.appendChild(cancelBtn);
            section.appendChild(header);

            const body = el("div", { className: "profile-section-body" });
            const form = el("form", { className: "form-stack" });

            const a = addr || {};
            const s1 = input("addr-s1", "text", a.streetLine1, "123 Main St");
            const s2 = input("addr-s2", "text", a.streetLine2, "Apt 4B");
            const city = input("addr-city", "text", a.city);
            const state = input("addr-state", "text", a.state);
            const zip = input("addr-zip", "text", a.postalCode);
            const country = input("addr-country", "text", a.country || "US");

            const row1 = el("div", { className: "form-row" });
            row1.append(field("City *", "addr-city", city), field("State *", "addr-state", state));
            const row2 = el("div", { className: "form-row" });
            row2.append(field("ZIP / Postal code *", "addr-zip", zip), field("Country *", "addr-country", country));

            let errBanner = null;
            const saveBtn = el("button", { className: "button", type: "submit", textContent: "Save Address" });

            form.append(
                field("Street address *", "addr-s1", s1),
                field("Apt, suite, etc.", "addr-s2", s2),
                row1, row2, saveBtn
            );

            form.addEventListener("submit", async (ev) => {
                ev.preventDefault();
                if (errBanner) { errBanner.remove(); errBanner = null; }

                const streetLine1 = s1.value.trim();
                const cityVal = city.value.trim();
                const stateVal = state.value.trim();
                const postalCode = zip.value.trim();
                const countryVal = country.value.trim();

                if (!streetLine1 || !cityVal || !stateVal || !postalCode || !countryVal) {
                    errBanner = banner("error", "Street, city, state, ZIP, and country are required.");
                    form.prepend(errBanner);
                    return;
                }

                saveBtn.disabled = true;
                saveBtn.textContent = "Saving…";
                try {
                    profile = await apiJson("/api/profile", {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            firstName: profile.firstName,
                            lastName: profile.lastName,
                            phone: profile.phone || "",
                            promotionsOptIn: profile.promotionsOptIn || false,
                            address: {
                                streetLine1,
                                streetLine2: s2.value.trim() || null,
                                city: cityVal,
                                state: stateVal,
                                postalCode,
                                country: countryVal
                            }
                        })
                    });
                    editing = false;
                    build();
                } catch (err) {
                    errBanner = banner("error", err.message || "Could not save address.");
                    form.prepend(errBanner);
                    saveBtn.disabled = false;
                    saveBtn.textContent = "Save Address";
                }
            });

            body.appendChild(form);
            section.appendChild(body);
        }
    }

    build();
    return section;
}

// ── Payment cards ─────────────────────────────────────────────────────────────

function renderCardsSection() {
    const section = el("div", { className: "profile-section" });
    let addingCard = false;

    function build() {
        section.innerHTML = "";
        const header = el("div", { className: "profile-section-header" });
        header.appendChild(el("h2", { textContent: "Payment Cards" }));

        const cards = profile.paymentCards || [];
        const canAdd = cards.length < 3;

        if (!addingCard && canAdd) {
            const addBtn = el("button", { className: "button secondary sm", textContent: "Add Card" });
            addBtn.addEventListener("click", () => { addingCard = true; build(); });
            header.appendChild(addBtn);
        }
        if (addingCard) {
            const cancelBtn = el("button", { className: "button secondary sm", textContent: "Cancel" });
            cancelBtn.addEventListener("click", () => { addingCard = false; build(); });
            header.appendChild(cancelBtn);
        }

        section.appendChild(header);
        const body = el("div", { className: "profile-section-body" });

        if (!cards.length && !addingCard) {
            body.appendChild(el("p", { className: "read-value muted", textContent: "No payment cards saved." }));
        }

        cards.forEach(card => {
            const item = el("div", { className: "card-item" });
            const info = el("div", { className: "card-info" });
            info.append(
                el("span", { className: "card-name", textContent: card.cardholderName }),
                el("span", {
                    className: "card-number",
                    textContent: `${card.cardBrand || "Card"} •••• ${card.lastFour}  —  ${String(card.expirationMonth).padStart(2, "0")}/${card.expirationYear}`
                })
            );

            const delBtn = el("button", { className: "button danger sm", textContent: "Remove" });
            delBtn.addEventListener("click", async () => {
                if (!confirm(`Remove card ending in ${card.lastFour}?`)) return;
                delBtn.disabled = true;
                try {
                    await apiJson(`/api/profile/cards/${card.id}`, { method: "DELETE" });
                    profile.paymentCards = profile.paymentCards.filter(c => c.id !== card.id);
                    build();
                } catch (err) {
                    alert(err.message || "Could not remove card.");
                    delBtn.disabled = false;
                }
            });

            item.append(info, delBtn);
            body.appendChild(item);
        });

        if (addingCard) {
            const form = el("form", { className: "form-stack", style: "margin-top:20px" });
            const nameInput = input("card-name", "text", "");
            nameInput.autocomplete = "cc-name";
            const numInput = input("card-num", "text", "");
            numInput.maxLength = 19;
            numInput.placeholder = "1234 5678 9012 3456";
            numInput.autocomplete = "cc-number";
            const monthInput = input("card-month", "number", "");
            monthInput.min = "1"; monthInput.max = "12"; monthInput.placeholder = "MM";
            const yearInput = input("card-year", "number", "");
            yearInput.min = "2000"; yearInput.placeholder = "YYYY";

            const expRow = el("div", { className: "form-row" });
            expRow.append(
                field("Exp. month (1–12) *", "card-month", monthInput),
                field("Exp. year *", "card-year", yearInput)
            );

            let errBanner = null;
            const saveBtn = el("button", { className: "button", type: "submit", textContent: "Add Card" });

            form.append(
                field("Cardholder name *", "card-name", nameInput),
                field("Card number *", "card-num", numInput),
                expRow,
                saveBtn
            );

            form.addEventListener("submit", async (ev) => {
                ev.preventDefault();
                if (errBanner) { errBanner.remove(); errBanner = null; }

                const cardholderName = nameInput.value.trim();
                const cardNumber = numInput.value.replace(/\s/g, "");
                const expirationMonth = parseInt(monthInput.value, 10);
                const expirationYear = parseInt(yearInput.value, 10);

                if (!cardholderName || !cardNumber || !expirationMonth || !expirationYear) {
                    errBanner = banner("error", "All card fields are required.");
                    form.prepend(errBanner);
                    return;
                }

                saveBtn.disabled = true;
                saveBtn.textContent = "Adding…";
                try {
                    const newCard = await apiJson("/api/profile/cards", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ cardholderName, cardNumber, expirationMonth, expirationYear })
                    });
                    profile.paymentCards = [...(profile.paymentCards || []), newCard];
                    addingCard = false;
                    build();
                } catch (err) {
                    errBanner = banner("error", err.message || "Could not add card.");
                    form.prepend(errBanner);
                    saveBtn.disabled = false;
                    saveBtn.textContent = "Add Card";
                }
            });

            body.appendChild(form);
        }

        if (!addingCard && canAdd) {
            body.appendChild(el("p", {
                className: "read-value muted",
                style: "font-size:13px;margin-top:12px",
                textContent: `${cards.length}/3 cards saved.`
            }));
        }

        section.appendChild(body);
    }

    build();
    return section;
}

// ── Favorites ─────────────────────────────────────────────────────────────────

function renderFavoritesSection() {
    const section = el("div", { className: "profile-section" });
    const header = el("div", { className: "profile-section-header" });
    header.appendChild(el("h2", { textContent: "Favorite Movies" }));
    section.appendChild(header);

    const body = el("div", { className: "profile-section-body" });
    section.appendChild(body);

    const ids = window.CES ? [...window.CES.getFavorites()] : [];

    if (!ids.length) {
        body.appendChild(el("p", { className: "read-value muted", textContent: "No favorites saved yet. Click the heart icon on any movie to save it here." }));
        return section;
    }

    body.appendChild(el("p", { className: "read-value muted", style: "margin-bottom:16px", textContent: "Loading favorites…" }));

    Promise.all(ids.map(id =>
        fetch(`/api/movies/${encodeURIComponent(id)}`, { credentials: "include" })
            .then(r => r.ok ? r.json() : null)
            .catch(() => null)
    )).then(movies => {
        body.innerHTML = "";
        const valid = movies.filter(Boolean);
        if (!valid.length) {
            body.appendChild(el("p", { className: "read-value muted", textContent: "Could not load favorite movies." }));
            return;
        }

        const grid = el("div", { className: "movie-grid" });
        valid.forEach(movie => {
            const detailHref = `/movie-details.html?id=${encodeURIComponent(movie.id)}`;
            const card = el("article", { className: "movie-card" });

            const posterLink = el("a", { className: "poster-link", href: detailHref });
            const img = el("img", {
                className: "movie-poster",
                src: movie.posterUrl || `https://placehold.co/300x450/f3efe8/171717?text=${encodeURIComponent(movie.title || "Movie")}`,
                alt: `${movie.title} poster`,
                loading: "lazy"
            });
            posterLink.appendChild(img);

            const copy = el("div", { className: "movie-copy" });
            const title = el("h3", { className: "movie-title" });
            const titleLink = el("a", { href: detailHref, textContent: movie.title });
            title.appendChild(titleLink);

            const unfavBtn = el("button", { className: "button danger sm", textContent: "Remove", style: "margin-top:auto" });
            unfavBtn.addEventListener("click", () => {
                if (window.CES) window.CES.toggleFavorite(movie.id);
                card.remove();
                if (!grid.children.length) {
                    body.appendChild(el("p", { className: "read-value muted", textContent: "No favorites saved yet." }));
                }
            });

            copy.append(title, unfavBtn);
            card.append(posterLink, copy);
            grid.appendChild(card);
        });

        body.appendChild(grid);
    });

    return section;
}

// ── Boot ──────────────────────────────────────────────────────────────────────

loadProfile();
