import { getMatchId, loadMatch, allIds, getPlayer } from "./match.js";
import { getEndTime, getMyVote, saveVote, getCounts } from "./votes.js";

const matchId = getMatchId();

const votingView = document.getElementById("voting");
const winnerView = document.getElementById("winner");
const timerEl = document.getElementById("timer");
const messageEl = document.getElementById("message");

let match = null;
let players = {};
let endTime = null;
let timerId = null;
let finished = false;

// ---------- small message under the timer ----------
function showMessage(text) {
  messageEl.textContent = text;
  messageEl.classList.toggle("hidden", !text);
}

// something is wrong: hide the lists and explain
function fail(text) {
  document.querySelector(".timer").classList.add("hidden");
  document.querySelector(".teams").classList.add("hidden");
  showMessage(text);
}

// ---------- build the lists ----------
function createPlayerRow(player) {
  const li = document.createElement("li");
  li.className = "player";

  const img = document.createElement("img");
  img.className = "avatar";
  img.src = player.photo;
  img.alt = "";

  const name = document.createElement("span");
  name.className = "name";
  name.textContent = player.name;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "vote-btn";
  btn.dataset.id = player.id;
  btn.textContent = "Vote";

  li.append(img, name, btn);
  return li;
}

function renderTeam(number, team) {
  document.getElementById("logo-" + number).src = team.logo;
  document.getElementById("name-" + number).textContent = team.name;

  const list = document.getElementById("list-" + number);
  allIds(team).forEach(function (id) {
    list.appendChild(createPlayerRow(getPlayer(players, id)));
  });
}

// ---------- after a vote: lock all buttons, mark the chosen one ----------
function lockButtons(votedId) {
  document.querySelectorAll(".vote-btn").forEach(function (btn) {
    btn.disabled = true;
    if (btn.dataset.id === String(votedId)) {
      btn.classList.add("voted");
      btn.textContent = "Voted ✓";
    }
  });
}

// ---------- click on a Vote button ----------
votingView.addEventListener("click", async function (event) {
  const btn = event.target.closest(".vote-btn");
  if (!btn || btn.disabled || finished) return;
  if (Date.now() >= endTime) return;

  const playerId = Number(btn.dataset.id);
  btn.disabled = true;

  try {
    await saveVote(matchId, playerId);
    lockButtons(playerId);
    showMessage("");
  } catch (error) {
    // refused by Firebase (already voted / voting closed) or network problem
    let mine = null;
    try {
      mine = await getMyVote(matchId);
    } catch (e) {
      mine = null;
    }

    if (mine !== null) {
      lockButtons(mine);
      showMessage("You already voted in this match.");
    } else {
      btn.disabled = false;
      showMessage("Vote failed, please try again.");
    }
  }
});

// ---------- timer ----------
function pad(n) {
  return String(n).padStart(2, "0");
}

function formatTime(ms) {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return pad(h) + ":" + pad(m) + ":" + pad(s);
}

function tick() {
  const left = endTime - Date.now();

  if (left <= 0) {
    clearInterval(timerId);
    finished = true;
    showWinner(0);
    return;
  }

  timerEl.textContent = formatTime(left);
}

// ---------- winner page ----------
async function showWinner(attempt) {
  const ids = allIds(match.team1).concat(allIds(match.team2));

  let counts;
  try {
    counts = await getCounts(matchId, ids);
  } catch (error) {
    // Firebase only gives the results after endTime (its own clock), so try again in a moment
    if (attempt >= 12) {
      timerEl.textContent = "00:00:00";
      showMessage("Results are not available right now.");
      return;
    }
    timerEl.textContent = "00:00:00";
    showMessage("Counting votes...");
    setTimeout(function () {
      showWinner(attempt + 1);
    }, 5000);
    return;
  }

  showMessage("");

  // players with the most votes (more than one if it is a tie)
  let best = 0;
  let winners = [];
  ids.forEach(function (id) {
    const count = counts[id] || 0;
    if (count > best) {
      best = count;
      winners = [id];
    } else if (count === best && count > 0) {
      winners.push(id);
    }
  });

  if (winners.length > 0) {
    const first = getPlayer(players, winners[0]);

    document.getElementById("winner-photo").src = first.photo;
    document.getElementById("winner-name").textContent = winners
      .map(function (id) {
        return getPlayer(players, id).name;
      })
      .join(" / ");

    // team name only when there is one winner
    let teamName = "";
    if (winners.length === 1) {
      teamName = allIds(match.team1).includes(winners[0]) ? match.team1.name : match.team2.name;
    }
    document.getElementById("winner-team").textContent = teamName;
    document.getElementById("winner-votes").textContent = best + (best === 1 ? " vote" : " votes");
  } else {
    document.getElementById("winner-name").textContent = "No votes";
    document.getElementById("winner-team").textContent = "";
    document.getElementById("winner-votes").textContent = "";
  }

  votingView.classList.add("hidden");
  winnerView.classList.remove("hidden");
}

// ---------- start ----------
async function start() {
  if (!matchId) {
    fail("Match not found.");
    return;
  }

  try {
    const data = await loadMatch(matchId);
    match = data.match;
    players = data.players;
    endTime = await getEndTime(matchId);
  } catch (error) {
    fail("Could not load this match (open the site with a local server, not by double-clicking the file).");
    return;
  }

  if (!endTime) {
    fail("Voting is not open for this match.");
    return;
  }

  renderTeam(1, match.team1);
  renderTeam(2, match.team2);

  // already voted from this browser? lock the buttons
  try {
    const mine = await getMyVote(matchId);
    if (mine !== null) lockButtons(mine);
  } catch (error) {
    // ignore: the buttons stay active
  }

  tick();
  if (!finished) {
    timerId = setInterval(tick, 1000);
  }
}

start();
