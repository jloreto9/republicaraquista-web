import assert from "node:assert/strict";
import {
  settlePicksBatchInMemory,
  shouldVoidUnfinishedGame,
} from "../quiniela-settlement";
import { LEONES_TEAM_ID } from "../quiniela-engine";

// 1. Cutoff 10:00 AM VET (14:00Z) next day for postponed/suspended games
assert.equal(
  shouldVoidUnfinishedGame(
    "2026-11-10",
    "Postponed",
    Date.parse("2026-11-11T13:59:00.000Z")
  ),
  false
);
assert.equal(
  shouldVoidUnfinishedGame(
    "2026-11-10",
    "Postponed",
    Date.parse("2026-11-11T14:01:00.000Z")
  ),
  true
);
assert.equal(
  shouldVoidUnfinishedGame(
    "2026-11-10",
    "Suspended",
    Date.parse("2026-11-11T15:00:00.000Z")
  ),
  true
);
assert.equal(
  shouldVoidUnfinishedGame(
    "2026-11-10",
    "Final",
    Date.parse("2026-11-12T15:00:00.000Z")
  ),
  false
);
assert.equal(
  shouldVoidUnfinishedGame(
    "2026-11-10",
    "Completed Early",
    Date.parse("2026-11-12T15:00:00.000Z")
  ),
  false
);

// 2. Fallback HR missing -> winner & leones_total settle, leones_hr stays pending
const pendingPicks = [
  {
    id: "p1",
    profileId: "u1",
    gameId: 1001,
    gameDate: "2026-11-10",
    pickType: "winner" as const,
    selection: String(LEONES_TEAM_ID),
    lockedProb: 0.54,
    lockedLine: null,
    status: "pending" as const,
  },
  {
    id: "p2",
    profileId: "u1",
    gameId: 1001,
    gameDate: "2026-11-10",
    pickType: "leones_total" as const,
    selection: "over",
    lockedProb: null,
    lockedLine: 9.5,
    status: "pending" as const,
  },
  {
    id: "p3",
    profileId: "u1",
    gameId: 1001,
    gameDate: "2026-11-10",
    pickType: "leones_hr" as const,
    selection: "yes",
    lockedProb: null,
    lockedLine: null,
    status: "pending" as const,
  },
];

const gamesById = new Map([
  [
    1001,
    {
      id: 1001,
      gameDate: "2026-11-10",
      status: "Final",
      homeTeamId: LEONES_TEAM_ID,
      awayTeamId: 696,
      homeScore: 7,
      awayScore: 4,
    },
  ],
]);

// Case A: leonesHrByGameId has NO entry yet (neither batting_stats nor MLB fallback ready)
const pass1 = settlePicksBatchInMemory(
  pendingPicks,
  gamesById,
  new Map(),
  Date.parse("2026-11-11T04:00:00.000Z")
);
assert.equal(pass1.length, 2);
assert.deepEqual(
  pass1.map((u) => ({ id: u.id, status: u.status, points: u.pointsAwarded })),
  [
    { id: "p1", status: "won", points: 15 },
    { id: "p2", status: "won", points: 15 },
  ]
);

// Case B: leonesHrByGameId now has 2 HRs; p1 & p2 already settled -> only p3 settles (idempotent)
const alreadySettledPicks = pendingPicks.map((p) =>
  p.id === "p1" || p.id === "p2" ? { ...p, status: "won" as const } : p
);
const pass2 = settlePicksBatchInMemory(
  alreadySettledPicks,
  gamesById,
  new Map([[1001, 2]]),
  Date.parse("2026-11-11T04:05:00.000Z")
);
assert.equal(pass2.length, 1);
assert.deepEqual(pass2[0], {
  id: "p3",
  profileId: "u1",
  gameDate: "2026-11-10",
  status: "won",
  pointsAwarded: 15,
});

// Case C: running again when all settled returns 0 updates (strictly idempotent)
const allSettled = alreadySettledPicks.map((p) => ({
  ...p,
  status: "won" as const,
}));
const pass3 = settlePicksBatchInMemory(
  allSettled,
  gamesById,
  new Map([[1001, 2]]),
  Date.parse("2026-11-11T04:10:00.000Z")
);
assert.equal(pass3.length, 0);

console.log("PASS: quiniela-settlement.test.ts");
