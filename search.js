import { supabase } from "./supabase.js";
import { applyLanguage } from "./language.js";

const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");
const noResult = document.getElementById("noResult");
const categoryMenu = document.getElementById("categoryMenu");

let allMovies = [];
let selectedCategory = "All";

// ===============================
// LOAD MOVIES
// ===============================
async function loadMovies() {
    try {
        if (searchResults) {
            searchResults.innerHTML = `
                <p style="text-align:center;padding:20px;color:#5B3500;grid-column:1/-1;">
                    Loading Movies...
                </p>
            `;
        }

        const { data, error } = await supabase
            .from("movies")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            throw error;
        }

        // Hide only records marked as Coming Soon by BOTH flags. A single incorrect flag must not hide a regular movie.
        // Regular Add Movie records have a category; Coming Soon records have category null/blank.
        allMovies = (data || []).filter(movie => movie.category !== null && movie.category !== undefined && String(movie.category).trim() !== "");
        filterMovies();
    } catch (error) {
        console.log("Search Load Error:", error);
        if (searchResults) {
            searchResults.innerHTML = `
                <p style="text-align:center;padding:20px;color:#5B3500;grid-column:1/-1;">
                    Unable to load movies.
                </p>
            `;
        }
    }
}

// ===============================
// FILTER MOVIES (SEARCH + CATEGORY)
// ===============================
function filterMovies() {
    const text = (searchInput ? searchInput.value : "").trim().toLowerCase();
    const activeCat = (selectedCategory || "All").trim().toLowerCase();

    const filtered = allMovies.filter((movie) => {
        const title = (movie.title || "").toLowerCase();
        const category = (movie.category || "").trim().toLowerCase();
        const typeField = Array.isArray(movie.type)
            ? movie.type.join(" ").toLowerCase()
            : (movie.type || "").toLowerCase();

        const matchName = !text || title.includes(text) || category.includes(text);
        const matchCategory =
            activeCat === "all" ||
            category === activeCat ||
            typeField.includes(activeCat);

        return matchName && matchCategory;
    });

    showMovies(filtered);
}

// ===============================
// SHOW MOVIES
// ===============================
function showMovies(movies) {
    if (!searchResults) return;

    searchResults.innerHTML = "";

    if (!movies || movies.length === 0) {
        if (noResult) noResult.style.display = "block";
        return;
    }

    if (noResult) noResult.style.display = "none";

    movies.forEach((movie) => {
        const card = document.createElement("div");
        card.className = "movie-card";

        const safeId = encodeURIComponent(movie.id);
        const safeTitle = movie.title || "Movie";
        const safeCategory = movie.category || "Movie";
        const safePoster = movie.poster_url || "logo-192.png";

        card.onclick = function () {
            window.location.href = "movie-details.html?id=" + safeId;
        };

        card.innerHTML = `
            <img src="${safePoster}" alt="${safeTitle}">
            <h3>${safeTitle}</h3>
            <p>${safeCategory}</p>
            <button type="button" data-lang="watchNow" onclick="event.stopPropagation(); window.location.href='movie-details.html?id=${safeId}'">
                ▶ Watch Now
            </button>
        `;

        searchResults.appendChild(card);
    });

    applyLanguage();
}

// ===============================
// SEARCH INPUT EVENT
// ===============================
if (searchInput) {
    searchInput.addEventListener("input", filterMovies);
}

// ===============================
// CATEGORY FILTER EVENT
// ===============================
if (categoryMenu) {
    categoryMenu.querySelectorAll("button").forEach((button) => {
        button.addEventListener("click", () => {
            categoryMenu.querySelectorAll("button").forEach((btn) => {
                btn.classList.remove("active");
            });

            button.classList.add("active");
            selectedCategory = button.dataset.category || "All";

            categoryMenu.classList.remove("show", "is-open");
            categoryMenu.style.setProperty("display", "none", "important");

            filterMovies();
        });
    });
}

// ===============================
// HEADER PROFILE AVATAR
// ===============================
const headerProfile = document.getElementById("headerProfile");
if (headerProfile) {
    const isLoggedIn = localStorage.getItem("isLoggedIn");
    const userAvatar = localStorage.getItem("userAvatar");

    if (isLoggedIn === "true" && userAvatar) {
        headerProfile.src = userAvatar;
    } else {
        headerProfile.src = "avatar-1.png";
    }
}

// ===============================
// START APP
// ===============================
loadMovies().then(() => {
    applyLanguage();
});
