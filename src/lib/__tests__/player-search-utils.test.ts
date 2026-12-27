import assert from "node:assert/strict";
import {
  editDistanceLeq1,
  filterAndRankPlayers,
  normalizeSearchText,
  scorePlayerMatch,
  tokenizeSearch,
  type PlayerSearchFields,
} from "../player-search-utils";

// 1. normalizeSearchText y tokenizeSearch
assert.equal(normalizeSearchText("José Alejandro Rondón"), "jose alejandro rondon");
assert.equal(normalizeSearchText("  ¿Erick-Leal?  "), "erick leal");
assert.deepEqual(tokenizeSearch("Víctor Bericoto (CAR)"), ["victor", "bericoto", "car"]);

// 2. editDistanceLeq1 (sustitución, inserción, borrado, transposición y >1)
assert.equal(editDistanceLeq1("bericoto", "bericoto"), true);
assert.equal(editDistanceLeq1("berricoto", "bericoto"), true); // inserción
assert.equal(editDistanceLeq1("fermn", "fermin"), true); // borrado
assert.equal(editDistanceLeq1("rondan", "rondon"), true); // sustitución
assert.equal(editDistanceLeq1("lela", "leal"), true); // transposición adyacente
assert.equal(editDistanceLeq1("bericoto", "berXXXto"), false);
assert.equal(editDistanceLeq1("ab", "abcd"), false);

// 3. scorePlayerMatch y filterAndRankPlayers
const samplePlayers: Array<PlayerSearchFields & { id: number }> = [
  {
    id: 1,
    name: "José Alejandro Rondón",
    teamAbbr: "CAR",
    teamName: "Leones del Caracas",
    subtitle: "CAR • 32 JJ • .310 AVG • 7 HR",
    role: "batter",
    isLeones: true,
  },
  {
    id: 2,
    name: "Víctor Bericoto",
    teamAbbr: "CAR",
    teamName: "Leones del Caracas",
    subtitle: "CAR • 28 JJ • .295 AVG • 5 HR",
    role: "batter",
    isLeones: true,
  },
  {
    id: 3,
    name: "Erick Leal",
    teamAbbr: "CAR",
    teamName: "Leones del Caracas",
    subtitle: "CAR • 10 JJ • 45.0 IP • 42 K • 3.20 ERA",
    role: "pitcher",
    isLeones: true,
  },
  {
    id: 4,
    name: "Freddy Fermín",
    teamAbbr: "CAR",
    teamName: "Leones del Caracas",
    subtitle: "CAR • 30 JJ • .335 AVG • 4 HR",
    role: "batter",
    isLeones: true,
  },
  {
    id: 5,
    name: "Carlos Rondón",
    teamAbbr: "MAG",
    teamName: "Navegantes del Magallanes",
    subtitle: "MAG • 18 JJ • .260 AVG • 1 HR",
    role: "batter",
    isLeones: false,
  },
  {
    id: 6,
    name: "Leal Otro",
    teamAbbr: "ANZ",
    teamName: "Caribes de Anzoátegui",
    subtitle: "ANZ • 8 JJ • 22.0 IP • 4.10 ERA",
    role: "pitcher",
    isLeones: false,
  },
];

// Consulta vacía preserva orden y respeta límite
assert.deepEqual(
  filterAndRankPlayers(samplePlayers, "", (p) => p, 3).map((p) => p.id),
  [1, 2, 3]
);

// Saltar segundo nombre + sin acentos
assert.equal(
  filterAndRankPlayers(samplePlayers, "jose rondon", (p) => p, 5)[0]?.id,
  1
);

// Orden invertido ("Rondon Jose")
assert.equal(
  filterAndRankPlayers(samplePlayers, "Rondon Jose", (p) => p, 5)[0]?.id,
  1
);

// Nombre + equipo ("Leal CAR" y "Bericoto Leones")
assert.deepEqual(
  filterAndRankPlayers(samplePlayers, "Leal CAR", (p) => p, 5).map((p) => p.id),
  [3]
);
assert.deepEqual(
  filterAndRankPlayers(samplePlayers, "Bericoto Leones", (p) => p, 5).map((p) => p.id),
  [2]
);

// Fuzzy typo de 1 letra
assert.equal(
  filterAndRankPlayers(samplePlayers, "berricoto", (p) => p, 5)[0]?.id,
  2
);
assert.equal(
  filterAndRankPlayers(samplePlayers, "fermn", (p) => p, 5)[0]?.id,
  4
);

// Sinónimos de rol
const pitchers = filterAndRankPlayers(samplePlayers, "lanzador car", (p) => p, 10);
assert.deepEqual(
  pitchers.map((p) => p.id),
  [3]
);
const batters = filterAndRankPlayers(samplePlayers, "bateador fermin", (p) => p, 10);
assert.deepEqual(
  batters.map((p) => p.id),
  [4]
);

// Prioridad Leones sobre otro equipo ante mismo apellido
const rondons = filterAndRankPlayers(samplePlayers, "rondon", (p) => p, 5);
assert.equal(rondons[0]?.id, 1);
assert.equal(rondons[1]?.id, 5);

// Ranking: coincidencia exacta > empieza por > subcadena
assert.ok(
  scorePlayerMatch("Erick Leal", samplePlayers[2]) >
    scorePlayerMatch("Erick", samplePlayers[2])
);
assert.equal(scorePlayerMatch("noexiste", samplePlayers[0]), 0);

console.log("player-search-utils.test.ts: ALL PASSED");
