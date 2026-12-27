import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const ROOT = process.cwd();
const PLAYERS_DIR = path.join(ROOT, "public", "assets", "players");
const STAFF_DIR = path.join(ROOT, "public", "assets", "staff");
const PHOTOS_DATA_TS = path.join(ROOT, "src", "lib", "player-photos-data.ts");
const ROSTER_JSON = path.join(ROOT, "public", "data", "roster_latest.json");
const ROSTER_DATA_TS = path.join(ROOT, "src", "data", "roster-data.ts");
const TANGO_TS = path.join(ROOT, "src", "lib", "tango-lineup-engine.ts");
const HISTORY_API_TS = path.join(ROOT, "src", "lib", "lvbp-history-api.ts");
const HISTORY_PHOTO_ROUTE_TS = path.join(
  ROOT,
  "src",
  "app",
  "api",
  "history",
  "players",
  "[id]",
  "photo",
  "route.ts"
);

const PLACEHOLDER_MD5S = new Set([
  "e8d4e61171c4724c1f8fce158c4e379b", // MLB lockout home-plate (11,820B)
  "0b1ff24ce8e6b899e1ce22d1520154a5", // MLB generic silhouette (5,318B)
  "4b0a38bb6f2a21ea545b6d0aa4304f82", // MLB generic silhouette (2,546B)
  "3be12c5f085612c65d28ca990dab6fa3", // TuJonrón no_picture.png (12,012B)
  "17e8674b46d1b7cdf4eb109cd58a3970", // LVBP History API placeholder (6,684B)
]);

function md5File(filePath) {
  const buf = fs.readFileSync(filePath);
  return createHash("md5").update(buf).digest("hex");
}

test("LOCAL_PLAYER_IDS matches public/assets/players/*.png 1:1", () => {
  const diskIds = fs
    .readdirSync(PLAYERS_DIR)
    .filter((f) => /^\d+\.png$/.test(f))
    .map((f) => Number(f.replace(/\.png$/, "")))
    .sort((a, b) => a - b);

  const tsContent = fs.readFileSync(PHOTOS_DATA_TS, "utf8");
  const match = tsContent.match(/LOCAL_PLAYER_IDS\s*=\s*new Set<number>\(\[([\s\S]*?)\]\)/);
  assert.ok(match, "LOCAL_PLAYER_IDS declaration not found");

  const tsIds = match[1]
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);

  assert.deepEqual(tsIds, diskIds, "Mismatch between LOCAL_PLAYER_IDS and disk PNGs");
});

test("no player or staff PNG is a known placeholder or tiny corrupted file", () => {
  for (const dir of [PLAYERS_DIR, STAFF_DIR]) {
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith(".png")) continue;
      const fullPath = path.join(dir, file);
      const stat = fs.statSync(fullPath);
      assert.ok(
        stat.size >= 2000,
        `${path.relative(ROOT, fullPath)} is too small (${stat.size}B)`
      );
      const hash = md5File(fullPath);
      assert.ok(
        !PLACEHOLDER_MD5S.has(hash),
        `${path.relative(ROOT, fullPath)} matches known placeholder MD5 ${hash}`
      );
    }
  }
});

test("roster_latest.json has zero players without mlbId across all weeks", () => {
  const roster = JSON.parse(fs.readFileSync(ROSTER_JSON, "utf8"));
  assert.ok(Array.isArray(roster.players) && roster.players.length >= 25);
  assert.ok(Array.isArray(roster.weeks) && roster.weeks.length >= 10);

  for (const p of roster.players) {
    assert.ok(
      Number(p.mlbId) > 0,
      `Active roster player missing mlbId: ${p.name}`
    );
  }
  for (const week of roster.weeks) {
    for (const p of week.players || []) {
      assert.ok(
        Number(p.mlbId) > 0,
        `Week ${week.weekNumber} player missing mlbId: ${p.name}`
      );
    }
  }
});

test("roster-data.ts has no no_picture.png and all local photoUrl paths exist", () => {
  const content = fs.readFileSync(ROSTER_DATA_TS, "utf8");
  assert.ok(!content.includes("no_picture.png"), "no_picture.png still referenced in roster-data.ts");

  const localRefs = [...content.matchAll(/photoUrl:\s*"(\/assets\/[^"]+)"/g)].map(
    (m) => m[1]
  );
  assert.ok(localRefs.length >= 5, "Expected staff local photos in roster-data.ts");
  for (const ref of localRefs) {
    const absPath = path.join(ROOT, "public", ref.replace(/^\//, ""));
    assert.ok(fs.existsSync(absPath), `Missing referenced asset: ${ref}`);
  }
});

test("tango-lineup-engine.ts uses getPlayerHeadshotUrl instead of hardcoded midfield people spots", () => {
  const content = fs.readFileSync(TANGO_TS, "utf8");
  assert.ok(
    !content.includes("midfield.mlbstatic.com/v1/people/"),
    "Found hardcoded midfield.mlbstatic.com/v1/people/ URL in tango-lineup-engine.ts"
  );
});

test("lvbp-history-api.ts and history photo route handle real portraits and block lockout placeholder", () => {
  const apiContent = fs.readFileSync(HISTORY_API_TS, "utf8");
  assert.ok(
    apiContent.includes("/api/history/players/"),
    "lvbp-history-api.ts must map historical players to /api/history/players/{id}/photo"
  );
  assert.ok(
    !apiContent.includes("playerAvatar: getPlayerHeadshotUrl(0)"),
    "lvbp-history-api.ts must not hardcode getPlayerHeadshotUrl(0) for player rows"
  );

  const routeContent = fs.readFileSync(HISTORY_PHOTO_ROUTE_TS, "utf8");
  assert.ok(
    routeContent.includes("e8d4e61171c4724c1f8fce158c4e379b"),
    "history photo route must reject MLB lockout placeholder MD5"
  );
});
