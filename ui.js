/* Helpers: badges, dates, match cards */
import { TEAMS, NA } from "./data.js";

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// logo, or a round letter if there is no logo (or the link is broken)
export function badge(teamId) {
  const team = TEAMS[teamId];
  const box = el("div", "badge");
  const letter = el("span", "letter", team.name.replace(/^ال/, "").charAt(0));
  if (!team.logo) {
    box.append(letter);
    return box;
  }
  const img = el("img");
  img.alt = "";
  img.onerror = function () { img.replaceWith(letter); };
  img.src = team.logo;
  box.append(img);
  return box;
}

export function hasScore(m) {
  return Array.isArray(m.score);
}

export function dateParts(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  const part = function (options) { return d.toLocaleDateString("en-GB", options); };
  return {
    day: d.getDate(),
    month: part({ month: "short" }),
    weekday: part({ weekday: "short" }),
    time: d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
  };
}

export function formatDate(iso) {
  const p = dateParts(iso);
  return p ? p.weekday + " " + p.day + " " + p.month + " - " + p.time : "Date " + NA.toLowerCase();
}

export function teamBlock(teamId) {
  const box = el("div", "team");
  box.append(badge(teamId), el("p", "", TEAMS[teamId].name));
  return box;
}

export function matchCard(m, label, withDate) {
  const card = el("div", "card");
  card.append(el("span", "tag" + (hasScore(m) ? " win" : ""), label));
  if (withDate) card.append(el("p", "date", formatDate(m.date)));

  const row = el("div", "match");
  row.dir = "ltr";
  row.append(
    teamBlock(m.home),
    el("div", hasScore(m) ? "middle score" : "middle", hasScore(m) ? m.score[0] + " - " + m.score[1] : "VS"),
    teamBlock(m.away)
  );
  card.append(row, el("p", "place", m.stadium || "Stadium " + NA.toLowerCase()));
  if (m.note) card.append(el("p", "note", m.note));

  const link = el("a", "btn", hasScore(m) ? "Match report" : "Match details");
  link.href = (hasScore(m) ? "match-report.html" : "match-details.html") + "?match=" + m.id;
  card.append(link);
  return card;
}

// one big line of the fixtures list
export function matchRow(m, label, round) {
  const row = el("div", "row " + (hasScore(m) ? "played" : "upcoming"));
  const info = el("div", "info");
  info.append(el("p", "label", round ? "Round" : "Match"), el("p", "round", round || "Amical"));

  const when = el("div", "when");
  const p = dateParts(m.date);
  if (p) {
    when.append(el("p", "day", p.day), el("p", "month", p.month), el("p", "weekday", p.weekday + " - " + p.time));
  } else {
    when.append(el("p", "weekday", "Date " + NA.toLowerCase()));
  }
  row.append(info, matchCard(m, label), when);
  return row;
}

// small W / D / L dots. list = results from stats.js (oldest first)
export function formDots(list) {
  const box = el("div", "form");
  if (list.length === 0) {
    box.append(el("span", "form-none", "—"));
    return box;
  }
  list.forEach(function (r) {
    const dot = el("span", "fd " + r.res.toLowerCase(), r.res);
    dot.title = r.gf + " - " + r.ga + " vs " + TEAMS[r.opp].name;
    box.append(dot);
  });
  return box;
}

// "2d 04h 12m 09s" until a date (ms left)
export function countdownText(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const pad = function (n) { return String(n).padStart(2, "0"); };
  const d = Math.floor(s / 86400);
  return (d ? d + "d " : "") + pad(Math.floor(s / 3600) % 24) + "h " + pad(Math.floor(s / 60) % 60) + "m " + pad(s % 60) + "s";
}
