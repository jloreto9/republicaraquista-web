import assert from "node:assert/strict";
import calendarData from "@/data/calendar_2026_27.json";
import fullCalendarData from "@/data/lvbp_full_calendar_2026_27.json";
import { attachSupabaseResults, formatVenezuelanTimeDisplay } from "@/lib/calendar-parser";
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

  // 4. Play-In (Comodín) Magallanes @ Tiburones en el Universitario (28 y 29 Dic, 7:00 PM)
  assert.equal(fullCalendarData.totalGames, fullGames.length, "totalGames debe coincidir con games.length");
  const playInExpected = [
    {
      gameId: "lvbp-2026-12-28-mag-lag-pi1",
      date: "2026-12-28",
      isIfNecessary: false,
    },
    {
      gameId: "lvbp-2026-12-29-mag-lag-pi2",
      date: "2026-12-29",
      isIfNecessary: true,
    },
  ];
  for (const exp of playInExpected) {
    const g = fullGames.find((item) => item.gameId === exp.gameId);
    assert.ok(g, `Debe existir ${exp.gameId} en games`);
    assert.equal(g.date, exp.date);
    assert.equal(g.time, "7:00 PM");
    assert.equal(g.awayTeamId, 696);
    assert.equal(g.homeTeamId, 698);
    assert.equal(g.stadium, "Estadio Universitario de Caracas");
    assert.equal(g.phase, "wildcard_playin");
    assert.equal(g.isIfNecessary, exp.isIfNecessary);

    const gd = (fullDates[exp.date] || []).find((item) => item.gameId === exp.gameId);
    assert.ok(gd, `Debe existir ${exp.gameId} en dates[${exp.date}]`);
    assert.equal(gd.time, "7:00 PM");
    assert.equal(gd.phase, "wildcard_playin");
    assert.equal(gd.isIfNecessary, exp.isIfNecessary);
  }

  // 5. attachSupabaseResults actualiza hora de juego programado desde MLB Stats API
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
