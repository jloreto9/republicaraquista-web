import assert from "node:assert/strict";
import {
  LEONES_TEAM_ID,
  PERFECT_DAY_BONUS,
  RETO_LEONES_POINTS,
  calculateWinnerPoints,
  computeDailyBonusAndStreak,
  deduplicatePickInputs,
  evaluateLeonesHrPick,
  evaluateLeonesTotalPick,
  evaluateWinnerPick,
  isGameLockedForPicks,
  normalizeTotalLine,
  resolveCaraquistaRank,
  selectRetoLeonesGameId,
  validateAlias,
} from "../quiniela-engine";

// 1. Winner points formula: round(8 + (1 - clampedProb) * 16)
assert.equal(calculateWinnerPoints(0.7), 13);
assert.equal(calculateWinnerPoints(0.54), 15);
assert.equal(calculateWinnerPoints(0.5), 16);
assert.equal(calculateWinnerPoints(0.46), 17);
assert.equal(calculateWinnerPoints(0.3), 19);
// Clamping at [0.15, 0.85]
assert.equal(calculateWinnerPoints(0.02), 22);
assert.equal(calculateWinnerPoints(0.99), 10);
assert.equal(calculateWinnerPoints(Number.NaN), 16);

// 2. Total runs line normalization to .5
assert.equal(normalizeTotalLine(9.2), 9.5);
assert.equal(normalizeTotalLine(9.0), 9.5);
assert.equal(normalizeTotalLine(8.7), 8.5);
assert.equal(normalizeTotalLine(10.5), 10.5);
assert.equal(normalizeTotalLine(null), 9.5);
assert.equal(normalizeTotalLine(undefined), 9.5);

// 3. Caraquista ranks
assert.equal(resolveCaraquistaRank(0).label, "Novato");
assert.equal(resolveCaraquistaRank(99).label, "Novato");
assert.equal(resolveCaraquistaRank(100).label, "Titular");
assert.equal(resolveCaraquistaRank(250).label, "Cuarto Bate");
assert.equal(resolveCaraquistaRank(500).label, "Mánager");
assert.equal(resolveCaraquistaRank(900).label, "Salón de la Fama");
assert.equal(resolveCaraquistaRank(900).nextRankLabel, null);

// 4. Alias validation
const okAlias = validateAlias("  jorge_leones ");
assert.equal(okAlias.valid, true);
if (okAlias.valid) {
  assert.equal(okAlias.normalized, "jorge_leones");
}
assert.equal(validateAlias("ab").valid, false);
assert.equal(validateAlias("a".repeat(21)).valid, false);
assert.equal(validateAlias("jorge leones").valid, false);
assert.equal(validateAlias("maldito_puto").valid, false);

// 5. Per-game lock check
const firstPitchIso = "2026-11-10T23:00:00.000Z"; // 7:00 PM VET
assert.equal(
  isGameLockedForPicks(
    { status: "Scheduled", gameDatetime: firstPitchIso },
    Date.parse("2026-11-10T22:59:59.000Z")
  ),
  false
);
assert.equal(
  isGameLockedForPicks(
    { status: "Scheduled", gameDatetime: firstPitchIso },
    Date.parse("2026-11-10T23:00:00.000Z")
  ),
  true
);
assert.equal(
  isGameLockedForPicks(
    { status: "In Progress", gameDatetime: "2026-11-11T01:00:00.000Z" },
    Date.parse("2026-11-10T22:00:00.000Z")
  ),
  true
);
assert.equal(
  isGameLockedForPicks(
    { status: "Final", gameDatetime: null },
    Date.parse("2026-11-10T22:00:00.000Z")
  ),
  true
);

// 6. Doubleheader Reto Leones selection -> Game 1 only
assert.equal(
  selectRetoLeonesGameId([
    { id: 202, homeTeamId: LEONES_TEAM_ID, awayTeamId: 696, gameDatetime: "2026-11-10T23:30:00Z" },
    { id: 201, homeTeamId: LEONES_TEAM_ID, awayTeamId: 696, gameDatetime: "2026-11-10T20:00:00Z" },
    { id: 203, homeTeamId: 697, awayTeamId: 698, gameDatetime: "2026-11-10T23:00:00Z" },
  ]),
  201
);
assert.equal(
  selectRetoLeonesGameId([
    { id: 203, homeTeamId: 697, awayTeamId: 698, gameDatetime: "2026-11-10T23:00:00Z" },
  ]),
  null
);

// 7. Pick evaluation
assert.deepEqual(evaluateWinnerPick("695", 695, 696, 5, 3, 0.54), {
  status: "won",
  points: 15,
});
assert.deepEqual(evaluateWinnerPick("696", 695, 696, 5, 3, 0.46), {
  status: "lost",
  points: 0,
});
assert.deepEqual(evaluateLeonesTotalPick("over", 10, 9.5), {
  status: "won",
  points: RETO_LEONES_POINTS,
});
assert.deepEqual(evaluateLeonesTotalPick("under", 9, 9.5), {
  status: "won",
  points: RETO_LEONES_POINTS,
});
assert.deepEqual(evaluateLeonesTotalPick("over", 9, 9.5), {
  status: "lost",
  points: 0,
});
assert.deepEqual(evaluateLeonesHrPick("yes", 2), {
  status: "won",
  points: RETO_LEONES_POINTS,
});
assert.deepEqual(evaluateLeonesHrPick("no", 0), {
  status: "won",
  points: RETO_LEONES_POINTS,
});
assert.deepEqual(evaluateLeonesHrPick("yes", 0), {
  status: "lost",
  points: 0,
});

// 8. Daily Perfect Bonus & Streak rules (partial slates + void days + Reto-only days)
assert.equal(PERFECT_DAY_BONUS, 20);
const streakResult = computeDailyBonusAndStreak([
  // Day 1: 4/4 of 4 valid -> Perfect day + streak 1
  { gameDate: "2026-11-01", winnersCorrect: 4, winnersTotal: 4, scheduledValidGames: 4 },
  // Day 2: arrived late, 2/2 of 4 valid -> NOT perfect day, extends streak to 2
  { gameDate: "2026-11-02", winnersCorrect: 2, winnersTotal: 2, scheduledValidGames: 4 },
  // Day 3: voted only Reto Leones (0 winner picks) -> neutral, streak stays 2
  { gameDate: "2026-11-03", winnersCorrect: 0, winnersTotal: 0, scheduledValidGames: 4 },
  // Day 4: all games void -> neutral, streak stays 2
  { gameDate: "2026-11-04", winnersCorrect: 0, winnersTotal: 0, scheduledValidGames: 0 },
  // Day 5: 2/4 (50%) -> extends streak to 3
  { gameDate: "2026-11-05", winnersCorrect: 2, winnersTotal: 4, scheduledValidGames: 4 },
  // Day 6: 1/4 (25%) -> breaks streak to 0, bestStreak remains 3
  { gameDate: "2026-11-06", winnersCorrect: 1, winnersTotal: 4, scheduledValidGames: 4 },
  // Day 7: 3/3 of 3 valid -> Perfect day + streak 1
  { gameDate: "2026-11-07", winnersCorrect: 3, winnersTotal: 3, scheduledValidGames: 3 },
]);

assert.equal(streakResult.perfectDayDates.has("2026-11-01"), true);
assert.equal(streakResult.perfectDayDates.has("2026-11-02"), false);
assert.equal(streakResult.perfectDayDates.has("2026-11-07"), true);
assert.equal(streakResult.currentStreak, 1);
assert.equal(streakResult.bestStreak, 3);

// 9. Mid-evening unresolved games MUST NOT award premature Jornada Perfecta
const midEvening = computeDailyBonusAndStreak([
  {
    gameDate: "2026-11-08",
    winnersCorrect: 3,
    winnersTotal: 3,
    scheduledValidGames: 3,
    hasUnresolvedGames: true,
  },
]);
assert.equal(midEvening.perfectDayDates.has("2026-11-08"), false);

// 10. Deduplicate picks on (gameId, pickType) keeping last selection
const deduped = deduplicatePickInputs([
  { gameId: 1001, pickType: "winner", selection: "695" },
  { gameId: 1001, pickType: "winner", selection: "696" },
  { gameId: 1001, pickType: "leones_hr", selection: "yes" },
]);
assert.equal(deduped.length, 2);
assert.equal(
  deduped.find((p) => p.pickType === "winner")?.selection,
  "696"
);

console.log("PASS: quiniela-engine.test.ts");
