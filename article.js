import { getNewsItem, formatDay } from "./news-data.js";

const statusEl = document.getElementById("status");
const contentEl = document.getElementById("content");

// the news id is in the address: article.html?id=...
function getId() {
  const id = new URLSearchParams(window.location.search).get("id");
  return id && /^[a-zA-Z0-9_-]+$/.test(id) ? id : null;
}

async function start() {
  const id = getId();
  if (!id) {
    statusEl.textContent = "This news does not exist.";
    return;
  }

  let item;
  try {
    item = await getNewsItem(id);
  } catch (error) {
    statusEl.textContent =
      "Could not load this news (open the site with a local server, and check the Firebase rules).";
    return;
  }

  if (!item) {
    statusEl.textContent = "This news does not exist.";
    return;
  }

  // (textContent only: a news written by a visitor can never inject HTML)
  document.title = item.title + " | جحيم الحكيم";
  document.getElementById("title").textContent = item.title;
  document.getElementById("date").textContent = formatDay(item.createdAt);
  document.getElementById("text").textContent = item.description || "";

  // big picture (or the small one if the big one is missing)
  const cover = document.getElementById("cover");
  const picture = [item.image, item.thumb].find(function (src) {
    return typeof src === "string" && src.startsWith("data:image/");
  });
  if (picture) {
    cover.src = picture;
  } else {
    cover.hidden = true;
  }

  statusEl.hidden = true;
  contentEl.hidden = false;
}

start();
