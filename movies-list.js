import { supabase } from "./supabase.js";
import { applyLanguage } from "./language.js";

let allMovies = [];

// ===============================
// CATEGORY TOGGLE (SAFE FALLBACK)
// ===============================
window.toggleCategory = function () {
    const menu = document.getElementById("categoryMenu");
    if (menu) {
        menu.classList.toggle("show");
        menu.classList.toggle("is-open");
    }
};

// ===============================
// APPLY URL FILTERS IF PRESENT
// ===============================
function getFilteredMovies() {
    const params = new URLSearchParams(window.location.search);
    const typeFilter = (params.get("type") || "").trim();
    const categoryFilter = (params.get("category") || "").trim();

    let list = [...allMovies];

    if (typeFilter) {
        list = list.filter((movie) => {
            if (Array.isArray(movie.type)) return movie.type.includes(typeFilter);
            return movie.type === typeFilter || movie.section === typeFilter;
        });
    }

    if (categoryFilter && categoryFilter.toLowerCase() !== "all") {
        list = list.filter(
            (movie) =>
                movie.category &&
                movie.category.toLowerCase() === categoryFilter.toLowerCase()
        );
    }

    return list;
}

// ===============================
// LOAD MOVIES
// ===============================
async function loadMovies() {
    const container = document.getElementById("movieContainer");

    try {
        if (container) {
            container.innerHTML = `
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
            console.error("SUPABASE ERROR:", error);
            if (container) {
                container.innerHTML = `
                    <p style="text-align:center;padding:20px;color:#5B3500;grid-column:1/-1;">
                        Unable to load movies.
                    </p>
                `;
            }
            return;
        }

        // Hide only records marked as Coming Soon by BOTH flags. A single incorrect flag must not hide a regular movie.
        // Regular Add Movie records have a category; Coming Soon records have category null/blank.
        allMovies = (data || []).filter(movie => movie.category !== null && movie.category !== undefined && String(movie.category).trim() !== "");
        displayMovies(getFilteredMovies());
    } catch (error) {
        console.error("MOVIE LOAD ERROR:", error);
        if (container) {
            container.innerHTML = `
                <p style="text-align:center;padding:20px;color:#5B3500;grid-column:1/-1;">
                    Unable to load movies.
                </p>
            `;
        }
    }
}

// ===============================
// DISPLAY MOVIES
// ===============================
function displayMovies(movies) {
    const container = document.getElementById("movieContainer");
    const noResult = document.getElementById("noResult");

    if (!container) return;

    container.innerHTML = "";

    if (!movies || movies.length === 0) {
        if (noResult) noResult.style.display = "block";
        return;
    }

    if (noResult) noResult.style.display = "none";

    movies.forEach((movie) => {
        const card = document.createElement("div");
        card.className = "movie-card";

        card.onclick = function () {
            window.location.href = "movie-details.html?id=" + encodeURIComponent(movie.id);
        };

        const safeTitle = movie.title || "Movie";
        const safeCategory = movie.category || "Movie";
        const safePoster = movie.poster_url || "logo-192.png";
        const safeId = encodeURIComponent(movie.id);

        card.innerHTML = `
            <img src="${safePoster}" alt="${safeTitle}">
            <h3>${safeTitle}</h3>
            <p>${safeCategory}</p>
            <button type="button" data-lang="watchNow" onclick="event.stopPropagation(); window.location.href='movie-details.html?id=${safeId}'">
                ▶ Watch Now
            </button>
        `;

        container.appendChild(card);
    });

    applyLanguage();
}

// ===============================
// CATEGORY FILTER (SAFE FALLBACK)
// ===============================
window.filterMovies = function (category, targetEl) {
    const buttons = document.querySelectorAll("#categoryMenu button");
    buttons.forEach((btn) => btn.classList.remove("active"));

    const clickedBtn = targetEl || (typeof event !== "undefined" ? event?.currentTarget : null);
    if (clickedBtn) {
        clickedBtn.classList.add("active");
    }

    if (!category || category === "All") {
        displayMovies(allMovies);
        return;
    }

    const filteredMovies = allMovies.filter(
        (movie) =>
            movie.category &&
            movie.category.toLowerCase() === category.toLowerCase()
    );

    displayMovies(filteredMovies);
};

// ===============================
// HEADER PROFILE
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
