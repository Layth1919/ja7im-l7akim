import { getNewsList, formatDay } from "./news-data.js";

const statusEl = document.getElementById("status");
const listEl = document.getElementById("news-list");

// news published before this date are hidden (they stay in Firebase)
const NEWS_SINCE = new Date("2026-12-10T17:00:00+01:00").getTime();

// one card: picture on the left, title (and date) next to it
// (textContent only: a news written by a visitor can never inject HTML)
function createCard(item) {
  const card = document.createElement("a");
  card.className = "news-card";
  card.href = "article.html?id=" + encodeURIComponent(item.id);

  const img = document.createElement("img");
  img.alt = "";
  if (typeof item.thumb === "string" && item.thumb.startsWith("data:image/")) {
    img.src = item.thumb;
  }

  const text = document.createElement("div");
  text.className = "news-text";

  const title = document.createElement("div");
  title.className = "news-title";
  title.dir = "auto"; // arabic titles go right-to-left by themselves
  title.textContent = item.title;

  const date = document.createElement("div");
  date.className = "news-date";
  date.textContent = formatDay(item.createdAt);

  text.append(title, date);
  card.append(img, text);
  return card;
}

async function start() {
  let items;

  try {
    items = (await getNewsList()).filter(function (item) {
      return item.createdAt && item.createdAt.toMillis() >= NEWS_SINCE;
    });
  } catch (error) {
    statusEl.textContent =
      "Could not load the news (open the site with a local server, and check the Firebase rules).";
    return;
  }

  if (items.length === 0) {
    statusEl.textContent = "No news yet.";
    return;
  }

  statusEl.hidden = true;
  items.forEach(function (item) {
    listEl.appendChild(createCard(item));
  });
}

start();
