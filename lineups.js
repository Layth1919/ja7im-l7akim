import { ROLES, getMatchId, loadMatch, idsOf, getPlayer } from "./match.js";

const matchId = getMatchId();
const pitch = document.getElementById("pitch");

// one player on the pitch
// teamNumber: 1 (left) or 2 (right) / role: gk, def, mid, att
// index + count: place of the player in his line (to spread them vertically)
function createPlayer(teamNumber, role, index, count, player) {
  const div = document.createElement("div");
  div.className = "player t" + teamNumber + " " + role;

  // vertical position: 1 player = middle, 3 players = 20% / 50% / 80%
  const step = count > 1 ? Math.min(30, 70 / (count - 1)) : 0;
  div.style.top = 50 + (index - (count - 1) / 2) * step + "%";

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.style.backgroundImage = 'url("' + player.photo + '")';

  const name = document.createElement("span");
  name.textContent = player.name;

  div.append(avatar, name);
  return div;
}

function renderTeam(teamNumber, team, players) {
  ROLES.forEach(function (role) {
    const ids = idsOf(team, role);
    ids.forEach(function (id, index) {
      pitch.appendChild(createPlayer(teamNumber, role, index, ids.length, getPlayer(players, id)));
    });
  });
}

async function start() {
  if (!matchId) return;

  let data;
  try {
    data = await loadMatch(matchId);
  } catch (e) {
    return;
  }

  const match = data.match;

  document.getElementById("logo-1").src = match.team1.logo;
  document.getElementById("name-1").textContent = match.team1.name;
  document.getElementById("logo-2").src = match.team2.logo;
  document.getElementById("name-2").textContent = match.team2.name;

  renderTeam(1, match.team1, data.players);
  renderTeam(2, match.team2, data.players);
}

start();
