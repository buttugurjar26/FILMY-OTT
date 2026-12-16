// =====================================
// FILMY OTT SPLASH CONTROL
// =====================================

// CREATOR NAME ANIMATION
document.addEventListener("DOMContentLoaded", function () {

    const creatorLetters = document.querySelectorAll(
        ".creator-letters span"
    );

    creatorLetters.forEach(function (letter) {
        letter.style.animationPlayState = "running";
    });

});


// =====================================
// SPLASH SCREEN TIMER
// =====================================

setTimeout(function () {

    // Redirect to Home Page
    window.location.href = "home.html";

}, 5000);


// =====================================
// PROFILE AVATAR
// =====================================

const headerProfile = document.getElementById("headerProfile");

if (headerProfile) {

    const isLoggedIn = localStorage.getItem("isLoggedIn");
    const userAvatar = localStorage.getItem("userAvatar");

    if (isLoggedIn === "true" && userAvatar) {

        headerProfile.src = userAvatar;

    } else {

        headerProfile.src = "default-profile.png";

    }

}
