"use client";

import React, { useState, useRef, useEffect, useId } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ACTIVE_SEASON,
  formatSeason,
  supportsHistoricalSeasons,
} from "@/lib/constants";
import { useSeason } from "@/context/season-context";
import { primaryNavLinks, dropdownNavGroups } from "./nav-data";
import { GlobalPlayerSearch } from "./global-player-search";
import { ShareButton } from "./share-button";
import { NotificationBell } from "@/components/notifications/notification-bell";

function isHrefActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TopNavbar() {
  const pathname = usePathname();
  const selectId = useId();
  const { season, setSeason, availableSeasons, historicalSeasons } = useSeason();
  const showHistorical = supportsHistoricalSeasons(pathname);
  const seasonOptions = showHistorical ? historicalSeasons : availableSeasons;
  const displaySeason = seasonOptions.includes(season) ? season : ACTIVE_SEASON;

  const [menuState, setMenuState] = useState<{
    openGroupId: string | null;
    pinnedGroupId: string | null;
    pathname: string;
  }>({ openGroupId: null, pinnedGroupId: null, pathname });
  const navRef = useRef<HTMLElement>(null);

  const openGroupId =
    menuState.pathname === pathname ? menuState.openGroupId : null;
  const pinnedGroupId =
    menuState.pathname === pathname ? menuState.pinnedGroupId : null;

  const setOpenGroupId = (groupId: string | null) => {
    setMenuState((prev) => ({
      openGroupId: groupId,
      pinnedGroupId: prev.pathname === pathname ? prev.pinnedGroupId : null,
      pathname,
    }));
  };

  const closeMenus = () => {
    setMenuState({ openGroupId: null, pinnedGroupId: null, pathname });
  };

  // Cerrar al hacer clic fuera o presionar Escape
  useEffect(() => {
    if (!openGroupId) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setMenuState({ openGroupId: null, pinnedGroupId: null, pathname });
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuState({ openGroupId: null, pinnedGroupId: null, pathname });
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openGroupId, pathname]);

  const handleTriggerClick = (groupId: string) => {
    if (pinnedGroupId === groupId) {
      closeMenus();
    } else {
      setMenuState({
        openGroupId: groupId,
        pinnedGroupId: groupId,
        pathname,
      });
    }
  };

  return (
    <header className="hidden lg:block sticky top-0 z-40 h-14 bg-[var(--surface-canvas)] border-b border-[var(--border-subtle)] shrink-0">
      <div className="max-w-[1800px] mx-auto h-full px-3 xl:px-6 flex items-center justify-between gap-2 xl:gap-4">
        {/* Izquierda: Wordmark suave en Geist + Navegación 1-clic + 2 dropdowns */}
        <div className="flex items-center gap-3 xl:gap-6 h-full min-w-0">
          <Link
            href="/"
            className="flex items-center gap-2 shrink-0 rounded-md focus-visible:outline-2"
          >
            <div className="relative w-8 h-8 rounded-md overflow-hidden border border-[var(--border-strong)] bg-[var(--surface-raised)] p-0.5 flex items-center justify-center shrink-0">
              <Image
                src="/assets/logo.png"
                alt="República Caraquista"
                width={28}
                height={28}
                className="object-contain"
                priority
              />
            </div>
            <span className="text-[15px] font-semibold tracking-tight leading-none text-[var(--ink-primary)] whitespace-nowrap">
              República{" "}
              <span className="text-[var(--accent-gold)]">Caraquista</span>
            </span>
          </Link>

          <nav
            ref={navRef}
            aria-label="Navegación principal"
            className="h-full flex items-center min-w-0"
          >
            <ul className="flex items-center gap-0.5 xl:gap-1 h-full">
              {/* 5 enlaces directos de 1 clic */}
              {primaryNavLinks.map((item) => {
                const active = isHrefActive(pathname, item.href);
                return (
                  <li key={item.href} className="h-full flex items-center">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={closeMenus}
                      className={cn(
                        "relative h-full px-2 xl:px-2.5 inline-flex items-center text-[13px] font-medium transition-colors whitespace-nowrap",
                        active
                          ? "text-[var(--ink-primary)] font-semibold after:content-[''] after:absolute after:inset-x-2 after:bottom-0 after:h-[2px] after:bg-[var(--accent-gold)]"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      )}
                    >
                      {item.name}
                    </Link>
                  </li>
                );
              })}

              {/* 2 menús desplegables secundarios (Temporada y Analítica Avanzada) */}
              {dropdownNavGroups.map((group) => {
                const isOpen = openGroupId === group.id;
                const hasActiveChild = group.items.some((item) =>
                  isHrefActive(pathname, item.href)
                );
                const panelId = `nav-panel-${group.id}`;
                const isWideGrid = group.items.length > 5;

                return (
                  <li
                    key={group.id}
                    className="relative h-full flex items-center"
                    onPointerEnter={(e) => {
                      if (e.pointerType !== "touch") {
                        setOpenGroupId(group.id);
                      }
                    }}
                    onPointerLeave={(e) => {
                      if (
                        e.pointerType !== "touch" &&
                        pinnedGroupId !== group.id
                      ) {
                        setOpenGroupId(null);
                      }
                    }}
                    onBlur={(e) => {
                      if (
                        e.relatedTarget &&
                        !e.currentTarget.contains(e.relatedTarget as Node)
                      ) {
                        closeMenus();
                      }
                    }}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => handleTriggerClick(group.id)}
                      className={cn(
                        "relative h-full px-2 xl:px-2.5 inline-flex items-center gap-1 text-[13px] font-medium transition-colors whitespace-nowrap",
                        hasActiveChild
                          ? "text-[var(--ink-primary)] font-semibold after:content-[''] after:absolute after:inset-x-2 after:bottom-0 after:h-[2px] after:bg-[var(--accent-gold)]"
                          : isOpen
                          ? "text-[var(--ink-primary)]"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      )}
                    >
                      <span>{group.category}</span>
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          "w-3.5 h-3.5 text-[var(--ink-muted)] transition-transform duration-150",
                          isOpen && "rotate-180 text-[var(--accent-gold)]"
                        )}
                      />
                    </button>

                    {isOpen && (
                      <div
                        id={panelId}
                        className={cn(
                          "absolute top-full pt-1.5 z-50",
                          isWideGrid
                            ? "right-0 min-w-[500px]"
                            : "left-0 min-w-[272px]"
                        )}
                      >
                        <ul
                          className={cn(
                            "rounded-md bg-[var(--surface-elevated)] border border-[var(--border-strong)] p-1.5 shadow-lg",
                            isWideGrid
                              ? "grid grid-cols-2 gap-1"
                              : "space-y-0.5"
                          )}
                        >
                          {group.items.map((item) => {
                            const active = isHrefActive(pathname, item.href);
                            const Icon = item.icon;
                            return (
                              <li key={item.href}>
                                <Link
                                  href={item.href}
                                  aria-current={active ? "page" : undefined}
                                  onClick={closeMenus}
                                  className={cn(
                                    "flex items-start gap-2.5 px-2.5 py-2 rounded text-left transition-colors border-l-2",
                                    active
                                      ? "border-[var(--accent-gold)] bg-[var(--surface-row-caracas)] text-[var(--accent-gold)]"
                                      : "border-transparent text-[var(--ink-primary)] hover:bg-[var(--surface-raised)]"
                                  )}
                                >
                                  <Icon
                                    aria-hidden="true"
                                    className={cn(
                                      "w-4 h-4 mt-0.5 shrink-0",
                                      active
                                        ? "text-[var(--accent-gold)]"
                                        : "text-[var(--ink-muted)]"
                                    )}
                                  />
                                  <div className="min-w-0">
                                    <div
                                      className={cn(
                                        "text-[13px] font-medium leading-snug",
                                        active
                                          ? "text-[var(--accent-gold)] font-semibold"
                                          : "text-[var(--ink-primary)]"
                                      )}
                                    >
                                      {item.name}
                                    </div>
                                    {item.description && (
                                      <p className="text-xs text-[var(--ink-secondary)] leading-snug mt-0.5">
                                        {item.description}
                                      </p>
                                    )}
                                  </div>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {/* Derecha: Buscador global, selector contextual de temporada, notificaciones y compartir */}
        <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
          <GlobalPlayerSearch className="min-w-[118px] xl:min-w-[208px]" />

          <div className="flex items-center">
            <label htmlFor={selectId} className="sr-only">
              Seleccionar temporada LVBP
            </label>
            <select
              id={selectId}
              name="season"
              value={displaySeason}
              onChange={(e) => setSeason(Number(e.target.value))}
              aria-label="Seleccionar temporada LVBP"
              className="season-select"
            >
              {seasonOptions.map((yr) => (
                <option key={yr} value={yr}>
                  {yr === 2026 ? "2026-27 (Activa)" : formatSeason(yr)}
                </option>
              ))}
            </select>
          </div>

          <NotificationBell className="rounded-md bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] hover:border-[var(--border-strong)]" />

          <ShareButton
            compact
            className="[&>button]:rounded-md [&>button]:bg-[var(--surface-raised)] [&>button]:border-[var(--border-subtle)] [&>button]:text-[var(--ink-secondary)] [&>button]:hover:border-[var(--border-strong)]"
          />
        </div>
      </div>
    </header>
  );
}
