import { supabase } from "./supabase.js";

// ===============================
// ADMIN LOGIN CHECK
// ===============================

if (localStorage.getItem("adminLoggedIn") !== "true") {
window.location.href = "admin-login.html";
}

// ===============================
// LOAD MOVIES
// ===============================

let allMovies = [];

async function loadMovies() {

try {

    const { data, error } = await supabase
        .from("movies")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) throw error;

    allMovies = data || [];

    displayMovies(allMovies);

} catch (error) {

    console.error("Movie Load Error:", error);

    alert("Movies load nahi ho paayi: " + error.message);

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

movies.forEach(movie => {

    const card = document.createElement("div");

    card.className = "movie-card";

    card.innerHTML = `

        <img src="${movie.poster_url || "logo-192.png"}">

        <h3>${movie.title || "Movie"}</h3>

        <p>${movie.category || "Movie"}</p>

        <div class="admin-actions">

            <button class="edit-btn"
            onclick="event.stopPropagation(); editMovie('${movie.id}')">

                ✏️ Edit

            </button>

            <button class="delete-btn"
            onclick="event.stopPropagation(); deleteMovie('${movie.id}')">

                🗑️ Delete

            </button>

        </div>

    `;

    container.appendChild(card);

});

}

// ===============================
// EDIT MOVIE
// ===============================

window.editMovie = function (movieId) {

window.location.href =
    "edit-movie.html?id=" + encodeURIComponent(movieId);

};

// ===============================
// DELETE MOVIE - FIXED
// ===============================

window.deleteMovie = async function (movieId) {

const ok = confirm(
    "Are you sure you want to delete this movie?"
);

if (!ok) return;

try {

    // Delete from Supabase and return deleted ID
    const { data, error } = await supabase
        .from("movies")
        .delete()
        .eq("id", movieId)
        .select("id");

    if (error) {

        console.error("Movie Delete Error:", error);

        alert("Movie Delete Failed: " + error.message);

        return;

    }

    // Check whether a row was actually deleted
    if (!data || data.length === 0) {

        alert(
            "Movie delete nahi hui!\n\n" +
            "Supabase RLS Policy ya Delete Permission check karein."
        );

        return;

    }

    // Remove deleted movie from local array
    allMovies = allMovies.filter(
        movie => String(movie.id) !== String(movieId)
    );

    // Update movie list immediately
    displayMovies(allMovies);

    alert("Movie Deleted Successfully!");

    // Refresh list from database
    await loadMovies();

} catch (error) {

    console.error("Delete Exception:", error);

    alert("Delete Error: " + error.message);

}

};

// ===============================
// START
// ===============================

loadMovies();
