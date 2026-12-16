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

const forgotBtn = document.getElementById("adminForgotPassword");

if (forgotBtn) {
    forgotBtn.addEventListener("click", window.adminForgotPassword);
}

});

// ===============================
// ADMIN LOGIN
// ===============================

window.adminLogin = async function () {

const emailInput = document.getElementById("adminEmail");
const passwordInput = document.getElementById("adminPassword");
const error = document.getElementById("error");

const email = emailInput.value.trim();
const password = passwordInput.value;

if (error) error.innerText = "";

if (!email || !password) {
    if (error) error.innerText = "Please enter email and password";
    return;
}

try {
    const { data, error: loginError } =
        await supabase.auth.signInWithPassword({ email, password });

    if (loginError) throw loginError;

    if (!data.user || !data.session) {
        throw new Error("Login failed");
    }

    localStorage.removeItem("userId");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("isLoggedIn");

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

// ===============================
// ADMIN FORGOT PASSWORD
// ===============================

window.adminForgotPassword = async function () {

const emailInput = document.getElementById("adminEmail");

const email = emailInput.value.trim();

if (!email) {
    alert("Please enter your Admin email first.");
    emailInput.focus();
    return;
}

try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo:
            "https://buttugurjar26.github.io/FILMY-OTT/reset-password.html?role=admin"
    });

    if (error) throw error;

    alert("Password reset link sent. Please check your email.");

} catch (err) {
    console.error("Admin Reset Error:", err);
    alert("Reset link failed: " + err.message);
}

};
