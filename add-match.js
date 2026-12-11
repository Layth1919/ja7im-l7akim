import { TEAMS, FRIENDLIES } from "./data.js";

const form = document.getElementById("form");
const homeSel = document.getElementById("home");
const awaySel = document.getElementById("away");
const dateInput = document.getElementById("date");
const timeInput = document.getElementById("time");
const stadiumSel = document.getElementById("stadium");
const otherBox = document.getElementById("otherBox");
const otherInput = document.getElementById("other");
const s1 = document.getElementById("s1");
const s2 = document.getElementById("s2");
const noteInput = document.getElementById("note");
const messageEl = document.getElementById("message");
const submitBtn = document.getElementById("submit");
const result = document.getElementById("result");
const summary = document.getElementById("summary");
const code = document.getElementById("code");
const steps = document.getElementById("steps");
const githubBox = document.getElementById("github");
const repoInput = document.getElementById("repo");
const branchInput = document.getElementById("branch");
const pathInput = document.getElementById("path");
const tokenInput = document.getElementById("token");
const forgetBtn = document.getElementById("forget");

function option(value, text) {
  const o = document.createElement("option");
  o.value = value;
  o.textContent = text;
  return o;
}

// ---------- teams: taken from data.js, so a new team appears here by itself ----------
[homeSel, awaySel].forEach(function (sel) {
  sel.append(option("", "Choose a team"));
  Object.keys(TEAMS).forEach(function (id) {
    sel.append(option(id, TEAMS[id].name));
  });
});

// ---------- stadiums: the ones already used in data.js + "other" ----------
const counts = {};
FRIENDLIES.forEach(function (m) {
  if (m.stadium) counts[m.stadium] = (counts[m.stadium] || 0) + 1;
});
const stadiums = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
// the most used stadium is the HAKIM constant of data.js
const HAKIM_TEXT = stadiums[0];

stadiums.forEach(function (s) { stadiumSel.append(option(s, s)); });
stadiumSel.append(option("__other", "Other..."), option("", "Not known yet"));

stadiumSel.addEventListener("change", function () {
  otherBox.hidden = stadiumSel.value !== "__other";
  if (!otherBox.hidden) otherInput.focus();
});

// ---------- GitHub settings: saved only in this browser ----------
const SAVE_KEY = "add-match-github";

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}");
    if (saved.repo) repoInput.value = saved.repo;
    if (saved.branch) branchInput.value = saved.branch;
    if (saved.path) pathInput.value = saved.path;
    if (saved.token) tokenInput.value = saved.token;
  } catch (error) {
    // nothing saved yet, or the browser blocks storage: the user types it again
  }
  // first time (no repo / no token): open the box
  githubBox.open = !(repoInput.value && tokenInput.value);
}

function saveSettings() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      repo: repoInput.value.trim(),
      branch: branchInput.value.trim(),
      path: pathInput.value.trim(),
      token: tokenInput.value.trim()
    }));
  } catch (error) {
    // storage blocked: it still works, the user will retype next time
  }
}

forgetBtn.addEventListener("click", function () {
  tokenInput.value = "";
  saveSettings();
  setMessage("Token removed from this device.");
  githubBox.open = true;
});

loadSettings();

// ---------- helpers ----------
function setMessage(text, kind) {
  messageEl.textContent = text;
  messageEl.className = "message" + (kind ? " " + kind : "");
}

// JSON.stringify gives a safe "text" with quotes
function q(text) {
  return JSON.stringify(text);
}

// text <-> base64 (UTF-8, so the Arabic names stay correct)
function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach(function (b) { binary += String.fromCharCode(b); });
  return btoa(binary);
}

function fromBase64(base64) {
  const binary = atob(base64.replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, function (c) { return c.charCodeAt(0); });
  return new TextDecoder().decode(bytes);
}

// next id, read from the real text of the file: friendly-7 if the biggest number is 6
function nextId(text) {
  let max = 0;
  const re = /id:\s*"(?:match|friendly)-(\d+)"/g;
  let m;
  while ((m = re.exec(text))) max = Math.max(max, parseInt(m[1], 10));
  return "friendly-" + (max + 1);
}

// puts the new line at the end of FRIENDLIES and returns the new text of the file
function insertLine(text, line) {
  const start = text.indexOf("export const FRIENDLIES = [");
  if (start === -1) throw new Error("NO_FRIENDLIES");
  const end = text.indexOf("\n];", start);
  if (end === -1) throw new Error("NO_END");

  // everything before the closing ]; must end with a comma before our line
  const before = text.slice(0, end).replace(/\s+$/, "");
  const comma = before.endsWith(",") || before.endsWith("[") ? "" : ",";
  return before + comma + "\n" + line + text.slice(end);
}

// runs the new text to be SURE data.js is still valid before anything is saved.
// Returns the FRIENDLIES list of that text.
function checkText(newText) {
  const body = newText.replace(/^\s*export\s+/gm, "");
  return new Function(body + "\n;return FRIENDLIES;")();
}

// ---------- GitHub ----------
function apiUrl(cfg) {
  const path = cfg.path.split("/").map(encodeURIComponent).join("/");
  return "https://api.github.com/repos/" + cfg.repo + "/contents/" + path;
}

function apiHeaders(cfg) {
  return {
    "Accept": "application/vnd.github+json",
    "Authorization": "Bearer " + cfg.token,
    "X-GitHub-Api-Version": "2022-11-28"
  };
}

// error with a code the submit handler turns into a clear message
function fail(code) {
  return new Error(code);
}

async function readFromGithub(cfg) {
  const response = await fetch(apiUrl(cfg) + "?ref=" + encodeURIComponent(cfg.branch), {
    headers: apiHeaders(cfg),
    cache: "no-store"
  });
  if (response.status === 401) throw fail("BAD_TOKEN");
  if (response.status === 403) throw fail("FORBIDDEN");
  if (response.status === 404) throw fail("NOT_FOUND");
  if (!response.ok) throw fail("GITHUB_" + response.status);

  const file = await response.json();
  if (file.type !== "file" || typeof file.content !== "string" || file.encoding !== "base64") {
    throw fail("NOT_A_FILE");
  }
  return { text: fromBase64(file.content), sha: file.sha };
}

async function writeToGithub(cfg, newText, sha, message) {
  const response = await fetch(apiUrl(cfg), {
    method: "PUT",
    headers: Object.assign({ "Content-Type": "application/json" }, apiHeaders(cfg)),
    body: JSON.stringify({
      message: message,
      content: toBase64(newText),
      sha: sha, // GitHub refuses if the file changed since we read it
      branch: cfg.branch
    })
  });
  if (response.status === 401) throw fail("BAD_TOKEN");
  if (response.status === 403 || response.status === 404) throw fail("FORBIDDEN");
  if (response.status === 409 || response.status === 422) throw fail("CHANGED");
  if (!response.ok) throw fail("GITHUB_" + response.status);
}

const ERRORS = {
  BAD_TOKEN: "The token is wrong or expired. Nothing was written.",
  FORBIDDEN: "The token is not allowed to change this repository (it needs Contents: Read and write). Nothing was written.",
  NOT_FOUND: "Repository, branch or file not found. Check the GitHub settings. Nothing was written.",
  NOT_A_FILE: "This path is not a file. Nothing was written.",
  CHANGED: "data.js changed on GitHub just now. Try again. Nothing was written.",
  NO_FRIENDLIES: "I can't find FRIENDLIES in this file. Nothing was written.",
  NO_END: "I can't find the end of FRIENDLIES in this file. Nothing was written."
};

// ---------- submit ----------
let busy = false;

form.addEventListener("submit", async function (event) {
  event.preventDefault();
  if (busy) return;
  result.hidden = true;

  // ===== 1) ALL the checks. If one fails: error message and NOTHING is written =====
  const home = homeSel.value;
  const away = awaySel.value;
  if (!home || !away) return setMessage("Choose the home and the away team.", "error");
  if (home === away) return setMessage("Home and away must be 2 different teams.", "error");

  const date = dateInput.value;
  const time = timeInput.value;
  if (time && !date) return setMessage("You chose a time, choose the date too.", "error");
  if (date && !time) return setMessage("You chose a date, choose the time too.", "error");

  let stadium = stadiumSel.value;
  if (stadium === "__other") {
    stadium = otherInput.value.trim();
    if (!stadium) return setMessage("Write the name of the stadium.", "error");
  }

  const hasS1 = s1.value !== "";
  const hasS2 = s2.value !== "";
  if (hasS1 !== hasS2) return setMessage("Fill both scores, or leave both empty.", "error");
  if (hasS1 && (Number(s1.value) < 0 || Number(s2.value) < 0)) {
    return setMessage("A score can't be negative.", "error");
  }

  const iso = date ? date + "T" + time : "";
  const twin = FRIENDLIES.find(function (m) {
    return m.home === home && m.away === away && m.date === iso;
  });
  if (twin) return setMessage("This match already exists in data.js (" + twin.id + ").", "error");

  const cfg = {
    repo: repoInput.value.trim(),
    branch: branchInput.value.trim(),
    path: pathInput.value.trim().replace(/^\/+/, ""),
    token: tokenInput.value.trim()
  };
  if (!/^[\w.-]+\/[\w.-]+$/.test(cfg.repo)) {
    githubBox.open = true;
    return setMessage("Repository must look like owner/name.", "error");
  }
  if (!cfg.branch || !cfg.path) {
    githubBox.open = true;
    return setMessage("Fill the branch and the file path.", "error");
  }
  if (!cfg.token) {
    githubBox.open = true;
    return setMessage("Paste your GitHub token.", "error");
  }

  busy = true;
  submitBtn.disabled = true;
  try {
    // ===== 2) read the REAL data.js from GitHub =====
    setMessage("Reading data.js from GitHub...");
    const file = await readFromGithub(cfg);

    // the file can be newer than the site: check the duplicate in the real file too
    const dup = new RegExp('home:\\s*"' + home + '"\\s*,\\s*away:\\s*"' + away + '"[^}]*date:\\s*"' + iso + '"');
    if (dup.test(file.text)) return setMessage("This match already exists in data.js.", "error");

    // ===== 3) build the line =====
    const id = nextId(file.text);
    const parts = ["id: " + q(id), "home: " + q(home), "away: " + q(away)];
    if (hasS1) parts.push("score: [" + Number(s1.value) + ", " + Number(s2.value) + "]");
    parts.push("date: " + q(iso));
    parts.push("stadium: " + (stadium === HAKIM_TEXT ? "HAKIM" : q(stadium)));
    const note = noteInput.value.trim();
    if (note) parts.push("note: " + q(note));
    const line = "  { " + parts.join(", ") + " },";

    // ===== 4) test the new text BEFORE saving =====
    const newText = insertLine(file.text, line);
    const oldList = checkText(file.text);
    const newList = checkText(newText);
    const last = newList[newList.length - 1];
    if (newList.length !== oldList.length + 1 || last.id !== id || last.home !== home || last.away !== away) {
      return setMessage("Safety check failed, nothing was written.", "error");
    }

    // ===== 5) save on GitHub (one commit) =====
    setMessage("Saving on GitHub...");
    await writeToGithub(cfg, newText, file.sha, "Add match: " + home + " vs " + away + " (" + id + ")");

    saveSettings(); // remember repo / token only after it worked
    form.reset();
    otherBox.hidden = true;
    setMessage("");
    summary.textContent = "Added ✓  " + TEAMS[home].name + " vs " + TEAMS[away].name +
      (date ? "  -  " + date + " " + time : "") + (stadium ? "  -  " + stadium : "");
    code.textContent = line;
    steps.textContent = "Commit done on " + cfg.repo + " (" + cfg.branch + "). " +
      "If the site uses GitHub Pages it shows the match in 1 or 2 minutes.";
    result.hidden = false;
  } catch (error) {
    const known = error && ERRORS[error.message];
    if (known) {
      setMessage(known, "error");
    } else if (error instanceof TypeError) {
      setMessage("No connection to GitHub. Nothing was written.", "error");
    } else {
      setMessage("Something went wrong, nothing was written.", "error");
    }
  } finally {
    busy = false;
    submitBtn.disabled = false;
  }
});
