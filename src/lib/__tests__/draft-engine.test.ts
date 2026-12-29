import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { TeamStanding } from "@/types/sports";
import type { DraftRoleCategory, RawDraftPlayerInput } from "@/types/draft";
import {
  BRAVOS_TEAM_ID,
  CARIBES_TEAM_ID,
  LEONES_TEAM_ID,
  MAGALLANES_TEAM_ID,
  TIBURONES_TEAM_ID,
  applyInteractivePick,
  applyPickNeedDecay,
  autoAdvanceToNextUserTurn,
  buildCandidatePool,
  buildRoundRobinContext,
  buildSubstitutionRecommendations,
  buildSubstitutionTargets,
  computeFiveTeamNeeds,
  createInteractiveDraftState,
  evaluateCandidatesForLeones,
  simulateFullDraft,
  undoInteractivePick,
} from "@/lib/draft-engine";

function makeStanding(
  teamId: number,
  teamName: string,
  abbr: string,
  wins: number,
  losses: number
): TeamStanding {
  return {
    teamId,
    teamName,
    abbreviation: abbr,
    logoUrl: "",
    gamesPlayed: wins + losses,
    wins,
    losses,
    pct: wins / Math.max(1, wins + losses),
    gamesBack: 0,
    runsScored: wins * 5,
    runsAllowed: losses * 5,
    runDifferential: (wins - losses) * 5,
    homeRecord: "15-13",
    awayRecord: "15-13",
    streak: "G1",
    last10: "5-5",
    pythagoreanPct: 0.5,
    expectedWins: wins,
    expectedLosses: losses,
    eloRating: 1500,
  };
}

function makeStandingsFixture(): TeamStanding[] {
  return [
    makeStanding(693, "Cardenales de Lara", "LAR", 35, 21),
    makeStanding(699, "Tigres de Aragua", "ARA", 32, 24),
    makeStanding(695, "Leones del Caracas", "CAR", 31, 25),
    makeStanding(692, "Águilas del Zulia", "ZUL", 30, 26),
    makeStanding(698, "Tiburones de La Guaira", "LAG", 29, 27),
    makeStanding(696, "Navegantes del Magallanes", "MAG", 26, 30),
    makeStanding(694, "Caribes de Anzoátegui", "ANZ", 24, 32),
    makeStanding(697, "Bravos de Margarita", "MAR", 21, 35),
  ];
}

function makePlayer(
  overrides: Partial<RawDraftPlayerInput> & {
    playerId: number;
    name: string;
    teamId: number;
    role: DraftRoleCategory;
  }
): RawDraftPlayerInput {
  const isPitcher = overrides.role === "SP" || overrides.role === "RP";
  return {
    avatar: "",
    teamName: `Team ${overrides.teamId}`,
    teamAbbr: `T${overrides.teamId}`,
    teamLogo: "",
    primaryPosition: overrides.role === "SP" || overrides.role === "RP" ? "P" : overrides.role,
    positions: [overrides.role],
    isPitcher,
    pa: isPitcher ? 0 : 180,
    ab: isPitcher ? 0 : 160,
    avg: isPitcher ? 0 : 0.28,
    obp: isPitcher ? 0 : 0.35,
    slg: isPitcher ? 0 : 0.44,
    ops: isPitcher ? 0 : 0.79,
    opsPlus: isPitcher ? 100 : 110,
    woba: isPitcher ? 0 : 0.34,
    wrcPlus: isPitcher ? 100 : 110,
    hr: isPitcher ? 0 : 6,
    rbi: isPitcher ? 0 : 25,
    sb: isPitcher ? 0 : 3,
    iso: isPitcher ? 0 : 0.16,
    ip: isPitcher ? (overrides.role === "SP" ? 45 : 22) : 0,
    games: isPitcher ? (overrides.role === "SP" ? 9 : 20) : 45,
    gamesStarted: isPitcher ? (overrides.role === "SP" ? 9 : 0) : 0,
    era: isPitcher ? 3.5 : 0,
    eraPlus: isPitcher ? 115 : 100,
    whip: isPitcher ? 1.25 : 0,
    whipPlus: isPitcher ? 112 : 100,
    fip: isPitcher ? 3.6 : 0,
    fipPlus: isPitcher ? 112 : 100,
    kPer9: isPitcher ? 8.2 : 0,
    bbPer9: isPitcher ? 2.8 : 0,
    kToBb: isPitcher ? 2.9 : 0,
    saves: 0,
    hrAllowed: isPitcher ? 2 : 0,
    decActive: true,
    recent14dActive: true,
    fieldingGames: {},
    ...overrides,
  };
}

function makeLeaguePlayers(): RawDraftPlayerInput[] {
  const players: RawDraftPlayerInput[] = [];
  let id = 1000;
  const rrTeams = [693, 699, 695, 692, 698, 696];
  for (const tid of rrTeams) {
    // Give Leones a weak SP group so SP need stands out
    const spBoost = tid === 695 ? -35 : 5;
    const rpBoost = tid === 699 ? -35 : 0;
    players.push(
      makePlayer({
        playerId: id++,
        name: `SP ${tid}`,
        teamId: tid,
        role: "SP",
        fipPlus: 105 + spBoost,
        eraPlus: 105 + spBoost,
        whipPlus: 105 + spBoost,
      }),
      makePlayer({
        playerId: id++,
        name: `RP ${tid}`,
        teamId: tid,
        role: "RP",
        fipPlus: 105 + rpBoost,
        eraPlus: 105 + rpBoost,
        whipPlus: 105 + rpBoost,
      }),
      makePlayer({ playerId: id++, name: `C ${tid}`, teamId: tid, role: "C", wrcPlus: 100 }),
      makePlayer({ playerId: id++, name: `IF ${tid}`, teamId: tid, role: "IF", wrcPlus: 105 }),
      makePlayer({ playerId: id++, name: `OF ${tid}`, teamId: tid, role: "OF", wrcPlus: 108 }),
      makePlayer({ playerId: id++, name: `DH ${tid}`, teamId: tid, role: "DH", wrcPlus: 112 })
    );
  }

  // Eliminated pool (Caribes 694, Bravos 697, Magallanes 696, Tiburones 698)
  for (const tid of [CARIBES_TEAM_ID, BRAVOS_TEAM_ID, MAGALLANES_TEAM_ID, TIBURONES_TEAM_ID]) {
    players.push(
      makePlayer({
        playerId: id++,
        name: `As SP ${tid}`,
        teamId: tid,
        role: "SP",
        fipPlus: 145,
        eraPlus: 140,
        whipPlus: 135,
        kToBb: 4.1,
      }),
      makePlayer({
        playerId: id++,
        name: `SP2 ${tid}`,
        teamId: tid,
        role: "SP",
        fipPlus: 108,
        eraPlus: 104,
      }),
      makePlayer({
        playerId: id++,
        name: `Cerrador RP ${tid}`,
        teamId: tid,
        role: "RP",
        fipPlus: 138,
        eraPlus: 134,
        saves: 9,
      }),
      makePlayer({
        playerId: id++,
        name: `Bate OF ${tid}`,
        teamId: tid,
        role: "OF",
        wrcPlus: 135,
        obp: 0.39,
        iso: 0.21,
        woba: 0.39,
      }),
      makePlayer({
        playerId: id++,
        name: `IF ${tid}`,
        teamId: tid,
        role: "IF",
        wrcPlus: 120,
        positions: ["IF", "OF"],
      }),
      makePlayer({
        playerId: id++,
        name: `C ${tid}`,
        teamId: tid,
        role: "C",
        wrcPlus: 112,
      })
    );
  }

  // Give Leones criollos + 3 active importados + 1 released importado
  players.push(
    makePlayer({
      playerId: 9001,
      name: "Criollo Estelar",
      teamId: LEONES_TEAM_ID,
      role: "OF",
      origin: "criollo",
      isActiveImportado: false,
      wrcPlus: 72,
    }),
    makePlayer({
      playerId: 9002,
      name: "Importado Activo 1",
      teamId: LEONES_TEAM_ID,
      role: "RP",
      origin: "importado",
      isActiveImportado: true,
      fipPlus: 85,
      eraPlus: 82,
    }),
    makePlayer({
      playerId: 9003,
      name: "Importado Activo 2",
      teamId: LEONES_TEAM_ID,
      role: "SP",
      origin: "importado",
      isActiveImportado: true,
      fipPlus: 90,
      eraPlus: 88,
    }),
    makePlayer({
      playerId: 9004,
      name: "Importado Activo 3",
      teamId: LEONES_TEAM_ID,
      role: "RP",
      origin: "importado",
      isActiveImportado: true,
      fipPlus: 95,
      eraPlus: 92,
    }),
    makePlayer({
      playerId: 9005,
      name: "Importado Dejado Libre",
      teamId: LEONES_TEAM_ID,
      role: "SP",
      origin: "importado",
      isActiveImportado: false,
      fipPlus: 60,
      eraPlus: 60,
    })
  );

  return players;
}

test("LVBP Chapter VI rules: 4 rounds (1 addition + 3 substitutions), ascending 1->5, zero duplicates", () => {
  const standings = makeStandingsFixture();
  const players = makeLeaguePlayers();
  const ctx = buildRoundRobinContext(standings, [], 2026, "tiburones_advances", null);

  assert.equal(ctx.roundRobinOrder.length, 5);
  assert.deepEqual(
    ctx.roundRobinOrder.map((s) => s.draftSlot),
    [1, 2, 3, 4, 5]
  );

  const needs = computeFiveTeamNeeds(ctx.roundRobinOrder, players);
  const pool = buildCandidatePool(ctx, players);
  const leonesPlayers = players.filter((p) => p.teamId === LEONES_TEAM_ID);
  const sim = simulateFullDraft(ctx, pool, needs, { leonesPlayers });

  assert.equal(sim.picks.length, 20);
  const expectedOrder = ctx.roundRobinOrder.map((s) => s.teamId);

  for (let round = 1; round <= 4; round++) {
    const roundPicks = sim.picks.filter((p) => p.round === round);
    assert.equal(roundPicks.length, 5);
    assert.deepEqual(
      roundPicks.map((p) => p.teamId),
      expectedOrder
    );
    const expectedType = round === 1 ? "addition" : "substitution";
    for (const p of roundPicks) {
      assert.equal(p.roundType, expectedType);
    }
  }

  const pickedIds = sim.picks.filter((p) => !p.passed && p.playerId !== null).map((p) => p.playerId);
  assert.equal(new Set(pickedIds).size, pickedIds.length);
});

test("Both Play-In scenarios swap 5th seed and eliminated pool cleanly", () => {
  const standings = makeStandingsFixture();

  const tibCtx = buildRoundRobinContext(standings, [], 2026, "tiburones_advances", null);
  assert.equal(tibCtx.roundRobinOrder[4].teamId, TIBURONES_TEAM_ID);
  assert.equal(tibCtx.roundRobinOrder[4].isPlayInWinner, true);
  assert.ok(tibCtx.eliminatedTeamIds.includes(MAGALLANES_TEAM_ID));
  assert.ok(!tibCtx.eliminatedTeamIds.includes(TIBURONES_TEAM_ID));

  const magCtx = buildRoundRobinContext(standings, [], 2026, "magallanes_advances", MAGALLANES_TEAM_ID);
  assert.equal(magCtx.roundRobinOrder[4].teamId, MAGALLANES_TEAM_ID);
  assert.equal(magCtx.roundRobinOrder[4].isPlayInWinner, true);
  assert.equal(magCtx.isScenarioOfficial, true);
  assert.ok(magCtx.eliminatedTeamIds.includes(TIBURONES_TEAM_ID));
  assert.ok(!magCtx.eliminatedTeamIds.includes(MAGALLANES_TEAM_ID));
});

test("Game theory: denialValue responds to rival gap/scarcity & availability drops with upstream need", () => {
  const standings = makeStandingsFixture();
  const ctx = buildRoundRobinContext(standings, [], 2026, "tiburones_advances", null);
  // Slot order: 1 LAR (693), 2 ARA (699), 3 CAR/Leones (695), 4 ZUL (692), 5 LAG (698)
  const poolPlayers = [
    makePlayer({ playerId: 1, name: "Elite SP", teamId: CARIBES_TEAM_ID, role: "SP", fipPlus: 155, eraPlus: 150, whipPlus: 145, kToBb: 4.5 }),
    makePlayer({ playerId: 2, name: "Average SP", teamId: BRAVOS_TEAM_ID, role: "SP", fipPlus: 92, eraPlus: 90, whipPlus: 92, kToBb: 1.8 }),
    makePlayer({ playerId: 3, name: "Elite OF", teamId: MAGALLANES_TEAM_ID, role: "OF", wrcPlus: 148, obp: 0.41, iso: 0.24, woba: 0.41 }),
  ];

  // Downstream rival ZUL (692) desperately needs SP
  const leagueHighDownstream = [
    makePlayer({ playerId: 10, name: "ZUL Weak SP", teamId: 692, role: "SP", fipPlus: 55, eraPlus: 55, whipPlus: 60 }),
    makePlayer({ playerId: 11, name: "LAR Strong SP", teamId: 693, role: "SP", fipPlus: 130, eraPlus: 130, whipPlus: 125 }),
    makePlayer({ playerId: 12, name: "ARA Strong SP", teamId: 699, role: "SP", fipPlus: 128, eraPlus: 125, whipPlus: 125 }),
  ];
  // Upstream rival LAR (693) desperately needs SP
  const leagueHighUpstream = [
    makePlayer({ playerId: 10, name: "ZUL Strong SP", teamId: 692, role: "SP", fipPlus: 135, eraPlus: 135, whipPlus: 130 }),
    makePlayer({ playerId: 11, name: "LAR Weak SP", teamId: 693, role: "SP", fipPlus: 52, eraPlus: 52, whipPlus: 58 }),
    makePlayer({ playerId: 12, name: "ARA Weak SP", teamId: 699, role: "SP", fipPlus: 55, eraPlus: 55, whipPlus: 60 }),
  ];

  const pool = buildCandidatePool(ctx, poolPlayers);
  const evalDownstream = evaluateCandidatesForLeones(
    ctx,
    pool,
    computeFiveTeamNeeds(ctx.roundRobinOrder, leagueHighDownstream),
    { seedKey: "gt-test" }
  );
  const evalUpstream = evaluateCandidatesForLeones(
    ctx,
    pool,
    computeFiveTeamNeeds(ctx.roundRobinOrder, leagueHighUpstream),
    { seedKey: "gt-test" }
  );

  const aceDown = evalDownstream.find((c) => c.playerId === 1)!;
  const aceUp = evalUpstream.find((c) => c.playerId === 1)!;

  assert.ok(
    aceDown.denialValue > aceUp.denialValue,
    `Expected higher denialValue when downstream rival has severe SP gap (${aceDown.denialValue} vs ${aceUp.denialValue})`
  );
  assert.ok(
    aceUp.availabilityAtLeonesPick < aceDown.availabilityAtLeonesPick,
    `Expected lower availability when upstream rivals have severe SP gap (${aceUp.availabilityAtLeonesPick} vs ${aceDown.availabilityAtLeonesPick})`
  );
});

test("Numeric safety: zero NaN/Infinity with tiny samples and valid Entra/Sale deltas", () => {
  const standings = makeStandingsFixture();
  const ctx = buildRoundRobinContext(standings, [], 2026, "tiburones_advances", null);
  const tinyPlayers: RawDraftPlayerInput[] = [
    makePlayer({
      playerId: 501,
      name: "Tiny Batter",
      teamId: CARIBES_TEAM_ID,
      role: "OF",
      pa: 1,
      ab: 1,
      avg: 1.0,
      obp: 1.0,
      slg: 4.0,
      ops: 5.0,
      woba: 2.0,
      wrcPlus: 999,
      iso: 3.0,
    }),
    makePlayer({
      playerId: 502,
      name: "Tiny Pitcher",
      teamId: BRAVOS_TEAM_ID,
      role: "RP",
      ip: 0.1,
      games: 1,
      gamesStarted: 0,
      era: 0,
      eraPlus: Number.NaN,
      whip: Number.POSITIVE_INFINITY,
      whipPlus: Number.NaN,
      fipPlus: Number.NaN,
      kToBb: Number.POSITIVE_INFINITY,
    }),
    makePlayer({
      playerId: 503,
      name: "Leones Bench Criollo",
      teamId: LEONES_TEAM_ID,
      role: "OF",
      origin: "criollo",
      isActiveImportado: false,
      pa: 25,
      wrcPlus: 70,
      obp: 0.25,
      iso: 0.06,
      woba: 0.25,
    }),
    makePlayer({
      playerId: 504,
      name: "Leones Active Importado",
      teamId: LEONES_TEAM_ID,
      role: "RP",
      origin: "importado",
      isActiveImportado: true,
      ip: 12,
      games: 10,
      fipPlus: 82,
      eraPlus: 80,
    }),
  ];

  const needs = computeFiveTeamNeeds(ctx.roundRobinOrder, tinyPlayers);
  const pool = buildCandidatePool(ctx, tinyPlayers);
  const evaluated = evaluateCandidatesForLeones(ctx, pool, needs);

  for (const c of evaluated) {
    assert.ok(Number.isFinite(c.intrinsicValue));
    assert.ok(Number.isFinite(c.leonesFitScore));
    assert.ok(Number.isFinite(c.availabilityAtLeonesPick));
    assert.ok(Number.isFinite(c.denialValue));
    assert.ok(Number.isFinite(c.netImpactScore));
    assert.ok(Number.isFinite(c.projectedRuns16G));
    assert.ok(c.leonesFitScore >= 0 && c.leonesFitScore <= 100);
    assert.ok(c.denialValue >= 0 && c.denialValue <= 100);
    assert.ok(c.netImpactScore >= 0 && c.netImpactScore <= 100);
  }

  const leonesPlayers = tinyPlayers.filter((p) => p.teamId === LEONES_TEAM_ID);
  const targets = buildSubstitutionTargets(leonesPlayers);
  assert.equal(targets.length, 1);
  assert.equal(targets[0].playerId, 504);
  assert.equal(targets[0].origin, "importado");

  const comps = buildSubstitutionRecommendations(leonesPlayers, evaluated);
  assert.ok(comps.length > 0);
  for (const comp of comps) {
    assert.ok(Number.isFinite(comp.runsDelta16G));
    assert.ok(comp.summary.includes("Entra "));
    assert.ok(comp.summary.includes("Sale "));
    assert.equal(comp.outgoingPlayerId, 504);
  }
});

test("LVBP §6.01: substitutions strictly replace ONLY active importados, never criollos or released importados", () => {
  const standings = makeStandingsFixture();
  const players = makeLeaguePlayers();
  const ctx = buildRoundRobinContext(standings, [], 2026, "tiburones_advances", null);
  const needs = computeFiveTeamNeeds(ctx.roundRobinOrder, players);
  const pool = buildCandidatePool(ctx, players);
  const leonesPlayers = players.filter((p) => p.teamId === LEONES_TEAM_ID);

  const targets = buildSubstitutionTargets(leonesPlayers);
  assert.equal(targets.length, 3);
  for (const t of targets) {
    assert.equal(t.origin, "importado");
    assert.notEqual(t.playerId, 9001, "Criollo must never be a substitution target");
    assert.notEqual(t.playerId, 9005, "Released importado must never be a substitution target");
  }

  const sim = simulateFullDraft(ctx, pool, needs, { leonesPlayers });
  const leonesSubs = sim.leonesPicks.filter(
    (p) => p.roundType === "substitution" && !p.passed && p.replacedPlayerId !== null
  );
  assert.equal(leonesSubs.length, 3);
  const replacedIds = leonesSubs.map((p) => p.replacedPlayerId!);
  assert.equal(new Set(replacedIds).size, 3, "Each substitution must replace a distinct active importado");
  for (const id of replacedIds) {
    assert.ok([9002, 9003, 9004].includes(id), `Unexpected outgoing player ${id}`);
  }
});

test("Interactive draft supports PASS (§6.02.5), autoAdvance, decay, and undo", () => {
  const standings = makeStandingsFixture();
  const players = makeLeaguePlayers();
  const ctx = buildRoundRobinContext(standings, [], 2026, "tiburones_advances", null);
  const initialNeeds = computeFiveTeamNeeds(ctx.roundRobinOrder, players);
  const pool = buildCandidatePool(ctx, players);

  const base = createInteractiveDraftState(pool, initialNeeds, "leones_only");
  const atLeones = autoAdvanceToNextUserTurn(base, ctx, pool);
  assert.equal(atLeones.picks.length, ctx.leonesSlot - 1);

  const beforeWeight =
    atLeones.teamNeeds.find((t) => t.teamId === LEONES_TEAM_ID)!.needWeights.SP;
  const afterDecay = applyPickNeedDecay(atLeones.teamNeeds, LEONES_TEAM_ID, "SP");
  const afterWeight = afterDecay.find((t) => t.teamId === LEONES_TEAM_ID)!.needWeights.SP;
  assert.ok(afterWeight < beforeWeight);

  // PASS turn (§6.02.5)
  const afterPass = applyInteractivePick(atLeones, ctx, pool, {
    playerId: null,
    passed: true,
    rationale: "Paso estratégico.",
  });
  assert.equal(afterPass.picks.at(-1)?.passed, true);
  assert.equal(afterPass.picks.at(-1)?.playerId, null);

  // Undo restores exact prior pick index
  const undone = undoInteractivePick(afterPass, ctx, pool, initialNeeds);
  assert.equal(undone.picks.length, atLeones.picks.length);
  assert.equal(undone.currentPickIndex, atLeones.currentPickIndex);
});

test("Static UI copy audit: zero forbidden terms in draft routes/components", () => {
  const root = process.cwd();
  const dirs = [
    path.join(root, "src/app/draft"),
    path.join(root, "src/components/draft"),
  ];
  const forbiddenPatterns = [
    /saberm[eé]tric/i,
    /Exit Velocity/i,
    /Launch Angle/i,
    /\bBarrel/i,
    /Sprint Speed/i,
    /\bELO\b/,
    /iteraciones/i,
    /softmax/i,
    /text-slate-400/,
    /text-slate-500/,
    /animate-ping/,
    /animate-pulse/,
    /shadow-\[0_0_/,
  ];

  const violations: string[] = [];

  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile() || !/\.(ts|tsx|js|jsx|css)$/.test(entry.name)) continue;
      const fullPath = path.join(dir, entry.name);
      const content = fs.readFileSync(fullPath, "utf8");
      for (const regex of forbiddenPatterns) {
        if (regex.test(content)) {
          violations.push(`${path.relative(root, fullPath)} matched ${regex}`);
        }
      }
    }
  }

  assert.deepEqual(violations, []);
});
