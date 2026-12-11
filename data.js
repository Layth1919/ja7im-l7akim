/* ============================================================
   DATA: houni tbaddel el fra9 wel matchet. El pages tet7ayen wa7adha.
   ============================================================ */

export const NA = "Not available";

// logo: esm fichier wala link (https://...). Feragh "" = awel 7arf mel esm.
// president: esm ra2is el nadi ("" = Not available)
// colors: el 2 alwen mta3 el fari9, mathalan ["#d4202a", "#ffffff"]
//         (el loun el awel howa li ya3mel el glow; [] = el a5dher mta3 el site)
// players: el id mta3 kol la3eb men players.json ([] = "Squad coming soon")
export const TEAMS = {
  garawich: {
    name: "القراويش", logo: "Garawich.png",
    president: "", colors: [],
    players: [9, 10, 11, 12, 13, 14, 15, 16, 19, 20]
  },
  louyouth: {
    name: "الليوث", logo: "louyouth.png",
    president: "", colors: [],
    players: [1, 2, 3, 4, 5, 6, 7, 8, 17, 18]
  },
  barahich: { name: "البراهيش", logo: "barahich.png", president: "", colors: [], players: [] },
  gawadir:  { name: "القوادير", logo: "gawadir.png",  president: "", colors: [], players: [] },
  daradir:  { name: "الدرادير", logo: "daradir.png",  president: "", colors: [], players: [] },
  hlou:     { name: "7lou F.C", logo: "hlou.png",     president: "", colors: [], players: [] }
};

/* ---------- MATCHET AMICAL (ma yod5louch fel classement) ----------
   date: "2026-11-20T21:30" wala "" ken ma na3rfouhech        */
const HAKIM = "الملعب الأولمبي بالحكيم";

export const FRIENDLIES = [
  { id: "match-1", home: "louyouth", away: "garawich", score: [0, 1], date: "2026-11-15T15:30", stadium: HAKIM },
  { id: "match-2", home: "garawich", away: "louyouth", score: [1, 0], date: "2026-11-20T21:30", stadium: HAKIM , note: "Aggregate: الليوث 0 - 2 القراويش"},
  { id: "friendly-3", home: "garawich", away: "barahich", score: [0, 2], date: "", stadium: HAKIM },
  { id: "friendly-4", home: "gawadir",  away: "daradir",  score: [0, 0], date: "", stadium: HAKIM },
  { id: "friendly-5", home: "louyouth", away: "hlou",     score: [3, 0], date: "", stadium: HAKIM },
  { id: "friendly-6", home: "barahich", away: "garawich", score: [0, 1], date: "", stadium: HAKIM , note: "Aggregate: البراهيش 2 - 1 القراويش" }
];

/* ---------- BOUTOULA ----------
   1) Ba3d el 9or3a 7ot el 6 fra9 b tartib el 9or3a, mathalan:
      export const DRAW = ["hlou", "garawich", "daradir", "louyouth", "gawadir", "barahich"];
      El 15 match yetsan3ou wa7adhom.                          */
export const DRAW = [];

/* 2) Kol ma youfa match, zid el score (w el date ken t7eb):
      "league-1": { score: [2, 1], date: "2026-12-15T18:00", stadium: "..." }
      Match mazel ma tel3abch: 7ot date w stadium blech score.
      lineups: true  = ywarri lineups/vote (lazem fichier league-1.json) */
export const LEAGUE_INFO = {
};

const SCHEDULE = [
  [[1, 6], [2, 5], [3, 4]],
  [[6, 4], [5, 3], [1, 2]],
  [[2, 6], [3, 1], [4, 5]],
  [[6, 5], [1, 4], [2, 3]],
  [[3, 6], [4, 2], [5, 1]]
];

export function leagueMatches() {
  if (DRAW.length !== 6) return [];
  return SCHEDULE.flatMap(function (round, r) {
    return round.map(function (pair, i) {
      const id = "league-" + (r * 3 + i + 1);
      return {
        id: id, round: r + 1,
        home: DRAW[pair[0] - 1], away: DRAW[pair[1] - 1],
        date: "", stadium: "",
        ...LEAGUE_INFO[id]
      };
    });
  });
}

export function findMatch(id) {
  return FRIENDLIES.concat(leagueMatches()).find(function (m) { return m.id === id; });
}
