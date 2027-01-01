import assert from "node:assert/strict";
import calendarData from "@/data/calendar_2026_27.json";
import fullCalendarData from "@/data/lvbp_full_calendar_2026_27.json";
import { attachSupabaseResults, formatVenezuelanTimeDisplay, groupEventsByMonth } from "@/lib/calendar-parser";
import {
  convertPostseasonGamesToCaracasEvents,
  getNextResolvedLeagueDate,
  getResolvedLeagueGamesForDate,
  mapMlbPostseasonSchedule,
} from "@/lib/lvbp-postseason-service";
import { CalendarGameEvent, FullCalendarGame } from "@/types/calendar";

async function runTests() {
  // 1. Conversión UTC -> America/Caracas (VET, UTC-4)
  assert.equal(formatVenezuelanTimeDisplay("2026-12-20T18:00:00Z", false), "2:00 PM");
  assert.equal(formatVenezuelanTimeDisplay("2026-12-20T22:00:00Z", false), "6:00 PM");
  assert.equal(formatVenezuelanTimeDisplay("2026-12-27T21:30:00Z", false), "5:30 PM");
  assert.equal(formatVenezuelanTimeDisplay("2026-12-27T20:05:00Z", false), "4:05 PM");
  assert.equal(formatVenezuelanTimeDisplay("2026-12-20T00:30:00Z", false), "8:30 PM");
  assert.equal(formatVenezuelanTimeDisplay("2026-12-20T18:00:00Z", true), undefined);
  assert.equal(formatVenezuelanTimeDisplay(undefined, false), undefined);
  assert.equal(formatVenezuelanTimeDisplay("fecha-invalida", false), undefined);

  // 2. Consistencia de calendar_2026_27.json para juego 869883 (2026-12-20)
  const topLevelDec20 = (calendarData.events as CalendarGameEvent[]).find(
    (e) => e.date === "2026-12-20"
  );
  assert.ok(topLevelDec20, "Debe existir 2026-12-20 en calendar_2026_27.json events");
  assert.equal(topLevelDec20.timeDisplay, "2:00 PM");

  const monthDec = calendarData.months.find((m) => m.month === 12);
  const monthDec20 = (monthDec?.events as CalendarGameEvent[] | undefined)?.find(
    (e) => e.date === "2026-12-20"
  );
  assert.ok(monthDec20, "Debe existir 2026-12-20 en calendar_2026_27.json months[12].events");
  assert.equal(monthDec20.timeDisplay, "2:00 PM");

  // 3. Consistencia de lvbp_full_calendar_2026_27.json para los juegos futuros corregidos
  const expectedTimes: Record<string, { date: string; time: string }> = {
    "lvbp-2026-12-20-car-lar": { date: "2026-12-20", time: "2:00 PM" },
    "lvbp-2026-12-20-anz-mag": { date: "2026-12-20", time: "6:00 PM" },
    "lvbp-2026-12-26-lag-lar": { date: "2026-12-26", time: "6:00 PM" },
    "lvbp-2026-12-27-car-zul": { date: "2026-12-27", time: "5:30 PM" },
    "lvbp-2026-12-27-lag-lar": { date: "2026-12-27", time: "5:30 PM" },
    "lvbp-2026-12-27-mar-anz": { date: "2026-12-27", time: "4:00 PM" },
    "lvbp-2026-12-27-ara-mag": { date: "2026-12-27", time: "5:30 PM" },
  };
  const fullGames = fullCalendarData.games as FullCalendarGame[];
  const fullDates = fullCalendarData.dates as Record<string, FullCalendarGame[]>;
  for (const [gameId, expected] of Object.entries(expectedTimes)) {
    const g = fullGames.find((item) => item.gameId === gameId);
    assert.ok(g, `Debe existir ${gameId} en games`);
    assert.equal(g.time, expected.time, `games: ${gameId}`);

    const gd = (fullDates[expected.date] || []).find((item) => item.gameId === gameId);
    assert.ok(gd, `Debe existir ${gameId} en dates[${expected.date}]`);
    assert.equal(gd.time, expected.time, `dates: ${gameId}`);
  }

  // 4. Play-In (Comodín) respaldo JSON alineado con MLB Stats API (29 y 30 Dic)
  assert.equal(fullCalendarData.totalGames, fullGames.length, "totalGames debe coincidir con games.length");
  assert.equal((fullDates["2026-12-28"] || []).length, 0, "2026-12-28 no debe tener juegos");
  const playInExpected = [
    {
      gameId: "mlb-876322",
      date: "2026-12-29",
      time: "7:00 PM",
      isIfNecessary: false,
    },
    {
      gameId: "mlb-876323",
      date: "2026-12-30",
      time: "Hora por confirmar",
      isIfNecessary: true,
    },
  ];
  for (const exp of playInExpected) {
    const g = fullGames.find((item) => item.gameId === exp.gameId);
    assert.ok(g, `Debe existir ${exp.gameId} en games`);
    assert.equal(g.date, exp.date);
    assert.equal(g.time, exp.time);
    assert.equal(g.awayTeamId, 696);
    assert.equal(g.homeTeamId, 698);
    assert.equal(g.stadium, "Estadio Universitario");
    assert.equal(g.phase, "wildcard_playin");
    assert.equal(g.isIfNecessary, exp.isIfNecessary);

    const gd = (fullDates[exp.date] || []).find((item) => item.gameId === exp.gameId);
    assert.ok(gd, `Debe existir ${exp.gameId} en dates[${exp.date}]`);
    assert.equal(gd.time, exp.time);
    assert.equal(gd.phase, "wildcard_playin");
    assert.equal(gd.isIfNecessary, exp.isIfNecessary);
  }

  // 5. Mapper vivo de postemporada (D, L, F/W) y resolución por fecha sin duplicar respaldo
  const mappedPostseason = mapMlbPostseasonSchedule({
    dates: [
      {
        date: "2026-12-29",
        games: [
          {
            gamePk: 876322,
            gameType: "D",
            gameDate: "2026-12-29T23:00:00Z",
            officialDate: "2026-12-29",
            seriesGameNumber: 1,
            ifNecessary: "N",
            status: { startTimeTBD: false },
            teams: {
              away: { team: { id: 696, name: "Navegantes del Magallanes" } },
              home: { team: { id: 698, name: "Tiburones de La Guaira" } },
            },
            venue: { name: "Estadio Universitario" },
          },
        ],
      },
      {
        date: "2026-12-30",
        games: [
          {
            gamePk: 876323,
            gameType: "D",
            gameDate: "2026-12-30T23:00:00Z",
            officialDate: "2026-12-30",
            seriesGameNumber: 2,
            ifNecessary: "Y",
            status: { startTimeTBD: true },
            teams: {
              away: { team: { id: 696, name: "Navegantes del Magallanes" } },
              home: { team: { id: 698, name: "Tiburones de La Guaira" } },
            },
            venue: { name: "Estadio Universitario" },
          },
        ],
      },
      {
        date: "2027-01-02",
        games: [
          {
            gamePk: 880001,
            gameType: "L",
            gameDate: "2027-01-02T22:00:00Z",
            officialDate: "2027-01-02",
            ifNecessary: "N",
            status: { startTimeTBD: false },
            teams: {
              away: { team: { id: 699, name: "Tigres de Aragua" } },
              home: { team: { id: 695, name: "Leones del Caracas" } },
            },
            venue: { name: "Estadio Monumental Simón Bolívar" },
          },
        ],
      },
    ],
  });
  assert.equal(mappedPostseason.length, 3);
  assert.equal(mappedPostseason[0].gameId, "mlb-876322");
  assert.equal(mappedPostseason[0].time, "7:00 PM");
  assert.equal(mappedPostseason[0].phase, "wildcard_playin");
  assert.equal(mappedPostseason[0].isIfNecessary, false);
  assert.equal(mappedPostseason[0].city, "Caracas");
  assert.equal(mappedPostseason[1].gameId, "mlb-876323");
  assert.equal(mappedPostseason[1].time, "Hora por confirmar");
  assert.equal(mappedPostseason[1].isIfNecessary, true);
  assert.equal(mappedPostseason[2].phase, "round_robin");
  assert.equal(mappedPostseason[2].time, "6:00 PM");
  assert.equal(mappedPostseason[2].isCaracasGame, true);

  assert.equal(getNextResolvedLeagueDate("2026-12-28", mappedPostseason), "2026-12-29");
  assert.equal(getResolvedLeagueGamesForDate("2026-12-28", mappedPostseason).length, 0);
  assert.equal(getResolvedLeagueGamesForDate("2026-12-29", mappedPostseason).length, 1);
  assert.equal(getResolvedLeagueGamesForDate("2027-01-02", mappedPostseason)[0].phase, "round_robin");

  // 6. Conversión de postemporada solo para Leones y orden cronológico entre años (2026 -> 2027)
  const caracasPostEvents = convertPostseasonGamesToCaracasEvents(mappedPostseason);
  assert.equal(caracasPostEvents.length, 1, "Solo debe incluir juegos de Leones del Caracas");
  assert.equal(caracasPostEvents[0].date, "2027-01-02");
  assert.equal(caracasPostEvents[0].year, 2027);
  assert.equal(caracasPostEvents[0].month, 1);
  assert.equal(caracasPostEvents[0].isHome, true);
  assert.equal(caracasPostEvents[0].opponentId, 699);
  assert.equal(caracasPostEvents[0].timeDisplay, "6:00 PM");

  const groupedMonths = groupEventsByMonth([
    ...(calendarData.events as CalendarGameEvent[]),
    ...caracasPostEvents,
  ]);
  assert.deepEqual(
    groupedMonths.map((m) => `${m.year}-${String(m.month).padStart(2, "0")}`),
    ["2026-10", "2026-11", "2026-12", "2027-01"],
    "Los meses deben ordenarse cronológicamente (Enero 2027 al final)"
  );
  assert.equal(groupedMonths[3].monthName, "Enero");
  assert.equal(groupedMonths[3].totalGames, 1);

  // 7. attachSupabaseResults actualiza hora de juego programado desde MLB Stats API
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          dates: [
            {
              date: "2026-12-20",
              games: [
                {
                  gamePk: 869883,
                  gameDate: "2026-12-20T18:00:00Z",
                  officialDate: "2026-12-20",
                  gameNumber: 1,
                  doubleHeader: "N",
                  status: { detailedState: "Scheduled", startTimeTBD: false },
                  teams: {
                    away: { team: { id: 695 } },
                    home: { team: { id: 693 } },
                  },
                },
              ],
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );

    const staleEvent: CalendarGameEvent = {
      ...topLevelDec20,
      timeDisplay: "1:00 PM",
      isTimePending: false,
    };
    const synced = await attachSupabaseResults([staleEvent]);
    assert.equal(synced[0].timeDisplay, "2:00 PM");
    assert.equal(synced[0].isTimePending, false);
  } finally {
    globalThis.fetch = originalFetch;
  }

  console.log("OK: calendar-time-sync.test.ts");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
