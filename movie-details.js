import { supabase } from "./supabase.js";
import { applyLanguage } from "./language.js";

// =========================================
// GLOBAL VARIABLES & LOGIN STATE
// =========================================

let allRelatedMovies = [];

// =========================================
// SAVE WATCH HISTORY
// =========================================

function saveWatchHistory(id) {

    let history = [];

    try {
        history = JSON.parse(
            localStorage.getItem("watchHistory")
        ) || [];
    } catch (error) {
        history = [];
    }

    history = history.filter(
        movieId => String(movieId) !== String(id)
    );

    history.unshift(id);

    localStorage.setItem(
        "watchHistory",
        JSON.stringify(history)
    );
}

const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
const userId = localStorage.getItem("userId") || "guest_user";

const getLikeKey = (id) => `filmy_ott_like_${userId}__${id}`;
const getRatingKey = (id) => `filmy_ott_user_rating_${userId}_${id}`;
const getProgressKey = (id) => `filmy_ott_progress_${userId}_${id}`;
const getViewKey = (id) => `filmy_ott_view_${userId}_${id}`;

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

            if (title) title.textContent = "Movie not found";

            return;
        }

        window.currentMovie = movie;

        // Show Coming Soon instead of Watch Movie for upcoming titles
        const watchBtn = document.getElementById("watchBtn");
        if (watchBtn && movie.coming_soon === true && movie.is_upcoming_movie === true) {
            watchBtn.disabled = true;
            watchBtn.classList.add("coming-soon-watch-button");
            watchBtn.innerHTML = '<i class="fa-solid fa-clock"></i><span>Coming Soon</span>';
            watchBtn.setAttribute("aria-label", "Coming Soon");
        }

        const poster = document.getElementById("moviePoster");

        if (poster) {
            poster.classList.remove("poster-loaded");
            poster.onload = () => poster.classList.add("poster-loaded");
            poster.onerror = () => poster.classList.remove("poster-loaded");

            if (movie.poster_url) {
                poster.src = movie.poster_url;
                if (poster.complete && poster.naturalWidth > 0) {
                    poster.classList.add("poster-loaded");
                }
            } else {
                poster.removeAttribute("src");
            }
        }

        const title = document.getElementById("movieName");

        if (title) title.textContent = movie.title || "Movie Name";

        const category = document.getElementById("movieCategory");

        if (category) category.textContent = movie.category || "Category";

        const year = document.getElementById("movieYear");

        if (year) year.textContent = movie.movieyear || "2026";

        const quality = document.getElementById("movieQuality");

        if (quality) quality.textContent = movie.quality || "HD";

        const language = document.getElementById("movieLanguage");

        if (language) language.textContent = movie.language || "Hindi";

        const rating = document.getElementById("movieRating");

        if (rating) {
            rating.innerHTML = '<i class="fa-solid fa-star movie-rating-icon"></i> ' + Number(movie.rating || 0).toFixed(1);
        }

        const description = document.getElementById("movieDescription");

        if (description) {
            description.textContent =
                movie.description || "No description available.";
        }

        const likeCount = document.getElementById("likeCount");

        if (likeCount) likeCount.textContent = movie.likes || 0;

        const viewCount = document.getElementById("viewCount");

        if (viewCount) {
            viewCount.textContent = (movie.views || 0).toLocaleString();
        }

        await fetchAndRenderCast(movie);

        loadRelatedMovies(movie.category);

        updateLikeButtonUI();
        updateListButtonUI();
        await loadUserRating();
        await loadPublicMovieRatings();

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
                    castData = JSON.parse(castData);
                } catch (e) {
                    castData = [];
                }

            }

            if (Array.isArray(castData)) {
                finalCastList = castData;
            }

        }

        if (!finalCastList || finalCastList.length === 0) {

            castList.innerHTML = `
                <p class="cast-empty-text" data-lang="castNotAvailable">
                    Cast information not available.
                </p>
            `;

            if (typeof applyLanguage === "function") applyLanguage();

            return;
        }

        castList.innerHTML = finalCastList.map((person, index) => {

            const name =
                person?.name ||
                person?.actor_name ||
                person?.cast_name ||
                ("Cast " + (index + 1));

            const image =
                person?.image_url ||
                person?.image ||
                person?.poster_url ||
                "logo-192.png";

            return `
                <div class="cast-card">
                    <img src="${image}" alt="${name}"
                    onerror="this.src='logo-192.png'">

                    <h3>${name}</h3>
                </div>
            `;

        }).join("");

    } catch (err) {

        console.error("Cast Render Exception:", err);

        castList.innerHTML = `
            <p class="cast-empty-text" data-lang="castNotAvailable">
                Cast information not available.
            </p>
        `;

        if (typeof applyLanguage === "function") applyLanguage();

    }
}

// =========================================
// VIDEO PLAYER - WISTIA + GOOGLE DRIVE + VIOO
// =========================================

// Extract Wistia Media ID

function getWistiaMediaId(rawUrl) {

    if (!rawUrl) return null;

    const value = String(rawUrl).trim();

    if (/^[a-zA-Z0-9]{8,20}$/.test(value)) {
        return value;
    }

    const patterns = [

        /fast\.wistia\.com\/embed\/medias\/([a-zA-Z0-9]+)/,

        /fast\.wistia\.net\/embed\/iframe\/([a-zA-Z0-9]+)/,

        /wistia\.com\/medias\/([a-zA-Z0-9]+)/,

        /wistia\.com\/embed\/([a-zA-Z0-9]+)/

    ];

    for (const pattern of patterns) {

        const match = value.match(pattern);

        if (match) return match[1];

    }

    return null;
}


// Google Drive Link Converter

function getGoogleDriveEmbedUrl(rawUrl) {

    if (!rawUrl) return null;

    const value = String(rawUrl).trim();

    let fileId = null;

    const fileMatch = value.match(
        /\/file\/d\/([a-zA-Z0-9_-]+)/
    );

    const idMatch = value.match(
        /[?&]id=([a-zA-Z0-9_-]+)/
    );

    if (fileMatch) {

        fileId = fileMatch[1];

    } else if (idMatch) {

        fileId = idMatch[1];

    }

    if (!fileId && /^[a-zA-Z0-9_-]{20,}$/.test(value)) {
        fileId = value;
    }

    if (!fileId) return null;

    return `https://drive.google.com/file/d/${fileId}/preview`;
}


// Vioo Link Converter

function getViooEmbedUrl(rawUrl) {

    if (!rawUrl) return null;

    const value = String(rawUrl).trim();

    const match = value.match(
        /vioo\.cc\/(?:embed|v)\/([a-zA-Z0-9_-]+)/i
    );

    if (!match) return null;

    return `https://vioo.cc/embed/${match[1]}`;

}


// Hide Other Players

function hideOtherPlayers() {

    const poster = document.getElementById("moviePoster");
    const trailer = document.getElementById("trailerVideo");
    const driveFrame = document.getElementById("cloudPlayerFrame");

    if (poster) {
        poster.style.display = "none";
    }

    if (trailer) {
        trailer.pause();
        trailer.style.display = "none";
    }

    if (driveFrame) {
        driveFrame.style.display = "none";
        driveFrame.src = "about:blank";
    }

    const wistiaContainer =
        document.getElementById("wistiaPlayerContainer");

    if (wistiaContainer) {
        wistiaContainer.remove();
    }

}


// Load Wistia Player

function loadWistiaPlayer(mediaId) {

    const mediaArea = document.querySelector(".movie-media");

    if (!mediaArea) {

        alert("Movie player area not found.");

        return;
    }

    hideOtherPlayers();

    const container = document.createElement("div");

    container.id = "wistiaPlayerContainer";

    container.style.width = "100%";
    container.style.position = "relative";
    container.style.aspectRatio = "16 / 9";
    container.style.background = "#000";
    container.style.display = "block";
    container.style.overflow = "hidden";

    mediaArea.appendChild(container);

    const player = document.createElement("wistia-player");

    player.setAttribute("media-id", mediaId);
    player.setAttribute("seo", "false");

    player.style.display = "block";
    player.style.width = "100%";
    player.style.height = "100%";

    // Count only after Wistia confirms that playback has started.
    player.addEventListener("play", () => {
        if (window.currentMovie &&
            window.currentMovie.is_upcoming_movie !== true) {
            triggerViewCount();
        }
    }, { once: true });

    container.appendChild(player);

    if (!document.getElementById("wistia-player-script")) {

        const script1 = document.createElement("script");

        script1.id = "wistia-player-script";
        script1.src = "https://fast.wistia.com/player.js";
        script1.async = true;

        document.head.appendChild(script1);

    }

    const embedScriptId = "wistia-embed-" + mediaId;

    if (!document.getElementById(embedScriptId)) {

        const script2 = document.createElement("script");

        script2.id = embedScriptId;
        script2.src =
            `https://fast.wistia.com/embed/${mediaId}.js`;

        script2.async = true;
        script2.type = "module";

        document.head.appendChild(script2);

    }

}


// Play Movie

function playMovie(rawUrl) {

    if (!rawUrl) {

        alert("Movie link is not available.");

        return;
    }

    saveWatchHistory(movieId);

    const wistiaId = getWistiaMediaId(rawUrl);

    // WISTIA PLAYER

    if (wistiaId) {

        loadWistiaPlayer(wistiaId);

        return;
    }

    // GOOGLE DRIVE PLAYER

    const driveUrl = getGoogleDriveEmbedUrl(rawUrl);

    if (driveUrl) {

        const mediaArea = document.querySelector(".movie-media");

        const driveFrame =
            document.getElementById("cloudPlayerFrame");

        if (!mediaArea || !driveFrame) {

            alert("Movie player area not found.");

            return;
        }

        hideOtherPlayers();

        driveFrame.src = driveUrl;

        driveFrame.style.display = "block";
        driveFrame.style.width = "100%";
        driveFrame.style.height = "auto";
        driveFrame.style.aspectRatio = "16 / 9";
        driveFrame.style.border = "none";

        return;
    }

    // VIOO PLAYER

    const viooUrl = getViooEmbedUrl(rawUrl);

    if (viooUrl) {

        const mediaArea = document.querySelector(".movie-media");

        const viooFrame =
            document.getElementById("cloudPlayerFrame");

        if (!mediaArea || !viooFrame) {

            alert("Movie player area not found.");

            return;
        }

        hideOtherPlayers();

        viooFrame.src = viooUrl;

        viooFrame.style.display = "block";
        viooFrame.style.width = "100%";
        viooFrame.style.height = "auto";
        viooFrame.style.aspectRatio = "16 / 9";
        viooFrame.style.border = "none";

        viooFrame.setAttribute(
            "allow",
            "autoplay; fullscreen; encrypted-media; picture-in-picture"
        );

        viooFrame.setAttribute("allowfullscreen", "");

        return;
    }

    alert("Wistia, Google Drive ya Vioo ka valid video link nahi mila.");

}


// =========================================
// WATCH MOVIE BUTTON
// =========================================

function setupWatchButton() {

    const watchBtn = document.getElementById("watchBtn");

    if (!watchBtn) return;

    watchBtn.addEventListener("click", function () {

        if (window.currentMovie && window.currentMovie.coming_soon === true && window.currentMovie.is_upcoming_movie === true) return;

        if (!checkAuth("watch full movie")) return;

        const movie = window.currentMovie || {};

        const videoUrl =
            movie.watch_url ||
            movie.movie_url ||
            movie.video_url ||
            movie.full_movie_url ||
            movie.stream_url ||
            movie.link;

        if (!videoUrl) {

            alert("Movie link is not available in database.");

            return;
        }

        // Count the view when the user starts the full movie.
        // This also covers cross-origin iframe hosts (Vioo / Google Drive),
        // where the browser cannot detect the provider's internal Play event.
        void triggerViewCount();

        playMovie(videoUrl);

    });

}

// =========================================
// VIEWS - ONE VIEW PER USER EVERY 48 HOURS
// =========================================

// =========================================
// COMING SOON TRAILER VIEWS - COUNT ON REAL PLAY
// =========================================
async function triggerTrailerViewCount() {
    const viewCountElem = document.getElementById("viewCount");
    if (!movieId || !window.currentMovie ||
        window.currentMovie.is_upcoming_movie !== true) return;

    // Keep trailer views separate from full-movie view cooldown.
    const viewKey = `filmy_ott_trailer_view_${userId}_${movieId}`;
    const now = Date.now();
    const lastView = Number(localStorage.getItem(viewKey) || 0);
    const fortyEightHours = 48 * 60 * 60 * 1000;
    if (lastView && now - lastView < fortyEightHours) return;

    const pendingKey = viewKey + "_pending";
    if (localStorage.getItem(pendingKey) === "true") return;
    localStorage.setItem(pendingKey, "true");

    try {
        const queryId = !isNaN(movieId) ? Number(movieId) : movieId;
        const { data, error } = await supabase.rpc("increment_views", {
            movie_id_param: String(queryId)
        });
        if (error) throw error;

        localStorage.setItem(viewKey, String(now));
        if (data !== null && data !== undefined && viewCountElem) {
            viewCountElem.textContent = Number(data).toLocaleString();
        }
    } catch (err) {
        console.error("Trailer view count error:", err);
    } finally {
        localStorage.removeItem(pendingKey);
    }
}

async function triggerViewCount() {

    const viewCountElem = document.getElementById("viewCount");

    if (!movieId || !window.currentMovie ||
        window.currentMovie.is_upcoming_movie === true) return;

    const viewKey = getViewKey(movieId);
    const now = Date.now();

    const lastView = Number(
        localStorage.getItem(viewKey) || 0
    );

    const fortyEightHours = 48 * 60 * 60 * 1000;

    if (lastView && now - lastView < fortyEightHours) {
        return;
    }

    const pendingKey = viewKey + "_pending";

    if (localStorage.getItem(pendingKey) === "true") {
        return;
    }

    localStorage.setItem(pendingKey, "true");

    try {

        const queryId = !isNaN(movieId)
            ? Number(movieId)
            : movieId;

        const { data, error } = await supabase.rpc(
            "increment_views",
            {
                movie_id_param: String(queryId)
            }
        );

        if (error) throw error;

        localStorage.setItem(viewKey, String(now));

        if (data !== null && data !== undefined && viewCountElem) {
            viewCountElem.textContent =
                Number(data).toLocaleString();
        }

    } catch (err) {

        console.error("View count error:", err);

    } finally {

        localStorage.removeItem(pendingKey);

    }

}


// Realtime Views

function listenToRealtimeViews() {

    const viewCountElem = document.getElementById("viewCount");

    if (!viewCountElem || !movieId) return;

    const queryId = !isNaN(movieId)
        ? Number(movieId)
        : movieId;

    supabase
        .channel(`movie-views-${movieId}`)
        .on(
            "postgres_changes",
            {
                event: "UPDATE",
                schema: "public",
                table: "movies",
                filter: `id=eq.${queryId}`
            },
            (payload) => {

                if (payload.new && payload.new.views !== undefined) {

                    viewCountElem.textContent =
                        Number(payload.new.views).toLocaleString();

                }

            }
        )
        .subscribe();

}


// Trailer Button

function setupTrailerButton() {

    const trailerBtn = document.getElementById("trailerBtn");

    if (!trailerBtn) return;

    trailerBtn.addEventListener("click", function () {

        if (!checkAuth("watch trailer")) return;

        const movie = window.currentMovie;

        if (!movie || !movie.trailer_url) {

            alert("Trailer is not available.");

            return;
        }

        const poster = document.getElementById("moviePoster");

        const video = document.getElementById("trailerVideo");

        const videoSource = document.getElementById("videoSource");

        // Count a Coming Soon trailer view only when the video actually starts.
        if (video && video.dataset.trailerViewTracking !== "true") {
            video.dataset.trailerViewTracking = "true";
            video.addEventListener("play", function () {
                if (window.currentMovie &&
                    window.currentMovie.is_upcoming_movie === true) {
                    triggerTrailerViewCount();
                }
            });
        }

        if (video && videoSource && poster) {

            const driveFrame =
                document.getElementById("cloudPlayerFrame");

            const wistiaContainer =
                document.getElementById("wistiaPlayerContainer");

            if (driveFrame) {

                driveFrame.src = "about:blank";

                driveFrame.style.display = "none";

            }

            if (wistiaContainer) {
                wistiaContainer.remove();
            }

            videoSource.src = movie.trailer_url;

            video.load();

            poster.style.display = "none";

            video.style.display = "block";

            const progressKey = getProgressKey(movieId);

            const savedTime = parseFloat(
                localStorage.getItem(progressKey) || "0"
            );

            video.addEventListener("loadedmetadata", function () {

                if (savedTime > 0 && savedTime < video.duration - 5) {
                    video.currentTime = savedTime;
                }

            }, { once: true });

            video.ontimeupdate = function () {

                if (video.currentTime > 0) {

                    localStorage.setItem(
                        progressKey,
                        video.currentTime
                    );

                }

            };

            video.onended = function () {
                localStorage.removeItem(progressKey);
            };

            video.play()
                .then(() => {
                    // View is counted by the actual video play event above.
                })
                .catch(err => {
                    console.log("Autoplay Error:", err);
                });

        }

    });

}

// =========================================
// LIKE & LIST BUTTONS
// =========================================

function setupLikeButton() {

    const likeBtn = document.getElementById("likeBtn");

    const likeCount = document.getElementById("likeCount");

    if (!likeBtn) return;

    likeBtn.addEventListener("click", async function () {

        if (!checkAuth("like movies")) return;

        const movie = window.currentMovie;

        if (!movie) return;

        const storageKey = getLikeKey(movieId);

        const alreadyLiked =
            localStorage.getItem(storageKey) === "true";

        let newCount = Number(movie.likes || 0);

        if (alreadyLiked) {

            newCount = Math.max(0, newCount - 1);

            localStorage.removeItem(storageKey);

            likeBtn.classList.remove("liked");

        } else {

            newCount++;

            localStorage.setItem(storageKey, "true");

            likeBtn.classList.add("liked");

        }

        if (likeCount) likeCount.textContent = newCount;

        movie.likes = newCount;

        try {

            const queryId = !isNaN(movieId)
                ? Number(movieId)
                : movieId;

            await supabase
                .from("movies")
                .update({ likes: newCount })
                .eq("id", queryId);

        } catch (err) {

            console.error("Like Exception:", err);

        }

    });

}


function updateLikeButtonUI() {

    const likeBtn = document.getElementById("likeBtn");

    if (!likeBtn) return;

    const isLiked =
        localStorage.getItem(getLikeKey(movieId)) === "true";

    likeBtn.classList.toggle("liked", isLiked);

}


// My List

function setupListButton() {

    const listBtn = document.getElementById("listBtn");

    if (!listBtn) return;

    listBtn.addEventListener("click", function () {

        if (!checkAuth("save movies to your list")) return;

        let myList = getMyListArray();

        const strMovieId = String(movieId);

        const index = myList.findIndex(
            id => String(id) === strMovieId
        );

        if (index !== -1) {

            myList.splice(index, 1);

            localStorage.setItem(
                "myList",
                JSON.stringify(myList)
            );

            setListButtonState(false);

        } else {

            myList.push(movieId);

            myList = [...new Set(myList)];

            localStorage.setItem(
                "myList",
                JSON.stringify(myList)
            );

            setListButtonState(true);

        }

    });

}


function updateListButtonUI() {

    const myList = getMyListArray();

    const isSaved = myList.some(
        id => String(id) === String(movieId)
    );

    setListButtonState(isSaved);

}


function setListButtonState(saved) {

    const listBtn = document.getElementById("listBtn");

    const icon = document.getElementById("listBtnIcon");

    const text = document.getElementById("listBtnText");

    if (!listBtn) return;

    if (saved) {

        listBtn.classList.add("saved");

        if (icon) icon.className = "fa-solid fa-check";

        if (text) {

            text.setAttribute("data-lang", "unsave");

            text.textContent = "Unsave";

        }

    } else {

        listBtn.classList.remove("saved");

        if (icon) icon.className = "fa-solid fa-plus";

        if (text) {

            text.setAttribute("data-lang", "save");

            text.textContent = "Save";

        }

    }

    if (typeof applyLanguage === "function") {
        applyLanguage();
    }

}

// =========================================
// CAST, SHARE & RATING
// =========================================

function setupCastButton() {

    const castBtn = document.getElementById("castBtn");

    const castContent = document.getElementById("castContent");

    if (!castBtn || !castContent) return;

    castBtn.addEventListener("click", function () {

        const isHidden =
            castContent.style.display === "none" ||
            castContent.style.display === "";

        castContent.style.display =
            isHidden ? "block" : "none";

        castBtn.classList.toggle("active", isHidden);

    });

}


// Share Button

function setupShareButton() {

    const shareBtn = document.getElementById("shareBtn");

    if (!shareBtn) return;

    shareBtn.addEventListener("click", async function () {

        try {

            if (navigator.share) {

                await navigator.share({

                    title: window.currentMovie?.title || "FILMY OTT",

                    url: window.location.href

                });

            } else {

                await navigator.clipboard.writeText(
                    window.location.href
                );

                alert("Movie link copied!");

            }

        } catch (e) {}

    });

}


// Rating

async function getAuthenticatedUserId() {
    try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        return data?.user?.id || null;
    } catch (error) {
        console.error("Could not verify rating user:", error);
        return null;
    }
}

function setupRating() {
    const stars = document.querySelectorAll(".stars i");
    const message = document.getElementById("ratingMessage");
    const reviewInput = document.getElementById("movieReviewInput");
    const submitButton = document.getElementById("submitMovieRating");

    stars.forEach(star => {
        star.addEventListener("click", function () {
            if (!checkAuth("rate movies")) return;
            const rate = Number(star.dataset.rate);
            stars.forEach(item => item.classList.toggle("active", Number(item.dataset.rate) <= rate));
            if (message) message.textContent = "Selected rating: " + rate + " / 5";
        });
    });

    if (submitButton) {
        submitButton.addEventListener("click", async function () {
            if (!checkAuth("submit a movie rating")) return;
            const selected = [...stars].filter(s => s.classList.contains("active"));
            const rating = selected.length ? Math.max(...selected.map(s => Number(s.dataset.rate))) : 0;
            const review = reviewInput ? reviewInput.value.trim() : "";
            const showRatingStatus = (text, isError = false) => {
                if (message) {
                    message.textContent = text;
                    message.style.display = "block";
                    message.style.visibility = "visible";
                    message.style.opacity = "1";
                    message.style.color = isError ? "#b00020" : "#2e7d32";
                }
            };

            if (!rating) {
                showRatingStatus("Please select a star rating first.", true);
                alert("Please select a star rating first.");
                return;
            }
            const currentUserId = await getAuthenticatedUserId();
            if (!currentUserId) {
                showRatingStatus("Please login again to submit your rating.", true);
                alert("Please login again to submit your rating.");
                return;
            }
            submitButton.disabled = true;
            const originalText = submitButton.textContent;
            submitButton.textContent = "Saving...";
            showRatingStatus("Saving your rating...");
            try {
                const { data, error } = await supabase.from("movie_ratings").upsert({
                    movie_id: Number(movieId),
                    user_id: String(currentUserId),
                    rating,
                    review: review || null,
                    updated_at: new Date().toISOString()
                }, { onConflict: "movie_id,user_id" }).select("id,movie_id,user_id,rating,review").single();
                if (error) throw error;
                showRatingStatus("Your rating and review have been saved successfully.");
                alert("Your rating and review have been saved successfully.");
                await loadUserRating();
                await loadPublicMovieRatings();
            } catch (error) {
                console.error("Movie rating save error:", error);
                const errorText = error?.message || error?.details || JSON.stringify(error);
                showRatingStatus("Rating could not be saved: " + errorText, true);
                alert("Rating could not be saved: " + errorText);
            } finally {
                submitButton.disabled = false;
                submitButton.textContent = originalText;
            }
        });
    }
}

async function loadUserRating() {
    if (!isLoggedIn) return;
    const currentUserId = await getAuthenticatedUserId();
    if (!currentUserId) return;
    const { data, error } = await supabase
        .from("movie_ratings")
        .select("rating,review")
        .eq("movie_id", String(movieId))
        .eq("user_id", currentUserId)
        .maybeSingle();
    if (error) {
        console.error("Load user movie rating error:", error);
        return;
    }
    if (!data) return;
    const rateNum = Number(data.rating || 0);
    document.querySelectorAll(".stars i").forEach(star => {
        star.classList.toggle("active", Number(star.dataset.rate) <= rateNum);
    });
    const reviewInput = document.getElementById("movieReviewInput");
    if (reviewInput) reviewInput.value = data.review || "";
    const message = document.getElementById("ratingMessage");
    if (message) message.textContent = "Your rating: " + rateNum + " / 5";
}

async function loadPublicMovieRatings() {
    const summary = document.getElementById("publicRatingSummary");
    const reviewList = document.getElementById("movieReviewsList");
    if (!summary) return;
    const { data, error } = await supabase
        .from("movie_ratings")
        .select("rating,review,created_at")
        .eq("movie_id", String(movieId))
        .order("created_at", { ascending: false });
    if (error) {
        console.error("Load public movie ratings error:", error);
        summary.textContent = "Public rating unavailable.";
        return;
    }
    const rows = data || [];
    const average = rows.length
        ? rows.reduce((total, item) => total + Number(item.rating || 0), 0) / rows.length
        : 0;
    summary.textContent = rows.length
        ? "Public Rating: " + average.toFixed(1) + " / 5 (" + rows.length + (rows.length === 1 ? " rating)" : " ratings)")
        : "No movie rating found";
    const movieRating = document.getElementById("movieRating");
    if (movieRating) movieRating.innerHTML = '<i class="fa-solid fa-star movie-rating-icon"></i> ' + average.toFixed(1);
    if (reviewList) {
        const reviews = rows.filter(item => item.review && item.review.trim());
        reviewList.replaceChildren();
        if (!reviews.length) {
            const empty = document.createElement("p");
            empty.className = "movie-reviews-empty";
            empty.textContent = "No written reviews yet.";
            reviewList.appendChild(empty);
        } else {
            reviews.forEach(item => {
                const card = document.createElement("article");
                card.className = "movie-review-card";
                const starsLine = document.createElement("strong");
                starsLine.textContent = "★".repeat(Math.max(0, Math.min(5, Number(item.rating)))) + " (" + item.rating + "/5)";
                const text = document.createElement("p");
                text.textContent = item.review;
                const date = document.createElement("small");
                date.textContent = item.created_at ? new Date(item.created_at).toLocaleDateString() : "";
                card.append(starsLine, text, date);
                reviewList.appendChild(card);
            });
        }
    }
}

// =========================================
// COMMENTS
// =========================================

function setupComments() {

    const commentBtn = document.getElementById("commentBtn");

    const input = document.getElementById("commentInput");

    const list = document.getElementById("commentsList");

    if (!commentBtn || !input || !list) return;

    fetchAndRenderComments();

    commentBtn.addEventListener("click", async function () {

        if (!checkAuth("post comments")) return;

        const text = input.value.trim();

        if (!text) {

            alert("Please enter a comment!");

            return;
        }

        try {

            commentBtn.disabled = true;

            const {
                data: { user }
            } = await supabase.auth.getUser();

            let currentUserId =
                user?.id ||
                localStorage.getItem("userId") ||
                localStorage.getItem("user_id") ||
                null;

            const isValidUUID =
                /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
                .test(currentUserId || "");

            const insertPayload = {

                movie_id: String(movieId),

                text: text

            };

            if (isValidUUID) {
                insertPayload.user_id = currentUserId;
            }

            const { error } = await supabase
                .from("comments")
                .insert([insertPayload]);

            if (error) {

                console.error(
                    "Supabase Comment Insert Error:",
                    error
                );

                alert("Failed to post comment: " + error.message);

                commentBtn.disabled = false;

                return;
            }

            input.value = "";

            commentBtn.disabled = false;

            await fetchAndRenderComments();

        } catch (err) {

            console.error("Comment Post Exception:", err);

            commentBtn.disabled = false;

        }

    });


    async function fetchAndRenderComments() {

        try {

            const {
                data: comments,
                error
            } = await supabase
                .from("comments")
                .select("id, text, created_at, user_id")
                .eq("movie_id", String(movieId))
                .order("created_at", { ascending: false });

            const totalComments =
                (comments && !error) ? comments.length : 0;

            const countElem =
                document.getElementById("commentCount");

            if (countElem) {
                countElem.textContent = totalComments;
            }

            if (error || !comments || comments.length === 0) {

                list.innerHTML = `
                    <p class="no-comments" data-lang="noCommentsYet">
                        No comments yet.
                    </p>
                `;

                if (typeof applyLanguage === "function") {
                    applyLanguage();
                }

                return;
            }

            const userIds = [
                ...new Set(
                    comments.map(c => c.user_id).filter(Boolean)
                )
            ];

            let profilesMap = {};

            if (userIds.length > 0) {

                const { data: profiles } = await supabase
                    .from("profiles")
                    .select("id, name, avatar_url, username, full_name")
                    .in("id", userIds);

                if (profiles) {

                    profiles.forEach(p => {
                        profilesMap[p.id] = p;
                    });

                }

            }

            const localUserName =
                localStorage.getItem("userName") ||
                localStorage.getItem("name") ||
                localStorage.getItem("user_name") ||
                localStorage.getItem("full_name") ||
                "Guest User";

            const localAvatar =
                localStorage.getItem("userAvatar") ||
                localStorage.getItem("avatar_url") ||
                localStorage.getItem("profile_pic") ||
                "logo-192.png";


            list.innerHTML = comments.map(c => {

                const profile = profilesMap[c.user_id] || {};

                const userName =
                    profile.name ||
                    profile.full_name ||
                    profile.username ||
                    localUserName;

                const avatarUrl =
                    profile.avatar_url ||
                    localAvatar;

                const formattedTime = c.created_at
                    ? new Date(c.created_at).toLocaleString()
                    : "";

                return `
                    <div class="comment-card"
                    style="
                    display:flex;
                    gap:12px;
                    align-items:flex-start;
                    margin-bottom:12px;
                    padding:12px;
                    border-radius:12px;
                    background:linear-gradient(135deg,#ffd700,#d4af37);
                    box-shadow:0 4px 10px rgba(0,0,0,0.15);
                    ">

                        <img
                        src="${avatarUrl}"
                        alt="${userName}"
                        style="
                        width:42px;
                        height:42px;
                        border-radius:50%;
                        object-fit:cover;
                        border:2px solid #3d2b1f;
                        "
                        onerror="this.src='logo-192.png'">

                        <div style="flex:1;">

                            <div style="
                            display:flex;
                            justify-content:space-between;
                            align-items:center;
                            ">

                                <strong style="
                                color:#3d2b1f;
                                font-size:15px;
                                font-weight:800;
                                ">
                                    ${userName}
                                </strong>

                                <small style="
                                color:#5c4033;
                                font-size:11px;
                                font-weight:600;
                                ">
                                    ${formattedTime}
                                </small>

                            </div>

                            <p style="
                            margin-top:6px;
                            color:#4a3525;
                            font-size:14px;
                            font-weight:600;
                            line-height:1.4;
                            word-break:break-word;
                            ">
                                ${c.text}
                            </p>

                        </div>

                    </div>
                `;

            }).join("");


            if (typeof applyLanguage === "function") {
                applyLanguage();
            }

        } catch (err) {

            console.error("Comments Render Error:", err);

        }

    }

}

// =========================================
// DETAILS TABS
// =========================================

function setupDetailsTabs() {

    const detailsBtn =
        document.getElementById("detailsTabBtn");

    const ratingBtn =
        document.getElementById("ratingTabBtn");

    const commentsBtn =
        document.getElementById("commentsTabBtn");

    const detailsContent =
        document.getElementById("detailsContent");

    const ratingContent =
        document.getElementById("ratingContent");

    const commentsContent =
        document.getElementById("commentsContent");

    if (!detailsBtn) return;

    function showTab(btn, content) {

        [detailsBtn, ratingBtn, commentsBtn].forEach(b => {

            if (b) b.classList.remove("active");

        });

        [
            detailsContent,
            ratingContent,
            commentsContent
        ].forEach(c => {

            if (c) c.style.display = "none";

        });

        btn.classList.add("active");

        if (content) content.style.display = "block";

    }

    detailsBtn.addEventListener(
        "click",
        () => showTab(detailsBtn, detailsContent)
    );

    if (ratingBtn) {

        ratingBtn.addEventListener(
            "click",
            () => showTab(ratingBtn, ratingContent)
        );

    }

    if (commentsBtn) {

        commentsBtn.addEventListener(
            "click",
            () => showTab(commentsBtn, commentsContent)
        );

    }

}

// =========================================
// RELATED MOVIES
// =========================================

async function loadRelatedMovies(category) {

    const container = document.getElementById("relatedMovies");
    const section = document.querySelector(".related-movies");
    if (!container) return;

    try {
        const queryId = !isNaN(movieId) ? Number(movieId) : movieId;

        // Load available movies, then prioritize same-category titles.
        const { data, error } = await supabase
            .from("movies")
            .select("id,title,poster_url,category")
            .neq("id", queryId);

        if (error) throw error;

        const availableMovies = data || [];
        const currentTitle = String(window.currentMovie?.title || "").toLowerCase()
            .replace(/[^a-z0-9\\s]/g, " ")
            .split(/\\s+/).filter(word => word.length > 2);

        const sameCategory = availableMovies.filter(movie =>
            category && String(movie.category || "").toLowerCase() === String(category).toLowerCase()
        );

        // If the category has fewer than 9 movies, fill remaining slots
        // with titles sharing meaningful words with the current movie title.
        const selectedIds = new Set(sameCategory.map(movie => String(movie.id)));
        const similarTitles = availableMovies
            .filter(movie => !selectedIds.has(String(movie.id)))
            .map(movie => {
                const titleWords = String(movie.title || "").toLowerCase()
                    .replace(/[^a-z0-9\\s]/g, " ")
                    .split(/\\s+/).filter(word => word.length > 2);
                const score = titleWords.filter(word => currentTitle.includes(word)).length;
                return { movie, score };
            })
            .filter(item => item.score > 0)
            .sort((a, b) => b.score - a.score)
            .map(item => item.movie);

        allRelatedMovies = [...sameCategory, ...similarTitles];

        if (section) section.style.display = allRelatedMovies.length ? "" : "none";
        renderRelatedMovies();

    } catch (error) {
        console.error("Related Movies Load Error:", error);
        allRelatedMovies = [];
        if (section) section.style.display = "none";
    }
}


function renderRelatedMovies() {

    const container = document.getElementById("relatedMovies");

    if (!container) return;

    // Show a maximum of 15 related movies in a fixed 3-column grid.
    const moviesToShow = allRelatedMovies.slice(0, 15);

    container.innerHTML = moviesToShow.map(m => `
        <div class="movie-card" onclick="openMovie('${m.id}')">
            <img src="${m.poster_url || 'logo-192.png'}" alt="${m.title || 'Movie'}">
            <h3>${m.title || 'Untitled Movie'}</h3>
        </div>
    `).join("");
}


// Open Movie

window.openMovie = function (id) {

    window.location.href =
        "movie-details.html?id=" + encodeURIComponent(id);

};
