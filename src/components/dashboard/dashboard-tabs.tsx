"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { DashboardTabsData } from "@/types/leones-stats";
import { LastGameTab } from "./tabs/last-game-tab";
import { TrendsTab } from "./tabs/trends-tab";
import { RachasTab } from "./tabs/rachas-tab";
import { TeamLeadersTab } from "./tabs/team-leaders-tab";
import { LeonesStatsTab } from "./tabs/leones-stats-tab";

type TabId = "leones-stats" | "leaders" | "last-game" | "trends" | "rachas";

interface DashboardTabsProps {
  data: DashboardTabsData;
  seasonLabel?: string;
  defaultTab?: TabId;
}

const TABS: ReadonlyArray<{ id: TabId; label: string }> = [
  { id: "leones-stats", label: "Leones Stats" },
  { id: "leaders", label: "Líderes del equipo" },
  { id: "last-game", label: "Último juego" },
  { id: "trends", label: "Tendencias" },
  { id: "rachas", label: "Rachas" },
];

export function DashboardTabs({
  data,
  seasonLabel = "25-26",
  defaultTab = "leones-stats",
}: DashboardTabsProps) {
  const [activeTab, setActiveTab] = useState<TabId>(defaultTab);
  const baseId = useId();
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    "leones-stats": null,
    leaders: null,
    "last-game": null,
    trends: null,
    rachas: null,
  });
  const tablistRef = useRef<HTMLDivElement | null>(null);
  const hasMountedRef = useRef(false);
  const panelsHostRef = useRef<HTMLDivElement | null>(null);

  // Sincronizar selección cuando el navegador revela un panel oculto con Find-in-Page (`beforematch`)
  useEffect(() => {
    const host = panelsHostRef.current;
    if (!host) return;

    const handleBeforeMatch = (event: Event) => {
      const target = event.target as HTMLElement | null;
      const panel = target?.closest?.<HTMLElement>("[data-tab-panel-id]");
      const matchedId = panel?.dataset.tabPanelId as TabId | undefined;
      if (matchedId && TABS.some((t) => t.id === matchedId)) {
        setActiveTab(matchedId);
      }
    };

    host.addEventListener("beforematch", handleBeforeMatch);
    return () => {
      host.removeEventListener("beforematch", handleBeforeMatch);
    };
  }, []);

  // Desplazar horizontalmente SOLO el tablist tras cambios posteriores al montaje (nunca el scroll vertical de la página)
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }

    const tablist = tablistRef.current;
    const activeButton = tabRefs.current[activeTab];
    if (!tablist || !activeButton) return;

    const listRect = tablist.getBoundingClientRect();
    const btnRect = activeButton.getBoundingClientRect();

    if (btnRect.left < listRect.left) {
      tablist.scrollTo({
        left: Math.max(0, tablist.scrollLeft + (btnRect.left - listRect.left) - 16),
        behavior: "smooth",
      });
    } else if (btnRect.right > listRect.right) {
      tablist.scrollTo({
        left: tablist.scrollLeft + (btnRect.right - listRect.right) + 16,
        behavior: "smooth",
      });
    }
  }, [activeTab]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = TABS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextTab = TABS[nextIndex];
      setActiveTab(nextTab.id);
      tabRefs.current[nextTab.id]?.focus();
    }
  };

  const getTabDomId = (id: TabId) => `${baseId}-tab-${id}`;

  const renderPanelContent = (id: TabId) => {
    switch (id) {
      case "leones-stats":
        return (
          <LeonesStatsTab
            stats={data.advancedStats}
            weeklyRecords={data.weeklyRecords}
            channelRecords={data.channelRecords}
            h2hRecords={data.h2hRecords}
            seasonLabel={seasonLabel}
          />
        );
      case "leaders":
        return (
          <TeamLeadersTab
            batters={data.leaders.batters}
            pitchers={data.leaders.pitchers}
          />
        );
      case "last-game":
        return <LastGameTab lastGame={data.lastGame} />;
      case "trends":
        return <TrendsTab trends={data.trends} />;
      case "rachas":
        return <RachasTab data={data.streaks} />;
    }
  };

  return (
    <section aria-label="Paneles de seguimiento de Leones del Caracas">
      {/* Barra de pestañas en una sola fila con scroll horizontal limpio */}
      <div className="relative border-b border-[#1D2B4E] flex items-center justify-between gap-4">
        <div
          ref={tablistRef}
          role="tablist"
          aria-label="Secciones de Leones Stats"
          className="flex flex-nowrap items-center gap-1 overflow-x-auto scroll-px-6 [scroll-snap-type:inline_proximity] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map((tab, idx) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                id={getTabDomId(tab.id)}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className="relative flex-none snap-start whitespace-nowrap px-3.5 py-2.5 text-[13px] sm:text-sm font-medium aria-selected:font-semibold text-[#9BAAD0] hover:text-[#F4F7FC] aria-selected:text-[#FDB827] transition-colors cursor-pointer after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:border-b-[3px] after:border-transparent aria-selected:after:border-[#FDB827]"
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="hidden md:inline-flex text-[13px] text-[#7F91BD] shrink-0 pb-1">
          Temporada Regular LVBP {seasonLabel}
        </span>
      </div>

      {/* Paneles con hidden="until-found": sin padding/border/margin en el propio [role="tabpanel"] */}
      <div ref={panelsHostRef} className="mt-4">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const hiddenProps = isActive
            ? {}
            : ({ hidden: "until-found" } as unknown as { hidden: boolean });

          return (
            <div
              key={tab.id}
              role="tabpanel"
              aria-labelledby={getTabDomId(tab.id)}
              data-tab-panel-id={tab.id}
              {...hiddenProps}
            >
              <div>{renderPanelContent(tab.id)}</div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
