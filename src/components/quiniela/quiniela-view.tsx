"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  Clock,
  Flame,
  History,
  Loader2,
  Lock,
  Save,
  Share2,
  Sparkles,
  Trophy,
  Users,
  XCircle,
} from "lucide-react";
import { QuinielaAliasModal } from "@/components/quiniela/quiniela-alias-modal";
import { QuinielaExportModal } from "@/components/quiniela/quiniela-export-modal";
import {
  PERFECT_DAY_BONUS,
  PERFECT_DAY_MIN_GAMES,
  RETO_LEONES_POINTS,
  evaluateLeonesHrPick,
  evaluateLeonesTotalPick,
  evaluateWinnerPick,
} from "@/lib/quiniela-engine";
import type {
  QuinielaHistoryDay,
  QuinielaLeaderboardResponse,
  QuinielaPracticeResult,
  QuinielaProfileSummary,
  QuinielaSlateResponse,
  SavePickInput,
} from "@/types/quiniela";

type ActiveTab = "jornada" | "tabla" | "historial";

function formatVetTime(iso: string | null): string {
  if (!iso) return "Por confirmar";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Por confirmar";
  return d.toLocaleTimeString("es-VE", {
    timeZone: "America/Caracas",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function QuinielaView() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("jornada");
  const [slate, setSlate] = useState<QuinielaSlateResponse | null>(null);
  const [leaderboard, setLeaderboard] =
    useState<QuinielaLeaderboardResponse | null>(null);
  const [leaderboardScope, setLeaderboardScope] = useState<"season" | "weekly">(
    "season"
  );
  const [history, setHistory] = useState<QuinielaHistoryDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Selecciones locales en edición
  const [selectedWinners, setSelectedWinners] = useState<Record<number, string>>(
    {}
  );
  const [selectedRetoTotal, setSelectedRetoTotal] = useState<
    "over" | "under" | null
  >(null);
  const [selectedRetoHr, setSelectedRetoHr] = useState<"yes" | "no" | null>(
    null
  );

  // Estado de guardado / modales / modo práctica
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "success" | "warning" | "error";
    text: string;
  } | null>(null);
  const [aliasModalOpen, setAliasModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [practiceResult, setPracticeResult] =
    useState<QuinielaPracticeResult | null>(null);

  const loadSlate = useCallback(async () => {
    try {
      const res = await fetch("/api/quiniela/slate", { cache: "no-store" });
      if (!res.ok) throw new Error("Error cargando jornada");
      const data = (await res.json()) as QuinielaSlateResponse;
      setSlate(data);
      setLoadError(null);

      // Hidratar selecciones previas si es jornada live
      if (data.mode === "live") {
        const winners: Record<number, string> = {};
        for (const g of data.games) {
          if (g.userPick?.selection) {
            winners[g.gameId] = g.userPick.selection;
          }
        }
        setSelectedWinners(winners);
        setSelectedRetoTotal(
          (data.retoLeones?.totalPick?.selection as "over" | "under") ?? null
        );
        setSelectedRetoHr(
          (data.retoLeones?.hrPick?.selection as "yes" | "no") ?? null
        );
      }
    } catch {
      setLoadError("No se pudo cargar la jornada de La Quiniela.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadLeaderboard = useCallback(async (scope: "season" | "weekly") => {
    try {
      const res = await fetch(`/api/quiniela/leaderboard?scope=${scope}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as QuinielaLeaderboardResponse;
      setLeaderboard(data);
    } catch {
      // Silencio controlado; se muestra estado vacío si falla
    }
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/quiniela/history", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { days?: QuinielaHistoryDay[] };
      setHistory(data.days ?? []);
    } catch {
      // Silencio controlado
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      await Promise.all([loadSlate(), loadLeaderboard("season")]);
      if (cancelled) return;
    };
    void init();
    return () => {
      cancelled = true;
    };
  }, [loadSlate, loadLeaderboard]);

  useEffect(() => {
    let cancelled = false;
    const syncTab = async () => {
      if (activeTab === "tabla") {
        await loadLeaderboard(leaderboardScope);
      } else if (activeTab === "historial") {
        await loadHistory();
      }
      if (cancelled) return;
    };
    void syncTab();
    return () => {
      cancelled = true;
    };
  }, [activeTab, leaderboardScope, loadLeaderboard, loadHistory]);

  const buildPicksPayload = (): SavePickInput[] => {
    if (!slate) return [];
    const payload: SavePickInput[] = [];
    for (const g of slate.games) {
      if (g.isLocked) continue;
      const sel = selectedWinners[g.gameId];
      if (sel) {
        payload.push({ gameId: g.gameId, pickType: "winner", selection: sel });
      }
    }
    if (slate.retoLeones && !slate.retoLeones.isLocked) {
      if (selectedRetoTotal) {
        payload.push({
          gameId: slate.retoLeones.gameId,
          pickType: "leones_total",
          selection: selectedRetoTotal,
        });
      }
      if (selectedRetoHr) {
        payload.push({
          gameId: slate.retoLeones.gameId,
          pickType: "leones_hr",
          selection: selectedRetoHr,
        });
      }
    }
    return payload;
  };

  const submitPicksToServer = async () => {
    const picks = buildPicksPayload();
    if (picks.length === 0) {
      setFeedback({
        kind: "warning",
        text: "Elige al menos un ganador o pronóstico del Reto Leones antes de guardar.",
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/quiniela/picks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ picks }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        savedCount?: number;
        rejectedGameIds?: number[];
        error?: string;
      };
      if (res.status === 401) {
        setAliasModalOpen(true);
        return;
      }
      if (!res.ok) {
        setFeedback({
          kind: "error",
          text: json.error || "No se pudieron guardar tus pronósticos.",
        });
        return;
      }

      const rejectedCount = json.rejectedGameIds?.length ?? 0;
      if (rejectedCount > 0) {
        setFeedback({
          kind: "warning",
          text: `Guardados ${json.savedCount ?? 0} pronósticos. ${rejectedCount} juego(s) ya habían comenzado y se cerraron.`,
        });
      } else {
        setFeedback({
          kind: "success",
          text: `Pronósticos guardados (${json.savedCount ?? 0}). Ya puedes compartir tu tarjeta HD.`,
        });
      }
      await loadSlate();
    } catch {
      setFeedback({
        kind: "error",
        text: "Error de conexión al guardar. Intenta de nuevo.",
      });
    } finally {
      setSaving(false);
    }
  };

  const evaluatePracticeSlate = () => {
    if (!slate) return;
    let pointsEarned = 0;
    let winnersCorrect = 0;
    let winnersTotal = 0;
    let validGames = 0;

    for (const g of slate.games) {
      if (!g.isFinal || g.homeScore == null || g.awayScore == null) continue;
      validGames += 1;
      const sel = selectedWinners[g.gameId];
      if (!sel) continue;
      winnersTotal += 1;
      const prob =
        sel === String(g.homeTeam.id) ? g.homeWinProb : g.awayWinProb;
      const res = evaluateWinnerPick(
        sel,
        g.homeTeam.id,
        g.awayTeam.id,
        g.homeScore,
        g.awayScore,
        prob
      );
      if (res.status === "won") {
        winnersCorrect += 1;
        pointsEarned += res.points;
      }
    }

    const perfectDayBonus =
      validGames >= PERFECT_DAY_MIN_GAMES &&
      winnersTotal === validGames &&
      winnersCorrect === validGames
        ? PERFECT_DAY_BONUS
        : 0;
    pointsEarned += perfectDayBonus;

    let retoLeonesCorrect = 0;
    let retoLeonesTotal = 0;
    if (slate.retoLeones && slate.retoLeones.isFinal) {
      if (selectedRetoTotal && slate.retoLeones.actualTotalRuns != null) {
        retoLeonesTotal += 1;
        const r = evaluateLeonesTotalPick(
          selectedRetoTotal,
          slate.retoLeones.actualTotalRuns,
          slate.retoLeones.totalLine
        );
        if (r.status === "won") {
          retoLeonesCorrect += 1;
          pointsEarned += r.points;
        }
      }
      if (selectedRetoHr && slate.retoLeones.actualLeonesHr != null) {
        retoLeonesTotal += 1;
        const r = evaluateLeonesHrPick(
          selectedRetoHr,
          slate.retoLeones.actualLeonesHr ? 1 : 0
        );
        if (r.status === "won") {
          retoLeonesCorrect += 1;
          pointsEarned += r.points;
        }
      }
    }

    setPracticeResult({
      pointsEarned,
      winnersCorrect,
      winnersTotal,
      perfectDayBonus,
      retoLeonesCorrect,
      retoLeonesTotal,
    });
  };

  const handleSaveClick = async () => {
    if (!slate) return;
    if (slate.mode === "practice") {
      evaluatePracticeSlate();
      return;
    }
    if (!slate.profile) {
      setAliasModalOpen(true);
      return;
    }
    await submitPicksToServer();
  };

  const handleProfileCreated = async (profile: QuinielaProfileSummary) => {
    setAliasModalOpen(false);
    setSlate((prev) => (prev ? { ...prev, profile } : prev));
    await submitPicksToServer();
    await loadLeaderboard(leaderboardScope);
  };

  const exportMode: "pre-game" | "post-game" = useMemo(() => {
    if (!slate) return "pre-game";
    if (slate.mode === "practice" && practiceResult) return "post-game";
    const anySettled = slate.games.some(
      (g) => g.userPick && g.userPick.status !== "pending"
    );
    return anySettled ? "post-game" : "pre-game";
  }, [slate, practiceResult]);

  const exportSummary = useMemo(() => {
    if (slate?.mode === "practice" && practiceResult) {
      return {
        pointsEarned: practiceResult.pointsEarned,
        winnersCorrect: practiceResult.winnersCorrect,
        winnersTotal: practiceResult.winnersTotal,
        retoCorrect: practiceResult.retoLeonesCorrect,
        retoTotal: practiceResult.retoLeonesTotal,
      };
    }
    if (!slate) return undefined;
    let pointsEarned = 0;
    let winnersCorrect = 0;
    let winnersTotal = 0;
    for (const g of slate.games) {
      if (!g.userPick || g.userPick.status === "pending") continue;
      winnersTotal += 1;
      if (g.userPick.status === "won") winnersCorrect += 1;
      pointsEarned += g.userPick.pointsAwarded;
    }
    let retoCorrect = 0;
    let retoTotal = 0;
    if (slate.retoLeones?.totalPick && slate.retoLeones.totalPick.status !== "pending") {
      retoTotal += 1;
      if (slate.retoLeones.totalPick.status === "won") retoCorrect += 1;
      pointsEarned += slate.retoLeones.totalPick.pointsAwarded;
    }
    if (slate.retoLeones?.hrPick && slate.retoLeones.hrPick.status !== "pending") {
      retoTotal += 1;
      if (slate.retoLeones.hrPick.status === "won") retoCorrect += 1;
      pointsEarned += slate.retoLeones.hrPick.pointsAwarded;
    }
    return { pointsEarned, winnersCorrect, winnersTotal, retoCorrect, retoTotal };
  }, [slate, practiceResult]);

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-5xl items-center justify-center px-4">
        <div className="flex items-center gap-3 text-sm text-[#9BAAD0]">
          <Loader2 className="h-5 w-5 animate-spin text-[#FDB827]" />
          <span>Cargando La Quiniela Caraquista...</span>
        </div>
      </div>
    );
  }

  if (loadError || !slate) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded-xl border border-red-500/30 bg-[#0D152B] p-6 text-center">
          <p className="text-sm font-medium text-red-300">
            {loadError || "No se pudo cargar la Quiniela."}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              loadSlate();
            }}
            className="mt-4 rounded-lg bg-[#FDB827] px-4 py-2 text-xs font-bold text-[#070D19]"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  const selectedCount = Object.keys(selectedWinners).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 pb-24 pt-5 sm:px-6">
      {/* Encabezado principal */}
      <header className="flex flex-col gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#F4F7FC] sm:text-3xl">
            La Quiniela Caraquista
          </h1>
          <p className="mt-1 text-sm text-[#9BAAD0]">
            Pronostica los ganadores de la jornada LVBP, supera al modelo y sube
            en la tabla de la Cueva.
          </p>
        </div>

        {/* Resumen del jugador */}
        {slate.profile ? (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#FDB827]/30 bg-[#0D152B] px-4 py-2.5">
            <div>
              <p className="text-sm font-bold text-[#F4F7FC]">
                @{slate.profile.alias}
              </p>
              <p className="text-xs text-[#FDB827]">
                {slate.profile.rank.label} · {slate.profile.totalPoints} pts
                {slate.profile.position ? ` · #${slate.profile.position}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-[#111D38] px-2.5 py-1 text-xs font-semibold text-[#F4F7FC]">
              <Flame className="h-3.5 w-3.5 text-[#FDB827]" aria-hidden="true" />
              <span>Racha {slate.profile.currentStreak}</span>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAliasModalOpen(true)}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-[#FDB827]/40 bg-[#0D152B] px-4 py-2.5 text-xs font-bold text-[#FDB827] transition hover:bg-[#142040]"
          >
            <Award className="h-4 w-4" aria-hidden="true" />
            Crear alias sin registro
          </button>
        )}
      </header>

      {/* Navegación interna de pestañas */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-xl border border-white/[0.08] bg-[#0B1224] p-1"
          role="tablist"
        >
          {(
            [
              { id: "jornada", label: slate.mode === "live" ? "Jornada Hoy" : "Modo Práctica", icon: Sparkles },
              { id: "tabla", label: "Tabla de Posiciones", icon: Trophy },
              { id: "historial", label: "Mi Historial", icon: History },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-[#FDB827] text-[#070D19]"
                    : "text-[#9BAAD0] hover:text-[#F4F7FC]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs text-[#9BAAD0]">
          <Users className="h-3.5 w-3.5 text-[#FDB827]" aria-hidden="true" />
          <span>
            {slate.totalParticipants}{" "}
            {slate.totalParticipants === 1 ? "participante" : "participantes"}
          </span>
        </div>
      </div>

      {/* TAB 1: JORNADA HOY / MODO PRÁCTICA */}
      {activeTab === "jornada" && (
        <div className="space-y-5">
          {slate.mode === "practice" && (
            <div className="rounded-xl border border-[#FDB827]/35 bg-[#11192E] px-4 py-3 text-sm text-[#DCE5FA]">
              <p className="font-semibold text-[#FDB827]">
                Hoy no hay juegos programados en la LVBP — Modo Práctica activo
              </p>
              <p className="mt-0.5 text-xs text-[#9BAAD0]">
                Pon a prueba tu ojo con la última jornada jugada ({slate.gameDate}
                ). Práctica — sin puntos oficiales para la tabla.
              </p>
            </div>
          )}

          {feedback && (
            <div
              className={`rounded-xl border px-4 py-3 text-sm font-medium ${
                feedback.kind === "success"
                  ? "border-emerald-500/35 bg-emerald-950/35 text-emerald-200"
                  : feedback.kind === "warning"
                    ? "border-amber-500/35 bg-amber-950/35 text-amber-200"
                    : "border-red-500/35 bg-red-950/35 text-red-200"
              }`}
              role="status"
            >
              {feedback.text}
            </div>
          )}

          {practiceResult && slate.mode === "practice" && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
                    Resultado del Modo Práctica
                  </p>
                  <p className="mt-0.5 text-xl font-extrabold text-white">
                    +{practiceResult.pointsEarned} pts simulados
                  </p>
                  <p className="text-xs text-[#C5D1EE]">
                    Ganadores: {practiceResult.winnersCorrect}/
                    {practiceResult.winnersTotal}
                    {practiceResult.retoLeonesTotal > 0
                      ? ` · Reto Leones: ${practiceResult.retoLeonesCorrect}/${practiceResult.retoLeonesTotal}`
                      : ""}
                    {practiceResult.perfectDayBonus > 0
                      ? ` · Bono Jornada Perfecta (+${practiceResult.perfectDayBonus})`
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setExportModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#FDB827] px-3.5 py-2 text-xs font-bold text-[#070D19]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Compartir resultado
                </button>
              </div>
            </div>
          )}

          {/* RETO LEONES */}
          {slate.retoLeones && (
            <section className="rounded-2xl border border-[#FDB827]/45 bg-[#0D152B] p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#FDB827]">
                    Reto Leones — Caracas vs {slate.retoLeones.opponent.shortName}
                  </h2>
                  <p className="text-xs text-[#9BAAD0]">
                    2 pronósticos exclusivos del juego caraquista (+
                    {RETO_LEONES_POINTS} pts cada uno)
                  </p>
                </div>
                {slate.retoLeones.isLocked && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1 text-xs font-medium text-[#9BAAD0]">
                    <Lock className="h-3.5 w-3.5" />
                    Cerrado
                  </span>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Prop 1: Alta/Baja */}
                <div className="space-y-2 rounded-xl bg-[#080E1D] p-3.5">
                  <p className="text-xs font-semibold text-[#C5D1EE]">
                    1. Total de carreras del juego (Línea:{" "}
                    <span className="text-[#FDB827]">
                      {slate.retoLeones.totalLine}
                    </span>
                    )
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        {
                          val: "over",
                          label: `Alta (${Math.ceil(slate.retoLeones.totalLine)}+)`,
                        },
                        {
                          val: "under",
                          label: `Baja (≤${Math.floor(slate.retoLeones.totalLine)})`,
                        },
                      ] as const
                    ).map((opt) => {
                      const active = selectedRetoTotal === opt.val;
                      return (
                        <button
                          key={opt.val}
                          type="button"
                          disabled={slate.retoLeones?.isLocked}
                          onClick={() => setSelectedRetoTotal(opt.val)}
                          className={`rounded-xl border px-3 py-2.5 text-center text-xs font-bold transition ${
                            active
                              ? "border-[#FDB827] bg-[#FDB827]/20 text-[#FDB827]"
                              : "border-white/10 bg-[#0F1830] text-[#DCE5FA] hover:border-[#FDB827]/40"
                          } disabled:cursor-not-allowed disabled:opacity-60`}
                        >
                          {opt.label}
                          <span className="mt-0.5 block text-[11px] font-medium text-[#9BAAD0]">
                            +{RETO_LEONES_POINTS} pts
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {slate.retoLeones.totalPick &&
                    slate.retoLeones.totalPick.status !== "pending" && (
                      <p
                        className={`pt-1 text-[11px] font-semibold ${
                          slate.retoLeones.totalPick.status === "won"
                            ? "text-emerald-300"
                            : "text-red-300"
                        }`}
                      >
                        {slate.retoLeones.totalPick.status === "won"
                          ? `Acierto (+${slate.retoLeones.totalPick.pointsAwarded} pts)`
                          : "Sin acierto (0 pts)"}
                        {slate.retoLeones.actualTotalRuns != null
                          ? ` · Total real: ${slate.retoLeones.actualTotalRuns} carreras`
                          : ""}
                      </p>
                    )}
                </div>

                {/* Prop 2: Jonrón de Leones */}
                <div className="space-y-2 rounded-xl bg-[#080E1D] p-3.5">
                  <p className="text-xs font-semibold text-[#C5D1EE]">
                    2. ¿Conecta Jonrón Leones del Caracas hoy?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { val: "yes", label: "Sí, hay jonrón" },
                        { val: "no", label: "No habrá jonrón" },
                      ] as const
                    ).map((opt) => {
                      const active = selectedRetoHr === opt.val;
                      return (
                        <button
                          key={opt.val}
                          type="button"
                          disabled={slate.retoLeones?.isLocked}
                          onClick={() => setSelectedRetoHr(opt.val)}
                          className={`rounded-xl border px-3 py-2.5 text-center text-xs font-bold transition ${
                            active
                              ? "border-[#FDB827] bg-[#FDB827]/20 text-[#FDB827]"
                              : "border-white/10 bg-[#0F1830] text-[#DCE5FA] hover:border-[#FDB827]/40"
                          } disabled:cursor-not-allowed disabled:opacity-60`}
                        >
                          {opt.label}
                          <span className="mt-0.5 block text-[11px] font-medium text-[#9BAAD0]">
                            +{RETO_LEONES_POINTS} pts
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {slate.retoLeones.hrPick &&
                    slate.retoLeones.hrPick.status !== "pending" && (
                      <p
                        className={`pt-1 text-[11px] font-semibold ${
                          slate.retoLeones.hrPick.status === "won"
                            ? "text-emerald-300"
                            : "text-red-300"
                        }`}
                      >
                        {slate.retoLeones.hrPick.status === "won"
                          ? `Acierto (+${slate.retoLeones.hrPick.pointsAwarded} pts)`
                          : "Sin acierto (0 pts)"}
                        {slate.retoLeones.actualLeonesHr != null
                          ? ` · Resultado: ${slate.retoLeones.actualLeonesHr ? "Sí hubo jonrón" : "Sin jonrón"}`
                          : ""}
                      </p>
                    )}
                </div>
              </div>
            </section>
          )}

          {/* JORNADA LVBP */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#F4F7FC]">
                Jornada LVBP ({slate.games.length}{" "}
                {slate.games.length === 1 ? "juego" : "juegos"})
              </h2>
              <span className="text-xs text-[#9BAAD0]">
                Cierre individual al playball · +{PERFECT_DAY_BONUS} pts jornada
                perfecta
              </span>
            </div>

            {slate.games.length === 0 ? (
              <div className="rounded-xl border border-white/[0.08] bg-[#0D152B] p-6 text-center text-sm text-[#9BAAD0]">
                No hay juegos disponibles para mostrar en este momento.
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {slate.games.map((g) => {
                  const selected = selectedWinners[g.gameId] ?? null;
                  const awaySelected = selected === String(g.awayTeam.id);
                  const homeSelected = selected === String(g.homeTeam.id);
                  const showFinalScore =
                    (slate.mode === "live" && g.isFinal) ||
                    (slate.mode === "practice" && practiceResult !== null);

                  return (
                    <article
                      key={g.gameId}
                      className="rounded-xl border border-white/[0.08] bg-[#0D152B] p-4"
                    >
                      <div className="mb-3 flex items-center justify-between text-xs text-[#9BAAD0]">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-[#FDB827]" />
                          {formatVetTime(g.gameDatetime)}
                          {g.venue ? ` · ${g.venue}` : ""}
                        </span>
                        {g.isLocked ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9BAAD0]">
                            <Lock className="h-3 w-3" />
                            {g.isFinal ? "Final" : "En juego"}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-emerald-400">
                            Abierto
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        {/* Visitante */}
                        <button
                          type="button"
                          disabled={g.isLocked}
                          onClick={() =>
                            setSelectedWinners((prev) => ({
                              ...prev,
                              [g.gameId]: String(g.awayTeam.id),
                            }))
                          }
                          className={`rounded-xl border p-3 text-left transition ${
                            awaySelected
                              ? "border-[#FDB827] bg-[#FDB827]/15"
                              : "border-white/10 bg-[#080E1D] hover:border-[#FDB827]/40"
                          } disabled:cursor-not-allowed disabled:opacity-70`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-sm font-bold text-[#F4F7FC]">
                              {g.awayTeam.shortName}
                            </span>
                            {showFinalScore && g.awayScore != null && (
                              <span className="font-mono text-sm font-bold text-[#FDB827]">
                                {g.awayScore}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-[#9BAAD0]">
                            Visitante · {Math.round(g.awayWinProb * 100)}%
                          </p>
                          <p className="mt-1 font-mono text-xs font-bold text-[#FDB827]">
                            +{g.awayPotentialPoints} pts
                          </p>
                        </button>

                        {/* Home Club */}
                        <button
                          type="button"
                          disabled={g.isLocked}
                          onClick={() =>
                            setSelectedWinners((prev) => ({
                              ...prev,
                              [g.gameId]: String(g.homeTeam.id),
                            }))
                          }
                          className={`rounded-xl border p-3 text-left transition ${
                            homeSelected
                              ? "border-[#FDB827] bg-[#FDB827]/15"
                              : "border-white/10 bg-[#080E1D] hover:border-[#FDB827]/40"
                          } disabled:cursor-not-allowed disabled:opacity-70`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-sm font-bold text-[#F4F7FC]">
                              {g.homeTeam.shortName}
                            </span>
                            {showFinalScore && g.homeScore != null && (
                              <span className="font-mono text-sm font-bold text-[#FDB827]">
                                {g.homeScore}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-[#9BAAD0]">
                            Local · {Math.round(g.homeWinProb * 100)}%
                          </p>
                          <p className="mt-1 font-mono text-xs font-bold text-[#FDB827]">
                            +{g.homePotentialPoints} pts
                          </p>
                        </button>
                      </div>

                      {/* Consenso de la Cueva (visible tras votar o cerrar) */}
                      {g.consensus && (
                        <div className="mt-3 space-y-1">
                          <div className="flex justify-between text-[11px] text-[#9BAAD0]">
                            <span>
                              Consenso de la Cueva ({g.consensus.totalVotes})
                            </span>
                            <span>
                              {g.awayTeam.abbr} {g.consensus.awayPct}% ·{" "}
                              {g.homeTeam.abbr} {g.consensus.homePct}%
                            </span>
                          </div>
                          <div className="flex h-1.5 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="bg-sky-400"
                              style={{ width: `${g.consensus.awayPct}%` }}
                            />
                            <div
                              className="bg-[#FDB827]"
                              style={{ width: `${g.consensus.homePct}%` }}
                            />
                          </div>
                        </div>
                      )}

                      {/* Estado liquidado del pick */}
                      {g.userPick && g.userPick.status !== "pending" && (
                        <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.06] pt-2 text-xs">
                          <span className="inline-flex items-center gap-1 font-semibold">
                            {g.userPick.status === "won" ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                                <span className="text-emerald-300">
                                  Acierto (+{g.userPick.pointsAwarded} pts)
                                </span>
                              </>
                            ) : g.userPick.status === "void" ? (
                              <span className="text-[#9BAAD0]">
                                Anulado (sin efecto en racha)
                              </span>
                            ) : (
                              <>
                                <XCircle className="h-3.5 w-3.5 text-red-400" />
                                <span className="text-red-300">
                                  Sin acierto (0 pts)
                                </span>
                              </>
                            )}
                          </span>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Barra de acciones sticky */}
          {slate.games.length > 0 && (
            <div className="sticky bottom-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FDB827]/35 bg-[#0A1224]/95 px-4 py-3 shadow-2xl backdrop-blur md:bottom-4">
              <div className="text-xs text-[#C5D1EE]">
                <span className="font-bold text-[#FDB827]">
                  {selectedCount}/{slate.games.length}
                </span>{" "}
                ganadores seleccionados
                {slate.retoLeones
                  ? ` · Reto Leones ${(selectedRetoTotal ? 1 : 0) + (selectedRetoHr ? 1 : 0)}/2`
                  : ""}
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setExportModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#F4F7FC] transition hover:bg-white/10"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Compartir HD
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveClick}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FDB827] px-4 py-2 text-xs font-bold text-[#070D19] transition hover:bg-[#E5A31A] disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  {slate.mode === "practice"
                    ? "Evaluar Práctica"
                    : "Guardar Pronósticos"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TABLA DE POSICIONES */}
      {activeTab === "tabla" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#F4F7FC]">
              Tabla de Posiciones — Temporada {slate.season}–{slate.season + 1}
            </h2>
            <div className="inline-flex rounded-lg border border-white/10 bg-[#0B1224] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setLeaderboardScope("season")}
                className={`rounded-md px-3 py-1.5 font-semibold transition ${
                  leaderboardScope === "season"
                    ? "bg-[#FDB827] text-[#070D19]"
                    : "text-[#9BAAD0]"
                }`}
              >
                Temporada
              </button>
              <button
                type="button"
                onClick={() => setLeaderboardScope("weekly")}
                className={`rounded-md px-3 py-1.5 font-semibold transition ${
                  leaderboardScope === "weekly"
                    ? "bg-[#FDB827] text-[#070D19]"
                    : "text-[#9BAAD0]"
                }`}
              >
                Últimos 7 días
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#0D152B]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] text-xs uppercase text-[#9BAAD0]">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Fanático</th>
                  <th className="px-4 py-3">Rango</th>
                  <th className="px-4 py-3 text-right">Aciertos</th>
                  <th className="px-4 py-3 text-right">Racha</th>
                  <th className="px-4 py-3 text-right">Puntos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {!leaderboard || leaderboard.entries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-sm text-[#9BAAD0]"
                    >
                      Aún no hay puntajes registrados en este período. ¡Sé el
                      primero en jugar!
                    </td>
                  </tr>
                ) : (
                  leaderboard.entries.map((row) => (
                    <tr
                      key={row.profileId}
                      className={
                        row.isCurrentUser ? "bg-[#FDB827]/10" : "hover:bg-white/[0.02]"
                      }
                    >
                      <td className="px-4 py-3 font-mono font-bold text-[#FDB827]">
                        {row.position}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#F4F7FC]">
                        @{row.alias}
                        {row.isCurrentUser && (
                          <span className="ml-2 text-[11px] font-bold text-[#FDB827]">
                            (Tú)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#C5D1EE]">
                        {row.rank.label}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#C5D1EE]">
                        {row.correctPicks}/{row.totalPicks} ({row.accuracyPct}%)
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#F4F7FC]">
                        {row.currentStreak}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-sm font-extrabold text-[#FDB827]">
                        {row.points}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: HISTORIAL PERSONAL */}
      {activeTab === "historial" && (
        <section className="space-y-4">
          <h2 className="text-base font-bold text-[#F4F7FC]">
            Tu historial de jornadas
          </h2>
          {!slate.profile ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#0D152B] p-6 text-center text-sm text-[#9BAAD0]">
              Crea tu alias y guarda tu primera jornada para ver tu historial
              aquí.
            </div>
          ) : history.length === 0 ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#0D152B] p-6 text-center text-sm text-[#9BAAD0]">
              Todavía no tienes jornadas registradas en esta temporada.
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((day) => (
                <article
                  key={day.gameDate}
                  className="rounded-xl border border-white/[0.08] bg-[#0D152B] p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2">
                    <div>
                      <p className="text-sm font-bold text-[#F4F7FC]">
                        Jornada {day.gameDate}
                      </p>
                      <p className="text-xs text-[#9BAAD0]">
                        Ganadores: {day.winnersCorrect}/{day.winnersTotal}
                        {day.perfectDayBonus > 0
                          ? ` · Jornada Perfecta (+${day.perfectDayBonus})`
                          : ""}
                      </p>
                    </div>
                    <span className="font-mono text-base font-extrabold text-[#FDB827]">
                      +{day.points} pts
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {day.picks.map((p, i) => (
                      <div
                        key={`${p.gameId}-${p.pickType}-${i}`}
                        className="flex items-center justify-between rounded-lg bg-[#080E1D] px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#F4F7FC]">
                            {p.selectionLabel}
                          </p>
                          <p className="text-[11px] text-[#9BAAD0]">
                            {p.matchupLabel}
                          </p>
                        </div>
                        <span
                          className={`font-mono font-bold ${
                            p.status === "won"
                              ? "text-emerald-400"
                              : p.status === "lost"
                                ? "text-red-400"
                                : "text-[#9BAAD0]"
                          }`}
                        >
                          {p.status === "won"
                            ? `+${p.pointsAwarded}`
                            : p.status === "pending"
                              ? "Pendiente"
                              : p.status === "void"
                                ? "Anulado"
                                : "0"}
                        </span>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <QuinielaAliasModal
        isOpen={aliasModalOpen}
        onClose={() => setAliasModalOpen(false)}
        onCreated={handleProfileCreated}
      />

      <QuinielaExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        input={{
          mode: exportMode,
          isPractice: slate.mode === "practice",
          gameDate: slate.gameDate,
          profile: slate.profile,
          games: slate.games,
          retoLeones: slate.retoLeones,
          selectedWinners,
          selectedRetoTotal,
          selectedRetoHr,
          summary: exportSummary,
        }}
      />
    </div>
  );
}
