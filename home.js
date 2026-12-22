import { supabase } from "./supabase.js";
import { applyLanguage } from "./language.js";

let allMovies = [];
let bannerIndex = 0;
let bannerTimer = null;

// ===============================
// LOAD MOVIES
// ===============================

async function loadMovies() {

try {

    const { data, error } = await supabase
        .from("movies")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) throw error;

    allMovies = data || [];

    console.log("HOME MOVIES:", allMovies);

    // COMING SOON
    displayMovies(
        "comingSoonMovies",
        allMovies
            .filter(movie =>
                movie.coming_soon === true &&
                movie.is_upcoming_movie === true
            )
            .sort((a, b) => (a.title || "").localeCompare(b.title || "", undefined, { sensitivity: "base" }))
            .slice(0, 9)
    );

    // FEATURED
    displayMovies(
        "featuredMovies",
        allMovies
            .filter(movie => movie.featured === true)
            .sort((a, b) => (a.title || "").localeCompare(b.title || "", undefined, { sensitivity: "base" }))
            .slice(0, 9)
    );

    // TRENDING
    displayMovies(
        "trendingMovies",
        allMovies
            .filter(movie => movie.trending === true)
            .sort((a, b) => (a.title || "").localeCompare(b.title || "", undefined, { sensitivity: "base" }))
            .slice(0, 9)
    );

    // MOST WATCHED
    const mostWatched = allMovies
        .filter(movie => (Number(String(movie.views ?? 0).replace(/,/g, "")) || 0) > 0)
        .sort((a, b) => (Number(String(b.views ?? 0).replace(/,/g, "")) || 0) - (Number(String(a.views ?? 0).replace(/,/g, "")) || 0));

    displayMovies(
        "mostWatchedMovies",
        mostWatched.slice(0, 9)
    );

    // TOP RATED
    const topRated = allMovies
        .filter(movie => movie.rating && Number(movie.rating) > 0)
        .sort(
            (a, b) => Number(b.rating) - Number(a.rating)
        );

    displayMovies(
        "topRatedMovies",
        topRated.slice(0, 9)
    );

    // LATEST MOVIES
    const latestMovies = allMovies
        .filter(movie => movie.coming_soon !== true)
        .sort((a, b) =>
            new Date(b.created_at || 0) - new Date(a.created_at || 0)
        );

    displayMovies(
        "latestMovies",
        latestMovies.slice(0, 9)
    );

} catch (error) {

    console.error("Movie Load Error:", error);

}

}

// ===============================
// LOAD HERO BANNERS
// ===============================

async function loadBanners() {

const heroSlider = document.getElementById("heroSlider");
const dotsContainer = document.getElementById("heroDots");
const bannerSection = document.querySelector(".banner");

if (!heroSlider) return;

try {

    const { data: banners, error } = await supabase
        .from("banners")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

    if (error) throw error;

    heroSlider.innerHTML = "";

    if (dotsContainer) {
        dotsContainer.innerHTML = "";
    }

    // ONLY SHOW BANNERS OF EXISTING MOVIES
    const validBanners = (banners || [])
        .map(banner => {

            const movie = allMovies.find(movie => {

                // Match by Movie ID
                if (
                    banner.movie_id &&
                    String(movie.id) === String(banner.movie_id)
                ) {
                    return true;
                }

                // Match old banners by Poster URL
                if (
                    !banner.movie_id &&
                    banner.image_url &&
                    movie.poster_url === banner.image_url
                ) {
                    return true;
                }

                return false;

            });

            if (!movie) return null;

            return {
                ...banner,
                movie
            };

        })
        .filter(Boolean)
        .slice(0, 7);

    console.log("VALID HOME BANNERS:", validBanners);

    // NO VALID BANNERS
    if (validBanners.length === 0) {

        heroSlider.innerHTML = "";

        if (dotsContainer) {
            dotsContainer.innerHTML = "";
        }

        if (bannerSection) {
            bannerSection.style.display = "none";
        }

        if (bannerTimer) {
            clearInterval(bannerTimer);
            bannerTimer = null;
        }

        return;
    }

    // SHOW BANNER SECTION
    if (bannerSection) {
        bannerSection.style.display = "";
    }

    // RENDER BANNERS
    validBanners.forEach((banner, index) => {

        const slide = document.createElement("div");

        slide.className = "hero-slide";

        // Use the movie's current poster as the primary image source.
        // Older banner rows may contain stale or invalid image_url values.
        const imageUrl =
            banner.movie.poster_url || banner.image_url || "logo-192.png";

        const poster = document.createElement("img");
        poster.src = imageUrl;
        poster.alt = banner.movie.title || "FILMY OTT Banner";
        poster.loading = "eager";
        poster.decoding = "async";
        poster.onerror = () => {
            poster.onerror = null;
            poster.src = "logo-192.png";
        };
        slide.appendChild(poster);

        const overlay = document.createElement("div");

        overlay.className = "hero-overlay";

        const playButton = document.createElement("a");

        playButton.href =
            `movie-details.html?id=${encodeURIComponent(banner.movie.id)}`;

        playButton.className = "hero-play-btn";

        playButton.innerHTML =
            '<i class="fa-solid fa-play"></i> PLAY';

        overlay.appendChild(playButton);

        slide.appendChild(overlay);

        heroSlider.appendChild(slide);

        // DOTS
        if (dotsContainer && validBanners.length > 1) {

            const dot = document.createElement("span");

            dot.className =
                `hero-dot ${index === 0 ? "active" : ""}`;

            dotsContainer.appendChild(dot);

        }

    });

    bannerIndex = 0;

    // Reset to the first real slide; only rendered slides are used by autoplay.
    heroSlider.style.transition = "transform 0.6s ease";
    heroSlider.style.transform = "translate3d(0, 0, 0)";

} catch (error) {

    console.error("Banner Load Error:", error);

    heroSlider.innerHTML = "";

    if (dotsContainer) {
        dotsContainer.innerHTML = "";
    }

    if (bannerSection) {
        bannerSection.style.display = "none";
    }

}

}

// ===============================
// DISPLAY MOVIES - HORIZONTAL SLIDER
// ===============================

function displayMovies(section, movies) {

const container = document.getElementById(section);

if (!container) return;

container.innerHTML = "";

container.className = "home-scroll";

if (!movies || movies.length === 0) {

    container.innerHTML = `
        <p class="empty-text" data-lang="noMovies">No Movies Found</p>
    `;

    return;
}

movies.slice(0, 9).forEach(movie => {

    const card = document.createElement("div");

    card.className = "movie-card";

    card.onclick = () => {

        window.location.href =
            "movie-details.html?id=" +
            encodeURIComponent(movie.id);

    };

    card.innerHTML = `

        <img
            src="${movie.poster_url || "logo-192.png"}"
            alt="${movie.title || "Movie"}"
            loading="lazy"
        >

        <h3>${movie.title || "Movie"}</h3>

        <p>${movie.category || "Movie"}</p>

        <button type="button" data-lang="watchNow">
            ▶ Watch Now
        </button>

    `;

    container.appendChild(card);

});

}

// ===============================
// AUTO HERO SLIDER
// ===============================

function autoSlider() {

const heroSlider = document.getElementById("heroSlider");
const sliderViewport = heroSlider?.parentElement;

if (!heroSlider || !sliderViewport) return;

if (bannerTimer) {
    clearInterval(bannerTimer);
    bannerTimer = null;
}

const slides = heroSlider.querySelectorAll(".hero-slide");
if (slides.length <= 1) return;

function showSlide(index) {
    bannerIndex = (index + slides.length) % slides.length;
    const slideWidth = sliderViewport.clientWidth;
    heroSlider.style.transition = "transform 0.35s ease";
    heroSlider.style.transform =
        `translate3d(-${bannerIndex * slideWidth}px, 0, 0)`;

    heroSlider.querySelectorAll(".hero-dot, .hero-dots span").forEach((dot, idx) => {
        dot.classList.toggle("active", idx === bannerIndex);
    });
}

function startAutoPlay() {
    if (bannerTimer) clearInterval(bannerTimer);
    bannerTimer = setInterval(() => showSlide(bannerIndex + 1), 4000);
}

// Swipe support for touch screens.
let touchStartX = 0;
let touchStartY = 0;
let touchTracking = false;

sliderViewport.addEventListener("touchstart", event => {
    if (!event.touches || event.touches.length !== 1) return;
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
    touchTracking = true;
}, { passive: true });

sliderViewport.addEventListener("touchend", event => {
    if (!touchTracking || !event.changedTouches || !event.changedTouches.length) return;
    touchTracking = false;

    const deltaX = event.changedTouches[0].clientX - touchStartX;
    const deltaY = event.changedTouches[0].clientY - touchStartY;

    // Ignore vertical page scrolling and short taps.
    if (Math.abs(deltaX) < 35 || Math.abs(deltaX) < Math.abs(deltaY)) return;

    showSlide(deltaX < 0 ? bannerIndex + 1 : bannerIndex - 1);
    startAutoPlay();
}, { passive: true });

sliderViewport.addEventListener("touchcancel", () => {
    touchTracking = false;
}, { passive: true });

showSlide(0);
startAutoPlay();

}

// ===============================
// PROFILE CLICK
// ===============================

window.openProfile = function () {

window.location.href = "profile.html";

};

// ===============================
// START APP
// ===============================

document.addEventListener("DOMContentLoaded", async () => {

requestAnimationFrame(async () => {

    // PROFILE AVATAR
    const headerProfile =
        document.getElementById("headerProfile");

    if (headerProfile) {

        const isLoggedIn =
            localStorage.getItem("isLoggedIn");

        const userAvatar =
            localStorage.getItem("userAvatar");

        headerProfile.src =
            (isLoggedIn === "true" && userAvatar)
                ? userAvatar
                : "default-profile.png";

    }

    const profileBtn =
        document.querySelector(".profile");

    if (profileBtn) {

        profileBtn.onclick = window.openProfile;

    }

    // LOAD DATA
    await loadMovies();

    await loadBanners();

    // HERO SLIDER
    autoSlider();

    // LANGUAGE
    try {

        applyLanguage();

    } catch (error) {

        console.error(
            "Language translation error:",
            error
        );

    }

});

});
