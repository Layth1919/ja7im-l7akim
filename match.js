/* ============================================================
   Shared helpers: used by match-report.js, lineups.js and motm.js
   ============================================================ */

export const ROLES = ["gk", "def", "mid", "att"];

// reads ?match=match-1 from the address of the page
export function getMatchId() {
  const id = new URLSearchParams(window.location.search).get("match");
  return id && /^[a-zA-Z0-9_-]+$/.test(id) ? id : null;
}

// loads <matchId>.json and players.json
// returns { match, players }  (players is an object: id -> player)
export async function loadMatch(matchId) {
  const responses = await Promise.all([
    fetch(matchId + ".json"),
    fetch("players.json")
  ]);

  if (!responses[0].ok || !responses[1].ok) {
    throw new Error("match or players file not found");
  }

  const match = await responses[0].json();
  const list = await responses[1].json();

  const players = {};
  list.forEach(function (player) {
    players[player.id] = player;
  });

  return { match: match, players: players };
}

// ids of a team for one role: gk is a number, def/mid/att are arrays
export function idsOf(team, role) {
  return [].concat(team[role] === undefined ? [] : team[role]);
}

// all the player ids of a team
export function allIds(team) {
  return ROLES.flatMap(function (role) {
    return idsOf(team, role);
  });
}

// a player from players.json (fallback if the id is missing)
export function getPlayer(players, id) {
  return players[id] || { id: id, name: "?", photo: "avatar.svg" };
}

// "2026-11-15T15:30:00+01:00" -> "Dim 15 Nov - 15:30"
const DAYS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
const MONTHS = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];

export function formatDate(iso) {
  const d = new Date(iso);
  const pad = function (n) {
    return String(n).padStart(2, "0");
  };
  return (
    DAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()] +
    " - " + pad(d.getHours()) + ":" + pad(d.getMinutes())
  );
}
