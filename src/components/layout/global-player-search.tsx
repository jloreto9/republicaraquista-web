"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Search,
  X,
  Loader2,
  ArrowRight,
  History,
  User,
  Compass,
  Radio,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSeason } from "@/context/season-context";
import { useRadio } from "@/context/radio-context";
import {
  getMlbFallbackHeadshotUrl,
  formatSeason,
  getTeam,
} from "@/lib/constants";
import {
  filterAndRankPlayers,
  normalizeSearchText,
} from "@/lib/player-search-utils";
import {
  routeLocally,
  type NavAssistantLink,
} from "@/lib/nav-assistant-catalog";
import type { PlayerSelectorItem } from "@/types/player-splits";

interface GlobalPlayerSearchProps {
  compact?: boolean;
  className?: string;
}

type SearchScope = "all" | "active" | "historical";

interface HistoricalPlayerItem {
  player_id: string;
  full_name: string | null;
  position: string | null;
  first_season: string | null;
  last_season: string | null;
}

type UnifiedResult =
  | { kind: "active"; item: PlayerSelectorItem }
  | { kind: "historical"; item: HistoricalPlayerItem }
  | { kind: "route"; item: NavAssistantLink };

const SCOPE_OPTIONS: Array<{ id: SearchScope; label: string }> = [
  { id: "all", label: "Todos" },
  { id: "active", label: "Activos" },
  { id: "historical", label: "Históricos (1946–2026)" },
];

// Caché en memoria por temporada (activos) y por consulta (históricos)
const activePlayersCache = new Map<number, PlayerSelectorItem[]>();
const historicalSearchCache = new Map<string, HistoricalPlayerItem[]>();

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export function GlobalPlayerSearch({
  compact = false,
  className,
}: GlobalPlayerSearchProps) {
  const router = useRouter();
  const { modernSeason: season } = useSeason();
  const { setIsExpanded } = useRadio();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<SearchScope>("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const [retryTick, setRetryTick] = useState(0);

  const [fetchedActive, setFetchedActive] = useState<
    Record<number, PlayerSelectorItem[]>
  >({});
  const [activeErrorBySeason, setActiveErrorBySeason] = useState<
    Record<number, boolean>
  >({});
  const [fetchedHistorical, setFetchedHistorical] = useState<
    Record<string, HistoricalPlayerItem[]>
  >({});
  const [historicalErrorByKey, setHistoricalErrorByKey] = useState<
    Record<string, boolean>
  >({});

  const cachedActive = activePlayersCache.get(season);
  const activePlayers = useMemo(
    () => cachedActive ?? fetchedActive[season] ?? [],
    [cachedActive, fetchedActive, season]
  );
  const activeError =
    scope !== "historical" &&
    cachedActive === undefined &&
    fetchedActive[season] === undefined &&
    Boolean(activeErrorBySeason[season]);
  const activeLoading =
    isOpen &&
    scope !== "historical" &&
    cachedActive === undefined &&
    fetchedActive[season] === undefined &&
    !activeError;

  const trimmedQuery = query.trim();
  const historicalQueryKey =
    trimmedQuery.length >= 2 ? normalizeSearchText(trimmedQuery) : "";
  const cachedHistorical = historicalQueryKey
    ? historicalSearchCache.get(historicalQueryKey)
    : undefined;
  const historicalResults = useMemo(
    () =>
      historicalQueryKey
        ? cachedHistorical ?? fetchedHistorical[historicalQueryKey] ?? []
        : [],
    [historicalQueryKey, cachedHistorical, fetchedHistorical]
  );
  const historicalError =
    scope !== "active" &&
    Boolean(historicalQueryKey) &&
    cachedHistorical === undefined &&
    fetchedHistorical[historicalQueryKey] === undefined &&
    Boolean(historicalErrorByKey[historicalQueryKey]);
  const historicalLoading =
    isOpen &&
    scope !== "active" &&
    Boolean(historicalQueryKey) &&
    cachedHistorical === undefined &&
    fetchedHistorical[historicalQueryKey] === undefined &&
    !historicalError;

  const openDialog = useCallback((initialQuery = "") => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    setQuery(initialQuery);
    setActiveIndex(0);
    if (!dialog.open) {
      dialog.showModal();
    }
    setIsOpen(true);
    requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input) return;
      input.focus();
      const end = initialQuery.length;
      if (end > 0) {
        input.setSelectionRange(end, end);
      }
    });
  }, []);

  const closeDialog = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    setIsOpen(false);
    setQuery("");
    setActiveIndex(0);
  }, []);

  // Sincronizar cierre nativo (Escape, closedby="any" backdrop click o close())
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      setIsOpen(false);
      setQuery("");
      setActiveIndex(0);
    };

    dialog.addEventListener("close", handleNativeClose);

    // Fallback obligatorio para navegadores sin closedby (Safari)
    let removeFallback: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const handleBackdropClick = (event: MouseEvent) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) {
          dialog.close();
        }
      };
      dialog.addEventListener("click", handleBackdropClick);
      removeFallback = () =>
        dialog.removeEventListener("click", handleBackdropClick);
    }

    return () => {
      dialog.removeEventListener("close", handleNativeClose);
      removeFallback?.();
    };
  }, []);

  // Atajos globales (Cmd+K / Ctrl+K / "/") y evento "open-player-search"
  // Guardia por viewport: !compact (TopNavbar) atiende >= 1024px; compact (MobileNav) atiende < 1024px
  useEffect(() => {
    const matchesActiveViewport = () => {
      const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
      return compact ? !isDesktop : isDesktop;
    };

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (!matchesActiveViewport()) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialogRef.current?.open) {
          closeDialog();
        } else {
          openDialog();
        }
        return;
      }

      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !isEditableElement(e.target)
      ) {
        e.preventDefault();
        openDialog();
      }
    };

    const handleOpenEvent = (event: Event) => {
      if (!matchesActiveViewport()) return;
      const customEvent = event as CustomEvent<{ initialQuery?: string }>;
      const initialQuery =
        typeof customEvent.detail?.initialQuery === "string"
          ? customEvent.detail.initialQuery
          : "";
      openDialog(initialQuery);
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    window.addEventListener("open-player-search", handleOpenEvent);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
      window.removeEventListener("open-player-search", handleOpenEvent);
    };
  }, [compact, openDialog, closeDialog]);

  // Cargar peloteros activos al abrir usando el endpoint real existente
  useEffect(() => {
    if (
      !isOpen ||
      scope === "historical" ||
      cachedActive !== undefined ||
      fetchedActive[season] !== undefined ||
      activeErrorBySeason[season]
    ) {
      return;
    }

    let alive = true;
    const controller = new AbortController();

    fetch(`/api/stats/player-splits?mode=list&season=${season}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (!alive) return;
        const list: PlayerSelectorItem[] = Array.isArray(json?.players)
          ? json.players
          : [];
        if (list.length > 0) {
          activePlayersCache.set(season, list);
          setActiveErrorBySeason((prev) => {
            if (!prev[season]) return prev;
            const next = { ...prev };
            delete next[season];
            return next;
          });
          setFetchedActive((prev) => ({ ...prev, [season]: list }));
        } else {
          setActiveErrorBySeason((prev) => ({ ...prev, [season]: true }));
        }
      })
      .catch((err) => {
        if (!alive || (err instanceof Error && err.name === "AbortError")) return;
        setActiveErrorBySeason((prev) => ({ ...prev, [season]: true }));
      });

    return () => {
      alive = false;
      controller.abort();
    };
  }, [isOpen, scope, season, cachedActive, fetchedActive, activeErrorBySeason, retryTick]);

  // Consultar archivo histórico (/api/history/players) con debounce cuando hay >= 2 letras
  useEffect(() => {
    if (
      !isOpen ||
      scope === "active" ||
      !historicalQueryKey ||
      cachedHistorical !== undefined ||
      fetchedHistorical[historicalQueryKey] !== undefined ||
      historicalErrorByKey[historicalQueryKey]
    ) {
      return;
    }

    let alive = true;
    const controller = new AbortController();

    const timer = setTimeout(() => {
      fetch(
        `/api/history/players?q=${encodeURIComponent(trimmedQuery)}&limit=12`,
        { signal: controller.signal }
      )
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((json) => {
          if (!alive) return;
          const items: HistoricalPlayerItem[] = Array.isArray(json?.items)
            ? json.items
            : [];
          historicalSearchCache.set(historicalQueryKey, items);
          setHistoricalErrorByKey((prev) => {
            if (!prev[historicalQueryKey]) return prev;
            const next = { ...prev };
            delete next[historicalQueryKey];
            return next;
          });
          setFetchedHistorical((prev) => ({
            ...prev,
            [historicalQueryKey]: items,
          }));
        })
        .catch((err) => {
          if (!alive || (err instanceof Error && err.name === "AbortError")) {
            return;
          }
          setHistoricalErrorByKey((prev) => ({
            ...prev,
            [historicalQueryKey]: true,
          }));
        });
    }, 220);

    return () => {
      alive = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    isOpen,
    scope,
    trimmedQuery,
    historicalQueryKey,
    cachedHistorical,
    fetchedHistorical,
    historicalErrorByKey,
    retryTick,
  ]);

  const filteredActive = useMemo(() => {
    if (scope === "historical") return [];
    return filterAndRankPlayers(
      activePlayers,
      query,
      (p) => ({
        name: p.name || "",
        teamAbbr: p.teamAbbr,
        teamName: getTeam(p.teamId)?.name,
        subtitle: p.subtitle,
        role: p.type,
        isLeones: p.teamId === 695,
      }),
      scope === "active" ? 30 : 12
    );
  }, [activePlayers, query, scope]);

  const unifiedResults = useMemo<UnifiedResult[]>(() => {
    const out: UnifiedResult[] = filteredActive.map((item) => ({
      kind: "active",
      item,
    }));

    if (scope !== "active" && trimmedQuery.length >= 2) {
      const activeNames = new Set(
        filteredActive.map((a) => normalizeSearchText(a.name || ""))
      );
      for (const h of historicalResults) {
        if (
          scope === "all" &&
          h.full_name &&
          activeNames.has(normalizeSearchText(h.full_name))
        ) {
          continue;
        }
        out.push({ kind: "historical", item: h });
      }
    }

    if (scope === "all" && trimmedQuery.length >= 2) {
      const local = routeLocally(trimmedQuery);
      if (local.confident && (local.bestScore >= 10 || out.length === 0)) {
        const routeLimit = out.length === 0 ? 3 : 2;
        for (const link of local.links.slice(0, routeLimit)) {
          out.push({ kind: "route", item: link });
        }
      }
    }

    return out;
  }, [filteredActive, historicalResults, trimmedQuery, scope]);

  const safeActiveIndex =
    unifiedResults.length === 0
      ? 0
      : Math.min(activeIndex, unifiedResults.length - 1);

  const handleSelectResult = useCallback(
    (entry: UnifiedResult) => {
      closeDialog();
      if (entry.kind === "active") {
        router.push(
          `/jugadores?player=${entry.item.id}&type=${entry.item.type}&season=${season}`
        );
      } else if (entry.kind === "historical") {
        router.push(
          `/jugadores?mode=historical&hid=${encodeURIComponent(entry.item.player_id)}`
        );
      } else if (entry.item.action === "open-radio") {
        setIsExpanded(true);
      } else {
        router.push(entry.item.href);
      }
    },
    [closeDialog, router, season, setIsExpanded]
  );

  const handleRetryActive = useCallback(() => {
    setActiveErrorBySeason((prev) => {
      const next = { ...prev };
      delete next[season];
      return next;
    });
    setRetryTick((t) => t + 1);
  }, [season]);

  const handleRetryHistorical = useCallback(() => {
    if (!historicalQueryKey) return;
    setHistoricalErrorByKey((prev) => {
      const next = { ...prev };
      delete next[historicalQueryKey];
      return next;
    });
    setRetryTick((t) => t + 1);
  }, [historicalQueryKey]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeDialog();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        unifiedResults.length === 0 ? 0 : (prev + 1) % unifiedResults.length
      );
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        unifiedResults.length === 0
          ? 0
          : (prev - 1 + unifiedResults.length) % unifiedResults.length
      );
      return;
    }
    if (e.key === "Enter" && unifiedResults.length > 0) {
      e.preventDefault();
      const chosen = unifiedResults[safeActiveIndex] ?? unifiedResults[0];
      if (chosen) handleSelectResult(chosen);
    }
  };

  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-result-idx="${safeActiveIndex}"]`
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [safeActiveIndex, isOpen]);

  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={() => openDialog()}
          aria-label="Buscar jugador (Cmd+K o /)"
          title="Buscar jugador (/)"
          className={cn(
            "p-2 rounded-md bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)] transition-colors",
            className
          )}
        >
          <Search className="w-4 h-4" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => openDialog()}
          aria-label="Buscar jugador activo o histórico (Cmd+K o /)"
          className={cn(
            "flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-[var(--surface-raised)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[13px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors min-w-[160px] xl:min-w-[216px]",
            className
          )}
        >
          <span className="flex items-center gap-2 truncate">
            <Search
              className="w-4 h-4 text-[var(--accent-gold)] shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">Buscar jugador...</span>
          </span>
          <kbd className="inline-flex items-center px-1.5 py-0.5 rounded bg-[var(--surface-canvas)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--ink-muted)] shrink-0">
            /
          </kbd>
        </button>
      )}

      <dialog
        ref={dialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-label="Buscador global de jugadores LVBP"
        className="editorial-dialog"
      >
        <div
          onKeyDown={handleKeyDown}
          className="w-full rounded-md bg-[var(--surface-raised)] border border-[var(--border-strong)] overflow-hidden flex flex-col max-h-[80dvh]"
        >
          {/* Cabecera y campo de búsqueda */}
          <div className="p-3.5 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)] space-y-3">
            <div className="flex items-center gap-2.5 bg-[var(--surface-raised)] border border-[var(--border-subtle)] focus-within:border-[var(--accent-gold)] rounded-md px-3 py-2 transition-colors">
              <Search
                className="w-4 h-4 text-[var(--accent-gold)] shrink-0"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="text"
                inputMode="search"
                autoComplete="off"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Buscar jugador activo o histórico (ej. Leal, Bericoto, Rondón, CAR)..."
                className="flex-1 bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                aria-label="Nombre o equipo del jugador"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  aria-label="Limpiar búsqueda"
                  className="p-1 rounded text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={closeDialog}
                aria-label="Cerrar buscador"
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors"
              >
                <span>Esc</span>
              </button>
            </div>

            {/* Filtro de alcance */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                role="group"
                aria-label="Alcance de búsqueda"
                className="inline-flex items-center gap-1 bg-[var(--surface-raised)] p-0.5 rounded-md border border-[var(--border-subtle)]"
              >
                {SCOPE_OPTIONS.map((opt) => {
                  const selected = scope === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setScope(opt.id);
                        setActiveIndex(0);
                      }}
                      className={cn(
                        "px-2.5 py-1 rounded text-xs font-semibold transition-colors",
                        selected
                          ? "bg-[var(--accent-gold)] text-[var(--surface-canvas)]"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs text-[var(--ink-secondary)] tabular-data">
                Temporada{" "}
                <strong className="text-[var(--accent-gold)] font-semibold">
                  {formatSeason(season)}
                </strong>
              </span>
            </div>
          </div>

          {/* Lista de resultados */}
          <div
            ref={listRef}
            role="listbox"
            aria-label="Resultados de jugadores"
            className="flex-1 overflow-y-auto p-2 space-y-1"
          >
            {activeLoading ? (
              <div className="py-10 flex flex-col items-center justify-center gap-2 text-[var(--ink-secondary)]">
                <Loader2
                  className="w-5 h-5 text-[var(--accent-gold)] animate-spin"
                  aria-hidden="true"
                />
                <span className="text-[13px]">Cargando jugadores activos...</span>
              </div>
            ) : scope === "historical" && query.trim().length < 2 ? (
              <div className="py-10 px-4 text-center text-[13px] text-[var(--ink-secondary)]">
                Escribe al menos 2 letras para buscar en el archivo histórico LVBP (1946–2026).
              </div>
            ) : activeError && unifiedResults.length === 0 ? (
              <div className="py-8 px-4 flex flex-col items-center justify-center gap-2.5 text-center">
                <div className="flex items-center gap-2 text-[13px] text-[var(--ink-secondary)]">
                  <AlertCircle className="w-4 h-4 text-[var(--accent-gold)] shrink-0" aria-hidden="true" />
                  <span>No se pudo cargar la lista de jugadores activos.</span>
                </div>
                <button
                  type="button"
                  onClick={handleRetryActive}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] text-xs font-semibold text-[var(--ink-primary)] transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reintentar</span>
                </button>
              </div>
            ) : unifiedResults.length === 0 && !historicalLoading && !historicalError ? (
              <div className="py-10 px-4 text-center text-[13px] text-[var(--ink-secondary)]">
                No se encontraron jugadores ni secciones para &ldquo;{query}&rdquo;.
              </div>
            ) : (
              unifiedResults.map((entry, idx) => {
                const isSelected = idx === safeActiveIndex;

                if (entry.kind === "route") {
                  const link = entry.item;
                  const isRadio = link.action === "open-radio";
                  return (
                    <button
                      key={`route-${link.href}`}
                      type="button"
                      data-result-idx={idx}
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelectResult(entry)}
                      className={cn(
                        "w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md text-left transition-colors border",
                        isSelected
                          ? "bg-[var(--surface-row-caracas)] border-[var(--accent-gold)] text-[var(--ink-primary)]"
                          : "bg-transparent border-transparent hover:bg-[var(--surface-elevated)] text-[var(--ink-secondary)]"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-md bg-[var(--surface-canvas)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 text-[var(--accent-gold)]">
                          {isRadio ? (
                            <Radio className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Compass className="w-4 h-4" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[var(--ink-primary)] truncate">
                            {link.title}
                          </div>
                          <div className="text-xs text-[var(--ink-muted)] truncate mt-0.5">
                            {isRadio ? "Reproductor en vivo" : link.href}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-[var(--surface-canvas)] border border-[var(--border-subtle)] text-[var(--ink-secondary)]">
                          Sección
                        </span>
                        <ArrowRight
                          aria-hidden="true"
                          className={cn(
                            "w-4 h-4 transition-opacity",
                            isSelected
                              ? "text-[var(--accent-gold)] opacity-100"
                              : "opacity-0"
                          )}
                        />
                      </div>
                    </button>
                  );
                }

                if (entry.kind === "active") {
                  const p = entry.item;
                  return (
                    <button
                      key={`active-${p.type}-${p.id}`}
                      type="button"
                      data-result-idx={idx}
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelectResult(entry)}
                      className={cn(
                        "w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md text-left transition-colors border",
                        isSelected
                          ? "bg-[var(--surface-row-caracas)] border-[var(--accent-gold)] text-[var(--ink-primary)]"
                          : "bg-transparent border-transparent hover:bg-[var(--surface-elevated)] text-[var(--ink-secondary)]"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-md overflow-hidden bg-[var(--surface-canvas)] border border-[var(--border-subtle)] shrink-0">
                          <Image
                            src={p.avatarUrl}
                            alt={p.name}
                            width={36}
                            height={36}
                            className="object-cover"
                            unoptimized
                            onError={(e) => {
                              const target = e.currentTarget;
                              const fallback = getMlbFallbackHeadshotUrl(p.id);
                              if (
                                target.src !== fallback &&
                                !target.src.includes("mlbstatic.com")
                              ) {
                                target.src = fallback;
                              } else {
                                target.src = p.teamLogo;
                              }
                            }}
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-[var(--ink-primary)] truncate">
                              {p.name}
                            </span>
                            <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-[var(--surface-canvas)] border border-[var(--border-subtle)] text-[var(--accent-gold)] shrink-0">
                              {p.teamAbbr}
                            </span>
                          </div>
                          <div className="text-xs text-[var(--ink-secondary)] tabular-data truncate mt-0.5">
                            {p.subtitle}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-[var(--surface-canvas)] border border-[var(--border-subtle)] text-[var(--ink-secondary)]">
                          {p.type === "batter" ? "Bateador" : "Lanzador"}
                        </span>
                        <ArrowRight
                          aria-hidden="true"
                          className={cn(
                            "w-4 h-4 transition-opacity",
                            isSelected
                              ? "text-[var(--accent-gold)] opacity-100"
                              : "opacity-0"
                          )}
                        />
                      </div>
                    </button>
                  );
                }

                const h = entry.item;
                const careerSpan =
                  h.first_season && h.last_season
                    ? h.first_season === h.last_season
                      ? h.first_season
                      : `${h.first_season} – ${h.last_season}`
                    : "Archivo LVBP";

                return (
                  <button
                    key={`hist-${h.player_id}`}
                    type="button"
                    data-result-idx={idx}
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelectResult(entry)}
                    className={cn(
                      "w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md text-left transition-colors border",
                      isSelected
                        ? "bg-[var(--surface-row-caracas)] border-[var(--accent-gold)] text-[var(--ink-primary)]"
                        : "bg-transparent border-transparent hover:bg-[var(--surface-elevated)] text-[var(--ink-secondary)]"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-md bg-[var(--surface-canvas)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 text-[var(--ink-muted)]">
                        <User className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--ink-primary)] truncate">
                            {h.full_name || h.player_id}
                          </span>
                          {h.position && (
                            <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-[var(--surface-canvas)] border border-[var(--border-subtle)] text-[var(--ink-secondary)] shrink-0">
                              {h.position}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--ink-muted)] tabular-data truncate mt-0.5">
                          {careerSpan}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded bg-[var(--surface-canvas)] border border-[var(--border-subtle)] text-[var(--accent-gold)]">
                        <History className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Histórico</span>
                      </span>
                      <ArrowRight
                        aria-hidden="true"
                        className={cn(
                          "w-4 h-4 transition-opacity",
                          isSelected
                            ? "text-[var(--accent-gold)] opacity-100"
                            : "opacity-0"
                        )}
                      />
                    </div>
                  </button>
                );
              })
            )}

            {activeError && unifiedResults.length > 0 && (
              <div className="py-2 px-3 flex items-center justify-between gap-2 text-xs text-[var(--ink-secondary)] border-t border-[var(--border-subtle)]">
                <span>No se pudieron cargar los jugadores activos.</span>
                <button
                  type="button"
                  onClick={handleRetryActive}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent-gold)] hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  <span>Reintentar</span>
                </button>
              </div>
            )}

            {historicalError && (
              <div className="py-2 px-3 flex items-center justify-between gap-2 text-xs text-[var(--ink-secondary)] border-t border-[var(--border-subtle)]">
                <span>Error al consultar el archivo histórico (1946–2026).</span>
                <button
                  type="button"
                  onClick={handleRetryHistorical}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent-gold)] hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  <span>Reintentar</span>
                </button>
              </div>
            )}

            {historicalLoading && (
              <div className="py-2.5 px-3 flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                <Loader2
                  className="w-3.5 h-3.5 text-[var(--accent-gold)] animate-spin"
                  aria-hidden="true"
                />
                <span>Buscando en archivo histórico 1946–2026...</span>
              </div>
            )}
          </div>

          {/* Pie de navegación por teclado */}
          <div className="px-3.5 py-2 border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)] flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <div className="flex items-center gap-4">
              <span>↑↓ Navegar</span>
              <span>Enter Abrir perfil</span>
              <span>Esc Cerrar</span>
            </div>
            <span className="tabular-data">
              {unifiedResults.length}{" "}
              {unifiedResults.length === 1 ? "resultado" : "resultados"}
            </span>
          </div>
        </div>
      </dialog>
    </>
  );
}
