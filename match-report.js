import { TEAMS, NA, findMatch } from "./data.js";
import { el, badge, hasScore, formatDate } from "./ui.js";

const matchId = new URLSearchParams(location.search).get("match");
const match = findMatch(matchId);
const navLinks = document.querySelectorAll("nav a");
const nav = document.querySelector("nav");
const section = document.querySelector(".frame");

// the active link in the nav
navLinks.forEach(function (link) {
  link.addEventListener("click", function () {
    navLinks.forEach(function (a) { a.classList.remove("active"); });
    link.classList.add("active");
  });
});

function unavailable(text) {
  nav.hidden = true;
  section.replaceChildren(el("p", "empty", text));
}

if (!match) {
  document.getElementById("info").textContent = "Match not found";
  unavailable(NA);
} else {
  document.title = TEAMS[match.home].name + " - " + TEAMS[match.away].name + " | جحيم الحكيم";
  [match.home, match.away].forEach(function (id, i) {
    document.getElementById("logo-" + (i + 1)).replaceWith(badge(id));
    document.getElementById("name-" + (i + 1)).textContent = TEAMS[id].name;
  });

  const status = document.getElementById("status");
  status.textContent = !match.round ? "Amical" : hasScore(match) ? "Full time" : "Upcoming";
  status.classList.toggle("win", hasScore(match));
  document.getElementById("score").textContent =
    hasScore(match) ? match.score[0] + " - " + match.score[1] : "VS";
  document.getElementById("info").textContent =
    formatDate(match.date) + " • " + (match.stadium || "Stadium " + NA.toLowerCase());

  // every link gets the match in its address; Lineups / MOTM only if there is a lineup file
  navLinks.forEach(function (link) {
    link.href = link.dataset.page + "?match=" + matchId;
    if (!match.lineups && link.dataset.page !== "h2h.html") link.hidden = true;
  });
  const first = match.lineups ? "lineups.html" : "h2h.html";
  navLinks.forEach(function (a) { a.classList.toggle("active", a.dataset.page === first); });
  document.getElementById("report-frame").src = first + "?match=" + matchId;
}
