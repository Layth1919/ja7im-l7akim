import { TEAMS } from "./data.js";
import { el, badge } from "./ui.js";

const grid = document.getElementById("grid");
Object.keys(TEAMS).forEach(function (id) {
  const card = el("a", "team-card");
  card.href = "team.html?id=" + id;
  card.append(badge(id), el("p", "", TEAMS[id].name));
  grid.append(card);
});
