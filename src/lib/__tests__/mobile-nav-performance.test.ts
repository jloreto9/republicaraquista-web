import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

async function runTests() {
  console.log("=== Ejecutando suite: Rendimiento Navegación Móvil y Caché Stats ===");

  const rootDir = process.cwd();

  // 1. Verificar loading.tsx en raíz y rutas dinámicas del menú inferior
  console.log("1. Verificando límites loading.tsx para rutas dinámicas del BottomNav...");
  const requiredLoadingFiles = [
    "src/app/loading.tsx",
    "src/app/game-center/loading.tsx",
    "src/app/standings/loading.tsx",
    "src/app/individuales/loading.tsx",
  ];
  for (const relPath of requiredLoadingFiles) {
    assert.ok(
      fs.existsSync(path.join(rootDir, relPath)),
      `Debe existir ${relPath} para evitar bloqueo en navegación móvil`
    );
  }

  // 2. Verificar que BottomNav usa useLinkStatus, touch-manipulation y sin backdrop-blur-md
  console.log("2. Verificando optimizaciones táctiles y GPU en BottomNav y MobileNav...");
  const bottomNavSrc = fs.readFileSync(
    path.join(rootDir, "src/components/layout/bottom-nav.tsx"),
    "utf8"
  );
  assert.ok(bottomNavSrc.includes("useLinkStatus"), "BottomNav debe usar useLinkStatus");
  assert.ok(bottomNavSrc.includes("touch-manipulation"), "BottomNav debe usar touch-manipulation");
  assert.ok(
    !bottomNavSrc.includes("backdrop-blur"),
    "BottomNav no debe usar backdrop-blur fijo en móvil"
  );

  const mobileNavSrc = fs.readFileSync(
    path.join(rootDir, "src/components/layout/mobile-nav.tsx"),
    "utf8"
  );
  assert.ok(
    !mobileNavSrc.includes("backdrop-blur"),
    "MobileNav no debe usar backdrop-blur sticky en móvil"
  );

  // 3. Verificar que public/sw.js no intercepta payloads RSC ni prefetch de Next.js
  console.log("3. Verificando exclusión de RSC/prefetch en public/sw.js...");
  const swSrc = fs.readFileSync(path.join(rootDir, "public/sw.js"), "utf8");
  assert.ok(swSrc.includes('"_rsc"'), "sw.js debe excluir parámetro _rsc");
  assert.ok(swSrc.includes('"RSC"'), "sw.js debe excluir header RSC");
  assert.ok(
    swSrc.includes('"Next-Router-Prefetch"'),
    "sw.js debe excluir header Next-Router-Prefetch"
  );
  assert.ok(
    swSrc.includes("text/x-component"),
    "sw.js no debe cachear respuestas text/x-component"
  );

  // 4. Verificar deduplicación in-flight + caché TTL de getBattingStats / getPitchingStats
  console.log("4. Verificando deduplicación in-flight y caché TTL en getBattingStats / getPitchingStats...");
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://mock.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "mock-anon-key";

  const supabaseMod = await import("../supabase");
  const { supabase, getBattingStats, getPitchingStats, clearCanonicalSyncCache } = supabaseMod;
  assert.ok(supabase, "Cliente Supabase mock debe inicializarse");

  clearCanonicalSyncCache();

  const originalFrom = supabase.from.bind(supabase);
  const originalFetch = globalThis.fetch;

  let battingDbCalls = 0;
  let pitchingDbCalls = 0;

  const sampleBattingRows = [
    {
      game_id: 9001,
      player_id: 101,
      team_id: 695,
      ab: 4,
      r: 1,
      h: 2,
      doubles: 1,
      triples: 0,
      hr: 1,
      rbi: 2,
      bb: 1,
      so: 0,
      sb: 0,
      cs: 0,
      hbp: 0,
      sf: 0,
      sh: 0,
      players: { full_name: "Jugador Caracas" },
      games: { season: 2026, game_type: "R", status: "Final", venue: "Estadio Monumental", home_team_id: 695 },
    },
    {
      game_id: 9001,
      player_id: 202,
      team_id: 696,
      ab: 4,
      r: 0,
      h: 1,
      doubles: 0,
      triples: 0,
      hr: 0,
      rbi: 0,
      bb: 0,
      so: 2,
      sb: 0,
      cs: 0,
      hbp: 0,
      sf: 0,
      sh: 0,
      players: { full_name: "Jugador Rival" },
      games: { season: 2026, game_type: "R", status: "Final", venue: "Estadio Monumental", home_team_id: 695 },
    },
  ];

  const samplePitchingRows = [
    {
      game_id: 9001,
      player_id: 301,
      team_id: 695,
      ip_decimal: 5.0,
      h: 3,
      r: 1,
      er: 1,
      bb: 1,
      hbp: 0,
      so: 6,
      hr: 0,
      players: { full_name: "Lanzador Caracas" },
      games: { season: 2026, game_type: "R", status: "Final", venue: "Estadio Monumental", home_team_id: 695 },
    },
    {
      game_id: 9001,
      player_id: 402,
      team_id: 696,
      ip_decimal: 4.0,
      h: 5,
      r: 3,
      er: 3,
      bb: 2,
      hbp: 0,
      so: 3,
      hr: 1,
      players: { full_name: "Lanzador Rival" },
      games: { season: 2026, game_type: "R", status: "Final", venue: "Estadio Monumental", home_team_id: 695 },
    },
  ];

  const makeMockQuery = (table: string) => {
    const result =
      table === "batting_stats"
        ? { data: sampleBattingRows, count: sampleBattingRows.length, error: null }
        : table === "pitching_stats"
        ? { data: samplePitchingRows, count: samplePitchingRows.length, error: null }
        : { data: [], count: 0, error: null };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any = {
      select: () => chain,
      eq: () => chain,
      in: () => chain,
      order: () => chain,
      range: async () => {
        await new Promise((r) => setTimeout(r, 15));
        if (table === "batting_stats") battingDbCalls++;
        if (table === "pitching_stats") pitchingDbCalls++;
        return result;
      },
      then: (resolve: (v: unknown) => void) => resolve(result),
    };
    return chain;
  };

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase as any).from = (table: string) => makeMockQuery(table);
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ dates: [], stats: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch;

    // Llamadas concurrentes (simula / cargando tabla general + líderes de Caracas al mismo tiempo)
    const [allBat, carBat, allPit, carPit] = await Promise.all([
      getBattingStats(2026, "R", "all", 250, 0),
      getBattingStats(2026, "R", 695, 10, 0),
      getPitchingStats(2026, "R", "all", 250, 0),
      getPitchingStats(2026, "R", 695, 10, 0.1),
    ]);

    assert.equal(battingDbCalls, 1, "Llamadas concurrentes a batting_stats deben deduplicarse en 1 query");
    assert.equal(pitchingDbCalls, 1, "Llamadas concurrentes a pitching_stats deben deduplicarse en 1 query");
    assert.equal(allBat.length, 2, "Pool general de bateo debe retornar ambos jugadores");
    assert.equal(carBat.length, 1, "Filtro Caracas (695) debe aislar solo al jugador de Leones");
    assert.equal(carBat[0].playerId, 101);
    assert.equal(allPit.length, 2, "Pool general de pitcheo debe retornar ambos lanzadores");
    assert.equal(carPit.length, 1, "Filtro Caracas (695) debe aislar solo al lanzador de Leones");
    assert.equal(carPit[0].playerId, 301);

    // Segunda navegación inmediata (simula tap a /individuales) debe reutilizar caché TTL
    const [cachedBat, cachedPit] = await Promise.all([
      getBattingStats(2026, "R", "all", 500, 0),
      getPitchingStats(2026, "R", "all", 500, 0),
    ]);
    assert.equal(battingDbCalls, 1, "Segunda consulta dentro del TTL no debe golpear Supabase");
    assert.equal(pitchingDbCalls, 1, "Segunda consulta dentro del TTL no debe golpear Supabase");
    assert.equal(cachedBat.length, 2);
    assert.equal(cachedPit.length, 2);

    // clearCanonicalSyncCache debe invalidar la caché para pruebas y resync
    clearCanonicalSyncCache();
    await getBattingStats(2026, "R", "all", 250, 0);
    assert.equal(battingDbCalls, 2, "Tras clearCanonicalSyncCache debe volver a consultar Supabase");
  } finally {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase as any).from = originalFrom;
    globalThis.fetch = originalFetch;
    clearCanonicalSyncCache();
  }

  console.log("=== TODAS LAS PRUEBAS DE RENDIMIENTO MÓVIL PASARON EXITOSAMENTE ===");
}

runTests().catch((err) => {
  console.error("Fallo en mobile-nav-performance.test.ts:", err);
  process.exit(1);
});
