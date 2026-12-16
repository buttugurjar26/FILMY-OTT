import { supabase } from "./supabase.js";
import { applyLanguage, t } from "./language.js";

// ===============================
// FILMY OTT RESET PASSWORD
// ===============================

console.log("FILMY OTT Reset Password Loaded");

const form = document.getElementById("resetPasswordForm");
const newPassword = document.getElementById("newPassword");
const confirmPassword = document.getElementById("confirmPassword");
const toggleNewPassword = document.getElementById("toggleNewPassword");
const toggleConfirmPassword = document.getElementById("toggleConfirmPassword");
const updateBtn = document.querySelector(".login-btn");

// Admin or User reset detection
const isAdminReset =
new URLSearchParams(window.location.search).get("role") === "admin";

// ===============================
// SHOW / HIDE PASSWORD
// ===============================

if (toggleNewPassword) {
toggleNewPassword.addEventListener("click", () => {
newPassword.type =
newPassword.type === "password" ? "text" : "password";

    toggleNewPassword.innerHTML =
        newPassword.type === "password"
            ? '<i class="fa-solid fa-eye"></i>'
            : '<i class="fa-solid fa-eye-slash"></i>';
});

}

if (toggleConfirmPassword) {
toggleConfirmPassword.addEventListener("click", () => {
confirmPassword.type =
confirmPassword.type === "password" ? "text" : "password";

    toggleConfirmPassword.innerHTML =
        confirmPassword.type === "password"
            ? '<i class="fa-solid fa-eye"></i>'
            : '<i class="fa-solid fa-eye-slash"></i>';
});

}

// ===============================
// UPDATE PASSWORD
// ===============================

if (form) {
form.addEventListener("submit", async (e) => {
e.preventDefault();

    updateBtn.disabled = true;
    updateBtn.innerText = t("updatingPassword");

    if (newPassword.value.length < 8) {
        alert(t("passwordMinLength"));
        updateBtn.disabled = false;
        updateBtn.innerText = t("updatePassword");
        return;
    }

    if (newPassword.value !== confirmPassword.value) {
        alert(t("passwordsDoNotMatch"));
        updateBtn.disabled = false;
        updateBtn.innerText = t("updatePassword");
        return;
    }

    try {
        const { data, error } = await supabase.auth.updateUser({
            password: newPassword.value
        });

        if (error) throw error;

        if (!data.user) {
            throw new Error("Password update could not be verified.");
        }

        alert("✅ " + t("passwordUpdated"));

        // Sign out after password update
        await supabase.auth.signOut();

        window.location.href = isAdminReset
            ? "admin-login.html"
            : "login.html";

    } catch (error) {
        console.error("Password Update Error:", error);

        alert("❌ " + error.message);

        updateBtn.disabled = false;
        updateBtn.innerText = t("updatePassword");
    }
});

}

// ===============================
// APPLY LANGUAGE
// ===============================

applyLanguage();
