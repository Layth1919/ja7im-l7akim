/* Standings: championship matches only (rules in stats.js) */
import { TEAMS, leagueMatches } from "./data.js";
import { el, badge, formDots } from "./ui.js";
import { standings, form } from "./stats.js";

const league = leagueMatches();

const body = document.getElementById("rows");
standings().forEach(function (r, i) {
  const tr = el("tr");
  const team = el("td", "club");
  const link = el("a");
  link.href = "team.html?id=" + r.id;
  link.append(badge(r.id), el("span", "", TEAMS[r.id].name));
  team.append(link);
  const diff = r.gf - r.ga;
  tr.append(el("td", "", i + 1), team);
  [r.p, r.w, r.d, r.l].forEach(function (v) { tr.append(el("td", "", v)); });
  tr.append(el("td", "", diff > 0 ? "+" + diff : diff), el("td", "pts", r.pts));
  const f = el("td", "form-col");
  f.append(formDots(form(r.id, league)));
  tr.append(f);
  body.append(tr);
});
