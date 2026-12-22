/* Shared Admin-style page title header and global golden theme for FILMY OTT User App */
(() => {
  const themeLink = document.createElement("link");
  themeLink.rel = "stylesheet";
  themeLink.href = "golden-theme.css?v=20261222-2";
  document.head.appendChild(themeLink);

  const pages = {
    "home.html": ["HOME", "fa-house", "home"],
    "movie-details.html": ["MOVIE DETAILS", "fa-circle-info", "movieDetails"],
    "movies-list.html": ["MOVIES", "fa-film", "movies"],
    "coming-soon.html": ["COMING SOON", "fa-clock", "comingSoon"],
    "featured-movies.html": ["FEATURED MOVIES", "fa-star", "featuredMovies"],
    "trending-movies.html": ["TRENDING MOVIES", "fa-fire", "trendingMovies"],
    "most-watched.html": ["MOST WATCHED", "fa-eye", "mostWatched"],
    "top-rated.html": ["TOP RATED", "fa-trophy", "topRated"],
    "latest-movies.html": ["LATEST MOVIES", "fa-circle-plus", "latestMovies"],
    "my-list.html": ["MY LIST", "fa-heart", "myList"],
    "search.html": ["SEARCH", "fa-magnifying-glass", "search"],
    "profile.html": ["PROFILE", "fa-user", "profile"],
    "settings.html": ["SETTINGS", "fa-gear", "settings"],
    "edit-profile.html": ["EDIT PROFILE", "fa-user-pen", "editProfile"],
    "watch-history.html": ["WATCH HISTORY", "fa-clock-rotate-left", "watchHistory"],
    "subscription.html": ["SUBSCRIPTION", "fa-crown", "subscription"],
    "notifications.html": ["NOTIFICATIONS", "fa-bell", "notifications"],
    "movie-request.html": ["MOVIE REQUEST", "fa-film", "movieRequest"],
    "news.html": ["NEWS & UPDATES", "fa-newspaper", "newsUpdates"],
    "contact.html": ["CONTACT US", "fa-envelope", "contactUs"],
    "privacy.html": ["PRIVACY POLICY", "fa-shield-halved", "privacyPolicy"],
    "rate-app.html": ["RATE APP", "fa-star", "rateApp"],
    "version.html": ["VERSION", "fa-code-branch", "version"],
    "login.html": ["LOGIN", "fa-right-to-bracket", "login"],
    "signup.html": ["SIGN UP", "fa-user-plus", "createAccount"],
    "forgot-password.html": ["FORGOT PASSWORD", "fa-key", "forgotPassword"],
    "reset-password.html": ["RESET PASSWORD", "fa-lock", "resetPassword"]
  };
  const file = location.pathname.split("/").pop() || "home.html";
  // Keep authentication form pages clean without the shared page title header.
  if (file === "forgot-password.html" || file === "signup.html") return;
  const page = pages[file];
  if (!page) return;
  const install = () => {
    const oldHeader = document.querySelector("body > header.header, body > header.page-title-header");
    if (file === "login.html") {
      if (oldHeader) oldHeader.remove();
      return;
    }
    const header = document.createElement("header");
    header.className = "page-title-header";
    header.setAttribute("aria-label", page[0]);
    const h1 = document.createElement("h1");
    const icon = document.createElement("i");
    icon.className = "fa-solid " + page[1];
    icon.setAttribute("aria-hidden", "true");
    const title = document.createElement("span");
    title.textContent = page[0];
    if (page[2]) title.setAttribute("data-lang", page[2]);
    h1.append(icon, title);
    header.appendChild(h1);
    if (oldHeader) oldHeader.replaceWith(header);
    else document.body.insertBefore(header, document.body.firstChild);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, {once:true});
  else install();
})();