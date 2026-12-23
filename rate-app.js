import { supabase } from "./supabase.js";
import { applyLanguage } from "./language.js";

let selectedRating = 0;
const stars = document.querySelectorAll(".star");
const ratingText = document.getElementById("ratingText");
const status = document.getElementById("reviewStatus");
const list = document.getElementById("appReviewsList");

function makeElement(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = String(text ?? "");
    return node;
}

async function loadAppReviews() {
    if (!list) return;
    list.replaceChildren(makeElement("p", "reviews-loading", "Loading app reviews..."));

    const { data, error } = await supabase
        .from("app_reviews")
        .select("rating,title,review,created_at")
        .order("created_at", { ascending: false });

    if (error) {
        list.replaceChildren(makeElement("p", "reviews-error", "Reviews unavailable: " + error.message));
        console.error("App reviews load error:", error);
        return;
    }

    if (!data || data.length === 0) {
        list.replaceChildren(makeElement("p", "reviews-empty", "No app reviews found."));
        return;
    }

    list.replaceChildren();
    data.forEach(item => {
        const card = makeElement("article", "app-review-card");
        card.appendChild(makeElement("h3", "", item.title || "FILMY OTT Review"));
        card.appendChild(makeElement("p", "app-review-stars", "⭐".repeat(Math.max(0, Math.min(5, Number(item.rating) || 0))) + " (" + item.rating + "/5)"));
        card.appendChild(makeElement("p", "app-review-text", item.review || ""));
        if (item.created_at) card.appendChild(makeElement("small", "app-review-date", new Date(item.created_at).toLocaleString()));
        list.appendChild(card);
    });
}

stars.forEach(star => {
    star.addEventListener("click", () => {
        selectedRating = Number(star.dataset.rating);
        stars.forEach(s => {
            const active = Number(s.dataset.rating) <= selectedRating;
            s.classList.toggle("fa-solid", active);
            s.classList.toggle("fa-regular", !active);
            s.classList.toggle("active", active);
        });
        ratingText.textContent = "Your Rating : ⭐ " + selectedRating + "/5";
    });
});

document.getElementById("submitReview").addEventListener("click", submitReview);

async function submitReview() {
    const title = document.getElementById("reviewTitle").value.trim();
    const review = document.getElementById("reviewMessage").value.trim();

    if (selectedRating === 0) {
        status.textContent = "❌ Please select a rating.";
        return;
    }
    if (!review) {
        status.textContent = "❌ Please write your review.";
        return;
    }

    const button = document.getElementById("submitReview");
    button.disabled = true;
    status.textContent = "⏳ Submitting Review...";

    const { error } = await supabase.from("app_reviews").insert([{
        rating: selectedRating,
        title: title,
        review: review
    }]);

    button.disabled = false;
    if (error) {
        console.error("App review save error:", error);
        status.textContent = "❌ " + error.message;
        return;
    }

    status.textContent = "✅ Thank you! Your review has been saved.";
    document.getElementById("reviewTitle").value = "";
    document.getElementById("reviewMessage").value = "";
    selectedRating = 0;
    ratingText.textContent = "Tap a star to rate.";
    stars.forEach(star => {
        star.classList.remove("fa-solid", "active");
        star.classList.add("fa-regular");
    });
    await loadAppReviews();
}

applyLanguage();
loadAppReviews();
