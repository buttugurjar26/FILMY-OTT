import { supabase } from "./supabase.js";
import { applyLanguage, t } from "./language.js";

// ===============================
// FILMY OTT SECURE RESET PASSWORD
// ===============================

console.log("FILMY OTT Reset Password Loaded");

const form = document.getElementById("resetPasswordForm");
const newPassword = document.getElementById("newPassword");
const confirmPassword = document.getElementById("confirmPassword");
const toggleNewPassword = document.getElementById("toggleNewPassword");
const toggleConfirmPassword = document.getElementById("toggleConfirmPassword");
const updateBtn = document.querySelector(".login-btn");

// ===============================
// SHOW / HIDE PASSWORD
// ===============================

if (toggleNewPassword && newPassword) {
    toggleNewPassword.addEventListener("click", () => {
        newPassword.type = newPassword.type === "password" ? "text" : "password";
        toggleNewPassword.innerHTML = newPassword.type === "password"
            ? '<i class="fa-solid fa-eye"></i>'
            : '<i class="fa-solid fa-eye-slash"></i>';
    });
}

if (toggleConfirmPassword && confirmPassword) {
    toggleConfirmPassword.addEventListener("click", () => {
        confirmPassword.type = confirmPassword.type === "password" ? "text" : "password";
        toggleConfirmPassword.innerHTML = confirmPassword.type === "password"
            ? '<i class="fa-solid fa-eye"></i>'
            : '<i class="fa-solid fa-eye-slash"></i>';
    });
}

// ===============================
// VERIFY RECOVERY SESSION
// ===============================

async function verifyResetUser() {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
        throw new Error("Reset link expired or invalid. Please request a new link.");
    }

    return data.user;
}

// ===============================
// UPDATE PASSWORD
// ===============================

if (form) {
    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        if (updateBtn) {
            updateBtn.disabled = true;
            updateBtn.innerText = t("updatingPassword");
        }

        if (newPassword.value.length < 8) {
            alert(t("passwordMinLength"));
            resetButton();
            return;
        }

        if (newPassword.value !== confirmPassword.value) {
            alert(t("passwordsDoNotMatch"));
            resetButton();
            return;
        }

        try {
            await verifyResetUser();

            const { error } = await supabase.auth.updateUser({
                password: newPassword.value
            });

            if (error) throw error;

            alert("✅ " + t("passwordUpdated"));
            await supabase.auth.signOut();
            window.location.href = "login.html";

        } catch (error) {
            console.error("Password Reset Error:", error);
            alert("❌ " + error.message);
            resetButton();
        }
    });
}

function resetButton() {
    if (updateBtn) {
        updateBtn.disabled = false;
        updateBtn.innerText = t("updatePassword");
    }
}

// ===============================
// APPLY LANGUAGE
// ===============================

applyLanguage();
