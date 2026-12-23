import { supabase } from "./supabase.js";
import { applyLanguage, t } from "./language.js";

const ADMIN_EMAIL = "lrgujjars26@gmail.com";
const loginForm = document.getElementById("loginForm");
const email = document.getElementById("email");
const password = document.getElementById("password");
const rememberMe = document.getElementById("rememberMe");
const togglePassword = document.getElementById("togglePassword");
const loginBtn = document.querySelector(".login-btn");

async function isAdminAccount(user) {
    const { data, error } = await supabase.from("admin_users")
        .select("user_id").eq("user_id", user.id).maybeSingle();
    if (error) throw error;
    return !!data || (user.email || "").toLowerCase() === ADMIN_EMAIL;
}

function clearUserLoginData() {
    ["isLoggedIn", "userId", "userName", "userEmail", "userAvatar"]
        .forEach(key => localStorage.removeItem(key));
}

async function restoreLoginSession() {
    try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        const user = data?.session?.user;
        if (!user) return;

        if (await isAdminAccount(user)) {
            await supabase.auth.signOut({ scope: "local" });
            clearUserLoginData();
            localStorage.removeItem("adminLoggedIn");
            localStorage.removeItem("isAdmin");
            return;
        }

        localStorage.removeItem("adminLoggedIn");
        localStorage.removeItem("isAdmin");
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("userId", user.id);
        localStorage.setItem("userName", user.user_metadata?.full_name || "User");
        localStorage.setItem("userEmail", user.email || "");

        const redirect = localStorage.getItem("redirectAfterLogin");
        if (redirect) {
            localStorage.removeItem("redirectAfterLogin");
            window.location.replace(redirect);
        } else window.location.replace("home.html");
    } catch (error) {
        console.error("Session Restore Error:", error);
        await supabase.auth.signOut({ scope: "local" });
        clearUserLoginData();
    }
}
restoreLoginSession();

if (togglePassword) {
    togglePassword.addEventListener("click", () => {
        if (password.type === "password") {
            password.type = "text";
            togglePassword.innerHTML = '<i class="fa-solid fa-eye-slash"></i>';
        } else {
            password.type = "password";
            togglePassword.innerHTML = '<i class="fa-solid fa-eye"></i>';
        }
    });
}

const savedEmail = localStorage.getItem("rememberEmail");
if (savedEmail) {
    email.value = savedEmail;
    rememberMe.checked = true;
}

if (loginForm) {
    loginForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        loginBtn.disabled = true;
        loginBtn.innerText = t("loggingIn");
        const userEmail = email.value.trim();
        const userPassword = password.value;

        if (!userEmail || !userPassword) {
            alert(t("enterEmailPassword"));
            loginBtn.disabled = false;
            loginBtn.innerText = t("login");
            return;
        }

        if (rememberMe.checked) localStorage.setItem("rememberEmail", userEmail);
        else localStorage.removeItem("rememberEmail");

        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email: userEmail, password: userPassword
            });
            if (error) throw error;

            if (await isAdminAccount(data.user)) {
                await supabase.auth.signOut({ scope: "local" });
                clearUserLoginData();
                throw new Error("This is an Admin account. Please login from FILOTT ADMIN.");
            }

            localStorage.removeItem("adminLoggedIn");
            localStorage.removeItem("isAdmin");
            localStorage.setItem("isLoggedIn", "true");
            localStorage.setItem("userId", data.user.id);
            localStorage.setItem("userName", data.user.user_metadata?.full_name || "User");
            localStorage.setItem("userEmail", data.user.email || "");
            alert("✅ " + t("loginSuccess"));

            const redirect = localStorage.getItem("redirectAfterLogin");
            if (redirect) {
                localStorage.removeItem("redirectAfterLogin");
                window.location.href = redirect;
            } else window.location.href = "home.html";
        } catch (err) {
            console.error("Login Error:", err);
            alert("❌ " + (err.message.includes("Admin account") ? err.message : t("invalidLogin")));
            loginBtn.disabled = false;
            loginBtn.innerText = t("login");
        }
    });
}

applyLanguage();
function updateLoginButton() {
    if (loginBtn) loginBtn.innerText = t("login");
}
updateLoginButton();
window.addEventListener("pageshow", () => {
    if (!loginBtn) return;
    loginBtn.disabled = false;
    loginBtn.innerText = t("login");
});
document.addEventListener("DOMContentLoaded", updateLoginButton);
