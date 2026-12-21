import { supabase } from "./supabase.js";
import { applyLanguage } from "./language.js";

// =========================================
// DOM READY & INITIALIZATION
// =========================================
document.addEventListener("DOMContentLoaded", () => {
const form = document.getElementById("movieRequestForm");
if (!form) return;

form.addEventListener("submit", handleMovieRequest);

if (typeof applyLanguage === "function") {
    applyLanguage();
}

});

// =========================================
// HANDLE MOVIE REQUEST SUBMISSION
// =========================================
async function handleMovieRequest(e) {
e.preventDefault();

const form = e.target;
const button = document.getElementById("requestButton") || form.querySelector("button");

const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";

const {
    data: { user },
    error: userError
} = await supabase.auth.getUser();

if (!isLoggedIn || userError || !user) {
    alert("❌ Please login to send a movie request.");
    window.location.href = "login.html";
    return;
}

const movieName = document.getElementById("movieName")?.value.trim();
const castName = document.getElementById("castName")?.value.trim();
const message = document.getElementById("requestMessage")?.value.trim();

if (!movieName) {
    alert("Please enter a movie or web series name.");
    return;
}

if (button) {
    button.disabled = true;
    button.style.opacity = "0.7";
    button.style.cursor = "not-allowed";
    button.innerHTML = "⌛ Sending...";
}

try {
    const { data, error } = await supabase
        .from("movie_requests")
        .insert([
            {
                user_id: user.id,
                user_email: user.email || null,
                movie_name: movieName,
                cast_name: castName || null,
                message: message || null,
                status: "Pending"
            }
        ])
        .select();

    if (error) {
        console.error("Movie Request Database Error:", error);

        alert(
            "❌ Movie Request Failed!\n\n" +
            "Error: " + (error.message || "Unknown error") +
            "\nCode: " + (error.code || "N/A") +
            "\nDetails: " + (error.details || "N/A")
        );

        return;
    }

    console.log("Movie Request Success:", data);

    alert("✅ Movie request successfully sent!");
    form.reset();

} catch (err) {
    console.error("Unexpected Request Error:", err);

    alert(
        "❌ Something went wrong!\n\n" +
        (err.message || "Please try again later.")
    );

} finally {
    if (button) {
        button.disabled = false;
        button.style.opacity = "1";
        button.style.cursor = "pointer";
        button.innerHTML = `🎬 <span data-lang="sendRequest">Send Request</span>`;

        if (typeof applyLanguage === "function") {
            applyLanguage();
        }
    }
}

}
