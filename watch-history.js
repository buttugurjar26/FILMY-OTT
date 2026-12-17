import { supabase } from "./supabase.js";
import { applyLanguage } from "./language.js";

// ===============================
// WATCH HISTORY
// ===============================

const container = document.getElementById("historyMovies");

let history =
JSON.parse(localStorage.getItem("watchHistory")) || [];

// ===============================
// LOAD HISTORY
// ===============================

async function loadHistory() {

    container.innerHTML = "";

    if (history.length === 0) {

        container.innerHTML = `
            <div class="empty">
                <span data-lang="noWatchHistory">
                    No Watch History Found
                </span>
            </div>
        `;

        applyLanguage();
        return;
    }

    try {

        const { data: movies, error } = await supabase
            .from("movies")
            .select("*");

        if (error) throw error;

        history.forEach(id => {

            const movie = movies.find(item => item.id == id);

            if (!movie) return;

            // MOVIE CARD

            const card = document.createElement("div");
            card.className = "movie-card";

            card.addEventListener("click", () => {
                openMovie(movie.id);
            });

            // POSTER

            const poster = document.createElement("img");

            poster.src = movie.poster_url || "logo-192.png";
            poster.alt = movie.title || "Movie";

            // TITLE

            const title = document.createElement("h3");

            title.textContent = movie.title || "";

            // WATCH BUTTON

            const watchButton = document.createElement("button");

            watchButton.className = "watchBtn";

            watchButton.innerHTML = `
                <span data-lang="watchAgain">Watch Again</span>
            `;

            watchButton.addEventListener("click", event => {

                event.stopPropagation();

                openMovie(movie.id);

            });

            // REMOVE BUTTON

            const removeButton = document.createElement("button");

            removeButton.className = "removeBtn";

            removeButton.innerHTML = `
                <span data-lang="remove">Remove</span>
            `;

            removeButton.addEventListener("click", event => {

                event.stopPropagation();

                removeHistory(movie.id);

            });

            // ADD ELEMENTS

            card.appendChild(poster);
            card.appendChild(title);
            card.appendChild(watchButton);
            card.appendChild(removeButton);

            container.appendChild(card);

        });

        // APPLY LANGUAGE AFTER LOADING CARDS

        applyLanguage();

    } catch (error) {

        console.log("Watch History Error:", error);

    }

}

// ===============================
// OPEN MOVIE
// ===============================

window.openMovie = function(id) {

    window.location.href = "movie-details.html?id=" + id;

};

// ===============================
// REMOVE HISTORY
// ===============================

window.removeHistory = function(id) {

    history = history.filter(movieId => movieId != id);

    localStorage.setItem(
        "watchHistory",
        JSON.stringify(history)
    );

    loadHistory();

};

// ===============================
// LOAD
// ===============================

loadHistory();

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
