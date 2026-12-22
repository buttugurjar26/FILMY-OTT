/* Shared Admin-style page title header for FILMY OTT User App */
(() => {
  const pages = {
    "home.html": ["HOME", "fa-house"],
    "movie-details.html": ["MOVIE DETAILS", "fa-circle-info"],
    "movies-list.html": ["MOVIES", "fa-film"],
    "my-list.html": ["MY LIST", "fa-heart"],
    "search.html": ["SEARCH", "fa-magnifying-glass"],
    "profile.html": ["PROFILE", "fa-user"],
    "settings.html": ["SETTINGS", "fa-gear"],
    "edit-profile.html": ["EDIT PROFILE", "fa-user-pen"],
    "watch-history.html": ["WATCH HISTORY", "fa-clock-rotate-left"],
    "subscription.html": ["SUBSCRIPTION", "fa-crown"],
    "notifications.html": ["NOTIFICATIONS", "fa-bell"],
    "movie-request.html": ["MOVIE REQUEST", "fa-clapperboard"],
    "news.html": ["NEWS & UPDATES", "fa-newspaper"],
    "contact.html": ["CONTACT US", "fa-envelope"],
    "privacy.html": ["PRIVACY POLICY", "fa-shield-halved"],
    "rate-app.html": ["RATE APP", "fa-star"],
    "version.html": ["VERSION", "fa-code-branch"],
    "login.html": ["LOGIN", "fa-right-to-bracket"],
    "signup.html": ["SIGN UP", "fa-user-plus"],
    "forgot-password.html": ["FORGOT PASSWORD", "fa-key"],
    "reset-password.html": ["RESET PASSWORD", "fa-lock"]
  };
  const file = location.pathname.split("/").pop() || "home.html";
  const page = pages[file];
  if (!page) return;
  const install = () => {
    const oldHeader = document.querySelector("body > header.header, body > header.page-title-header");
    const header = document.createElement("header");
    header.className = "page-title-header";
    header.setAttribute("aria-label", page[0]);
    const h1 = document.createElement("h1");
    const icon = document.createElement("i");
    icon.className = "fa-solid " + page[1];
    icon.setAttribute("aria-hidden", "true");
    const title = document.createElement("span");
    title.textContent = page[0];
    h1.append(icon, title);
    header.appendChild(h1);
    if (oldHeader) oldHeader.replaceWith(header);
    else document.body.insertBefore(header, document.body.firstChild);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, {once:true});
  else install();
})();