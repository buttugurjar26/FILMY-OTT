import { supabase } from "./supabase.js";
import { applyLanguage } from "./language.js";

// =========================================
// GLOBAL VARIABLES & LOGIN STATE
// =========================================

let allRelatedMovies = [];
let isViewMoreExpanded = false;

const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
const userId = localStorage.getItem("userId") || "guest_user";

const getLikeKey = (id) => `filmy_ott_like_${userId}__${id}`;
const getRatingKey = (id) => `filmy_ott_user_rating_${userId}_${id}`;
const getProgressKey = (id) => `filmy_ott_progress_${userId}_${id}`;

function getMyListArray() {
    return JSON.parse(localStorage.getItem("myList")) || [];
}

// =========================================
// GET MOVIE ID FROM URL
// =========================================

const params = new URLSearchParams(window.location.search);
const movieId = params.get("id");

// =========================================
// AUTH & PROFILE
// =========================================

window.openProfile = function () {
    if (!isLoggedIn) {
        window.location.href = "login.html";
    } else {
        window.location.href = "profile.html";
    }
};

function checkAuth(actionName = "use this feature") {
    if (!isLoggedIn) {
        alert(`Please login to ${actionName}.`);
        window.location.href = "login.html";
        return false;
    }

    return true;
}

// =========================================
// VIDEO PLAYER HELPERS
// WISTIA + GOOGLE DRIVE
// =========================================

// Google Drive Player URL

function getMoviePlayerUrl(rawUrl) {

    const cleanUrl = String(rawUrl || "").trim();

    if (!cleanUrl) return "";

    const fileMatch = cleanUrl.match(
        /drive\.google\.com\/file\/d\/([^/?#]+)/i
    );

    if (fileMatch && fileMatch[1]) {
        return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
    }

    const queryMatch = cleanUrl.match(/[?&]id=([^&#]+)/i);

    if (
        queryMatch &&
        queryMatch[1] &&
        /drive\.google\.com/i.test(cleanUrl)
    ) {
        return `https://drive.google.com/file/d/${queryMatch[1]}/preview`;
    }

    if (/drive\.google\.com/i.test(cleanUrl)) {
        return cleanUrl.replace(
            /\/view(\?.*)?$/i,
            "/preview"
        );
    }

    return "";
}

// =========================================
// GET WISTIA MEDIA ID
// =========================================

function getWistiaMediaId(rawUrl) {

    const cleanUrl = String(rawUrl || "").trim();

    if (!cleanUrl) return "";

    // Direct Wistia Media ID
    if (/^[a-zA-Z0-9]{8,20}$/.test(cleanUrl)) {
        return cleanUrl;
    }

    try {

        const url = new URL(cleanUrl);

        const hostname = url.hostname.toLowerCase();

        if (
            hostname.includes("wistia.com") ||
            hostname.includes("wistia.net")
        ) {

            // Example:
            // https://fast.wistia.com/embed/medias/VIDEO_ID

            const mediaMatch = url.pathname.match(
                /\/medias\/([a-zA-Z0-9]+)/i
            );

            if (mediaMatch && mediaMatch[1]) {
                return mediaMatch[1];
            }

            // Example:
            // https://fast.wistia.com/embed/VIDEO_ID.js

            const embedMatch = url.pathname.match(
                /\/embed\/([a-zA-Z0-9]+)\.js/i
            );

            if (embedMatch && embedMatch[1]) {
                return embedMatch[1];
            }

            // Example:
            // https://account.wistia.com/medias/VIDEO_ID

            const pathMatch = url.pathname.match(
                /\/medias\/([a-zA-Z0-9]+)/i
            );

            if (pathMatch && pathMatch[1]) {
                return pathMatch[1];
            }

            // Example:
            // https://account.wistia.com/VIDEO_ID

            const finalMatch = url.pathname.match(
                /^\/([a-zA-Z0-9]{8,20})\/?$/
            );

            if (finalMatch && finalMatch[1]) {
                return finalMatch[1];
            }

        }

    } catch (error) {

        console.error("Invalid Wistia URL:", error);

    }

    return "";
}

// =========================================
// LOAD WISTIA PLAYER
// =========================================

let wistiaPlayerScriptLoaded = false;

function loadWistiaPlayer(mediaId) {

    return new Promise((resolve, reject) => {

        if (!mediaId) {
            reject(new Error("Wistia Media ID is missing."));
            return;
        }

        const media = document.querySelector(".movie-media");

        if (!media) {
            reject(new Error("Movie media container not found."));
            return;
        }

        const poster = document.getElementById("moviePoster");
        const video = document.getElementById("trailerVideo");
        const iframe = document.getElementById("cloudPlayerFrame");

        // Hide other players

        if (video) {
            video.pause();
            video.style.display = "none";
        }

        if (iframe) {
            iframe.src = "";
            iframe.style.display = "none";
        }

        if (poster) {
            poster.style.display = "none";
        }

        // Create Wistia container

        let wistiaContainer = document.getElementById(
            "wistiaPlayerContainer"
        );

        if (!wistiaContainer) {

            wistiaContainer = document.createElement("div");

            wistiaContainer.id = "wistiaPlayerContainer";

            wistiaContainer.style.width = "100%";
            wistiaContainer.style.height = "auto";
            wistiaContainer.style.display = "block";
            wistiaContainer.style.position = "relative";

            media.appendChild(wistiaContainer);

        }

        wistiaContainer.style.display = "block";

        // Clear previous Wistia player

        wistiaContainer.innerHTML = "";

        // Load main Wistia player script

        function loadMainScript() {

            if (window.wistiaPlayerReady) {
                return Promise.resolve();
            }

            return new Promise((scriptResolve, scriptReject) => {

                const existingScript = document.querySelector(
                    'script[src="https://fast.wistia.com/player.js"]'
                );

                if (existingScript) {

                    window.wistiaPlayerReady = true;
                    scriptResolve();
                    return;

                }

                const script = document.createElement("script");

                script.src = "https://fast.wistia.com/player.js";
                script.async = true;

                script.onload = () => {

                    window.wistiaPlayerReady = true;
                    scriptResolve();

                };

                script.onerror = () => {
                    scriptReject(
                        new Error("Wistia player script failed to load.")
                    );
                };

                document.head.appendChild(script);

            });

        }

        loadMainScript()

            .then(() => {

                // Load media-specific Wistia script

                const mediaScript = document.createElement("script");

                mediaScript.src =
                    `https://fast.wistia.com/embed/${mediaId}.js`;

                mediaScript.async = true;
                mediaScript.type = "module";

                mediaScript.onload = () => {

                    const player = document.createElement("wistia-player");

                    player.setAttribute("media-id", mediaId);
                    player.setAttribute("seo", "false");
                    player.setAttribute(
                        "aspect",
                        "2.388059701492537"
                    );

                    player.style.display = "block";
                    player.style.width = "100%";

                    wistiaContainer.appendChild(player);

                    resolve();

                };

                mediaScript.onerror = () => {

                    reject(
                        new Error("Wistia video failed to load.")
                    );

                };

                document.head.appendChild(mediaScript);

            })

            .catch(error => {
                reject(error);
            });

    });

}

// =========================================
// PLAY MOVIE
// WISTIA + GOOGLE DRIVE
// =========================================

async function playMovie(rawUrl) {

    const cleanUrl = String(rawUrl || "").trim();

    if (!cleanUrl) {

        alert("Valid movie player link is not available.");

        return;
    }

    const wistiaMediaId = getWistiaMediaId(cleanUrl);

    // WISTIA PLAYER

    if (wistiaMediaId) {

        try {

            await loadWistiaPlayer(wistiaMediaId);

            triggerViewCount();

        } catch (error) {

            console.error("Wistia Player Error:", error);

            alert("Wistia video load nahi ho paya. Link check karein.");

        }

        return;
    }

    // GOOGLE DRIVE PLAYER

    const playerUrl = getMoviePlayerUrl(cleanUrl);

    if (playerUrl) {

        const poster = document.getElementById("moviePoster");
        const video = document.getElementById("trailerVideo");
        const iframe = document.getElementById("cloudPlayerFrame");

        const wistiaContainer = document.getElementById(
            "wistiaPlayerContainer"
        );

        if (video) {

            video.pause();
            video.style.display = "none";

        }

        if (poster) {
            poster.style.display = "none";
        }

        if (wistiaContainer) {

            wistiaContainer.innerHTML = "";
            wistiaContainer.style.display = "none";

        }

        if (iframe) {

            iframe.src = playerUrl;
            iframe.style.display = "block";

            iframe.setAttribute("allowfullscreen", "");

            iframe.setAttribute(
                "allow",
                "autoplay; fullscreen; picture-in-picture"
            );

        }

        triggerViewCount();

        return;
    }

    alert("Wistia ya Google Drive ka valid video link nahi mila.");

}

// =========================================
// DOM READY
// =========================================

document.addEventListener("DOMContentLoaded", async function () {

    if (!movieId) {

        console.error("Movie ID not found in URL.");

        return;
    }

    await loadMovie();

    setupTrailerButton();
    setupWatchButton();
    setupLikeButton();
    setupListButton();
    setupCastButton();
    setupShareButton();
    setupRating();
    setupComments();
    setupDetailsTabs();
    setupViewMoreButton();

    listenToRealtimeViews();

    if (typeof applyLanguage === "function") {
        applyLanguage();
    }

});

// =========================================
// LOAD MOVIE DATA
// =========================================

async function loadMovie() {

    try {

        let query = supabase.from("movies").select("*");

        if (!isNaN(movieId)) {
            query = query.eq("id", Number(movieId));
        } else {
            query = query.eq("id", movieId);
        }

        const { data: movie, error } = await query.single();

        if (error || !movie) {

            console.error("Supabase Load Error:", error);

            const title = document.getElementById("movieName");

            if (title) {
                title.textContent = "Movie not found";
            }

            return;
        }

        window.currentMovie = movie;

        const poster = document.getElementById("moviePoster");

        if (poster && movie.poster_url) {
            poster.src = movie.poster_url;
        }

        const title = document.getElementById("movieName");

        if (title) {
            title.textContent = movie.title || "Movie Name";
        }

        const category = document.getElementById("movieCategory");

        if (category) {
            category.textContent = movie.category || "Category";
        }

        const year = document.getElementById("movieYear");

        if (year) {
            year.textContent = movie.movieyear || "2026";
        }

        const duration = document.getElementById("movieDuration");

        if (duration) {
            duration.textContent = movie.duration || "0h 0m";
        }

        const quality = document.getElementById("movieQuality");

        if (quality) {
            quality.textContent = movie.quality || "HD";
        }

        const language = document.getElementById("movieLanguage");

        if (language) {
            language.textContent = movie.language || "Hindi";
        }

        const rating = document.getElementById("movieRating");

        if (rating) {
            rating.textContent = "⭐ " + Number(movie.rating || 0).toFixed(1);
        }

        const description = document.getElementById("movieDescription");

        if (description) {
            description.textContent =
                movie.description || "No description available.";
        }

        const likeCount = document.getElementById("likeCount");

        if (likeCount) {
            likeCount.textContent = movie.likes || 0;
        }

        const viewCount = document.getElementById("viewCount");

        if (viewCount) {
            viewCount.textContent = (movie.views || 0).toLocaleString();
        }

        await fetchAndRenderCast(movie);

        loadRelatedMovies(movie.category);

        updateLikeButtonUI();
        updateListButtonUI();
        loadUserRating();

    } catch (error) {

        console.error("Fatal Load Movie Error:", error);

    }
}

// =========================================
// FETCH AND RENDER CAST
// =========================================

async function fetchAndRenderCast(movie) {

    const castList = document.getElementById("castList");

    if (!castList) return;

    try {

        const queryId = String(movieId);

        const { data: castFromDb, error } = await supabase
            .from("movie_cast")
            .select("*")
            .eq("movie_id", queryId);

        let finalCastList = [];

        if (!error && castFromDb && castFromDb.length > 0) {

            finalCastList = castFromDb;

        } else {

            let castData =
                movie.cast ||
                movie.cast_members ||
                movie.actors ||
                null;

            if (typeof castData === "string") {

                try {
                    castData = JSON
