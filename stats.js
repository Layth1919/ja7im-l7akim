/* Stats shared by standings.js and team.js
   3 / 1 / 0 points. Tie: points between the tied teams, then goal difference, then goals scored. */
import { TEAMS, FRIENDLIES, leagueMatches } from "./data.js";
import { hasScore } from "./ui.js";

function emptyRow(id) {
  return { id: id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
}

// one row per team, built from a list of played matches
export function table(matches) {
  const rows = {};
  Object.keys(TEAMS).forEach(function (id) { rows[id] = emptyRow(id); });
  matches.filter(hasScore).forEach(function (m) {
    [[m.home, m.score[0], m.score[1]], [m.away, m.score[1], m.score[0]]].forEach(function (s) {
      const r = rows[s[0]];
      if (!r) return;
      r.p++; r.gf += s[1]; r.ga += s[2];
      if (s[1] > s[2]) { r.w++; r.pts += 3; }
      else if (s[1] === s[2]) { r.d++; r.pts += 1; }
      else r.l++;
    });
  });
  return rows;
}

// championship table, sorted (index 0 = first place)
export function standings() {
  const played = leagueMatches().filter(hasScore);
  const rows = table(played);
  const list = Object.values(rows);

  // points taken only in the matches between teams with the same points
  list.forEach(function (r) {
    const between = played.filter(function (m) {
      return rows[m.home].pts === r.pts && rows[m.away].pts === r.pts;
    });
    r.direct = table(between)[r.id].pts;
  });

  return list.sort(function (a, b) {
    return b.pts - a.pts || b.direct - a.direct ||
      (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf;
  });
}

/* ---------- results & form ---------- */

// all the matches in time order: friendlies (in data.js order), then the championship by round
export function allMatches() {
  return FRIENDLIES.concat(leagueMatches());
}

// result of every played match of a team, oldest first
// -> [{ m, res: "W" | "D" | "L", gf, ga, opp }]
export function results(teamId, matches) {
  return matches.filter(function (m) {
    return hasScore(m) && (m.home === teamId || m.away === teamId);
  }).map(function (m) {
    const home = m.home === teamId;
    const gf = home ? m.score[0] : m.score[1];
    const ga = home ? m.score[1] : m.score[0];
    return { m: m, gf: gf, ga: ga, opp: home ? m.away : m.home, res: gf > ga ? "W" : gf < ga ? "L" : "D" };
  });
}

// last n results, oldest first (the newest is on the right)
export function form(teamId, matches, n) {
  return results(teamId, matches).slice(-(n || 5));
}

// head to head between 2 teams (all played matches, friendlies included)
export function headToHead(a, b) {
  const list = results(a, allMatches()).filter(function (r) { return r.opp === b; });
  const sum = { played: list.length, aWins: 0, bWins: 0, draws: 0, aGoals: 0, bGoals: 0, list: list };
  list.forEach(function (r) {
    sum.aGoals += r.gf; sum.bGoals += r.ga;
    if (r.res === "W") sum.aWins++; else if (r.res === "L") sum.bWins++; else sum.draws++;
  });
  return sum;
}

// list in time order (oldest first) -> matches still to play on top (the closest first),
// then the results, the newest on top
export function newestFirst(list) {
  const upcoming = list.filter(function (m) { return !hasScore(m); });
  const played = list.filter(hasScore).reverse();
  return upcoming.concat(played);
}
