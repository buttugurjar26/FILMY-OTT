import { supabase } from "./supabase.js";
import { applyLanguage } from "./language.js";

async function loadNews() {

    const newsList = document.getElementById("newsList");

    newsList.innerHTML = "<p>Loading News...</p>";

    const { data, error } = await supabase
.from("news")
.select("*")
.order("created_at", { ascending: false });

    if (error) {
        newsList.innerHTML = '<p data-lang="newsLoadFailed">Failed to Load News.</p>';
        applyLanguage();
        return;
    }

    if (!data || data.length === 0) {
        newsList.innerHTML = '<p data-lang="noNewsAvailable">No News Available</p>';
        applyLanguage();
        const emptyNews = newsList.querySelector("[data-lang='noNewsAvailable']");
        if (emptyNews && localStorage.getItem("language") === "hi") emptyNews.textContent = "कोई समाचार उपलब्ध नहीं है";
        return;
    }

    newsList.innerHTML = "";

    data.forEach(item => {

        newsList.innerHTML += `
        <div class="news-card">
            <h3>${item.title}</h3>
            <p>${item.description}</p>
            <span class="news-date">
                📅 ${new Date(item.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })}
            </span>
        </div>
        `;

    });

}

loadNews().then(() => {
    applyLanguage();
});