import { supabase } from "./supabase.js";
import { applyLanguage } from "./language.js";

// ===============================
// FILMY OTT SECURE ADMIN LOGIN
// ===============================

document.addEventListener("DOMContentLoaded", () => {
    applyLanguage();

    const loginBtn = document.getElementById("loginBtn");

    if (loginBtn) {
        loginBtn.addEventListener("click", window.adminLogin);
    }
});

// ===============================
// ADMIN LOGIN FUNCTION
// ===============================

window.adminLogin = async function () {

    const emailInput = document.getElementById("adminEmail");
    const passwordInput = document.getElementById("adminPassword");
    const error = document.getElementById("error");

    if (!emailInput || !passwordInput) return;

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (error) {
        error.innerText = "";
    }

    if (!email || !password) {
        if (error) {
            error.innerText = "Please enter email and password";
            error.style.color = "red";
        }
        return;
    }

    try {

        const { data, error: loginError } =
            await supabase.auth.signInWithPassword({
                email: email,
                password: password
            });

        if (loginError) {
            throw loginError;
        }

        if (!data.user || !data.session) {
            throw new Error("Login failed. Please try again.");
        }

        // Remove normal user session data
        localStorage.removeItem("userId");
        localStorage.removeItem("userName");
        localStorage.removeItem("userEmail");
        localStorage.removeItem("isLoggedIn");

        // Maintain existing Admin Panel compatibility
        localStorage.setItem("adminLoggedIn", "true");
        localStorage.setItem("isAdmin", "true");

        window.location.href = "admin.html";

    } catch (err) {

        console.error("Admin Login Error:", err);

        localStorage.removeItem("adminLoggedIn");
        localStorage.removeItem("isAdmin");

        if (error) {
            error.innerText = "Invalid Email or Password";
            error.style.color = "red";
        }

    }

};
