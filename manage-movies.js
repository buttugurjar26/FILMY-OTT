import { supabase } from "./supabase.js";

// =================================
// ADMIN AUTH CHECK
// =================================

async function checkAdminLogin() {

const { data, error } = await supabase.auth.getUser();

if (error || !data.user) {
    window.location.href = "admin-login.html";
    return false;
}

return true;

}

// =================================
// LOAD MOVIES
// =================================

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

// =================================
// DISPLAY MOVIES
// =================================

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

// =================================
// EDIT MOVIE
// =================================

window.editMovie = function (movieId) {

window.location.href =
    "edit-movie.html?id=" + encodeURIComponent(movieId);

};

// =================================
// SECURE DELETE MOVIE
// =================================

window.deleteMovie = async function (movieId) {

const ok = confirm(
    "Are you sure you want to delete this movie?"
);

if (!ok) return;

const buttons = document.querySelectorAll(".delete-btn");

buttons.forEach(button => button.disabled = true);

try {

    const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

    if (sessionError || !sessionData.session) {

        alert("Please login again!");

        window.location.href = "admin-login.html";

        return;

    }

    const { data, error } = await supabase.functions.invoke(
        "admin-delete-movie",
        {
            body: {
                movieId: movieId
            }
        }
    );

    console.log("Delete Function Response:", data);
    console.log("Delete Function Error:", error);

    if (error) {

        let errorMessage = error.message || "Unknown error";

        if (error.context) {

            try {

                const response = await error.context.json();

                errorMessage =
                    response.message || response.error || errorMessage;

            } catch (e) {

                console.log("Could not read error response:", e);

            }

        }

        throw new Error(errorMessage);

    }

    if (!data || data.success !== true) {

        throw new Error(
            data?.message || "Server did not confirm deletion"
        );

    }

    allMovies = allMovies.filter(
        movie => String(movie.id) !== String(movieId)
    );

    displayMovies(allMovies);

    alert("✅ Movie Deleted Successfully!");

} catch (error) {

    console.error("Movie Delete Error:", error);

    alert("❌ Movie Delete Failed: " + error.message);

    await loadMovies();

} finally {

    buttons.forEach(button => button.disabled = false);

}

};

// =================================
// START
// =================================

async function startManageMovies() {

const isAdminLoggedIn = await checkAdminLogin();

if (!isAdminLoggedIn) return;

await loadMovies();

}

startManageMovies();
