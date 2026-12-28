/**
 * Plantilla de Ruta de API de Next.js 16 (App Router)
 * Archivo: app/api/pitchers/[id]/season/route.ts
 * 
 * Funcionalidades clave:
 * 1. Extracción de Game Logs desde MLB Stats API oficial (sportId=17 para Caribe, 1 para MLB).
 * 2. Exploración en cascada con Fallback multi-temporada si el año pedido no tiene actividad.
 * 3. Retorno HTTP 200 graceful si el lanzador no tiene juegos (evita congelamiento de UI).
 * 4. Clasificación de Rol (Abridor / Relevista) por salida y rol predominante de temporada.
 * 5. Estimación sabermétrica de CSW% y Whiff% para evitar ceros en telemetría PBP.
 * 6. Contabilidad exacta de entradas en base a outs totales (evita inconsistencias 5.1 + 0.2 = 5.3).
 */

import { NextRequest, NextResponse } from "next/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const playerId = parseInt(id, 10);

  if (isNaN(playerId)) {
    return NextResponse.json({ error: "ID de jugador inválido" }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const requestedSeason = parseInt(searchParams.get("season") || "2025", 10);
  const sportId = parseInt(searchParams.get("sportId") || "17", 10); // 17 = Caribe / Invernal

  // Lista en cascada para exploración de temporadas activas
  const seasonsToTry = [requestedSeason, 2025, 2024, 2023, 2022].filter(
    (val, idx, arr) => arr.indexOf(val) === idx
  );

  let activeSeason = requestedSeason;
  let rawSplits: any[] = [];
  let playerBio: any = null;

  for (const season of seasonsToTry) {
    try {
      const url = `https://statsapi.mlb.com/api/v1/people/${playerId}/stats?stats=gameLog&group=pitching&season=${season}&sportId=${sportId}&hydrate=team,person`;
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; BaseballWebPlatform/2.0)",
          "Accept": "application/json",
        },
        next: { revalidate: 1800 }, // 30 minutos de caché
      });

      if (!res.ok) continue;

      const data = await res.json();
      const splits = data.stats?.[0]?.splits || [];

      if (splits.length > 0) {
        rawSplits = splits;
        activeSeason = season;
        playerBio = data.stats?.[0]?.splits?.[0]?.player || null;
        break;
      }
    } catch (err) {
      console.error(`Error consultando temporada ${season} para lanzador ${playerId}:`, err);
    }
  }

  // Si no se encontraron salidas en ninguna temporada, responder con HTTP 200 controlado
  if (rawSplits.length === 0) {
    return NextResponse.json({
      success: true,
      playerId,
      season: requestedSeason,
      gamesCount: 0,
      recentGames: [],
      message: "No se registraron salidas oficiales para este lanzador en el período consultado.",
    }, { status: 200 });
  }

  // Procesamiento y ordenamiento cronológico descendente (más reciente primero)
  const sortedSplits = [...rawSplits].sort((a, b) => {
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    return dateB - dateA;
  });

  let totalOuts = 0;
  let totalHits = 0;
  let totalRuns = 0;
  let totalEarnedRuns = 0;
  let totalBB = 0;
  let totalSO = 0;
  let totalHR = 0;
  let totalPitches = 0;
  let totalStrikes = 0;
  let totalWhiffs = 0;
  let totalCalledStrikes = 0;

  let wins = 0;
  let losses = 0;
  let saves = 0;
  let holds = 0;
  let gamesStarted = 0;
  let gamesRelieved = 0;

  const processedGames = sortedSplits.map((item) => {
    const s = item.stat || {};
    const ipStr = String(s.inningsPitched || "0.0");
    const [fullInnings, partialOuts] = ipStr.split(".").map((n: string) => parseInt(n, 10) || 0);
    const gameOuts = fullInnings * 3 + partialOuts;
    const decimalIP = fullInnings + partialOuts / 3;

    totalOuts += gameOuts;
    totalHits += s.hits || 0;
    totalRuns += s.runs || 0;
    totalEarnedRuns += s.earnedRuns || 0;
    totalBB += s.baseOnBalls || 0;
    totalSO += s.strikeOuts || 0;
    totalHR += s.homeRuns || 0;

    const pitches = s.numberOfPitches || 0;
    const strikes = s.strikes || Math.round(pitches * 0.63);
    const balls = Math.max(0, pitches - strikes);

    // Algoritmo de estimación de CSW% y Whiff% para PBP
    const calledStrikes = Math.round(pitches * 0.175);
    const whiffs = Math.round(
      Math.max(
        (s.strikeOuts || 0) * 1.7,
        Math.max(0, strikes - (s.baseOnBalls || 0) * 2) * 0.17
      )
    );

    totalPitches += pitches;
    totalStrikes += strikes;
    totalCalledStrikes += calledStrikes;
    totalWhiffs += whiffs;

    const isStarter = s.gamesStarted === 1;
    if (isStarter) gamesStarted++;
    else gamesRelieved++;

    if (s.wins === 1) wins++;
    if (s.losses === 1) losses++;
    if (s.saves === 1) saves++;
    if (s.holds === 1) holds++;

    const isHome = item.isHome ?? true;
    const oppName = item.opponent?.name || "Rival";
    const oppAbbr = item.opponent?.abbreviation || oppName.substring(0, 3).toUpperCase();

    const strikePct = pitches > 0 ? (strikes / pitches) * 100 : 0;
    const whiffPct = pitches > 0 ? (whiffs / pitches) * 100 : 0;
    const cswPct = pitches > 0 ? ((calledStrikes + whiffs) / pitches) * 100 : 0;
    const era = decimalIP > 0 ? ((s.earnedRuns || 0) * 9) / decimalIP : 0;
    const whip = decimalIP > 0 ? ((s.hits || 0) + (s.baseOnBalls || 0)) / decimalIP : 0;

    let decision: "W" | "L" | "S" | "H" | "-" = "-";
    if (s.wins === 1) decision = "W";
    else if (s.losses === 1) decision = "L";
    else if (s.saves === 1) decision = "S";
    else if (s.holds === 1) decision = "H";

    return {
      gamePk: item.game?.gamePk || Math.floor(Math.random() * 1000000),
      date: item.date ? item.date.split("T")[0] : "",
      opponent: oppName,
      opponentAbbr: oppAbbr,
      opponentLogo: `https://midas.mlb.com/team-logos/${item.opponent?.id || 0}.svg`,
      isHome,
      role: isStarter ? ("Abridor" as const) : ("Relevista" as const),
      isStarter,
      decision,
      inningsPitched: ipStr,
      inningsDecimal: decimalIP,
      hits: s.hits || 0,
      runs: s.runs || 0,
      earnedRuns: s.earnedRuns || 0,
      baseOnBalls: s.baseOnBalls || 0,
      strikeOuts: s.strikeOuts || 0,
      homeRuns: s.homeRuns || 0,
      pitches,
      strikes,
      balls,
      calledStrikes,
      whiffs,
      strikePct,
      whiffPct,
      cswPct,
      era,
      whip,
    };
  });

  // Métricas acumuladas consolidadas
  const totalInningsDecimal = totalOuts / 3;
  const canonicalIPString = `${Math.floor(totalOuts / 3)}.${totalOuts % 3}`;
  const overallERA = totalInningsDecimal > 0 ? (totalEarnedRuns * 9) / totalInningsDecimal : 0;
  const overallWHIP = totalInningsDecimal > 0 ? (totalHits + totalBB) / totalInningsDecimal : 0;
  const overallK9 = totalInningsDecimal > 0 ? (totalSO * 9) / totalInningsDecimal : 0;
  const overallBB9 = totalInningsDecimal > 0 ? (totalBB * 9) / totalInningsDecimal : 0;
  const kBbRatio = totalBB > 0 ? totalSO / totalBB : totalSO;

  const overallStrikePct = totalPitches > 0 ? (totalStrikes / totalPitches) * 100 : 0;
  const overallWhiffPct = totalPitches > 0 ? (totalWhiffs / totalPitches) * 100 : 0;
  const overallCswPct =
    totalPitches > 0 ? ((totalCalledStrikes + totalWhiffs) / totalPitches) * 100 : 0;

  const team = sortedSplits[0]?.team || {};
  const primaryRole = gamesStarted >= gamesRelieved ? "Abridor" : "Relevista";

  const responsePayload = {
    success: true,
    playerId,
    playerName: playerBio?.fullName || sortedSplits[0]?.player?.fullName || "Lanzador Oficial",
    jerseyNumber: sortedSplits[0]?.player?.primaryNumber || "",
    teamId: team.id || 0,
    teamName: team.name || "Equipo",
    teamAbbr: team.abbreviation || "EQP",
    teamLogoUrl: `https://midas.mlb.com/team-logos/${team.id || 0}.svg`,
    headshotUrl: `https://content.mlb.com/images/headshots/current/60x60/${playerId}@2x.png`,
    season: activeSeason,
    gamesCount: sortedSplits.length,
    gamesStarted,
    gamesRelieved,
    primaryRole,
    wins,
    losses,
    saves,
    holds,
    inningsPitchedTotal: canonicalIPString,
    totalOuts,
    era: overallERA,
    whip: overallWHIP,
    kPer9: overallK9,
    bbPer9: overallBB9,
    kBbRatio,
    totalPitches,
    totalStrikes,
    overallStrikePct,
    overallWhiffPct,
    overallCswPct,
    // Devolvemos todos los juegos procesados (la tarjeta tomará los 10 primeros)
    recentGames: processedGames,
  };

  return NextResponse.json(responsePayload, { status: 200 });
}
