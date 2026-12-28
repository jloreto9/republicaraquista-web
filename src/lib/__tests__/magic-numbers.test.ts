import assert from "node:assert/strict";
import fullCalendarData from "@/data/lvbp_full_calendar_2026_27.json";
import { FullCalendarGame } from "@/types/calendar";
import { TeamStanding } from "@/types/sports";
import { DatedScheduledGame, PlayedRegularGame } from "@/types/magic-numbers";
import {
  TOTAL_LVBP_REGULAR_GAMES,
  computeMagicNumbersReport,
  formatDateWindow,
  formatShortSpanishDate,
} from "@/lib/magic-numbers-engine";

function makeStanding(
  teamId: number,
  teamName: string,
  abbreviation: string,
  wins: number,
  losses: number,
  runDifferential = 0,
  eloRating = 1500
): TeamStanding {
  const gamesPlayed = wins + losses;
  return {
    teamId,
    teamName,
    abbreviation,
    logoUrl: `https://example.com/${teamId}.png`,
    gamesPlayed,
    wins,
    losses,
    pct: gamesPlayed > 0 ? wins / gamesPlayed : 0,
    gamesBack: "-",
    runsScored: 200 + Math.max(0, runDifferential),
    runsAllowed: 200 + Math.max(0, -runDifferential),
    runDifferential,
    homeRecord: "0-0",
    awayRecord: "0-0",
    streak: "-",
    last10: "5-5",
    pythagoreanPct: 0.5,
    expectedWins: wins,
    expectedLosses: losses,
    eloRating,
  };
}

function buildMidLateStandings(): TeamStanding[] {
  // 8 equipos LVBP cerca del cierre de la ronda regular (56 juegos)
  return [
    makeStanding(693, "Cardenales de Lara", "LAR", 34, 16, 48, 1580),       // 1° max=40
    makeStanding(695, "Leones del Caracas", "CAR", 31, 19, 30, 1550),       // 2° max=37
    makeStanding(699, "Tigres de Aragua", "ARA", 29, 21, 18, 1525),         // 3° max=35
    makeStanding(696, "Navegantes del Magallanes", "MAG", 27, 23, 10, 1510),// 4° max=33
    makeStanding(692, "Águilas del Zulia", "ZUL", 25, 25, -4, 1495),        // 5° max=31
    makeStanding(697, "Bravos de Margarita", "MAR", 23, 27, -15, 1475),     // 6° max=29
    makeStanding(694, "Caribes de Anzoátegui", "ANZ", 20, 30, -32, 1450),   // 7° max=26
    makeStanding(698, "Tiburones de La Guaira", "LAG", 11, 39, -55, 1415),  // 8° max=17
  ];
}

function runTests() {
  // 1. Constante y formateo de fechas en español
  assert.equal(TOTAL_LVBP_REGULAR_GAMES, 56);
  assert.equal(formatShortSpanishDate("2026-12-20"), "20 Dic");
  assert.equal(formatShortSpanishDate("2026-10-05"), "5 Oct");
  assert.equal(formatDateWindow("2026-12-18", "2026-12-22"), "18–22 Dic");
  assert.equal(formatDateWindow("2026-12-20", "2026-12-20"), "20 Dic");
  assert.equal(formatDateWindow("2026-11-29", "2026-12-03"), "29 Nov – 3 Dic");

  // 2. Los 4 hitos (1° Lugar, Top 4, Top 5, Top 6) + 5to persiguiendo al 4to + clinched/eliminated
  {
    const standings = buildMidLateStandings();
    const dummyScheduled: DatedScheduledGame[] = [
      { date: "2026-12-20", homeTeamId: 693, awayTeamId: 695 },
    ];
    const report = computeMagicNumbersReport({
      season: 2026,
      standings,
      playedGames: [],
      scheduledGames: dummyScheduled,
      todayDate: "2026-12-18",
      nSimulations: 0,
    });

    assert.equal(report.isSeasonCompleted, false);
    assert.equal(report.teams.length, 8);

    const lar = report.byTeamId[693];
    // LAR (34-16, max=40): 1° rival maxWins es CAR (37) -> M_1 = 37 + 1 - 34 = 4
    assert.equal(lar.milestones.firstPlace.status, "alive");
    assert.equal(lar.milestones.firstPlace.magicNumber, 4);
    assert.equal(lar.milestones.firstPlace.selfControlled, true);
    assert.equal(lar.milestones.firstPlace.requiredWinsAlone, 4);
    // LAR Top 4: 4° rival (ordenando por maxWins desc) es ZUL (max=31) -> 31 + 1 - 34 = -2 -> clinched!
    assert.equal(lar.milestones.top4.status, "clinched");
    assert.equal(lar.milestones.top4.magicNumber, 0);
    assert.equal(lar.milestones.top4.eliminationNumber, null);
    assert.equal(lar.compactTop4.display, "✓");
    assert.equal(lar.compactTop4.kind, "clinched");

    // CAR (31-19, max=37): 4° rival por maxWins es ZUL (max=31) -> M_4 = 31 + 1 - 31 = 1
    const car = report.byTeamId[695];
    assert.equal(car.milestones.top4.status, "alive");
    assert.equal(car.milestones.top4.magicNumber, 1);
    assert.equal(car.milestones.top4.keyRival?.teamId, 692);
    assert.equal(car.compactTop4.display, "1");
    assert.equal(car.compactTop4.kind, "magic");

    // ZUL (5°, 25-25, max=31, 6 restantes) persiguiendo Top 4:
    // Rivales de ZUL ordenados por maxWins desc: LAR(40), CAR(37), ARA(35), MAG(33), MAR(29)...
    // keyRival (index 3) = MAG (max=33) -> M_4 = 33 + 1 - 25 = 9 > 6 restantes!
    // gateRival (index 3 por wins) = MAG (27 wins) -> E_4 = 31 + 1 - 27 = 5 (alive)
    const zul = report.byTeamId[692];
    assert.equal(zul.currentRank, 5);
    assert.equal(zul.gamesRemaining, 6);
    assert.equal(zul.milestones.top4.status, "alive");
    assert.equal(zul.milestones.top4.magicNumber, 9);
    assert.equal(zul.milestones.top4.eliminationNumber, 5);
    assert.equal(zul.milestones.top4.selfControlled, false);
    assert.equal(zul.milestones.top4.requiredWinsAlone, null);
    assert.match(zul.milestones.top4.minPathText, /Requiere ganar sus 6 juegos y 3 derrotas de rivales/i);

    // ZUL Top 5: 5° rival por maxWins es MAR (max=29) -> M_5 = 29 + 1 - 25 = 5 (<= 6, selfControlled!)
    assert.equal(zul.milestones.top5.status, "alive");
    assert.equal(zul.milestones.top5.magicNumber, 5);
    assert.equal(zul.milestones.top5.selfControlled, true);
    assert.equal(zul.milestones.top5.requiredWinsAlone, 5);

    // ZUL Top 6: 6° rival por maxWins es ANZ (max=26) -> M_6 = 26 + 1 - 25 = 2
    assert.equal(zul.milestones.top6.status, "alive");
    assert.equal(zul.milestones.top6.magicNumber, 2);

    // LAG (8°, 11-39, max=17):
    // gateRival para Top 4 = MAG (27 wins) -> E_4 = 17 + 1 - 27 = -9 <= 0 -> eliminated
    // gateRival para Top 6 = MAR (23 wins) -> E_6 = 17 + 1 - 23 = -5 <= 0 -> eliminated
    const lag = report.byTeamId[698];
    assert.equal(lag.milestones.top4.status, "eliminated");
    assert.equal(lag.milestones.top4.magicNumber, null);
    assert.equal(lag.milestones.top4.eliminationNumber, 0);
    assert.equal(lag.milestones.top6.status, "eliminated");
    assert.equal(lag.compactTop4.display, "✗");
    assert.equal(lag.compactTop4.kind, "eliminated");

    // Verificar badge "COM" y "E#" cuando Top 4 está eliminado pero Top 6 sigue clinched / alive
    const customStandings = [
      makeStanding(693, "Cardenales de Lara", "LAR", 36, 16, 40), // max=40
      makeStanding(695, "Leones del Caracas", "CAR", 35, 17, 30), // max=39
      makeStanding(699, "Tigres de Aragua", "ARA", 34, 18, 20),   // max=38
      makeStanding(696, "Navegantes del Magallanes", "MAG", 33, 19, 10), // max=37
      makeStanding(692, "Águilas del Zulia", "ZUL", 28, 24, 5),   // 5° max=32 -> Top4 elim (32+1-33=0), Top6 clinched (ANZ max=24 -> 24+1-28=-3)
      makeStanding(697, "Bravos de Margarita", "MAR", 25, 27, -5),// 6° max=29 -> Top4 elim, Top6 alive (ANZ max=24 -> M6=0? wait: 7° max=24, 24+1-25=0)
      makeStanding(694, "Caribes de Anzoátegui", "ANZ", 20, 32, -20), // 7° max=24 -> Top4 elim, Top6 alive (gate MAR=25 -> E6=24+1-25=0? let's adjust MAR=24, ANZ=22)
      makeStanding(698, "Tiburones de La Guaira", "LAG", 11, 41, -80),
    ];
    customStandings[5] = makeStanding(697, "Bravos de Margarita", "MAR", 24, 28, -5); // max=28
    customStandings[6] = makeStanding(694, "Caribes de Anzoátegui", "ANZ", 22, 30, -20); // max=26, E6 = 26+1-24 = 3
    const badgeReport = computeMagicNumbersReport({
      season: 2026,
      standings: customStandings,
      playedGames: [],
      scheduledGames: dummyScheduled,
      todayDate: "2026-12-20",
      nSimulations: 0,
    });
    assert.equal(badgeReport.byTeamId[692].milestones.top4.status, "eliminated");
    assert.equal(badgeReport.byTeamId[692].milestones.top6.status, "clinched");
    assert.equal(badgeReport.byTeamId[692].compactTop4.display, "COM");
    assert.equal(badgeReport.byTeamId[692].compactTop4.kind, "elimination");

    assert.equal(badgeReport.byTeamId[694].milestones.top4.status, "eliminated");
    assert.equal(badgeReport.byTeamId[694].milestones.top6.status, "alive");
    assert.equal(badgeReport.byTeamId[694].milestones.top6.eliminationNumber, 3);
    assert.equal(badgeReport.byTeamId[694].compactTop4.display, "E3");
    assert.equal(badgeReport.byTeamId[694].compactTop4.kind, "elimination");

    // Verificar ausencia de "ELO" y "sabermétrico" en textos públicos
    for (const t of [...report.teams, ...badgeReport.teams]) {
      assert.ok(!/elo|saberm[eé]tric/i.test(t.compactTop4.tooltip));
      for (const m of Object.values(t.milestones)) {
        assert.ok(!/elo|saberm[eé]tric/i.test(m.minPathText));
      }
    }
  }

  // 3. Desempate H2H (adjustedMagicNumber = magicNumber - 1 sin mutar magicNumber, ignorando empates)
  {
    const standings = buildMidLateStandings();
    // CAR (695) tiene M_4 = 1 contra keyRival ZUL (692); LAR (693) tiene M_1 = 4 contra keyRival CAR (695).
    // Hacemos que LAR vaya 5-2 contra CAR con 1 juego pendiente (5 > 2 + 1 -> ownsTiebreaker = true!)
    // Además incluimos un empate 3-3 que debe ignorarse.
    const playedGames: PlayedRegularGame[] = [
      { date: "2026-10-15", homeTeamId: 693, awayTeamId: 695, homeScore: 5, awayScore: 2 },
      { date: "2026-10-16", homeTeamId: 693, awayTeamId: 695, homeScore: 4, awayScore: 1 },
      { date: "2026-10-25", homeTeamId: 695, awayTeamId: 693, homeScore: 2, awayScore: 6 },
      { date: "2026-10-26", homeTeamId: 695, awayTeamId: 693, homeScore: 7, awayScore: 3 },
      { date: "2026-11-05", homeTeamId: 693, awayTeamId: 695, homeScore: 8, awayScore: 4 },
      { date: "2026-11-06", homeTeamId: 693, awayTeamId: 695, homeScore: 1, awayScore: 3 },
      { date: "2026-11-15", homeTeamId: 695, awayTeamId: 693, homeScore: 0, awayScore: 2 },
      { date: "2026-11-16", homeTeamId: 695, awayTeamId: 693, homeScore: 3, awayScore: 3 }, // empate ignorado
    ];
    const scheduledGames: DatedScheduledGame[] = [
      { date: "2026-12-19", homeTeamId: 695, awayTeamId: 693 },
      // Para ZUL vs CAR: 3-2 con 2 juegos pendientes -> leading pero NO clinched_advantage (3 <= 2 + 2)
      { date: "2026-12-20", homeTeamId: 695, awayTeamId: 692 },
      { date: "2026-12-21", homeTeamId: 692, awayTeamId: 695 },
    ];
    playedGames.push(
      { date: "2026-10-20", homeTeamId: 695, awayTeamId: 692, homeScore: 6, awayScore: 1 },
      { date: "2026-10-21", homeTeamId: 695, awayTeamId: 692, homeScore: 4, awayScore: 3 },
      { date: "2026-11-01", homeTeamId: 692, awayTeamId: 695, homeScore: 2, awayScore: 5 },
      { date: "2026-11-02", homeTeamId: 692, awayTeamId: 695, homeScore: 4, awayScore: 1 },
      { date: "2026-11-10", homeTeamId: 695, awayTeamId: 692, homeScore: 2, awayScore: 3 }
    );

    const report = computeMagicNumbersReport({
      season: 2026,
      standings,
      playedGames,
      scheduledGames,
      todayDate: "2026-12-18",
      nSimulations: 0,
    });

    const larFirst = report.byTeamId[693].milestones.firstPlace;
    assert.equal(larFirst.magicNumber, 4); // NO mutado
    assert.equal(larFirst.h2h?.wins, 5);
    assert.equal(larFirst.h2h?.losses, 2);
    assert.equal(larFirst.h2h?.remaining, 1);
    assert.equal(larFirst.h2h?.ownsTiebreaker, true);
    assert.equal(larFirst.h2h?.status, "clinched_advantage");
    assert.equal(larFirst.h2hAdjustedMagicNumber, 3);
    assert.equal(larFirst.directGamesVsKeyRival, 1);

    const carTop4 = report.byTeamId[695].milestones.top4;
    assert.equal(carTop4.magicNumber, 1);
    assert.equal(carTop4.h2h?.wins, 3);
    assert.equal(carTop4.h2h?.losses, 2);
    assert.equal(carTop4.h2h?.remaining, 2);
    assert.equal(carTop4.h2h?.ownsTiebreaker, false);
    assert.equal(carTop4.h2h?.status, "leading");
    assert.equal(carTop4.h2hAdjustedMagicNumber, null);
  }

  // 4. Rango de posiciones (bestPossibleRank / worstPossibleRank)
  {
    const standings = buildMidLateStandings();
    const report = computeMagicNumbersReport({
      season: 2026,
      standings,
      playedGames: [],
      scheduledGames: [{ date: "2026-12-20", homeTeamId: 693, awayTeamId: 695 }],
      todayDate: "2026-12-18",
      nSimulations: 0,
    });
    // LAR (34W, max=40): nadie tiene >40W -> best=1; LAG (max=17), ANZ(26), MAR(29), ZUL(31), MAG(33) tienen max < 34 (5 equipos) -> worst = 8 - 5 = 3
    assert.equal(report.byTeamId[693].bestPossibleRank, 1);
    assert.equal(report.byTeamId[693].worstPossibleRank, 3);
    // LAG (11W, max=17): LAR(34), CAR(31), ARA(29), MAG(27), ZUL(25), MAR(23), ANZ(20) tienen wins > 17 (7 equipos) -> best=8, worst=8
    assert.equal(report.byTeamId[698].bestPossibleRank, 8);
    assert.equal(report.byTeamId[698].worstPossibleRank, 8);
  }

  // 5. earliestPossibleDate + todayScenarios (clinch hoy y eliminación hoy)
  {
    const standings = [
      makeStanding(693, "Cardenales de Lara", "LAR", 36, 17, 50, 1590),       // max=39; CAR max=38 -> M1 = 38 + 1 - 36 = 3
      makeStanding(695, "Leones del Caracas", "CAR", 35, 18, 35, 1560),       // max=38; Top 4 vs ZUL (max=32) -> M4 = 32 + 1 - 35 = -2 (clinched)
      makeStanding(699, "Tigres de Aragua", "ARA", 33, 20, 22, 1540),         // max=36; M4 = 32 + 1 - 33 = 0 (clinched)
      makeStanding(696, "Navegantes del Magallanes", "MAG", 30, 23, 12, 1510),// max=33; M4 = 32 + 1 - 30 = 3 -> con victoria de MAG y derrota de ZUL hoy, M4=1 (no clincha hoy, necesita otro día)
      makeStanding(692, "Águilas del Zulia", "ZUL", 29, 24, 5, 1495),         // max=32; M6 vs ANZ (max=25) -> 25 + 1 - 29 = -3 (clinched)
      makeStanding(697, "Bravos de Margarita", "MAR", 27, 26, -5, 1480),      // max=30; M6 vs ANZ (max=25) -> 25 + 1 - 27 = -1 (clinched)
      makeStanding(694, "Caribes de Anzoátegui", "ANZ", 22, 31, -25, 1450),   // max=25; gateRival Top6 = MAR (27W) -> E6 = 25 + 1 - 27 = -1? Wait: make MAR 26W (max=30), ANZ 23W (max=26) -> E6 = 26 + 1 - 26 = 1!
      makeStanding(698, "Tiburones de La Guaira", "LAG", 12, 41, -89, 1400),
    ];
    standings[5] = makeStanding(697, "Bravos de Margarita", "MAR", 26, 27, -5, 1480); // max=29
    standings[6] = makeStanding(694, "Caribes de Anzoátegui", "ANZ", 23, 30, -25, 1450); // max=26 -> E6 = 26 + 1 - 26 = 1!
    // Recalculate MAR M6: keyRival ANZ (max=26) -> 26 + 1 - 26 = 1!
    // Today = 2026-12-22:
    // - MAR plays LAG -> if MAR wins, MAR reaches 27W, M6 drops to 0 (clinch hoy!) AND if ANZ loses vs CAR, E6 for ANZ drops to 0 (eliminate hoy!)
    // - Actually even simpler: ANZ plays CAR today; if ANZ loses, ANZ maxWins drops 26 -> 25, E6 = 25 + 1 - 26 = 0 (eliminate hoy just by ANZ losing!).
    // - Also MAG plays ZUL directly! M4 for MAG: keyRival ZUL (max=32), 32 + 1 - 30 = 3. After MAG beats ZUL today: MAG=31, ZUL max=31 -> M4=1. Next day 2026-12-23 MAG beats LAG -> MAG=32, M4=0 -> earliestPossibleDate = "2026-12-23"!
    const scheduledGames: DatedScheduledGame[] = [
      { date: "2026-12-22", homeTeamId: 697, awayTeamId: 698 }, // MAR vs LAG
      { date: "2026-12-22", homeTeamId: 695, awayTeamId: 694 }, // CAR vs ANZ
      { date: "2026-12-22", homeTeamId: 696, awayTeamId: 692 }, // MAG vs ZUL
      { date: "2026-12-22", homeTeamId: 693, awayTeamId: 699 }, // LAR vs ARA
      { date: "2026-12-23", homeTeamId: 696, awayTeamId: 698 }, // MAG vs LAG
      { date: "2026-12-23", homeTeamId: 693, awayTeamId: 695 }, // LAR vs CAR
      { date: "2026-12-23", homeTeamId: 692, awayTeamId: 697 }, // ZUL vs MAR
      { date: "2026-12-23", homeTeamId: 694, awayTeamId: 699 }, // ANZ vs ARA
      { date: "2026-12-24", homeTeamId: 693, awayTeamId: 696 }, // LAR vs MAG
      { date: "2026-12-24", homeTeamId: 695, awayTeamId: 699 }, // CAR vs ARA
      { date: "2026-12-24", homeTeamId: 692, awayTeamId: 694 }, // ZUL vs ANZ
      { date: "2026-12-24", homeTeamId: 697, awayTeamId: 698 }, // MAR vs LAG
    ];

    const report = computeMagicNumbersReport({
      season: 2026,
      standings,
      playedGames: [],
      scheduledGames,
      todayDate: "2026-12-22",
      nSimulations: 2000,
    });

    const magTop4 = report.byTeamId[696].milestones.top4;
    assert.equal(magTop4.earliestPossibleDate, "2026-12-23");
    assert.equal(magTop4.earliestPossibleLabel, "23 Dic");

    const marTop6 = report.byTeamId[697].milestones.top6;
    assert.equal(marTop6.earliestPossibleDate, "2026-12-22");
    assert.equal(marTop6.earliestPossibleLabel, "22 Dic");

    const marClinchToday = report.todayScenarios.find(
      (s) => s.teamId === 697 && s.type === "clinch" && s.milestoneKey === "top6"
    );
    assert.ok(marClinchToday, "MAR debe tener escenario de clasificación Top 6 hoy");
    assert.ok(marClinchToday.conditions.some((c) => c.includes("MAR") && c.includes("LAG")));

    const oriElimToday = report.todayScenarios.find(
      (s) => s.teamId === 694 && s.type === "eliminate" && s.milestoneKey === "top6"
    );
    assert.ok(oriElimToday, "ANZ debe tener escenario de eliminación Top 6 hoy");
    assert.ok(oriElimToday.conditions.some((c) => c.includes("ANZ") && c.includes("CAR")));

    // 6. Reproducibilidad determinística de fechas probables y probabilidades
    const reportRepeat = computeMagicNumbersReport({
      season: 2026,
      standings,
      playedGames: [],
      scheduledGames,
      todayDate: "2026-12-22",
      nSimulations: 2000,
    });
    assert.deepEqual(reportRepeat, report);

    // Verificar fechas probables en hitos vivos con alta probabilidad
    assert.ok((magTop4.clinchProbability ?? 0) >= 0.05);
    assert.ok(magTop4.probableDate !== null);
    assert.ok(magTop4.probableWindowStart !== null);
    assert.ok(magTop4.probableWindowEnd !== null);
    assert.ok(magTop4.probableWindowStart <= magTop4.probableDate!);
    assert.ok(magTop4.probableDate! <= magTop4.probableWindowEnd!);
    assert.ok(magTop4.probableDateLabel !== null);
    assert.ok(magTop4.probableWindowLabel !== null);

    // Verificar probableDate === null cuando el hito ya está asegurado o eliminado
    assert.equal(report.byTeamId[695].milestones.top4.probableDate, null);
    assert.equal(report.byTeamId[698].milestones.top6.probableDate, null);

    // Verificar probableDate === null cuando clinchProbability < 0.05
    // ZUL firstPlace: 29W vs LAR 36W con 3 juegos restantes -> imposible matemáticamente (M1 = 39+1-29 = 11 > 3, E1 = 32+1-36 = -3 -> eliminated)
    assert.equal(report.byTeamId[692].milestones.firstPlace.status, "eliminated");
    assert.equal(report.byTeamId[692].milestones.firstPlace.probableDate, null);
  }

  // 7. Temporada completada (0 juegos restantes y >= 50 juegos jugados)
  {
    const completedStandings = [
      makeStanding(693, "Cardenales de Lara", "LAR", 36, 20, 48),
      makeStanding(695, "Leones del Caracas", "CAR", 34, 22, 30),
      makeStanding(699, "Tigres de Aragua", "ARA", 31, 25, 15),
      makeStanding(696, "Navegantes del Magallanes", "MAG", 29, 27, 8),
      makeStanding(692, "Águilas del Zulia", "ZUL", 28, 28, -2),
      makeStanding(697, "Bravos de Margarita", "MAR", 25, 31, -18),
      makeStanding(694, "Caribes de Anzoátegui", "ANZ", 23, 33, -30),
      makeStanding(698, "Tiburones de La Guaira", "LAG", 18, 38, -51),
    ];

    const completedReport = computeMagicNumbersReport({
      season: 2025,
      standings: completedStandings,
      playedGames: [],
      scheduledGames: [],
      todayDate: "2026-01-10",
    });

    assert.equal(completedReport.isSeasonCompleted, true);
    assert.equal(completedReport.remainingLeagueGames, 0);
    assert.equal(completedReport.todayScenarios.length, 0);

    for (const t of completedReport.teams) {
      assert.equal(t.gamesRemaining, 0);
      assert.equal(t.bestPossibleRank, t.currentRank);
      assert.equal(t.worstPossibleRank, t.currentRank);

      for (const m of Object.values(t.milestones)) {
        assert.equal(m.probableDate, null);
        assert.equal(m.earliestPossibleDate, null);
        if (t.currentRank <= m.cutoffRank) {
          assert.equal(m.status, "clinched");
          assert.equal(m.magicNumber, 0);
          assert.equal(m.eliminationNumber, null);
          assert.equal(m.clinchProbability, 1);
        } else {
          assert.equal(m.status, "eliminated");
          assert.equal(m.magicNumber, null);
          assert.equal(m.eliminationNumber, 0);
          assert.equal(m.clinchProbability, 0);
        }
      }
    }

    // 5° lugar (ZUL): Top 4 eliminado, Top 5 y Top 6 clinched -> compactTop4 = "COM"
    assert.equal(completedReport.byTeamId[692].compactTop4.display, "COM");
    // 7° lugar (ANZ): Top 6 eliminado -> compactTop4 = "✗"
    assert.equal(completedReport.byTeamId[694].compactTop4.display, "✗");
  }

  // 8. Flujo máximo por calendario (snapshot real 2026-12-07 + scheduleClinched + scheduleEliminated + escenarios/duelos/rendimiento)
  {
    const lvbp20261207Standings: TeamStanding[] = [
      makeStanding(695, "Leones del Caracas", "CAR", 25, 16, 20, 1550),       // 41 JJ, 15 rem
      makeStanding(699, "Tigres de Aragua", "ARA", 24, 17, 15, 1540),         // 41 JJ, 15 rem
      makeStanding(693, "Cardenales de Lara", "LAR", 23, 19, 10, 1530),       // 42 JJ, 14 rem
      makeStanding(698, "Tiburones de La Guaira", "LAG", 21, 21, 0, 1500),    // 42 JJ, 14 rem
      makeStanding(696, "Navegantes del Magallanes", "MAG", 21, 21, 0, 1500), // 42 JJ, 14 rem
      makeStanding(694, "Caribes de Anzoátegui", "ANZ", 19, 21, -5, 1490),    // 40 JJ, 16 rem
      makeStanding(692, "Águilas del Zulia", "ZUL", 18, 26, -15, 1470),       // 44 JJ, 12 rem
      makeStanding(697, "Bravos de Margarita", "MAR", 16, 26, -25, 1450),     // 42 JJ, 14 rem
    ];

    const calendarGames = ((fullCalendarData as { games?: FullCalendarGame[] }).games || [])
      .filter((g) => !g.isExhibition && (g.date || "").slice(0, 10) >= "2026-12-07")
      .map((g) => ({
        date: g.date.slice(0, 10),
        homeTeamId: Number(g.homeTeamId),
        awayTeamId: Number(g.awayTeamId),
      }));

    const t0 = performance.now();
    const liveReport = computeMagicNumbersReport({
      season: 2026,
      standings: lvbp20261207Standings,
      playedGames: [],
      scheduledGames: calendarGames,
      todayDate: "2026-12-07",
      nSimulations: 2000,
    });
    const runtimeMs = performance.now() - t0;

    assert.ok(runtimeMs < 250, `Expected computeMagicNumbersReport < 250ms, got ${runtimeMs.toFixed(1)}ms`);

    const car = liveReport.byTeamId[695];
    assert.equal(car.milestones.firstPlace.magicNumber, 14);
    assert.equal(car.milestones.firstPlace.classicMagicNumber, 15);
    assert.equal(car.milestones.firstPlace.scheduleWinsToClinch, 14);
    assert.equal(car.milestones.firstPlace.scheduleSavings, 1);

    assert.equal(car.milestones.top4.magicNumber, 9);
    assert.equal(car.milestones.top4.classicMagicNumber, 11);
    assert.equal(car.milestones.top4.scheduleWinsToClinch, 9);
    assert.equal(car.milestones.top4.scheduleSavings, 2);
    assert.equal(car.compactTop4.display, "9");

    assert.equal(car.milestones.top5.magicNumber, 7);
    assert.equal(car.milestones.top5.classicMagicNumber, 11);
    assert.equal(car.milestones.top5.scheduleWinsToClinch, 7);
    assert.equal(car.milestones.top5.scheduleSavings, 4);

    assert.equal(car.milestones.top6.magicNumber, 5);
    assert.equal(car.milestones.top6.classicMagicNumber, 6);
    assert.equal(car.milestones.top6.scheduleWinsToClinch, 5);
    assert.equal(car.milestones.top6.scheduleSavings, 1);

    const ara = liveReport.byTeamId[699];
    assert.equal(ara.milestones.firstPlace.magicNumber, 15);
    assert.equal(ara.milestones.firstPlace.scheduleWinsToClinch, 15);
    assert.equal(ara.milestones.firstPlace.selfControlled, true);

    const lar = liveReport.byTeamId[693];
    assert.equal(lar.milestones.firstPlace.scheduleWinsToClinch, null);
    assert.ok(lar.milestones.firstPlace.magicNumber! < lar.milestones.firstPlace.classicMagicNumber!);
    assert.ok(lar.milestones.firstPlace.scheduleSavings > 0);

    const lag = liveReport.byTeamId[698];
    assert.equal(lag.milestones.top4.magicNumber, 13);
    assert.equal(lag.milestones.top4.scheduleWinsToClinch, 13);
    assert.equal(lag.milestones.top4.selfControlled, true);

    const mag = liveReport.byTeamId[696];
    assert.equal(mag.milestones.top4.magicNumber, 13);
    assert.equal(mag.milestones.top4.scheduleWinsToClinch, 13);
    assert.equal(mag.milestones.top4.selfControlled, true);

    // Per-cutoff earliestPossibleDate: CAR Top 4 y Top 5 no se retrasan por choque de AllowedAhead
    assert.ok(car.milestones.top4.earliestPossibleDate !== null && car.milestones.top4.earliestPossibleDate <= "2026-12-14");
    assert.ok(car.milestones.top5.earliestPossibleDate !== null && car.milestones.top5.earliestPossibleDate <= "2026-12-12");

    // E# acotado por calendario (MAR/ZUL Top 6) y en fixture 2026-12-07
    const mar = liveReport.byTeamId[697];
    assert.ok(
      mar.milestones.top6.eliminationNumber! <= mar.milestones.top6.classicEliminationNumber!,
      "E# por calendario nunca debe superar al clásico"
    );
    const zulLive = liveReport.byTeamId[692];
    assert.ok(
      zulLive.milestones.top6.eliminationNumber! < zulLive.milestones.top6.classicEliminationNumber!,
      `ZUL E6 por calendario (${zulLive.milestones.top6.eliminationNumber}) debe ser menor que clásico (${zulLive.milestones.top6.classicEliminationNumber})`
    );

    // Escenarios de cierre, duelos directos y choques entre rivales (excluyendo no contendientes como MAR de CAR)
    assert.ok(car.finishScenarios.length > 0, "CAR debe tener finishScenarios");
    const liveReportRepeat = computeMagicNumbersReport({
      season: 2026,
      standings: lvbp20261207Standings,
      playedGames: [],
      scheduledGames: calendarGames,
      todayDate: "2026-12-07",
      nSimulations: 2000,
    });
    assert.deepEqual(liveReportRepeat.byTeamId[695].finishScenarios, car.finishScenarios);
    assert.deepEqual(liveReportRepeat, liveReport);

    const carVsMagDirect = car.directMatchups.filter((d) => d.opponentAbbr === "MAG");
    assert.equal(carVsMagDirect.length, 2);
    assert.ok(!car.rivalClashes.contenderAbbrs.includes("MAR"), "CAR no debe incluir 8° lugar MAR como contendiente");
    assert.ok(car.rivalClashes.totalMutualGames > 0);
    assert.ok(car.rivalClashes.upcomingClashes.length > 0);

    // Caso schedule-clinched: M# clásico = 1, pero los rivales top 4 juegan entre sí
    const schedClinchedStandings: TeamStanding[] = [
      makeStanding(695, "Leones del Caracas", "CAR", 38, 16, 40),       // max=40, M4 clásico = 38+1-38 = 1
      makeStanding(699, "Tigres de Aragua", "ARA", 36, 18, 25),         // max=38
      makeStanding(693, "Cardenales de Lara", "LAR", 36, 18, 20),       // max=38
      makeStanding(698, "Tiburones de La Guaira", "LAG", 36, 18, 15),   // max=38
      makeStanding(696, "Navegantes del Magallanes", "MAG", 36, 18, 10),// max=38
      makeStanding(694, "Caribes de Anzoátegui", "ANZ", 20, 34, -30),   // max=22
      makeStanding(692, "Águilas del Zulia", "ZUL", 20, 34, -35),       // max=22
      makeStanding(697, "Bravos de Margarita", "MAR", 20, 34, -45),     // max=22
    ];
    const schedClinchedExact: DatedScheduledGame[] = [
      { date: "2026-12-26", homeTeamId: 695, awayTeamId: 694 }, // CAR-ANZ
      { date: "2026-12-26", homeTeamId: 699, awayTeamId: 693 }, // ARA-LAR (bloquea que ambos lleguen a 38)
      { date: "2026-12-26", homeTeamId: 698, awayTeamId: 696 }, // LAG-MAG (bloquea que ambos lleguen a 38)
      { date: "2026-12-26", homeTeamId: 692, awayTeamId: 697 }, // ZUL-MAR
      { date: "2026-12-27", homeTeamId: 695, awayTeamId: 692 }, // CAR-ZUL
      { date: "2026-12-27", homeTeamId: 699, awayTeamId: 697 }, // ARA-MAR
      { date: "2026-12-27", homeTeamId: 693, awayTeamId: 694 }, // LAR-ANZ
      { date: "2026-12-27", homeTeamId: 698, awayTeamId: 696 }, // LAG-MAG
    ];
    const schedClinchedReport = computeMagicNumbersReport({
      season: 2026,
      standings: schedClinchedStandings,
      playedGames: [],
      scheduledGames: schedClinchedExact,
      todayDate: "2026-12-26",
      nSimulations: 0,
    });
    const carSchedClinched = schedClinchedReport.byTeamId[695].milestones.top4;
    assert.equal(carSchedClinched.status, "clinched");
    assert.equal(carSchedClinched.scheduleClinched, true);
    assert.equal(carSchedClinched.magicNumber, 0);
    assert.equal(carSchedClinched.scheduleWinsToClinch, 0);

    // Caso schedule-eliminated: E# ingenuo = 1, pero MAG vs LAG garantiza 4 equipos con >= 37W > MAR maxWins(36)
    const schedElimStandings: TeamStanding[] = [
      makeStanding(693, "Cardenales de Lara", "LAR", 37, 17, 45),
      makeStanding(695, "Leones del Caracas", "CAR", 37, 17, 40),
      makeStanding(699, "Tigres de Aragua", "ARA", 37, 17, 35),
      makeStanding(696, "Navegantes del Magallanes", "MAG", 36, 18, 20),
      makeStanding(698, "Tiburones de La Guaira", "LAG", 36, 18, 15),
      makeStanding(697, "Bravos de Margarita", "MAR", 34, 20, 5), // max=36, gateRival=MAG(36) -> E4=36+1-36=1
      makeStanding(694, "Caribes de Anzoátegui", "ANZ", 20, 34, -70),
      makeStanding(692, "Águilas del Zulia", "ZUL", 20, 34, -90),
    ];
    const schedElimGames: DatedScheduledGame[] = [
      { date: "2026-12-26", homeTeamId: 693, awayTeamId: 695 }, // LAR-CAR
      { date: "2026-12-26", homeTeamId: 699, awayTeamId: 694 }, // ARA-ANZ
      { date: "2026-12-26", homeTeamId: 696, awayTeamId: 698 }, // MAG-LAG (uno llega a 37W)
      { date: "2026-12-26", homeTeamId: 697, awayTeamId: 692 }, // MAR-ZUL
      { date: "2026-12-27", homeTeamId: 693, awayTeamId: 694 }, // LAR-ANZ
      { date: "2026-12-27", homeTeamId: 695, awayTeamId: 692 }, // CAR-ZUL
      { date: "2026-12-27", homeTeamId: 699, awayTeamId: 697 }, // ARA-MAR
      { date: "2026-12-27", homeTeamId: 696, awayTeamId: 698 }, // MAG-LAG
    ];
    const schedElimReport = computeMagicNumbersReport({
      season: 2026,
      standings: schedElimStandings,
      playedGames: [],
      scheduledGames: schedElimGames,
      todayDate: "2026-12-26",
      nSimulations: 0,
    });
    const marSchedElim = schedElimReport.byTeamId[697].milestones.top4;
    assert.equal(marSchedElim.status, "eliminated");
    assert.equal(marSchedElim.scheduleEliminated, true);
    assert.equal(marSchedElim.magicNumber, null);
    assert.equal(marSchedElim.eliminationNumber, 0);

    console.log(`Suite 8 runtimeMs=${runtimeMs.toFixed(1)}ms`);
  }

  console.log("ALL MAGIC NUMBERS TESTS PASSED (8 suites)");
}

runTests();
