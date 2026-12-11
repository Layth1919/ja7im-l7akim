/* Player page: who he is, his team, the matches he played (from the lineups), his MOTM awards */
import { TEAMS, NA } from "./data.js";
import { el, badge, hasScore, formatDate } from "./ui.js";
import { allMatches, results } from "./stats.js";
import { allIds } from "./match.js";

const SITE_GREEN = "#2ee59d";
const pid = Number(new URLSearchParams(location.search).get("id"));
const box = document.getElementById("player");

// "Layth (c)" -> { name: "Layth", tags: ["C"] }
function cleanName(raw) {
  const tags = [];
  const name = raw.replace(/\s*\((c|gk)\)/gi, function (_, t) {
    tags.push(t.toLowerCase() === "c" ? "C" : "GK");
    return "";
  }).trim();
  return { name: name, tags: tags };
}

function teamOf(id) {
  return Object.keys(TEAMS).find(function (t) { return (TEAMS[t].players || []).includes(id); });
}

// the lineup file of a match, or null if there is none
async function lineup(matchId) {
  try {
    const res = await fetch(matchId + ".json");
    return res.ok ? await res.json() : null;
  } catch (e) {
    return null;
  }
}

async function start() {
  let player;
  try {
    const res = await fetch("players.json");
    player = (await res.json()).find(function (p) { return p.id === pid; });
  } catch (e) {
    player = null;
  }
  if (!player) {
    box.append(el("p", "empty", "Player not found."));
    return;
  }

  const teamId = teamOf(pid);
  const team = teamId ? TEAMS[teamId] : null;
  const colors = (team && team.colors) || [];
  box.style.setProperty("--team", colors[0] || SITE_GREEN);
  box.style.setProperty("--team-2", colors[1] || colors[0] || SITE_GREEN);

  const who = cleanName(player.name);
  document.title = who.name + " | جحيم الحكيم";

  // ---------- hero ----------
  const hero = el("div", "p-hero");
  const pic = el("img", "p-pic");
  pic.alt = "";
  pic.onerror = function () { pic.onerror = null; pic.src = "avatar.svg"; };
  pic.src = player.photo || "avatar.svg";

  const info = el("div", "p-info");
  const tagBox = el("div", "ptags");
  who.tags.forEach(function (t) {
    tagBox.append(el("span", "ptag " + t.toLowerCase(), t === "C" ? "Captain" : "Goalkeeper"));
  });
  info.append(el("h2", "p-name", who.name), tagBox);
  if (team) {
    const link = el("a", "p-team");
    link.href = "team.html?id=" + teamId;
    link.append(badge(teamId), el("span", "", team.name));
    info.append(link);
  }
  hero.append(pic, info);
  box.append(hero);

  // ---------- matches he played (his id is in the lineup) ----------
  const played = teamId ? results(teamId, allMatches()) : [];
  const lineups = await Promise.all(played.map(function (r) { return lineup(r.m.id); }));
  const apps = played.filter(function (r, i) {
    const l = lineups[i];
    return l && (allIds(l.team1).includes(pid) || allIds(l.team2).includes(pid));
  });

  const tiles = el("div", "p-tiles");
  const motmTile = el("span", "v", "…");
  [["Apps", apps.length, ""],
   ["Won", apps.filter(function (r) { return r.res === "W"; }).length, "w"],
   ["Drawn", apps.filter(function (r) { return r.res === "D"; }).length, "d"],
   ["Lost", apps.filter(function (r) { return r.res === "L"; }).length, "l"]
  ].forEach(function (t) {
    const tile = el("div", "p-tile " + t[2]);
    tile.append(el("span", "v", t[1]), el("span", "k", t[0]));
    tiles.append(tile);
  });
  const motm = el("div", "p-tile motm");
  motm.append(motmTile, el("span", "k", "MOTM ★"));
  tiles.append(motm);
  box.append(tiles);

  box.append(el("h2", "p-title", "Matches played"));
  if (apps.length === 0) {
    box.append(el("p", "empty", "No lineup with " + who.name + " yet"));
    motmTile.textContent = "0";
    return;
  }

  const list = el("div", "p-matches");
  const stars = {};
  apps.slice().reverse().forEach(function (r) {
    const row = el("a", "p-match");
    row.href = (hasScore(r.m) ? "match-report.html" : "match-details.html") + "?match=" + r.m.id;
    const opp = el("div", "p-opp");
    opp.append(badge(r.opp), el("span", "", TEAMS[r.opp].name));
    const star = el("span", "p-star", "");
    stars[r.m.id] = star;
    row.append(
      el("span", "p-date", r.m.date ? formatDate(r.m.date) : (r.m.round ? "Round " + r.m.round : "Amical")),
      opp,
      star,
      el("span", "p-score", r.gf + " - " + r.ga),
      el("span", "fd " + r.res.toLowerCase(), r.res)
    );
    list.append(row);
  });
  box.append(list);

  // ---------- MOTM: winners of the closed votes (Firebase) ----------
  let count = 0;
  try {
    const votes = await import("./votes.js");
    await Promise.all(apps.map(async function (r, i) {
      const l = lineups[played.indexOf(r)];
      const end = await votes.getEndTime(r.m.id);
      if (!end || Date.now() < end.getTime()) return;
      const ids = allIds(l.team1).concat(allIds(l.team2));
      const counts = await votes.getCounts(r.m.id, ids);
      const best = Math.max.apply(null, ids.map(function (x) { return counts[x] || 0; }));
      if (best > 0 && counts[pid] === best) {
        count++;
        stars[r.m.id].textContent = "★ MOTM";
      }
    }));
    motmTile.textContent = count;
  } catch (e) {
    motmTile.textContent = count || "—";
    motmTile.title = "Votes " + NA.toLowerCase();
  }
}

start();
