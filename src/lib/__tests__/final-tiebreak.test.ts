import assert from "node:assert/strict";
import { test } from "node:test";
import { computeMagicNumbersReport } from "@/lib/magic-numbers-engine";
import type { TeamStanding } from "@/types/sports";
import type { PlayedRegularGame } from "@/types/magic-numbers";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StandingsTable } from "@/components/standings/standings-table";
import { MagicNumbersCard } from "@/components/standings/magic-numbers-card";

const ids = [695, 693, 699, 698, 692, 696, 694, 697];
function standings(wins: number[], games = 56): TeamStanding[] {
  return wins.map((w, i) => ({
    teamId: ids[i], teamName: String(ids[i]), abbreviation: String(ids[i]), logoUrl: "/logo.png",
    gamesPlayed: games, wins: w, losses: games - w, pct: w / games, gamesBack: "-",
    runsScored: 300 + i, runsAllowed: 300, runDifferential: i,
    homeRecord: "", awayRecord: "", streak: "", last10: "", pythagoreanPct: .5,
    expectedWins: w, expectedLosses: games - w, eloRating: 1500,
  }));
}
function report(rows: TeamStanding[], playedGames: PlayedRegularGame[] = []) {
  return computeMagicNumbersReport({ season: 2026, standings: rows, playedGames,
    scheduledGames: [], todayDate: "2026-12-28", nSimulations: 0 });
}

test("empate sexto/séptimo: ninguno clasifica ni queda eliminado por diferencial", () => {
  const result = report(standings([33, 32, 30, 29, 28, 26, 26, 20]));
  assert.equal(result.isSeasonCompleted, true);
  for (const id of [696, 694]) {
    const team = result.byTeamId[id];
    assert.equal(team.milestones.top6.status, "pending_tiebreak");
    assert.equal(team.milestones.top6.clinchProbability, null);
    assert.equal(team.bestPossibleRank, 6);
    assert.equal(team.worstPossibleRank, 7);
    assert.equal(team.compactTop4.display, "DES");
  }
  assert.equal(result.byTeamId[692].milestones.top6.status, "clinched");
  assert.equal(result.byTeamId[697].milestones.top6.status, "eliminated");
  const html = renderToStaticMarkup(createElement(StandingsTable, {
    standings: standings([33, 32, 30, 29, 28, 26, 26, 20]),
    magicByTeamId: result.byTeamId, isSeasonCompleted: true,
  }));
  assert.match(html, /Desempate pendiente en el terreno/);
  assert.match(html, />DES</);
  const magic = renderToStaticMarkup(createElement(MagicNumbersCard, { report: result }));
  assert.match(magic, />DES</);
});

test("calendario vacío antes de 56 juegos no cierra temporada", () => {
  const result = report(standings([31, 31, 28, 26, 25, 26, 22, 19], 52));
  assert.equal(result.isSeasonCompleted, false);
  assert.equal(result.remainingLeagueGames, 16);
  assert.equal(result.scheduleIncomplete, true);
  assert.equal(result.byTeamId[698].gamesRemaining, 4);
});

test("empate cuarto/quinto sin historial completo queda pendiente, no se decide con diferencial", () => {
  const result = report(standings([32, 34, 30, 28, 28, 27, 24, 21]));
  for (const id of [698, 692]) {
    assert.equal(result.byTeamId[id].milestones.top4.status, "pending_tiebreak");
    assert.equal(result.byTeamId[id].milestones.top6.status, "clinched");
  }
});

// Dos historiales de 56 juegos con ocho encuentros particulares, fechas
// inequívocas y el último triunfo en el ordinal especificado.
function histories(lastA: number, lastB: number, headWinsA = 4): PlayedRegularGame[] {
  const a = 698, b = 692;
  const date = (i: number) => new Date(Date.UTC(2026, 9, 12 + i)).toISOString().slice(0, 10);
  const games = Array.from({length: 8}, (_, i) => ({
    date: date(i), homeTeamId: a, awayTeamId: b,
    homeScore: i < headWinsA ? 3 : 2, awayScore: i < headWinsA ? 2 : 3,
  }));
  for (const [id, headWins, last] of [[a, headWinsA, lastA], [b, 8-headWinsA, lastB]]) {
    for (let i = 9; i <= 56; i++) {
      const win = i < 9 + 27 - headWins || i === last;
      games.push({ date: date(i-1), homeTeamId: id, awayTeamId: 695,
        homeScore: win ? 3 : 2, awayScore: win ? 2 : 3 });
    }
  }
  return games;
}

test("§1.04.1(a): La Guaira llega a 28 triunfos antes de Zulia aun con menor diferencial", () => {
  const rows = standings([32, 34, 30, 28, 28, 27, 24, 21]);
  const result = report(rows, histories(54, 55));
  assert.equal(result.byTeamId[698].currentRank, 4);
  assert.equal(result.byTeamId[698].milestones.top4.status, "clinched");
  assert.equal(result.byTeamId[692].currentRank, 5);
  assert.equal(result.byTeamId[692].milestones.top4.status, "eliminated");
  assert.equal(result.byTeamId[692].compactTop4.display, "COM");
  // La tabla recibe filas originalmente ordenadas con Zulia por delante.
  const inverted = [...rows].sort((a, b) => b.wins - a.wins || b.runDifferential - a.runDifferential);
  const html = renderToStaticMarkup(createElement(StandingsTable, {
    standings: inverted, magicByTeamId: result.byTeamId, isSeasonCompleted: true,
  }));
  assert.ok(html.indexOf('alt="698"') < html.indexOf('alt="692"'));
});

test("§1.04.1(b): mismo ordinal, la serie particular prevalece sobre diferencial general", () => {
  const result = report(standings([32, 34, 30, 28, 28, 27, 24, 21]), histories(56, 56, 5));
  assert.equal(result.byTeamId[698].currentRank, 4);
  assert.equal(result.byTeamId[698].milestones.top4.status, "clinched");
  assert.equal(result.byTeamId[692].currentRank, 5);
});

test("historial parcial no decide el desempate", () => {
  const result = report(standings([32, 34, 30, 28, 28, 27, 24, 21]), histories(54, 55).slice(0, -1));
  assert.equal(result.byTeamId[698].milestones.top4.status, "pending_tiebreak");
  assert.equal(result.byTeamId[692].milestones.top4.status, "pending_tiebreak");
});

test("doble cartelera de orden desconocido no inventa cuál club llegó antes", () => {
  const games = histories(55, 55);
  const lastA = games.filter(g => g.homeTeamId === 698 && g.awayTeamId === 695).at(-1)!;
  const previousA = games.filter(g => g.homeTeamId === 698 && g.awayTeamId === 695).at(-2)!;
  lastA.date = previousA.date; // Un triunfo y una derrota el mismo día; faltan horas.
  const result = report(standings([32, 34, 30, 28, 28, 27, 24, 21]), games);
  assert.equal(result.byTeamId[698].milestones.top4.status, "pending_tiebreak");
  assert.equal(result.byTeamId[692].milestones.top4.status, "pending_tiebreak");
});

test("un mejor sembrado no elimina al rival empatado en sexto", () => {
  const rows = standings([33, 32, 30, 29, 28, 26, 26, 20]);
  const games = histories(54, 55).map(g => ({ ...g,
    homeTeamId: g.homeTeamId === 698 ? 696 : 694,
    awayTeamId: g.awayTeamId === 692 ? 694 : g.awayTeamId,
  }));
  // Convertir dos triunfos no particulares de cada club en derrotas, sin
  // cambiar el orden de su último triunfo. Cada uno queda 26–30.
  for (const id of [696, 694]) {
    const wins = games.filter(g => g.homeTeamId === id && g.awayTeamId === 695 && g.homeScore > g.awayScore);
    for (const g of wins.slice(0, 2)) [g.homeScore, g.awayScore] = [g.awayScore, g.homeScore];
  }
  const result = report(rows, games);
  assert.equal(result.byTeamId[696].milestones.top6.status, "pending_tiebreak");
  assert.equal(result.byTeamId[694].milestones.top6.status, "pending_tiebreak");
});

test("temporadas posteriores (season >= 2026) también resuelven empates de dos clubes", () => {
  const rows = standings([32, 34, 30, 28, 28, 27, 24, 21]);
  const games = histories(54, 55).map(g => ({ ...g, date: g.date.replace(/^2026-/, "2027-") }));
  const result = computeMagicNumbersReport({
    season: 2027,
    standings: rows,
    playedGames: games,
    scheduledGames: [],
    todayDate: "2027-12-28",
    nSimulations: 0,
  });
  assert.equal(result.isSeasonCompleted, true);
  assert.equal(result.byTeamId[698].currentRank, 4);
  assert.equal(result.byTeamId[698].milestones.top4.status, "clinched");
  assert.equal(result.byTeamId[692].currentRank, 5);
  assert.equal(result.byTeamId[692].milestones.top4.status, "eliminated");
});

