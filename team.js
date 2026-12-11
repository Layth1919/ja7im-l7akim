/* Team page: identity, general stats, championship stats, squad, matches */
import { TEAMS, FRIENDLIES, leagueMatches, NA } from "./data.js";
import { el, badge, matchRow, hasScore, formDots } from "./ui.js";
import { table, standings, form, newestFirst } from "./stats.js";

const id = new URLSearchParams(location.search).get("id");
const box = document.getElementById("team");
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const SITE_GREEN = "#2ee59d";

function render(team) {
  document.title = team.name + " | جحيم الحكيم";
  const colors = team.colors || [];
  box.style.setProperty("--team", colors[0] || SITE_GREEN);
  box.style.setProperty("--team-2", colors[1] || colors[0] || SITE_GREEN);

  const mine = function (m) { return m.home === id || m.away === id; };
  const league = leagueMatches().filter(mine);
  const all = FRIENDLIES.filter(mine).concat(league); // oldest first

  // ---------- top: identity + 2 stat boxes ----------
  const layout = el("div", "team-layout");
  layout.append(identityBox(team, all), statBox("General", "All matches", table(all)[id]));

  const ranked = league.some(hasScore);
  const rank = ranked ? standings().findIndex(function (r) { return r.id === id; }) + 1 : 0;
  layout.append(statBox("Championship", rank ? ordinal(rank) + " in the table" : "Not started yet",
    table(league)[id], rank));
  box.append(layout);

  // ---------- squad ----------
  const players = team.players || [];
  const toggle = el("button", "squad-btn");
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", "squad");
  toggle.append(el("span", "", "Players list"), el("span", "count", players.length || "—"), el("span", "chev", "▾"));

  const panel = el("div", "squad");
  panel.id = "squad";
  panel.hidden = true;
  toggle.addEventListener("click", function () {
    const open = panel.hidden;
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (open) panel.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "nearest" });
  });
  box.append(toggle, panel);
  fillSquad(panel, players);

  // ---------- matches ----------
  box.append(el("h2", "matches-title", "Matches"));
  if (all.length === 0) box.append(el("p", "empty", NA));
  newestFirst(all).forEach(function (m) {
    box.append(matchRow(m, m.round ? (hasScore(m) ? "Full time" : "Upcoming") : "Amical", m.round));
  });

  // boxes come in one after the other, then the numbers and rings start
  layout.querySelectorAll(".tbox").forEach(function (b, i) {
    b.style.setProperty("--delay", i * 140 + "ms");
  });
  requestAnimationFrame(function () {
    layout.classList.add("in");
    layout.querySelectorAll(".stat-box").forEach(function (b, i) {
      setTimeout(function () { animate(b); }, calm ? 0 : 250 + i * 140);
    });
  });
}

function identityBox(team, matches) {
  const b = el("div", "tbox identity");
  const top = el("div", "id-top");
  const stripes = el("div", "stripes");
  const formBox = el("div", "team-form");
  formBox.append(el("p", "label", "Last 5"), formDots(form(id, matches)));
  top.append(badge(id), el("h2", "team-name", team.name), stripes, formBox);

  const pres = el("div", "president");
  pres.append(el("p", "label", "President"), el("p", "who" + (team.president ? "" : " na"), team.president || NA));
  b.append(top, pres);
  return b;
}

// r = { p, w, d, l, gf, ga }
function statBox(title, sub, r, rank) {
  const b = el("div", "tbox stat-box");
  const head = el("div", "box-head");
  const titles = el("div");
  titles.append(el("h3", "", title), el("p", "sub", sub));
  head.append(titles);
  if (rank) {
    const pill = el("div", "rank");
    pill.append(el("span", "num", "#" + rank), el("span", "", "rank"));
    head.append(pill);
  }

  const body = el("div", "box-body");
  const nums = el("div", "nums");
  const tiles = el("div", "tiles");
  [["Played", r.p], ["Won", r.w], ["Drawn", r.d], ["Lost", r.l]].forEach(function (t, i) {
    const tile = el("div", "tile t" + i);
    tile.append(countNode("v", t[1]), el("span", "k", t[0]));
    tiles.append(tile);
  });

  const goals = el("div", "goals");
  const diff = r.gf - r.ga;
  goals.append(goalNode("Scored", r.gf), goalNode("Conceded", r.ga),
    el("span", "diff " + (diff > 0 ? "pos" : diff < 0 ? "neg" : ""), (diff > 0 ? "+" : "") + diff));
  nums.append(tiles, goals);

  const pct = r.p ? Math.round((r.w / r.p) * 100) : 0;
  body.append(nums, ring(pct, r.p));
  b.append(head, body);
  return b;
}

function goalNode(label, value) {
  const g = el("div", "goal");
  g.append(countNode("v", value), el("span", "k", label));
  return g;
}

function countNode(cls, value) {
  const n = el("span", cls + " count-up", calm ? String(value) : "0");
  n.dataset.to = value;
  return n;
}

const R = 52;
const CIRC = 2 * Math.PI * R;
let gradId = 0;

function ring(pct, played) {
  const wrap = el("div", "ring");
  const gid = "ring-grad-" + gradId++;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 120 120");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML =
    '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" class="s1"/><stop offset="1" class="s2"/></linearGradient></defs>' +
    '<circle class="track" cx="60" cy="60" r="' + R + '"/>' +
    '<circle class="arc" cx="60" cy="60" r="' + R + '" stroke="url(#' + gid + ')" ' +
    'stroke-dasharray="' + CIRC + '" stroke-dashoffset="' + (calm ? CIRC * (1 - pct / 100) : CIRC) + '"/>';
  svg.querySelector(".arc").dataset.pct = pct;

  const label = el("div", "ring-label");
  const val = el("p", "pct");
  val.append(countNode("v", pct), el("span", "unit", "%"));
  label.append(val, el("p", "k", played ? "Win rate" : "No games"));
  wrap.append(svg, label);
  wrap.setAttribute("role", "img");
  wrap.setAttribute("aria-label", "Win rate " + pct + "%");
  return wrap;
}

function animate(b) {
  if (calm) return;
  const arc = b.querySelector(".arc");
  arc.style.strokeDashoffset = CIRC * (1 - arc.dataset.pct / 100);

  const nodes = b.querySelectorAll(".count-up");
  const start = performance.now();
  const DUR = 1200;
  function step(now) {
    const t = Math.min(1, (now - start) / DUR);
    const e = 1 - Math.pow(1 - t, 3);
    nodes.forEach(function (n) { n.textContent = Math.round(Number(n.dataset.to) * e); });
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

async function fillSquad(panel, ids) {
  if (ids.length === 0) {
    panel.append(el("p", "empty soon-squad", "Squad coming soon"));
    return;
  }
  let byId = {};
  try {
    const res = await fetch("players.json");
    if (!res.ok) throw new Error();
    (await res.json()).forEach(function (p) { byId[p.id] = p; });
  } catch (e) {
    panel.append(el("p", "empty", "Players " + NA.toLowerCase()));
    return;
  }

  const grid = el("div", "squad-grid");
  ids.forEach(function (pid, i) {
    const p = byId[pid] || { name: "?", photo: "avatar.svg" };
    const card = el("a", "player-card");
    card.href = "player.html?id=" + pid;
    card.style.setProperty("--i", i);

    const img = el("img", "pic");
    img.alt = "";
    img.loading = "lazy";
    img.onerror = function () { img.onerror = null; img.src = "avatar.svg"; };
    img.src = p.photo || "avatar.svg";

    // "Layth (c)" -> name "Layth" + tag C, "Chamo (GK)" -> tag GK
    const tags = [];
    const name = p.name.replace(/\s*\((c|gk)\)/gi, function (_, t) {
      tags.push(t.toLowerCase() === "c" ? "C" : "GK");
      return "";
    }).trim();

    const tagBox = el("div", "ptags");
    tags.forEach(function (t) { tagBox.append(el("span", "ptag " + t.toLowerCase(), t)); });
    card.append(img, el("p", "pname", name), tagBox);
    grid.append(card);
  });
  panel.append(grid);
}

function ordinal(n) {
  return n + (n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th");
}

// start (at the end, so every constant above is ready)
if (!Object.hasOwn(TEAMS, id)) {
  box.append(el("p", "empty", "Team not found."));
} else {
  render(TEAMS[id]);
}
