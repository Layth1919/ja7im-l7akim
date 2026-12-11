/* Head to head: all the played matches between the 2 teams of this match (loaded in the match report frame) */
import { TEAMS, NA, findMatch } from "./data.js";
import { el, badge, formatDate } from "./ui.js";
import { headToHead } from "./stats.js";

const matchId = new URLSearchParams(location.search).get("match");
const match = findMatch(matchId);
const box = document.getElementById("h2h");

if (!match) {
  box.append(el("p", "empty", NA));
} else {
  const a = match.home;
  const b = match.away;
  const h = headToHead(a, b);

  // summary bar: wins A / draws / wins B
  const sum = el("div", "h-sum");
  [[a, h.aWins, "Wins"], [null, h.draws, "Draws"], [b, h.bWins, "Wins"]].forEach(function (c) {
    const col = el("div", "h-col" + (c[0] ? "" : " mid"));
    if (c[0]) col.append(badge(c[0]), el("p", "h-team", TEAMS[c[0]].name));
    col.append(el("p", "h-v", c[1]), el("p", "h-k", c[2]));
    sum.append(col);
  });
  box.append(sum);

  const bar = el("div", "h-bar");
  [["a", h.aWins], ["d", h.draws], ["b", h.bWins]].forEach(function (p) {
    const part = el("span", "h-" + p[0]);
    part.style.flexGrow = p[1];
    if (p[1]) bar.append(part);
  });
  if (!h.played) bar.append(el("span", "h-empty"));
  box.append(bar);

  const meta = el("p", "h-meta", h.played
    ? h.played + (h.played === 1 ? " match" : " matches") + " · Goals " + h.aGoals + " - " + h.bGoals
    : "First meeting between these 2 teams");
  meta.dir = "ltr";
  box.append(meta);

  // the matches, newest first
  const list = el("div", "h-list");
  h.list.slice().reverse().forEach(function (r) {
    const m = r.m;
    const row = el("a", "h-row" + (m.id === matchId ? " current" : ""));
    row.href = "match-report.html?match=" + m.id;
    row.target = "_top";
    row.dir = "ltr";
    const score = el("span", "h-score", m.score[0] + " - " + m.score[1]);
    const home = el("span", "h-name right", TEAMS[m.home].name);
    const away = el("span", "h-name", TEAMS[m.away].name);
    row.append(
      el("span", "h-date", m.date ? formatDate(m.date) : (m.round ? "Round " + m.round : "Amical")),
      home, score, away,
      el("span", "h-tag", m.id === matchId ? "This match" : m.round ? "League" : "Amical")
    );
    list.append(row);
  });
  box.append(list);
}
