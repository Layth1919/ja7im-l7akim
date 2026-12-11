import { FRIENDLIES, leagueMatches } from "./data.js";
import { el, matchRow, hasScore } from "./ui.js";
import { newestFirst } from "./stats.js";

const list = document.getElementById("list");
const league = leagueMatches();

list.append(el("h2", "", "Championship"));
if (league.length === 0) {
  list.append(el("p", "empty", "Draw coming soon. Fixtures not available yet."));
}
newestFirst(league).forEach(function (m) {
  list.append(matchRow(m, hasScore(m) ? "Full time" : "Upcoming", m.round));
});

list.append(el("h2", "results-title", "Friendlies (Amical)"));
newestFirst(FRIENDLIES).forEach(function (m) {
  list.append(matchRow(m, "Amical"));
});
