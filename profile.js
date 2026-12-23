import { supabase } from "./supabase.js";
import { applyLanguage } from "./language.js";

// ===============================
// FILMY OTT PROFILE
// ===============================

console.log("FILMY OTT Profile Loaded");

const userName = document.getElementById("userName");
const userEmail = document.getElementById("userEmail");
const profilePhoto = document.getElementById("profilePhoto");

// Verify the real Supabase session instead of trusting localStorage alone.
async function loadProfile() {
    try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;

        const user = data?.session?.user;
        if (!user) {
            clearUserData();
            window.location.replace("login.html");
            return;
        }

        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("userId", user.id);
        localStorage.setItem("userName", user.user_metadata?.full_name || localStorage.getItem("userName") || "User");
        localStorage.setItem("userEmail", user.email || "");

        if (userName) userName.innerText = localStorage.getItem("userName");
        if (userEmail) userEmail.innerText = localStorage.getItem("userEmail");
        if (profilePhoto) profilePhoto.src = localStorage.getItem("userAvatar") || "avatar-1.png";
    } catch (error) {
        console.error("Profile Session Error:", error);
        alert("Session check failed. Please login again.");
        window.location.replace("login.html");
    }
}

function clearUserData() {
    [
        "isLoggedIn",
        "userId",
        "userName",
        "userEmail",
        "userAvatar"
    ].forEach(key => localStorage.removeItem(key));
}

loadProfile();

window.editProfile = function () {
    window.location.href = "edit-profile.html";
};

window.logoutUser = async function () {
    try {
        const { error } = await supabase.auth.signOut({ scope: "local" });
        if (error) throw error;

        clearUserData();
        alert("Logout Successful");
        window.location.replace("login.html");
    } catch (error) {
        console.error("Logout Error:", error);
        alert("Logout failed: " + error.message);
    }
};

applyLanguage();
