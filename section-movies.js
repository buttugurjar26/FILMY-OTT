import { supabase } from "./supabase.js";
import { applyLanguage } from "./language.js";

const sectionConfig = {
  "coming-soon.html": {
    filter: m => m.coming_soon === true && m.is_upcoming_movie === true,
    sort: (a,b) => (a.title || "").localeCompare(b.title || "", undefined, {sensitivity:"base"})
  },
  "featured-movies.html": {
    filter: m => m.featured === true,
    sort: (a,b) => (a.title || "").localeCompare(b.title || "", undefined, {sensitivity:"base"})
  },
  "trending-movies.html": {
    filter: m => m.trending === true,
    sort: (a,b) => (a.title || "").localeCompare(b.title || "", undefined, {sensitivity:"base"})
  },
  "most-watched.html": {
    filter: m => (Number(String(m.views ?? 0).replace(/,/g, "")) || 0) > 0,
    sort: (a,b) => (Number(String(b.views ?? 0).replace(/,/g, "")) || 0) - (Number(String(a.views ?? 0).replace(/,/g, "")) || 0)
  },
  "top-rated.html": {
    filter: m => m.rating && Number(m.rating) > 0,
    sort: (a,b) => (Number(b.rating)||0) - (Number(a.rating)||0)
  },
  "latest-movies.html": {
    filter: m => m.coming_soon !== true,
    sort: (a,b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)
  }
};

function renderMovies(movies) {
  const container = document.getElementById("sectionMovieContainer");
  const empty = document.getElementById("noSectionMovies");
  if (!container) return;
  container.innerHTML = "";
  if (!movies.length) {
    if (empty) empty.style.display = "block";
    applyLanguage();
    return;
  }
  if (empty) empty.style.display = "none";
  movies.slice(0,20).forEach(movie => {
    const card = document.createElement("div");
    card.className = "movie-card";
    const title = movie.title || "Movie";
    const category = movie.category || "Movie";
    const poster = movie.poster_url || "logo-192.png";
    const id = encodeURIComponent(movie.id);
    card.innerHTML = `
      <img src="${poster}" alt="${title}" loading="lazy">
      <h3>${title}</h3>
      <p>${category}</p>
      <button type="button" data-lang="watchNow">▶ Watch Now</button>`;
    card.addEventListener("click", () => {
      location.href = "movie-details.html?id=" + id;
    });
    container.appendChild(card);
  });
  applyLanguage();
}

async function loadSection() {
  const config = sectionConfig[location.pathname.split("/").pop()];
  const container = document.getElementById("sectionMovieContainer");
  try {
    if (container) container.innerHTML = '<p class="section-loading">Loading Movies...</p>';
    const {data,error} = await supabase.from("movies").select("*");
    if (error) throw error;
    const movies = (data || []).filter(config.filter).sort(config.sort).slice(0,20);
    renderMovies(movies);
  } catch (error) {
    console.error("Section movies load error:", error);
    if (container) container.innerHTML = '<p class="section-loading">Unable to load movies.</p>';
  }
}
loadSection();
