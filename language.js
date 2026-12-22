// ===============================
// FILMY OTT LANGUAGE SYSTEM
// ===============================

import en from "./en.js";
import hi from "./hi.js";
import kn from "./kn.js";
import ml from "./ml.js";
import ta from "./ta.js";
import te from "./te.js";

const languages = { en, hi, kn, ml, ta, te };

function getCurrentLanguage() {
    const saved = localStorage.getItem("language") || "en";
    return languages[saved] ? saved : "en";
}

let currentLanguage = getCurrentLanguage();

export function changeLanguage(lang) {
    if (!languages[lang]) return;
    localStorage.setItem("language", lang);
    currentLanguage = lang;
    applyLanguage();
}

export function t(key) {
    currentLanguage = getCurrentLanguage();
    return languages[currentLanguage]?.[key] || languages.en?.[key] || key;
}

export function applyLanguage() {
    // Always read the saved language again before translating.
    currentLanguage = getCurrentLanguage();
    document.documentElement.lang = currentLanguage;

    document.querySelectorAll("[data-lang]").forEach(element => {
        const key = element.getAttribute("data-lang");
        const translated = t(key);

        if (element.tagName === "INPUT" || element.tagName === "TEXTAREA") {
            element.placeholder = translated;
        } else {
            element.textContent = translated;
        }
    });
}

document.addEventListener("DOMContentLoaded", applyLanguage);
