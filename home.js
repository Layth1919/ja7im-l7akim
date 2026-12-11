import { FRIENDLIES, leagueMatches, NA } from "./data.js";
import { el, matchCard, hasScore, countdownText } from "./ui.js";

const league = leagueMatches();
const now = Date.now();

// next game: the closest dated match still to play (friendly or championship),
// else the first championship match without a score
const next = FRIENDLIES.concat(league)
  .filter(function (m) { return !hasScore(m) && m.date && new Date(m.date).getTime() > now - 2 * 3600e3; })
  .sort(function (a, b) { return a.date.localeCompare(b.date); })[0] ||
  league.find(function (m) { return !hasScore(m); });

// last game: last championship result, else the latest dated friendly
const last = league.filter(hasScore).pop() ||
  FRIENDLIES.filter(function (m) { return m.date && hasScore(m); })
    .sort(function (a, b) { return a.date.localeCompare(b.date); }).pop();

const nextBox = document.getElementById("next");
if (next) {
  const card = matchCard(next, next.round ? "Round " + next.round : "Amical", true);
  if (next.date) card.querySelector(".match").after(countdown(new Date(next.date).getTime()));
  nextBox.replaceWith(card);
} else {
  const done = league.length > 0;
  nextBox.append(
    el("span", "tag", "Championship"),
    el("p", "soon", done ? "Season finished" : "Draw coming soon"),
    el("p", "date", done ? "See the standings" : "6 teams - Date " + NA.toLowerCase())
  );
  const link = el("a", "btn", done ? "Standings" : "See the teams");
  link.href = done ? "standings.html" : "teams.html";
  nextBox.append(link);
}

document.getElementById("last").replaceWith(
  matchCard(last, last.round ? "Full time" : "Amical", true)
);

// live countdown until kick-off, "Kick-off!" for the 2 hours after
function countdown(kickoff) {
  const box = el("div", "countdown");
  const label = el("p", "k", "Kick-off in");
  const time = el("p", "t");
  box.append(label, time);
  function tick() {
    const left = kickoff - Date.now();
    if (left > 0) {
      time.textContent = countdownText(left);
      return;
    }
    label.textContent = left > -2 * 3600e3 ? "Match day" : "Kick-off was";
    time.textContent = left > -2 * 3600e3 ? "Kick-off!" : "Waiting for the score";
    clearInterval(timer);
  }
  const timer = setInterval(tick, 1000);
  tick();
  return box;
}
