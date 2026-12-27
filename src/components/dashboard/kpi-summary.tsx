import { SeasonKPIs } from "@/types/sports";

interface KPISummaryProps {
  kpis: SeasonKPIs;
}

export function KPISummary({ kpis }: KPISummaryProps) {
  const runDiff = kpis.caracasRunDiff;
  const runDiffDisplay = runDiff > 0 ? `+${runDiff}` : `${runDiff}`;
  const runDiffColor =
    runDiff > 0
      ? "text-[#34D399]"
      : runDiff < 0
      ? "text-[#F87171]"
      : "text-[#F4F7FC]";

  const items = [
    {
      title: "Récord global",
      value: `${kpis.caracasWins}-${kpis.caracasLosses}`,
      subtext: `PCT ${kpis.caracasPct.toFixed(3).replace(/^0+/, "")}`,
      valueClass: "text-[#FDB827]",
    },
    {
      title: "Posición en la tabla",
      value: `${kpis.caracasPosition}° Lugar`,
      subtext: "Clasificación Round Robin",
      valueClass: "text-[#F4F7FC]",
    },
    {
      title: "Diferencial de carreras",
      value: runDiffDisplay,
      subtext: "Anotadas vs. permitidas",
      valueClass: runDiffColor,
    },
    {
      title: "Racha actual",
      value: kpis.caracasStreak,
      subtext: "Últimos encuentros",
      valueClass: "text-[#F4F7FC]",
    },
    {
      title: "Día vs. noche",
      value: `${kpis.dayWins}-${kpis.dayLosses} / ${kpis.nightWins}-${kpis.nightLosses}`,
      subtext: "Diurnos / Nocturnos",
      valueClass: "text-[#F4F7FC]",
    },
  ];

  return (
    <div className="rounded-xl bg-[#11192E] border border-white/[0.07] overflow-hidden">
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
        {items.map((item, i) => (
          <div
            key={item.title}
            className={`px-4 py-3.5 flex flex-col justify-between ${
              i === 0
                ? "col-span-2 sm:col-span-1 border-l-[3px] border-l-[#FDB827] bg-[#15213F]"
                : "col-span-1"
            } ${i >= 3 ? "sm:border-t xl:border-t-0 border-white/[0.06]" : ""}`}
          >
            <span className="text-xs font-medium text-[#9BAAD0]">
              {item.title}
            </span>
            <div
              className={`mt-1 text-xl sm:text-2xl font-semibold tracking-tight tabular-data leading-tight ${item.valueClass}`}
            >
              {item.value}
            </div>
            <span className="mt-1 text-xs text-[#7F91BD] tabular-data">
              {item.subtext}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
