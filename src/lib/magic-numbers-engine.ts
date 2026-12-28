import { TeamStanding } from "@/types/sports";
import {
  CompactMagicBadge,
  DatedScheduledGame,
  DirectMatchupGame,
  FinishRecordScenario,
  H2HRecord,
  H2HStatus,
  MagicNumbersReport,
  MilestoneKey,
  MilestoneMagicInfo,
  MilestoneStatus,
  PlayedRegularGame,
  RivalClashGame,
  RivalClashesSummary,
  TeamMagicNumbers,
  TodayScenarioAlert,
} from "@/types/magic-numbers";
import { getVenezuelanToday } from "@/lib/utils";
import { resolveFinalLvbpStandings } from "@/lib/final-lvbp-standings";

export const TOTAL_LVBP_REGULAR_GAMES = 56;

const BASE_ELO = 1500;
const HOME_ADVANTAGE = 35;
const DEFAULT_SIMULATIONS = 2000;
const MIN_PROBABLE_DATE_THRESHOLD = 0.05;
const SCHEDULE_CHECK_MAGIC_GUARD = 6;

const SPANISH_MONTHS_SHORT = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

interface MilestoneMeta {
  key: MilestoneKey;
  label: string;
  shortLabel: string;
  cutoffRank: 1 | 4 | 5 | 6;
}

const MILESTONE_META: MilestoneMeta[] = [
  { key: "firstPlace", label: "1° Lugar", shortLabel: "1° Lugar", cutoffRank: 1 },
  { key: "top4", label: "Top 4 Directo", shortLabel: "Top 4", cutoffRank: 4 },
  { key: "top5", label: "Top 5 Localía Comodín", shortLabel: "Top 5", cutoffRank: 5 },
  { key: "top6", label: "Top 6 Postemporada", shortLabel: "Top 6", cutoffRank: 6 },
];

const TODAY_CLINCH_MILESTONES: MilestoneKey[] = ["firstPlace", "top4", "top6"];

export interface ComputeMagicNumbersInput {
  season: number;
  standings: TeamStanding[];
  playedGames: PlayedRegularGame[];
  scheduledGames: DatedScheduledGame[];
  todayDate?: string;
  nSimulations?: number;
}

interface DaySchedule {
  date: string;
  games: DatedScheduledGame[];
}

interface TeamState {
  idx: number;
  teamId: number;
  teamName: string;
  teamAbbr: string;
  logoUrl: string;
  wins: number;
  losses: number;
  gamesPlayed: number;
  pct: number;
  runDifferential: number;
  elo: number;
  currentRank: number;
}

interface FinishBucketCounts {
  total: number;
  first: number;
  top4: number;
  top5: number;
  top6: number;
}

/**
 * Formatea una fecha ISO ("YYYY-MM-DD") al formato corto en español ("20 Dic").
 */
export function formatShortSpanishDate(isoDate: string): string {
  const clean = (isoDate || "").trim().slice(0, 10);
  const parts = clean.split("-");
  if (parts.length !== 3) return isoDate;
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (!Number.isFinite(day) || monthIdx < 0 || monthIdx >= 12) return isoDate;
  return `${day} ${SPANISH_MONTHS_SHORT[monthIdx]}`;
}

/**
 * Formatea una ventana de fechas ISO en español compacto ("18–22 Dic" o "29 Nov – 3 Dic").
 */
export function formatDateWindow(start: string, end: string): string {
  const s = (start || "").trim().slice(0, 10);
  const e = (end || "").trim().slice(0, 10);
  if (!s && !e) return "";
  if (!s) return formatShortSpanishDate(e);
  if (!e || s === e) return formatShortSpanishDate(s);

  const sp = s.split("-");
  const ep = e.split("-");
  if (sp.length === 3 && ep.length === 3 && sp[0] === ep[0] && sp[1] === ep[1]) {
    const monthIdx = parseInt(sp[1], 10) - 1;
    const d1 = parseInt(sp[2], 10);
    const d2 = parseInt(ep[2], 10);
    if (monthIdx >= 0 && monthIdx < 12 && Number.isFinite(d1) && Number.isFinite(d2)) {
      return `${d1}–${d2} ${SPANISH_MONTHS_SHORT[monthIdx]}`;
    }
  }
  return `${formatShortSpanishDate(s)} – ${formatShortSpanishDate(e)}`;
}

function getEffectiveGames(wins: number, losses: number): number {
  return Math.max(TOTAL_LVBP_REGULAR_GAMES, wins + losses);
}

function getMaxWins(wins: number, losses: number): number {
  return getEffectiveGames(wins, losses) - losses;
}

function expectedScore(rHome: number, rAway: number): number {
  return 1.0 / (1.0 + Math.pow(10, (rAway - (rHome + HOME_ADVANTAGE)) / 400.0));
}

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildSeed(season: number, todayDate: string, teams: TeamState[]): number {
  const canonicalRecords = [...teams]
    .sort((a, b) => a.teamId - b.teamId)
    .map((t) => `${t.teamId}:${t.wins}:${t.losses}:${Math.round(t.elo * 10)}`)
    .join("|");
  return hashSeed(`${season}#${todayDate}#${canonicalRecords}`);
}

function groupScheduledByDate(scheduledGames: DatedScheduledGame[]): DaySchedule[] {
  const byDate = new Map<string, DatedScheduledGame[]>();
  for (const g of scheduledGames) {
    const date = (g.date || "").trim().slice(0, 10);
    if (!date || !g.homeTeamId || !g.awayTeamId || g.homeTeamId === g.awayTeamId) continue;
    let list = byDate.get(date);
    if (!list) {
      list = [];
      byDate.set(date, list);
    }
    list.push({ date, homeTeamId: g.homeTeamId, awayTeamId: g.awayTeamId });
  }
  return Array.from(byDate.keys())
    .sort((a, b) => a.localeCompare(b))
    .map((date) => ({ date, games: byDate.get(date)! }));
}

const ekCap = new Int32Array(64 * 64);
const ekParent = new Int32Array(64);
const ekQueue = new Int32Array(64);
const ekNeed = new Int32Array(16);
const ekGreedyNeed = new Int32Array(16);
const ekPairI = new Int32Array(64);
const ekPairJ = new Int32Array(64);
const ekPairCnt = new Int32Array(64);
const tmpTopRivals = new Int32Array(16);
const tmpTopSubset: number[] = new Array<number>(16).fill(0);
const tmpElimElig = new Int32Array(16);
const tmpElimSubset: number[] = new Array<number>(16).fill(0);
const ekRoom = new Int32Array(16);
const ekGreedyRoom = new Int32Array(16);
const ekDegInU = new Int32Array(16);
const ekDirectNeed = new Int32Array(16);
const indexComboCache = new Map<string, number[][]>();

function getIndexCombinations(m: number, k: number): number[][] {
  const key = `${m}:${k}`;
  let cached = indexComboCache.get(key);
  if (!cached) {
    const indices: number[] = [];
    for (let i = 0; i < m; i++) indices.push(i);
    cached = getCombinations(indices, k);
    indexComboCache.set(key, cached);
  }
  return cached;
}

function edmondsKarpFlat(vCount: number, s: number, t: number): number {
  let totalFlow = 0;
  const stride = vCount;

  while (true) {
    ekParent.fill(-1, 0, vCount);
    ekParent[s] = -2;
    let head = 0;
    let tail = 0;
    ekQueue[tail++] = s;

    let foundPath = false;
    while (head < tail && !foundPath) {
      const u = ekQueue[head++];
      const rowOffset = u * stride;
      for (let v = 0; v < vCount; v++) {
        if (ekParent[v] === -1 && ekCap[rowOffset + v] > 0) {
          ekParent[v] = u;
          if (v === t) {
            foundPath = true;
            break;
          }
          ekQueue[tail++] = v;
        }
      }
    }

    if (!foundPath) break;

    let pathFlow = 0x7fffffff;
    for (let v = t; v !== s; v = ekParent[v]) {
      const u = ekParent[v];
      const remCap = ekCap[u * stride + v];
      if (remCap < pathFlow) pathFlow = remCap;
    }

    for (let v = t; v !== s; v = ekParent[v]) {
      const u = ekParent[v];
      ekCap[u * stride + v] -= pathFlow;
      ekCap[v * stride + u] += pathFlow;
    }

    totalFlow += pathFlow;
  }

  return totalFlow;
}

/**
 * Flujo máximo Edmonds-Karp sobre matriz de capacidades cap[V][V].
 */
export function edmondsKarpMaxFlow(cap: number[][], s: number, t: number): number {
  const vCount = cap.length;
  if (vCount === 0 || s === t) return 0;

  if (vCount <= 64) {
    for (let u = 0; u < vCount; u++) {
      const rowU = cap[u];
      const offset = u * vCount;
      for (let v = 0; v < vCount; v++) {
        ekCap[offset + v] = rowU[v];
      }
    }
    return edmondsKarpFlat(vCount, s, t);
  }

  const res = cap.map((row) => row.slice());
  const parent = new Int32Array(vCount);
  const queue = new Int32Array(vCount);
  let totalFlow = 0;

  while (true) {
    parent.fill(-1);
    parent[s] = -2;
    let head = 0;
    let tail = 0;
    queue[tail++] = s;

    let foundPath = false;
    while (head < tail && !foundPath) {
      const u = queue[head++];
      const rowU = res[u];
      for (let v = 0; v < vCount; v++) {
        if (parent[v] === -1 && rowU[v] > 0) {
          parent[v] = u;
          if (v === t) {
            foundPath = true;
            break;
          }
          queue[tail++] = v;
        }
      }
    }

    if (!foundPath) break;

    let pathFlow = Infinity;
    for (let v = t; v !== s; v = parent[v]) {
      const u = parent[v];
      if (res[u][v] < pathFlow) pathFlow = res[u][v];
    }

    for (let v = t; v !== s; v = parent[v]) {
      const u = parent[v];
      res[u][v] -= pathFlow;
      res[v][u] += pathFlow;
    }

    totalFlow += pathFlow;
  }

  return totalFlow;
}

/**
 * Genera todas las combinaciones de tamaño k a partir de arr.
 */
export function getCombinations<T>(arr: T[], k: number): T[][] {
  if (k < 0 || k > arr.length) return [];
  if (k === 0) return [[]];
  if (k === arr.length) return [arr.slice()];

  const results: T[][] = [];
  const current: T[] = [];

  function backtrack(start: number) {
    if (current.length === k) {
      results.push(current.slice());
      return;
    }
    const needed = k - current.length;
    for (let i = start; i <= arr.length - needed; i++) {
      current.push(arr[i]);
      backtrack(i + 1);
      current.pop();
    }
  }

  backtrack(0);
  return results;
}

function createZeroMatrix(n: number): number[][] {
  return Array.from({ length: n }, () => new Array<number>(n).fill(0));
}

function canRivalsBlockTeamFlat(
  teamIdx: number,
  cutoffRank: number,
  winsAddedByTeam: number,
  currentWins: Int32Array,
  remByTeam: Int32Array,
  pairFlat: Int32Array,
  n: number,
  exactPairRem = true
): boolean {
  if (n - 1 < cutoffRank) return false;
  const T = currentWins[teamIdx] + winsAddedByTeam;
  const lA = Math.max(0, remByTeam[teamIdx] - winsAddedByTeam);

  if (cutoffRank === 1 && lA >= remByTeam[teamIdx]) {
    for (let u = 0; u < n; u++) {
      if (u !== teamIdx && currentWins[u] + remByTeam[u] >= T) return true;
    }
    return false;
  }

  if (n <= 16) {
    let lockedCount = 0;
    let flexCount = 0;
    for (let i = 0; i < n; i++) {
      if (i === teamIdx) continue;
      if (currentWins[i] >= T) {
        tmpTopSubset[lockedCount++] = i;
        if (lockedCount >= cutoffRank) return true;
      } else if (currentWins[i] + remByTeam[i] >= T) {
        tmpTopRivals[flexCount++] = i;
      }
    }

    const needPick = cutoffRank - lockedCount;
    if (flexCount < needPick) return false;

    if (flexCount === needPick) {
      for (let i = 0; i < needPick; i++) {
        tmpTopSubset[lockedCount + i] = tmpTopRivals[i];
      }
      return canSubsetBlockTeamFlat(
        tmpTopSubset,
        cutoffRank,
        teamIdx,
        T,
        lA,
        n,
        currentWins,
        remByTeam,
        pairFlat,
        exactPairRem
      );
    }

    for (let i = 1; i < flexCount; i++) {
      const key = tmpTopRivals[i];
      const keyPot = currentWins[key] + remByTeam[key];
      let j = i - 1;
      while (j >= 0 && currentWins[tmpTopRivals[j]] + remByTeam[tmpTopRivals[j]] < keyPot) {
        tmpTopRivals[j + 1] = tmpTopRivals[j];
        j--;
      }
      tmpTopRivals[j + 1] = key;
    }

    for (let i = 0; i < needPick; i++) {
      tmpTopSubset[lockedCount + i] = tmpTopRivals[i];
    }
    if (
      canSubsetBlockTeamFlat(
        tmpTopSubset,
        cutoffRank,
        teamIdx,
        T,
        lA,
        n,
        currentWins,
        remByTeam,
        pairFlat,
        exactPairRem
      )
    ) {
      return true;
    }

    const idxCombos = getIndexCombinations(flexCount, needPick);
    for (let cIdx = 1; cIdx < idxCombos.length; cIdx++) {
      const combo = idxCombos[cIdx];
      for (let i = 0; i < needPick; i++) {
        tmpTopSubset[lockedCount + i] = tmpTopRivals[combo[i]];
      }
      if (
        canSubsetBlockTeamFlat(
          tmpTopSubset,
          cutoffRank,
          teamIdx,
          T,
          lA,
          n,
          currentWins,
          remByTeam,
          pairFlat,
          exactPairRem
        )
      ) {
        return true;
      }
    }
    return false;
  }

  const elig: number[] = [];
  for (let i = 0; i < n; i++) {
    if (i !== teamIdx && currentWins[i] + remByTeam[i] >= T) elig.push(i);
  }
  if (elig.length < cutoffRank) return false;
  const subsets = getCombinations(elig, cutoffRank);
  for (let sIdx = 0; sIdx < subsets.length; sIdx++) {
    if (
      canSubsetBlockTeamFlat(
        subsets[sIdx],
        cutoffRank,
        teamIdx,
        T,
        lA,
        n,
        currentWins,
        remByTeam,
        pairFlat,
        exactPairRem
      )
    ) {
      return true;
    }
  }
  return false;
}

function canSubsetBlockTeamFlat(
  U: number[],
  cutoffRank: number,
  teamIdx: number,
  T: number,
  lA: number,
  n: number,
  currentWins: Int32Array,
  remByTeam: Int32Array,
  pairFlat: Int32Array,
  exactPairRem = true
): boolean {
  const teamOffset = teamIdx * n;
  ekDegInU.fill(0, 0, cutoffRank);

  let mpCount = 0;
  for (let i = 0; i < cutoffRank; i++) {
    const u = U[i];
    if (currentWins[u] + remByTeam[u] < T) {
      return false;
    }
    const uOffset = u * n;
    for (let j = i + 1; j < cutoffRank; j++) {
      const cnt = pairFlat[uOffset + U[j]];
      if (cnt > 0) {
        ekPairI[mpCount] = i;
        ekPairJ[mpCount] = j;
        ekPairCnt[mpCount] = cnt;
        mpCount++;
        ekDegInU[i] += cnt;
        ekDegInU[j] += cnt;
      }
    }
  }

  let totalNeed = 0;
  let directNeedSum = 0;
  if (exactPairRem) {
    for (let i = 0; i < cutoffRank; i++) {
      const u = U[i];
      const d = pairFlat[teamOffset + u];
      const outGames = remByTeam[u] - d - ekDegInU[i];
      const nVal = T - (currentWins[u] + outGames);
      if (nVal > 0) {
        ekNeed[i] = nVal;
        ekDirectNeed[i] = d;
        totalNeed += nVal;
        directNeedSum += d;
      } else {
        ekNeed[i] = 0;
        ekDirectNeed[i] = 0;
      }
    }
  } else {
    let maskU = 0;
    for (let i = 0; i < cutoffRank; i++) maskU |= 1 << U[i];
    for (let i = 0; i < cutoffRank; i++) {
      const u = U[i];
      const d = pairFlat[teamOffset + u];
      let outGames = 0;
      const uOffset = u * n;
      for (let v = 0; v < n; v++) {
        if (v !== teamIdx && (maskU & (1 << v)) === 0) {
          outGames += pairFlat[uOffset + v];
        }
      }
      const nVal = T - (currentWins[u] + outGames);
      if (nVal > 0) {
        ekNeed[i] = nVal;
        ekDirectNeed[i] = d;
        totalNeed += nVal;
        directNeedSum += d;
      } else {
        ekNeed[i] = 0;
        ekDirectNeed[i] = 0;
      }
    }
  }

  if (totalNeed === 0) return true;

  let remALoss = lA < directNeedSum ? lA : directNeedSum;
  if (lA >= directNeedSum && directNeedSum > 0) {
    for (let i = 0; i < cutoffRank; i++) {
      const ni = ekNeed[i];
      const d = ekDirectNeed[i];
      if (ni > 0 && d > 0) {
        const take = d < ni ? d : ni;
        ekNeed[i] -= take;
        totalNeed -= take;
      }
      ekDirectNeed[i] = 0;
    }
    remALoss = 0;
    if (totalNeed === 0) return true;
  }

  // Reducir pares unilaterales (donde solo un extremo tiene need > 0)
  let changed = true;
  while (changed && mpCount > 0) {
    changed = false;
    let writeIdx = 0;
    for (let p = 0; p < mpCount; p++) {
      const i = ekPairI[p];
      const j = ekPairJ[p];
      const cnt = ekPairCnt[p];
      const ni = ekNeed[i];
      const nj = ekNeed[j];
      if (ni === 0 && nj === 0) {
        continue;
      }
      if (ni > 0 && nj === 0) {
        const take = cnt < ni ? cnt : ni;
        ekNeed[i] -= take;
        totalNeed -= take;
        changed = true;
        if (totalNeed === 0) return true;
        continue;
      }
      if (nj > 0 && ni === 0) {
        const take = cnt < nj ? cnt : nj;
        ekNeed[j] -= take;
        totalNeed -= take;
        changed = true;
        if (totalNeed === 0) return true;
        continue;
      }
      ekPairI[writeIdx] = i;
      ekPairJ[writeIdx] = j;
      ekPairCnt[writeIdx] = cnt;
      writeIdx++;
    }
    mpCount = writeIdx;
  }

  if (totalNeed === 0) return true;

  let activeMutual = 0;
  for (let p = 0; p < mpCount; p++) {
    activeMutual += ekPairCnt[p];
  }
  if (activeMutual + remALoss < totalNeed) return false;
  if (mpCount === 0 && remALoss === 0) return false;

  for (let i = 0; i < cutoffRank; i++) {
    ekGreedyNeed[i] = ekNeed[i];
  }

  let remTotalNeed = totalNeed;
  let greedyALoss = remALoss;
  if (greedyALoss > 0) {
    for (let i = 0; i < cutoffRank && greedyALoss > 0; i++) {
      const needI = ekGreedyNeed[i];
      if (needI <= 0) continue;
      const d = ekDirectNeed[i];
      if (d <= 0) continue;
      const take = Math.min(needI, d, greedyALoss);
      ekGreedyNeed[i] -= take;
      greedyALoss -= take;
      remTotalNeed -= take;
    }
    if (remTotalNeed === 0) return true;
  }

  for (let p = 0; p < mpCount; p++) {
    let cnt = ekPairCnt[p];
    const i = ekPairI[p];
    const j = ekPairJ[p];
    const ni = ekGreedyNeed[i];
    const nj = ekGreedyNeed[j];
    if (ni >= nj) {
      if (ni > 0) {
        const take = cnt < ni ? cnt : ni;
        ekGreedyNeed[i] -= take;
        cnt -= take;
        remTotalNeed -= take;
      }
      if (cnt > 0 && nj > 0) {
        const take = cnt < nj ? cnt : nj;
        ekGreedyNeed[j] -= take;
        remTotalNeed -= take;
      }
    } else {
      if (nj > 0) {
        const take = cnt < nj ? cnt : nj;
        ekGreedyNeed[j] -= take;
        cnt -= take;
        remTotalNeed -= take;
      }
      if (cnt > 0 && ni > 0) {
        const take = cnt < ni ? cnt : ni;
        ekGreedyNeed[i] -= take;
        remTotalNeed -= take;
      }
    }
    if (remTotalNeed === 0) return true;
  }

  const SRC = 0;
  const SNK = 1;
  const ALOSS = 2;
  const uStart = 3;
  const pairStart = uStart + cutoffRank;
  const vCount = pairStart + mpCount;

  if (vCount <= 64) {
    ekCap.fill(0, 0, vCount * vCount);
    ekCap[SRC * vCount + ALOSS] = remALoss;
    for (let i = 0; i < cutoffRank; i++) {
      const d = ekDirectNeed[i];
      if (d > 0 && ekNeed[i] > 0) ekCap[ALOSS * vCount + (uStart + i)] = d;
      if (ekNeed[i] > 0) ekCap[(uStart + i) * vCount + SNK] = ekNeed[i];
    }
    for (let p = 0; p < mpCount; p++) {
      const pNode = pairStart + p;
      const cnt = ekPairCnt[p];
      ekCap[SRC * vCount + pNode] = cnt;
      ekCap[pNode * vCount + (uStart + ekPairI[p])] = cnt;
      ekCap[pNode * vCount + (uStart + ekPairJ[p])] = cnt;
    }
    return edmondsKarpFlat(vCount, SRC, SNK) === totalNeed;
  }

  const cap = createZeroMatrix(vCount);
  cap[SRC][ALOSS] = remALoss;
  for (let i = 0; i < cutoffRank; i++) {
    const d = ekDirectNeed[i];
    if (d > 0 && ekNeed[i] > 0) cap[ALOSS][uStart + i] = d;
    if (ekNeed[i] > 0) cap[uStart + i][SNK] = ekNeed[i];
  }
  for (let p = 0; p < mpCount; p++) {
    const pNode = pairStart + p;
    const cnt = ekPairCnt[p];
    cap[SRC][pNode] = cnt;
    cap[pNode][uStart + ekPairI[p]] = cnt;
    cap[pNode][uStart + ekPairJ[p]] = cnt;
  }
  return edmondsKarpMaxFlow(cap, SRC, SNK) === totalNeed;
}

/**
 * Determina mediante flujo máximo si algún subconjunto de `cutoffRank` rivales
 * puede terminar simultáneamente con >= T victorias (donde T = currentWins[teamIdx] + winsAddedByTeam)
 * respetando la matriz exacta de juegos pendientes `pairRem` y derrotas disponibles `lA`.
 */
export function canRivalsBlockTeam(
  teamIdx: number,
  cutoffRank: number,
  winsAddedByTeam: number,
  currentWins: Int32Array,
  remByTeam: Int32Array,
  pairRem: number[][]
): boolean {
  const n = currentWins.length;
  const flat = new Int32Array(n * n);
  for (let i = 0; i < n; i++) {
    const row = pairRem[i];
    const off = i * n;
    for (let j = 0; j < n; j++) {
      flat[off + j] = row[j];
    }
  }
  return canRivalsBlockTeamFlat(
    teamIdx,
    cutoffRank,
    winsAddedByTeam,
    currentWins,
    remByTeam,
    flat,
    n,
    false
  );
}

function computeScheduleWinsToClinchFlat(
  teamIdx: number,
  cutoffRank: number,
  currentWins: Int32Array,
  remByTeam: Int32Array,
  pairFlat: Int32Array,
  n: number
): number | null {
  const maxRem = remByTeam[teamIdx];
  if (canRivalsBlockTeamFlat(teamIdx, cutoffRank, maxRem, currentWins, remByTeam, pairFlat, n)) {
    return null;
  }

  let lo = 0;
  let hi = maxRem;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (!canRivalsBlockTeamFlat(teamIdx, cutoffRank, mid, currentWins, remByTeam, pairFlat, n)) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return lo;
}

function computeScheduleMagicNumberFlat(
  teamIdx: number,
  cutoffRank: number,
  currentWins: Int32Array,
  remByTeam: Int32Array,
  pairFlat: Int32Array,
  n: number,
  rawMagic: number
): number {
  const T_A = currentWins[teamIdx] + remByTeam[teamIdx];
  const elig: number[] = [];
  for (let i = 0; i < n; i++) {
    if (i !== teamIdx && currentWins[i] + remByTeam[i] >= T_A) {
      elig.push(i);
    }
  }
  if (elig.length < cutoffRank) {
    return Math.min(rawMagic, remByTeam[teamIdx]);
  }

  const subsets = getCombinations(elig, cutoffRank);
  let maxGap = 0;
  for (let sIdx = 0; sIdx < subsets.length; sIdx++) {
    const U = subsets[sIdx];
    if (!canSubsetBlockTeamFlat(U, cutoffRank, teamIdx, T_A, 0, n, currentWins, remByTeam, pairFlat, true)) {
      continue;
    }
    let hi = T_A;
    for (let i = 0; i < cutoffRank; i++) {
      const pot = currentWins[U[i]] + remByTeam[U[i]];
      if (pot > hi) hi = pot;
    }
    let lo = T_A;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (canSubsetBlockTeamFlat(U, cutoffRank, teamIdx, mid, 0, n, currentWins, remByTeam, pairFlat, true)) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    const gap = lo + 1 - T_A;
    if (gap > maxGap) maxGap = gap;
  }

  return maxGap > 0 ? Math.min(rawMagic, remByTeam[teamIdx] + maxGap) : rawMagic;
}

/**
 * Búsqueda binaria de las victorias mínimas propias necesarias para asegurar el top `cutoffRank`
 * considerando la estructura exacta del calendario. Retorna `null` si ni ganando todo se asegura.
 */
export function computeScheduleWinsToClinch(
  teamIdx: number,
  cutoffRank: number,
  currentWins: Int32Array,
  remByTeam: Int32Array,
  pairRem: number[][]
): number | null {
  const n = currentWins.length;
  const flat = new Int32Array(n * n);
  for (let i = 0; i < n; i++) {
    const row = pairRem[i];
    const off = i * n;
    for (let j = 0; j < n; j++) {
      flat[off + j] = row[j];
    }
  }
  return computeScheduleWinsToClinchFlat(teamIdx, cutoffRank, currentWins, remByTeam, flat, n);
}

function canKeepSubsetBelowThresholdFlat(
  B: number[],
  keepCount: number,
  T: number,
  n: number,
  currentWins: Int32Array,
  pairFlat: Int32Array
): boolean {
  let totalRoom = 0;
  for (let i = 0; i < keepCount; i++) {
    const b = B[i];
    if (currentWins[b] > T) return false;
    const r = T - currentWins[b];
    ekRoom[i] = r;
    ekGreedyRoom[i] = r;
    totalRoom += r;
  }

  let mpCount = 0;
  let mutB = 0;
  for (let i = 0; i < keepCount; i++) {
    const bOff = B[i] * n;
    for (let j = i + 1; j < keepCount; j++) {
      const cnt = pairFlat[bOff + B[j]];
      if (cnt > 0) {
        ekPairI[mpCount] = i;
        ekPairJ[mpCount] = j;
        ekPairCnt[mpCount] = cnt;
        mpCount++;
        mutB += cnt;
      }
    }
  }

  if (totalRoom < mutB) return false;
  if (mutB === 0) return true;

  let remMut = mutB;
  for (let p = 0; p < mpCount; p++) {
    let cnt = ekPairCnt[p];
    const i = ekPairI[p];
    const j = ekPairJ[p];
    const ri = ekGreedyRoom[i];
    const rj = ekGreedyRoom[j];
    if (ri >= rj) {
      if (ri > 0) {
        const take = cnt < ri ? cnt : ri;
        ekGreedyRoom[i] -= take;
        cnt -= take;
        remMut -= take;
      }
      if (cnt > 0 && rj > 0) {
        const take = cnt < rj ? cnt : rj;
        ekGreedyRoom[j] -= take;
        remMut -= take;
      }
    } else {
      if (rj > 0) {
        const take = cnt < rj ? cnt : rj;
        ekGreedyRoom[j] -= take;
        cnt -= take;
        remMut -= take;
      }
      if (cnt > 0 && ri > 0) {
        const take = cnt < ri ? cnt : ri;
        ekGreedyRoom[i] -= take;
        remMut -= take;
      }
    }
    if (remMut === 0) return true;
  }

  const SRC = 0;
  const SNK = 1;
  const bStart = 2;
  const pairStart = bStart + keepCount;
  const vCount = pairStart + mpCount;

  if (vCount <= 64) {
    ekCap.fill(0, 0, vCount * vCount);
    for (let i = 0; i < keepCount; i++) {
      if (ekRoom[i] > 0) ekCap[(bStart + i) * vCount + SNK] = ekRoom[i];
    }
    for (let p = 0; p < mpCount; p++) {
      const pNode = pairStart + p;
      const cnt = ekPairCnt[p];
      ekCap[SRC * vCount + pNode] = cnt;
      ekCap[pNode * vCount + (bStart + ekPairI[p])] = cnt;
      ekCap[pNode * vCount + (bStart + ekPairJ[p])] = cnt;
    }
    return edmondsKarpFlat(vCount, SRC, SNK) === mutB;
  }

  const cap = createZeroMatrix(vCount);
  for (let i = 0; i < keepCount; i++) {
    if (ekRoom[i] > 0) cap[bStart + i][SNK] = ekRoom[i];
  }
  for (let p = 0; p < mpCount; p++) {
    const pNode = pairStart + p;
    const cnt = ekPairCnt[p];
    cap[SRC][pNode] = cnt;
    cap[pNode][bStart + ekPairI[p]] = cnt;
    cap[pNode][bStart + ekPairJ[p]] = cnt;
  }
  return edmondsKarpMaxFlow(cap, SRC, SNK) === mutB;
}

function isScheduleEliminatedFromTopKFlat(
  teamIdx: number,
  cutoffRank: number,
  currentWins: Int32Array,
  remByTeam: Int32Array,
  pairFlat: Int32Array,
  n: number
): boolean {
  const keepCount = n - cutoffRank;
  if (keepCount <= 0) return false;

  const T = currentWins[teamIdx] + remByTeam[teamIdx];

  if (n <= 16) {
    let eligCount = 0;
    for (let i = 0; i < n; i++) {
      if (i !== teamIdx && currentWins[i] <= T) {
        tmpElimElig[eligCount++] = i;
      }
    }
    if (eligCount < keepCount) return true;
    if (eligCount === keepCount) {
      for (let i = 0; i < keepCount; i++) tmpElimSubset[i] = tmpElimElig[i];
      return !canKeepSubsetBelowThresholdFlat(
        tmpElimSubset,
        keepCount,
        T,
        n,
        currentWins,
        pairFlat
      );
    }

    const idxCombos = getIndexCombinations(eligCount, keepCount);
    for (let cIdx = 0; cIdx < idxCombos.length; cIdx++) {
      const combo = idxCombos[cIdx];
      for (let i = 0; i < keepCount; i++) {
        tmpElimSubset[i] = tmpElimElig[combo[i]];
      }
      if (canKeepSubsetBelowThresholdFlat(tmpElimSubset, keepCount, T, n, currentWins, pairFlat)) {
        return false;
      }
    }
    return true;
  }

  const rivals: number[] = [];
  for (let i = 0; i < n; i++) {
    if (i !== teamIdx && currentWins[i] <= T) rivals.push(i);
  }
  if (rivals.length < keepCount) return true;

  const subsets = getCombinations(rivals, keepCount);
  for (const B of subsets) {
    const room = new Array<number>(keepCount);
    let totalRoom = 0;
    for (let i = 0; i < keepCount; i++) {
      const r = T - currentWins[B[i]];
      room[i] = r;
      totalRoom += r;
    }

    const mutualPairs: { i: number; j: number; cnt: number }[] = [];
    let mutB = 0;
    for (let i = 0; i < keepCount; i++) {
      const bOff = B[i] * n;
      for (let j = i + 1; j < keepCount; j++) {
        const cnt = pairFlat[bOff + B[j]];
        if (cnt > 0) {
          mutualPairs.push({ i, j, cnt });
          mutB += cnt;
        }
      }
    }

    if (totalRoom < mutB) continue;
    if (mutB === 0) return false;

    const SRC = 0;
    const SNK = 1;
    const bStart = 2;
    const pairStart = bStart + keepCount;
    const vCount = pairStart + mutualPairs.length;
    const cap = createZeroMatrix(vCount);

    for (let i = 0; i < keepCount; i++) {
      if (room[i] > 0) cap[bStart + i][SNK] = room[i];
    }
    for (let p = 0; p < mutualPairs.length; p++) {
      const mp = mutualPairs[p];
      const pNode = pairStart + p;
      cap[SRC][pNode] = mp.cnt;
      cap[pNode][bStart + mp.i] = mp.cnt;
      cap[pNode][bStart + mp.j] = mp.cnt;
    }
    if (edmondsKarpMaxFlow(cap, SRC, SNK) === mutB) return false;
  }

  return true;
}

function canKeepSubsetBelowThresholdWithALossesFlat(
  B: number[],
  keepCount: number,
  T: number,
  forcedToB: number,
  teamIdx: number,
  n: number,
  currentWins: Int32Array,
  pairFlat: Int32Array
): boolean {
  if (forcedToB <= 0) {
    return canKeepSubsetBelowThresholdFlat(B, keepCount, T, n, currentWins, pairFlat);
  }

  let totalRoom = 0;
  for (let i = 0; i < keepCount; i++) {
    const b = B[i];
    if (currentWins[b] > T) return false;
    const r = T - currentWins[b];
    ekRoom[i] = r;
    totalRoom += r;
  }

  let mpCount = 0;
  let mutB = 0;
  for (let i = 0; i < keepCount; i++) {
    const bOff = B[i] * n;
    for (let j = i + 1; j < keepCount; j++) {
      const cnt = pairFlat[bOff + B[j]];
      if (cnt > 0) {
        ekPairI[mpCount] = i;
        ekPairJ[mpCount] = j;
        ekPairCnt[mpCount] = cnt;
        mpCount++;
        mutB += cnt;
      }
    }
  }

  const totalNeed = mutB + forcedToB;
  if (totalRoom < totalNeed) return false;
  if (totalNeed === 0) return true;

  const SRC = 0;
  const SNK = 1;
  const ALOSS = 2;
  const bStart = 3;
  const pairStart = bStart + keepCount;
  const vCount = pairStart + mpCount;
  const teamOffset = teamIdx * n;

  if (vCount <= 64) {
    ekCap.fill(0, 0, vCount * vCount);
    ekCap[SRC * vCount + ALOSS] = forcedToB;
    for (let i = 0; i < keepCount; i++) {
      const directB = pairFlat[teamOffset + B[i]];
      if (directB > 0) ekCap[ALOSS * vCount + (bStart + i)] = directB;
      if (ekRoom[i] > 0) ekCap[(bStart + i) * vCount + SNK] = ekRoom[i];
    }
    for (let p = 0; p < mpCount; p++) {
      const pNode = pairStart + p;
      const cnt = ekPairCnt[p];
      ekCap[SRC * vCount + pNode] = cnt;
      ekCap[pNode * vCount + (bStart + ekPairI[p])] = cnt;
      ekCap[pNode * vCount + (bStart + ekPairJ[p])] = cnt;
    }
    return edmondsKarpFlat(vCount, SRC, SNK) === totalNeed;
  }

  const cap = createZeroMatrix(vCount);
  cap[SRC][ALOSS] = forcedToB;
  for (let i = 0; i < keepCount; i++) {
    const directB = pairFlat[teamOffset + B[i]];
    if (directB > 0) cap[ALOSS][bStart + i] = directB;
    if (ekRoom[i] > 0) cap[bStart + i][SNK] = ekRoom[i];
  }
  for (let p = 0; p < mpCount; p++) {
    const pNode = pairStart + p;
    const cnt = ekPairCnt[p];
    cap[SRC][pNode] = cnt;
    cap[pNode][bStart + ekPairI[p]] = cnt;
    cap[pNode][bStart + ekPairJ[p]] = cnt;
  }
  return edmondsKarpMaxFlow(cap, SRC, SNK) === totalNeed;
}

function canSurviveWithLossesFlat(
  teamIdx: number,
  cutoffRank: number,
  lA: number,
  currentWins: Int32Array,
  remByTeam: Int32Array,
  pairFlat: Int32Array,
  n: number
): boolean {
  const keepCount = n - cutoffRank;
  if (keepCount <= 0) return true;

  const T = currentWins[teamIdx] + Math.max(0, remByTeam[teamIdx] - lA);
  const teamOffset = teamIdx * n;
  let totalDirectA = 0;
  const elig: number[] = [];
  for (let i = 0; i < n; i++) {
    if (i === teamIdx) continue;
    totalDirectA += pairFlat[teamOffset + i];
    if (currentWins[i] <= T) elig.push(i);
  }
  if (elig.length < keepCount) return false;

  const subsets = getCombinations(elig, keepCount);
  for (let sIdx = 0; sIdx < subsets.length; sIdx++) {
    const B = subsets[sIdx];
    let directInB = 0;
    for (let i = 0; i < keepCount; i++) {
      directInB += pairFlat[teamOffset + B[i]];
    }
    const directNotB = totalDirectA - directInB;
    const forcedToB = Math.max(0, lA - directNotB);
    if (
      canKeepSubsetBelowThresholdWithALossesFlat(
        B,
        keepCount,
        T,
        forcedToB,
        teamIdx,
        n,
        currentWins,
        pairFlat
      )
    ) {
      return true;
    }
  }
  return false;
}

function computeScheduleElimNumberFlat(
  teamIdx: number,
  cutoffRank: number,
  currentWins: Int32Array,
  remByTeam: Int32Array,
  pairFlat: Int32Array,
  n: number,
  rawElim: number
): number {
  const maxRem = remByTeam[teamIdx];
  if (isScheduleEliminatedFromTopKFlat(teamIdx, cutoffRank, currentWins, remByTeam, pairFlat, n)) {
    return 0;
  }
  if (maxRem <= 0 || canSurviveWithLossesFlat(teamIdx, cutoffRank, maxRem, currentWins, remByTeam, pairFlat, n)) {
    return rawElim;
  }

  let lo = 1;
  let hi = maxRem;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (!canSurviveWithLossesFlat(teamIdx, cutoffRank, mid, currentWins, remByTeam, pairFlat, n)) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return Math.min(rawElim, lo);
}

/**
 * Determina mediante flujo máximo si es matemáticamente imposible que `teamIdx`
 * termine en el Top `cutoffRank` aun ganando todos sus juegos restantes.
 */
export function isScheduleEliminatedFromTopK(
  teamIdx: number,
  cutoffRank: number,
  currentWins: Int32Array,
  remByTeam: Int32Array,
  pairRem: number[][]
): boolean {
  const n = currentWins.length;
  const flat = new Int32Array(n * n);
  for (let i = 0; i < n; i++) {
    const row = pairRem[i];
    const off = i * n;
    for (let j = 0; j < n; j++) {
      flat[off + j] = row[j];
    }
  }
  return isScheduleEliminatedFromTopKFlat(teamIdx, cutoffRank, currentWins, remByTeam, flat, n);
}

function compareMagicRivalIdx(
  idxA: number,
  idxB: number,
  wins: Int32Array,
  losses: Int32Array,
  teams: TeamState[]
): number {
  const maxA = getMaxWins(wins[idxA], losses[idxA]);
  const maxB = getMaxWins(wins[idxB], losses[idxB]);
  if (maxB !== maxA) return maxB - maxA;
  if (wins[idxB] !== wins[idxA]) return wins[idxB] - wins[idxA];
  const gpA = wins[idxA] + losses[idxA];
  const gpB = wins[idxB] + losses[idxB];
  const pctA = gpA > 0 ? wins[idxA] / gpA : teams[idxA].pct;
  const pctB = gpB > 0 ? wins[idxB] / gpB : teams[idxB].pct;
  if (pctB !== pctA) return pctB - pctA;
  return teams[idxB].runDifferential - teams[idxA].runDifferential;
}

function compareElimRivalIdx(
  idxA: number,
  idxB: number,
  wins: Int32Array,
  losses: Int32Array,
  teams: TeamState[]
): number {
  if (wins[idxB] !== wins[idxA]) return wins[idxB] - wins[idxA];
  if (losses[idxA] !== losses[idxB]) return losses[idxA] - losses[idxB];
  return teams[idxB].runDifferential - teams[idxA].runDifferential;
}

function computeMagicNumberForArrays(
  teamIdx: number,
  cutoffRank: number,
  wins: Int32Array,
  losses: Int32Array,
  teams: TeamState[]
): number {
  const rivals: number[] = [];
  for (let i = 0; i < teams.length; i++) {
    if (i !== teamIdx) rivals.push(i);
  }
  if (rivals.length < cutoffRank) return 0;
  rivals.sort((a, b) => compareMagicRivalIdx(a, b, wins, losses, teams));
  const keyIdx = rivals[cutoffRank - 1];
  const keyMaxWins = getMaxWins(wins[keyIdx], losses[keyIdx]);
  return keyMaxWins + 1 - wins[teamIdx];
}

function computeElimNumberForArrays(
  teamIdx: number,
  cutoffRank: number,
  wins: Int32Array,
  losses: Int32Array,
  teams: TeamState[]
): number {
  const rivals: number[] = [];
  for (let i = 0; i < teams.length; i++) {
    if (i !== teamIdx) rivals.push(i);
  }
  if (rivals.length < cutoffRank) return 999;
  rivals.sort((a, b) => compareElimRivalIdx(a, b, wins, losses, teams));
  const gateIdx = rivals[cutoffRank - 1];
  const teamMaxWins = getMaxWins(wins[teamIdx], losses[teamIdx]);
  return teamMaxWins + 1 - wins[gateIdx];
}

function computeH2HTally(
  teamAId: number,
  rivalId: number,
  playedGames: PlayedRegularGame[]
): { wins: number; losses: number } {
  let wins = 0;
  let losses = 0;
  for (const g of playedGames) {
    const isHome = g.homeTeamId === teamAId && g.awayTeamId === rivalId;
    const isAway = g.awayTeamId === teamAId && g.homeTeamId === rivalId;
    if (!isHome && !isAway) continue;
    if (g.homeScore === g.awayScore) continue;
    const aWon = isHome ? g.homeScore > g.awayScore : g.awayScore > g.homeScore;
    if (aWon) wins++;
    else losses++;
  }
  return { wins, losses };
}

function buildH2HRecord(
  teamA: TeamState,
  rival: TeamState,
  playedGames: PlayedRegularGame[],
  scheduledGames: DatedScheduledGame[]
): H2HRecord {
  const { wins, losses } = computeH2HTally(teamA.teamId, rival.teamId, playedGames);

  let remaining = 0;
  for (const g of scheduledGames) {
    if (
      (g.homeTeamId === teamA.teamId && g.awayTeamId === rival.teamId) ||
      (g.awayTeamId === teamA.teamId && g.homeTeamId === rival.teamId)
    ) {
      remaining++;
    }
  }

  const ownsTiebreaker = wins > losses + remaining;
  const lostTiebreaker = losses > wins + remaining;
  let status: H2HStatus;
  if (ownsTiebreaker) status = "clinched_advantage";
  else if (lostTiebreaker) status = "clinched_disadvantage";
  else if (wins > losses) status = "leading";
  else if (wins < losses) status = "trailing";
  else status = "tied";

  return {
    rivalTeamId: rival.teamId,
    rivalName: rival.teamName,
    rivalAbbr: rival.teamAbbr,
    wins,
    losses,
    remaining,
    status,
    ownsTiebreaker,
  };
}

function buildMinPathText(
  meta: MilestoneMeta,
  status: MilestoneStatus,
  magicNumber: number | null,
  classicMagicNumber: number | null,
  h2hAdjustedMagicNumber: number | null,
  keyRivalAbbr: string | null,
  gamesRemaining: number,
  selfControlled: boolean,
  scheduleWinsToClinch: number | null,
  scheduleSavings: number,
  scheduleClinched: boolean
): string {
  if (status === "clinched") {
    if (scheduleClinched) {
      return `${meta.label} asegurado por calendario (ninguna combinación de rivales puede superarlo)`;
    }
    return `${meta.label} asegurado`;
  }
  if (status === "eliminated" || magicNumber === null) {
    return `Sin opción matemática para ${meta.shortLabel}`;
  }
  if (scheduleWinsToClinch !== null && scheduleSavings > 0 && classicMagicNumber !== null) {
    const winPhrase =
      scheduleWinsToClinch === 1 ? "1 victoria propia asegura" : `${scheduleWinsToClinch} victorias propias aseguran`;
    return `Controla su destino: ${winPhrase} ${meta.shortLabel} (clásico: ${classicMagicNumber}, -${scheduleSavings} por duelos directos y choques entre rivales).`;
  }
  if (selfControlled) {
    const targetWins = scheduleWinsToClinch ?? magicNumber;
    const winLabel = targetWins === 1 ? "victoria propia" : "victorias propias";
    if (h2hAdjustedMagicNumber !== null && h2hAdjustedMagicNumber < magicNumber && keyRivalAbbr) {
      if (h2hAdjustedMagicNumber === 0) {
        return `Controla su destino con ventaja directa sobre ${keyRivalAbbr}`;
      }
      const adjLabel = h2hAdjustedMagicNumber === 1 ? "victoria" : "victorias";
      return `Controla su destino: ${magicNumber} ${winLabel} (${h2hAdjustedMagicNumber} ${adjLabel} con ventaja ante ${keyRivalAbbr})`;
    }
    return `Controla su destino: ${targetWins} ${winLabel} aseguran ${meta.shortLabel}`;
  }
  const neededRivalLosses = Math.max(1, magicNumber - gamesRemaining);
  const lossLabel = neededRivalLosses === 1 ? "derrota de rivales" : "derrotas de rivales";
  const savingsSuffix =
    scheduleSavings > 0 && classicMagicNumber !== null
      ? ` (clásico: ${classicMagicNumber}, -${scheduleSavings} por duelos directos y choques entre rivales)`
      : "";
  if (gamesRemaining <= 0) {
    return `No le restan juegos; requiere ${neededRivalLosses} ${lossLabel}${savingsSuffix}`;
  }
  return `Requiere ganar sus ${gamesRemaining} juegos y ${neededRivalLosses} ${lossLabel}${savingsSuffix}`;
}

function buildCompactTop4Badge(
  top4: MilestoneMagicInfo,
  top6: MilestoneMagicInfo
): CompactMagicBadge {
  if (top4.status === "clinched") {
    return {
      display: "✓",
      kind: "clinched",
      tooltip: top4.scheduleClinched
        ? "Clasificado directo al Round Robin (asegurado por calendario)"
        : "Clasificado directo al Round Robin (Top 4 asegurado)",
    };
  }
  if (top4.status === "pending_tiebreak" || top6.status === "pending_tiebreak") {
    return {
      display: "DES",
      kind: "magic",
      tooltip: top4.status === "pending_tiebreak" ? top4.minPathText : top6.minPathText,
    };
  }
  if (top4.status === "alive" && top4.magicNumber !== null) {
    const schedSuffix =
      top4.scheduleSavings > 0 && top4.classicMagicNumber !== null
        ? ` por calendario (clásico: ${top4.classicMagicNumber}, -${top4.scheduleSavings} por choques entre rivales)`
        : "";
    return {
      display: String(top4.magicNumber),
      kind: "magic",
      tooltip: `Número mágico ${top4.magicNumber}${schedSuffix} para asegurar clasificación directa (Top 4)`,
    };
  }
  if (top6.status === "eliminated") {
    return {
      display: "✗",
      kind: "eliminated",
      tooltip: "Eliminado de la postemporada (sin opción al Top 6)",
    };
  }
  if (top6.status === "clinched") {
    return {
      display: "COM",
      kind: "elimination",
      tooltip: "Sin opción al Top 4 directo; clasificado al comodín (Top 6 asegurado)",
    };
  }
  const eNum = top6.eliminationNumber ?? 0;
  const elimClassicSuffix =
    top6.classicEliminationNumber !== null && eNum < top6.classicEliminationNumber
      ? ` por calendario (clásico: ${top6.classicEliminationNumber})`
      : "";
  return {
    display: `E${eNum}`,
    kind: "elimination",
    tooltip: `Sin opción al Top 4 directo; número de eliminación ${eNum}${elimClassicSuffix} para el Top 6`,
  };
}

function isClinchSatisfiedFlat(
  teamIdx: number,
  cutoffRank: number,
  wins: Int32Array,
  losses: Int32Array,
  rem: Int32Array,
  pairFlat: Int32Array,
  teams: TeamState[],
  hasCompleteSchedule: boolean
): boolean {
  const rawMagic = computeMagicNumberForArrays(teamIdx, cutoffRank, wins, losses, teams);
  if (rawMagic <= 0) return true;
  if (hasCompleteSchedule && rawMagic <= SCHEDULE_CHECK_MAGIC_GUARD) {
    return !canRivalsBlockTeamFlat(teamIdx, cutoffRank, 0, wins, rem, pairFlat, teams.length);
  }
  return false;
}

function isClinchSatisfied(
  teamIdx: number,
  cutoffRank: number,
  wins: Int32Array,
  losses: Int32Array,
  rem: Int32Array,
  pair: number[][],
  teams: TeamState[],
  hasCompleteSchedule: boolean
): boolean {
  const rawMagic = computeMagicNumberForArrays(teamIdx, cutoffRank, wins, losses, teams);
  if (rawMagic <= 0) return true;
  if (hasCompleteSchedule && rawMagic <= SCHEDULE_CHECK_MAGIC_GUARD) {
    return !canRivalsBlockTeam(teamIdx, cutoffRank, 0, wins, rem, pair);
  }
  return false;
}

function computeEarliestPossibleDatesForTeam(
  teamIdx: number,
  aliveCutoffs: (1 | 4 | 5 | 6 | null)[],
  teams: TeamState[],
  teamIndexById: Map<number, number>,
  daySchedules: DaySchedule[],
  baseRem: Int32Array,
  basePairFlat: Int32Array,
  hasCompleteSchedule: boolean
): (string | null)[] {
  const results: (string | null)[] = new Array(aliveCutoffs.length).fill(null);
  if (daySchedules.length === 0) return results;

  const n = teams.length;
  const simWins = new Int32Array(n);
  const simLosses = new Int32Array(n);
  const simRem = new Int32Array(baseRem);
  const simPairFlat = new Int32Array(basePairFlat);

  for (let m = 0; m < aliveCutoffs.length; m++) {
    const cutoff = aliveCutoffs[m];
    if (cutoff === null) continue;

    for (let i = 0; i < n; i++) {
      simWins[i] = teams[i].wins;
      simLosses[i] = teams[i].losses;
    }
    simRem.set(baseRem);
    simPairFlat.set(basePairFlat);

    const allowedAhead = new Set<number>();
    const rivalOrder: number[] = [];
    for (let i = 0; i < n; i++) {
      if (i !== teamIdx) rivalOrder.push(i);
    }

    for (const day of daySchedules) {
      allowedAhead.clear();
      if (cutoff > 1) {
        rivalOrder.sort((a, b) => compareMagicRivalIdx(a, b, simWins, simLosses, teams));
        for (let r = 0; r < cutoff - 1 && r < rivalOrder.length; r++) {
          allowedAhead.add(rivalOrder[r]);
        }
      }

      for (const g of day.games) {
        const hIdx = teamIndexById.get(g.homeTeamId);
        const aIdx = teamIndexById.get(g.awayTeamId);
        if (hIdx === undefined || aIdx === undefined) continue;

        if (simRem[hIdx] > 0) simRem[hIdx]--;
        if (simRem[aIdx] > 0) simRem[aIdx]--;
        const haIdx = hIdx * n + aIdx;
        const ahIdx = aIdx * n + hIdx;
        if (simPairFlat[haIdx] > 0) simPairFlat[haIdx]--;
        if (simPairFlat[ahIdx] > 0) simPairFlat[ahIdx]--;

        if (hIdx === teamIdx) {
          simWins[hIdx]++;
          simLosses[aIdx]++;
        } else if (aIdx === teamIdx) {
          simWins[aIdx]++;
          simLosses[hIdx]++;
        } else {
          const hAllowed = allowedAhead.has(hIdx);
          const aAllowed = allowedAhead.has(aIdx);
          if (hAllowed && !aAllowed) {
            simWins[hIdx]++;
            simLosses[aIdx]++;
          } else if (aAllowed && !hAllowed) {
            simWins[aIdx]++;
            simLosses[hIdx]++;
          } else {
            const cmp = compareMagicRivalIdx(hIdx, aIdx, simWins, simLosses, teams);
            if (!hAllowed && !aAllowed) {
              // Ambos son amenazas de corte: pierde el de mayor potencial
              if (cmp <= 0) {
                simLosses[hIdx]++;
                simWins[aIdx]++;
              } else {
                simLosses[aIdx]++;
                simWins[hIdx]++;
              }
            } else {
              // Ambos ya están en la zona permitida (top k-1): gana el de mayor potencial
              if (cmp <= 0) {
                simWins[hIdx]++;
                simLosses[aIdx]++;
              } else {
                simWins[aIdx]++;
                simLosses[hIdx]++;
              }
            }
          }
        }
      }

      if (
        isClinchSatisfiedFlat(
          teamIdx,
          cutoff,
          simWins,
          simLosses,
          simRem,
          simPairFlat,
          teams,
          hasCompleteSchedule
        )
      ) {
        results[m] = day.date;
        break;
      }
    }
  }

  return results;
}

function applyGameResultWithSchedule(
  winnerIdx: number,
  loserIdx: number,
  wins: Int32Array,
  losses: Int32Array,
  rem: Int32Array,
  pair: number[][]
): void {
  wins[winnerIdx]++;
  losses[loserIdx]++;
  if (rem[winnerIdx] > 0) rem[winnerIdx]--;
  if (rem[loserIdx] > 0) rem[loserIdx]--;
  if (pair[winnerIdx][loserIdx] > 0) pair[winnerIdx][loserIdx]--;
  if (pair[loserIdx][winnerIdx] > 0) pair[loserIdx][winnerIdx]--;
}

function findTodayClinchConditions(
  teamIdx: number,
  cutoffRank: number,
  teams: TeamState[],
  teamIndexById: Map<number, number>,
  todayGames: DatedScheduledGame[],
  baseRemInput: Int32Array,
  basePairInput: number[][],
  hasCompleteSchedule: boolean
): string[] | null {
  const n = teams.length;
  const team = teams[teamIdx];
  const baseWins = new Int32Array(n);
  const baseLosses = new Int32Array(n);
  const baseRem = new Int32Array(baseRemInput);
  const basePair = basePairInput.map((r) => r.slice());

  for (let i = 0; i < n; i++) {
    baseWins[i] = teams[i].wins;
    baseLosses[i] = teams[i].losses;
  }

  const teamGames: { oppIdx: number; label: string }[] = [];
  const rivalGames: { hIdx: number; aIdx: number }[] = [];

  for (const g of todayGames) {
    const hIdx = teamIndexById.get(g.homeTeamId);
    const aIdx = teamIndexById.get(g.awayTeamId);
    if (hIdx === undefined || aIdx === undefined) continue;
    if (hIdx === teamIdx) {
      applyGameResultWithSchedule(teamIdx, aIdx, baseWins, baseLosses, baseRem, basePair);
      teamGames.push({
        oppIdx: aIdx,
        label: `Victoria de ${team.teamAbbr} ante ${teams[aIdx].teamAbbr}`,
      });
    } else if (aIdx === teamIdx) {
      applyGameResultWithSchedule(teamIdx, hIdx, baseWins, baseLosses, baseRem, basePair);
      teamGames.push({
        oppIdx: hIdx,
        label: `Victoria de ${team.teamAbbr} ante ${teams[hIdx].teamAbbr}`,
      });
    } else {
      rivalGames.push({ hIdx, aIdx });
    }
  }

  if (
    teamGames.length > 0 &&
    isClinchSatisfied(
      teamIdx,
      cutoffRank,
      baseWins,
      baseLosses,
      baseRem,
      basePair,
      teams,
      hasCompleteSchedule
    )
  ) {
    return teamGames.map((tg) => tg.label);
  }

  if (rivalGames.length === 0) {
    return null;
  }

  const sortedRivalGames = [...rivalGames].sort((g1, g2) => {
    const max1 = Math.max(
      getMaxWins(baseWins[g1.hIdx], baseLosses[g1.hIdx]),
      getMaxWins(baseWins[g1.aIdx], baseLosses[g1.aIdx])
    );
    const max2 = Math.max(
      getMaxWins(baseWins[g2.hIdx], baseLosses[g2.hIdx]),
      getMaxWins(baseWins[g2.aIdx], baseLosses[g2.aIdx])
    );
    return max2 - max1;
  });

  if (sortedRivalGames.length <= 6) {
    const m = sortedRivalGames.length;
    const totalStates = Math.pow(3, m);
    let bestChoices: number[] | null = null;
    let bestCount = Infinity;

    for (let mask = 1; mask < totalStates; mask++) {
      let tmp = mask;
      let count = 0;
      const choices = new Array<number>(m);
      for (let i = 0; i < m; i++) {
        const c = tmp % 3;
        tmp = Math.floor(tmp / 3);
        choices[i] = c;
        if (c !== 0) count++;
      }
      if (count >= bestCount) continue;

      const testWins = new Int32Array(baseWins);
      const testLosses = new Int32Array(baseLosses);
      const testRem = new Int32Array(baseRem);
      const testPair = basePair.map((r) => r.slice());

      for (let i = 0; i < m; i++) {
        if (choices[i] === 1) {
          applyGameResultWithSchedule(
            sortedRivalGames[i].aIdx,
            sortedRivalGames[i].hIdx,
            testWins,
            testLosses,
            testRem,
            testPair
          );
        } else if (choices[i] === 2) {
          applyGameResultWithSchedule(
            sortedRivalGames[i].hIdx,
            sortedRivalGames[i].aIdx,
            testWins,
            testLosses,
            testRem,
            testPair
          );
        }
      }

      if (
        isClinchSatisfied(
          teamIdx,
          cutoffRank,
          testWins,
          testLosses,
          testRem,
          testPair,
          teams,
          hasCompleteSchedule
        )
      ) {
        bestCount = count;
        bestChoices = choices;
        if (bestCount === 1) break;
      }
    }

    if (bestChoices) {
      const conditions = teamGames.map((tg) => tg.label);
      for (let i = 0; i < m; i++) {
        const rg = sortedRivalGames[i];
        if (bestChoices[i] === 1) {
          conditions.push(`Derrota de ${teams[rg.hIdx].teamAbbr} ante ${teams[rg.aIdx].teamAbbr}`);
        } else if (bestChoices[i] === 2) {
          conditions.push(`Derrota de ${teams[rg.aIdx].teamAbbr} ante ${teams[rg.hIdx].teamAbbr}`);
        }
      }
      return conditions;
    }
    return null;
  }

  const greedyWins = new Int32Array(baseWins);
  const greedyLosses = new Int32Array(baseLosses);
  const greedyRem = new Int32Array(baseRem);
  const greedyPair = basePair.map((r) => r.slice());
  const picked: { winnerIdx: number; loserIdx: number }[] = [];

  for (const rg of sortedRivalGames) {
    const cmp = compareMagicRivalIdx(rg.hIdx, rg.aIdx, greedyWins, greedyLosses, teams);
    const loserIdx = cmp <= 0 ? rg.hIdx : rg.aIdx;
    const winnerIdx = loserIdx === rg.hIdx ? rg.aIdx : rg.hIdx;
    applyGameResultWithSchedule(winnerIdx, loserIdx, greedyWins, greedyLosses, greedyRem, greedyPair);
    picked.push({ winnerIdx, loserIdx });
    if (
      isClinchSatisfied(
        teamIdx,
        cutoffRank,
        greedyWins,
        greedyLosses,
        greedyRem,
        greedyPair,
        teams,
        hasCompleteSchedule
      )
    ) {
      break;
    }
  }
  if (
    !isClinchSatisfied(
      teamIdx,
      cutoffRank,
      greedyWins,
      greedyLosses,
      greedyRem,
      greedyPair,
      teams,
      hasCompleteSchedule
    )
  ) {
    return null;
  }
  const conditions = teamGames.map((tg) => tg.label);
  for (const p of picked) {
    conditions.push(`Derrota de ${teams[p.loserIdx].teamAbbr} ante ${teams[p.winnerIdx].teamAbbr}`);
  }
  return conditions;
}

function findTodayEliminationConditions(
  teamIdx: number,
  cutoffRank: number,
  teams: TeamState[],
  teamIndexById: Map<number, number>,
  todayGames: DatedScheduledGame[]
): string[] | null {
  const n = teams.length;
  const team = teams[teamIdx];
  const baseWins = new Int32Array(n);
  const baseLosses = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    baseWins[i] = teams[i].wins;
    baseLosses[i] = teams[i].losses;
  }

  const teamGames: { oppIdx: number; label: string }[] = [];
  const rivalGames: { hIdx: number; aIdx: number }[] = [];

  for (const g of todayGames) {
    const hIdx = teamIndexById.get(g.homeTeamId);
    const aIdx = teamIndexById.get(g.awayTeamId);
    if (hIdx === undefined || aIdx === undefined) continue;
    if (hIdx === teamIdx) {
      baseWins[aIdx]++;
      baseLosses[teamIdx]++;
      teamGames.push({
        oppIdx: aIdx,
        label: `Derrota de ${team.teamAbbr} ante ${teams[aIdx].teamAbbr}`,
      });
    } else if (aIdx === teamIdx) {
      baseWins[hIdx]++;
      baseLosses[teamIdx]++;
      teamGames.push({
        oppIdx: hIdx,
        label: `Derrota de ${team.teamAbbr} ante ${teams[hIdx].teamAbbr}`,
      });
    } else {
      rivalGames.push({ hIdx, aIdx });
    }
  }

  if (
    teamGames.length > 0 &&
    computeElimNumberForArrays(teamIdx, cutoffRank, baseWins, baseLosses, teams) <= 0
  ) {
    return teamGames.map((tg) => tg.label);
  }

  if (rivalGames.length === 0) return null;

  if (rivalGames.length <= 6) {
    const m = rivalGames.length;
    const totalStates = Math.pow(3, m);
    let bestChoices: number[] | null = null;
    let bestCount = Infinity;

    for (let mask = 1; mask < totalStates; mask++) {
      let tmp = mask;
      let count = 0;
      const choices = new Array<number>(m);
      for (let i = 0; i < m; i++) {
        const c = tmp % 3;
        tmp = Math.floor(tmp / 3);
        choices[i] = c;
        if (c !== 0) count++;
      }
      if (count >= bestCount) continue;

      const testWins = new Int32Array(baseWins);
      const testLosses = new Int32Array(baseLosses);
      for (let i = 0; i < m; i++) {
        if (choices[i] === 1) {
          testWins[rivalGames[i].hIdx]++;
          testLosses[rivalGames[i].aIdx]++;
        } else if (choices[i] === 2) {
          testWins[rivalGames[i].aIdx]++;
          testLosses[rivalGames[i].hIdx]++;
        }
      }

      if (computeElimNumberForArrays(teamIdx, cutoffRank, testWins, testLosses, teams) <= 0) {
        bestCount = count;
        bestChoices = choices;
        if (bestCount === 1) break;
      }
    }

    if (bestChoices) {
      const conditions = teamGames.map((tg) => tg.label);
      for (let i = 0; i < m; i++) {
        const rg = rivalGames[i];
        if (bestChoices[i] === 1) {
          conditions.push(`Victoria de ${teams[rg.hIdx].teamAbbr} ante ${teams[rg.aIdx].teamAbbr}`);
        } else if (bestChoices[i] === 2) {
          conditions.push(`Victoria de ${teams[rg.aIdx].teamAbbr} ante ${teams[rg.hIdx].teamAbbr}`);
        }
      }
      return conditions;
    }
    return null;
  }

  return null;
}

function buildFinishScenarios(
  team: TeamState,
  remGames: number,
  buckets: FinishBucketCounts[],
  milestones: Record<MilestoneKey, MilestoneMagicInfo>
): FinishRecordScenario[] {
  if (remGames <= 0 || buckets.length === 0) return [];

  let totalSims = 0;
  let wMinSim = remGames;
  let wMaxSim = 0;
  for (let w = 0; w <= remGames; w++) {
    const c = buckets[w]?.total ?? 0;
    if (c > 0) {
      totalSims += c;
      if (w < wMinSim) wMinSim = w;
      if (w > wMaxSim) wMaxSim = w;
    }
  }
  if (totalSims === 0) return [];

  let cum = 0;
  let wMed = Math.round(remGames / 2);
  for (let w = 0; w <= remGames; w++) {
    cum += buckets[w]?.total ?? 0;
    if (cum >= totalSims * 0.5) {
      wMed = w;
      break;
    }
  }

  let ranges: { minWins: number; maxWins: number }[] = [];
  if (remGames <= 4) {
    for (let w = remGames; w >= 0; w--) {
      ranges.push({ minWins: w, maxWins: w });
    }
  } else {
    const center = Math.max(2, Math.min(remGames - 2, wMed));
    let topMin = Math.min(remGames - 1, Math.max(2, center + 2));
    let botMax = Math.max(0, Math.min(topMin - 2, center - 3));
    if (topMin > wMaxSim && wMaxSim >= 1) {
      topMin = Math.max(2, wMaxSim);
    }
    if (botMax < wMinSim && wMinSim <= topMin - 2) {
      botMax = wMinSim;
    }

    ranges.push({ minWins: topMin, maxWins: remGames });
    const midCount = topMin - 1 - botMax;
    if (midCount <= 4) {
      for (let w = topMin - 1; w >= botMax + 1; w--) {
        ranges.push({ minWins: w, maxWins: w });
      }
    } else {
      const step = Math.ceil(midCount / 4);
      let hi = topMin - 1;
      while (hi > botMax) {
        const lo = Math.max(botMax + 1, hi - step + 1);
        ranges.push({ minWins: lo, maxWins: hi });
        hi = lo - 1;
      }
    }
    ranges.push({ minWins: 0, maxWins: botMax });
  }

  // Fusionar rangos exteriores sin muestras para evitar filas 0/0
  const nonEmpty: { minWins: number; maxWins: number }[] = [];
  for (const r of ranges) {
    let t = 0;
    for (let w = r.minWins; w <= r.maxWins; w++) {
      t += buckets[w]?.total ?? 0;
    }
    if (t > 0) {
      nonEmpty.push(r);
    } else if (nonEmpty.length > 0) {
      const prev = nonEmpty[nonEmpty.length - 1];
      prev.minWins = Math.min(prev.minWins, r.minWins);
      prev.maxWins = Math.max(prev.maxWins, r.maxWins);
    }
  }
  if (nonEmpty.length > 0 && nonEmpty[0].maxWins < remGames) {
    nonEmpty[0].maxWins = remGames;
  }
  if (nonEmpty.length > 0 && nonEmpty[nonEmpty.length - 1].minWins > 0) {
    nonEmpty[nonEmpty.length - 1].minWins = 0;
  }
  ranges = nonEmpty;

  const isGuaranteed = (mKey: MilestoneKey, minWins: number): boolean => {
    const m = milestones[mKey];
    if (m.status === "clinched") return true;
    if (m.status === "eliminated") return false;
    return m.scheduleWinsToClinch !== null && minWins >= m.scheduleWinsToClinch;
  };

  return ranges.map(({ minWins, maxWins }) => {
    let total = 0;
    let first = 0;
    let top4 = 0;
    let top5 = 0;
    let top6 = 0;
    for (let w = minWins; w <= maxWins; w++) {
      const b = buckets[w];
      if (!b) continue;
      total += b.total;
      first += b.first;
      top4 += b.top4;
      top5 += b.top5;
      top6 += b.top6;
    }

    let label: string;
    let projectedFinalRecord: string;
    if (minWins === maxWins) {
      label = `${minWins}-${remGames - minWins}`;
      projectedFinalRecord = `${team.wins + minWins}-${team.losses + (remGames - minWins)}`;
    } else if (maxWins === remGames && minWins > 0) {
      label = `${minWins}-${remGames - minWins} o mejor`;
      projectedFinalRecord = `${team.wins + minWins}-${team.losses + (remGames - minWins)}+`;
    } else if (minWins === 0 && maxWins < remGames) {
      label = `${maxWins}-${remGames - maxWins} o peor`;
      projectedFinalRecord = `${team.wins + maxWins}-${team.losses + (remGames - maxWins)}-`;
    } else {
      label = `${minWins}-${remGames - minWins} a ${maxWins}-${remGames - maxWins}`;
      projectedFinalRecord = `${team.wins + minWins}-${team.losses + (remGames - minWins)}+`;
    }

    const guaranteedFirst = isGuaranteed("firstPlace", minWins);
    const guaranteedTop4 = isGuaranteed("top4", minWins);
    const guaranteedTop5 = isGuaranteed("top5", minWins);
    const guaranteedTop6 = isGuaranteed("top6", minWins);

    const calcProb = (hits: number, guaranteed: boolean, mKey: MilestoneKey): number => {
      if (milestones[mKey].status === "eliminated") return 0;
      if (guaranteed) return 1;
      if (total <= 0) return 0;
      return Math.min(1, Math.max(0, hits / total));
    };

    return {
      label,
      minWins,
      maxWins,
      projectedFinalRecord,
      firstPlaceProb: calcProb(first, guaranteedFirst, "firstPlace"),
      top4Prob: calcProb(top4, guaranteedTop4, "top4"),
      top5Prob: calcProb(top5, guaranteedTop5, "top5"),
      top6Prob: calcProb(top6, guaranteedTop6, "top6"),
      guaranteedFirst,
      guaranteedTop4,
      guaranteedTop6,
    };
  });
}

function buildDirectMatchupsAndRivalClashes(
  teamIdx: number,
  teams: TeamState[],
  teamIndexById: Map<number, number>,
  daySchedules: DaySchedule[],
  playedGames: PlayedRegularGame[],
  baseWins: Int32Array,
  baseLosses: Int32Array,
  baseMilestoneStatus: MilestoneStatus[][],
  milestonesByTeam: Record<MilestoneKey, MilestoneMagicInfo>[]
): { directMatchups: DirectMatchupGame[]; rivalClashes: RivalClashesSummary } {
  const team = teams[teamIdx];
  const myMilestones = milestonesByTeam[teamIdx];
  const keyRivalIds = new Set<number>();
  const primaryKeys: MilestoneKey[] =
    team.currentRank <= 5 ? ["firstPlace", "top4", "top5"] : ["top4", "top5", "top6"];
  for (const mk of primaryKeys) {
    const kr = myMilestones[mk].keyRival?.teamId;
    if (myMilestones[mk].status === "alive" && kr) {
      keyRivalIds.add(kr);
    }
  }

  // Acotar contendientes a los rivales reales de la carrera activa del equipo
  const contenderIndices: number[] = [];
  for (let j = 0; j < teams.length; j++) {
    if (j === teamIdx) continue;
    const rival = teams[j];
    const rivalTop6 = baseMilestoneStatus[j][3];
    const rivalMaxWins = getMaxWins(baseWins[j], baseLosses[j]);
    if (rivalTop6 === "eliminated" || rivalMaxWins < team.wins) continue;

    const isKeyRival = keyRivalIds.has(rival.teamId);
    const inRace =
      team.currentRank <= 5
        ? rival.currentRank <= 6 || (milestonesByTeam[j].top4.clinchProbability ?? 0) >= 0.05 || isKeyRival
        : rival.currentRank >= 4 || isKeyRival;
    if (inRace) {
      contenderIndices.push(j);
    }
  }
  contenderIndices.sort((a, b) => teams[a].currentRank - teams[b].currentRank);
  const contenderSet = new Set<number>(contenderIndices);

  const directMatchups: DirectMatchupGame[] = [];
  const allClashes: RivalClashGame[] = [];

  for (const day of daySchedules) {
    const dateLabel = formatShortSpanishDate(day.date);

    for (const g of day.games) {
      const hIdx = teamIndexById.get(g.homeTeamId);
      const aIdx = teamIndexById.get(g.awayTeamId);
      if (hIdx === undefined || aIdx === undefined || hIdx === aIdx) continue;

      if (hIdx === teamIdx || aIdx === teamIdx) {
        const oppIdx = hIdx === teamIdx ? aIdx : hIdx;
        if (!contenderSet.has(oppIdx)) continue;
        const opp = teams[oppIdx];
        const oppMaxWins = getMaxWins(opp.wins, opp.losses);

        const impactMilestones: MilestoneKey[] = [];
        for (let m = 0; m < MILESTONE_META.length; m++) {
          const meta = MILESTONE_META[m];
          if (baseMilestoneStatus[teamIdx][m] !== "alive") continue;
          if (oppMaxWins < team.wins) continue;
          if (meta.key === "firstPlace" && baseMilestoneStatus[oppIdx][0] === "eliminated") continue;
          impactMilestones.push(meta.key);
        }

        if (impactMilestones.length === 0) continue;

        const tally = computeH2HTally(team.teamId, opp.teamId, playedGames);
        const primaryKey = impactMilestones[0];
        const primaryMeta = MILESTONE_META.find((m) => m.key === primaryKey)!;
        const isKeyRival =
          myMilestones.top4.keyRival?.teamId === opp.teamId ||
          myMilestones.firstPlace.keyRival?.teamId === opp.teamId ||
          myMilestones.top5.keyRival?.teamId === opp.teamId ||
          myMilestones.top6.keyRival?.teamId === opp.teamId;

        const swingNote = isKeyRival
          ? `Triunfo recorta -2 al M# vs ${opp.teamAbbr}`
          : `Triunfo recorta -2 en ${primaryMeta.shortLabel} vs ${opp.teamAbbr}`;

        directMatchups.push({
          date: day.date,
          dateLabel,
          opponentId: opp.teamId,
          opponentName: opp.teamName,
          opponentAbbr: opp.teamAbbr,
          opponentLogoUrl: opp.logoUrl,
          opponentRecord: `${opp.wins}-${opp.losses}`,
          isHome: hIdx === teamIdx,
          h2hSummary: `${tally.wins}-${tally.losses}`,
          impactMilestones,
          swingNote,
        });
      } else if (contenderSet.has(hIdx) && contenderSet.has(aIdx)) {
        const homeT = teams[hIdx];
        const awayT = teams[aIdx];
        const cmp = compareMagicRivalIdx(hIdx, aIdx, baseWins, baseLosses, teams);
        const loserIdx = cmp <= 0 ? hIdx : aIdx;
        const winnerIdx = loserIdx === hIdx ? aIdx : hIdx;
        const preferredLoser = teams[loserIdx];
        const preferredWinner = teams[winnerIdx];
        const loserMaxWins = getMaxWins(preferredLoser.wins, preferredLoser.losses);

        let chosenMeta = MILESTONE_META[1]; // Top 4 por defecto
        let foundAlive = false;
        for (let m = 0; m < MILESTONE_META.length; m++) {
          const meta = MILESTONE_META[m];
          if (baseMilestoneStatus[teamIdx][m] !== "alive") continue;
          const krMax = myMilestones[meta.key].keyRival?.maxWins ?? 0;
          if (loserMaxWins >= krMax - 2) {
            chosenMeta = meta;
            foundAlive = true;
            break;
          }
          if (!foundAlive) {
            chosenMeta = meta;
            foundAlive = true;
          }
        }

        allClashes.push({
          date: day.date,
          dateLabel,
          homeTeamId: homeT.teamId,
          homeAbbr: homeT.teamAbbr,
          homeRecord: `${homeT.wins}-${homeT.losses}`,
          awayTeamId: awayT.teamId,
          awayAbbr: awayT.teamAbbr,
          awayRecord: `${awayT.wins}-${awayT.losses}`,
          preferredLoserAbbr: preferredLoser.teamAbbr,
          preferredWinnerAbbr: preferredWinner.teamAbbr,
          benefitNote: `Conviene derrota de ${preferredLoser.teamAbbr} (ayuda en ${chosenMeta.shortLabel})`,
        });
      }
    }
  }

  return {
    directMatchups,
    rivalClashes: {
      contenderAbbrs: contenderIndices.map((idx) => teams[idx].teamAbbr),
      totalMutualGames: allClashes.length,
      upcomingClashes: allClashes.slice(0, 8),
    },
  };
}

interface SimulationContext {
  n: number;
  effectiveSims: number;
  season: number;
  todayDate: string;
  teams: TeamState[];
  baseWins: Int32Array;
  baseLosses: Int32Array;
  baseRem: Int32Array;
  basePairFlat: Int32Array;
  teamRD: Int32Array;
  teamElo: Float64Array;
  hasCompleteSchedule: boolean;
  baseMilestoneStatus: MilestoneStatus[][];
  baseScheduleWins: (number | null)[][];
  preDays: { date: string; games: { hIdx: number; aIdx: number; pHome: number }[] }[];
  clinchedDayHist: Int32Array;
  clinchedTotalCounts: Int32Array;
  simFinishBuckets: FinishBucketCounts[][];
}

function runScheduleSimulations(ctx: SimulationContext): void {
  const {
    n,
    effectiveSims,
    season,
    todayDate,
    teams,
    baseWins,
    baseLosses,
    baseRem,
    basePairFlat,
    teamRD,
    teamElo,
    hasCompleteSchedule,
    baseMilestoneStatus,
    baseScheduleWins,
    preDays,
    clinchedDayHist,
    clinchedTotalCounts,
    simFinishBuckets,
  } = ctx;

  const numPreDays = preDays.length;
  const mCount = MILESTONE_META.length;
  let rngState = buildSeed(season, todayDate, teams) >>> 0;
  const simWins = new Int32Array(n);
  const simLosses = new Int32Array(n);
  const simRem = new Int32Array(n);
  const simMaxW = new Int32Array(n);
  const baseMaxW = new Int32Array(n);
  const aliveFlags = new Uint8Array(n * mCount);
  const autoClinchWins = new Int32Array(n * mCount);
  const cutoffByM = new Int32Array(mCount);
  for (let m = 0; m < mCount; m++) {
    cutoffByM[m] = MILESTONE_META[m].cutoffRank;
  }

  let totalPreGames = 0;
  for (let dIdx = 0; dIdx < numPreDays; dIdx++) {
    totalPreGames += preDays[dIdx].games.length;
  }
  const dayGameStart = new Int32Array(numPreDays + 1);
  const gHomeFlat = new Int32Array(totalPreGames);
  const gAwayFlat = new Int32Array(totalPreGames);
  const gPHomeFlat = new Float64Array(totalPreGames);
  let gCursor = 0;
  for (let dIdx = 0; dIdx < numPreDays; dIdx++) {
    dayGameStart[dIdx] = gCursor;
    const dGames = preDays[dIdx].games;
    for (let gIdx = 0; gIdx < dGames.length; gIdx++) {
      gHomeFlat[gCursor] = dGames[gIdx].hIdx;
      gAwayFlat[gCursor] = dGames[gIdx].aIdx;
      gPHomeFlat[gCursor] = dGames[gIdx].pHome;
      gCursor++;
    }
  }
  dayGameStart[numPreDays] = gCursor;

  let allNearFullSeason = true;
  for (let i = 0; i < n; i++) {
    baseMaxW[i] = getEffectiveGames(baseWins[i], baseLosses[i]) - baseLosses[i];
    if (baseWins[i] + baseLosses[i] + baseRem[i] < 50) {
      allNearFullSeason = false;
    }
    const off = i * mCount;
    for (let m = 0; m < mCount; m++) {
      const isAlive = baseMilestoneStatus[i][m] === "alive" ? 1 : 0;
      aliveFlags[off + m] = isAlive;
      const sw = baseScheduleWins[i][m];
      autoClinchWins[off + m] =
        isAlive && hasCompleteSchedule && sw !== null ? baseWins[i] + sw : 0x7fffffff;
    }
  }

  const simPairFlat = new Int32Array(n * n);
  const dayOrder = new Int32Array(n);
  const orderPos = new Int32Array(n);
  const finalOrder = new Int32Array(n);
  const clinchedDayBuf = new Int32Array(n * mCount);
  const lastDayIdx = numPreDays - 1;

  for (let s = 0; s < effectiveSims; s++) {
    simWins.set(baseWins);
    simLosses.set(baseLosses);
    simRem.set(baseRem);
    simMaxW.set(baseMaxW);
    simPairFlat.set(basePairFlat);
    clinchedDayBuf.fill(-1);

    for (let dIdx = 0; dIdx < numPreDays; dIdx++) {
      const gStart = dayGameStart[dIdx];
      const gEnd = dayGameStart[dIdx + 1];
      for (let gIdx = gStart; gIdx < gEnd; gIdx++) {
        const hIdx = gHomeFlat[gIdx];
        const aIdx = gAwayFlat[gIdx];

        if (simRem[hIdx] > 0) simRem[hIdx]--;
        if (simRem[aIdx] > 0) simRem[aIdx]--;
        const haIdx = hIdx * n + aIdx;
        const ahIdx = aIdx * n + hIdx;
        if (simPairFlat[haIdx] > 0) simPairFlat[haIdx]--;
        if (simPairFlat[ahIdx] > 0) simPairFlat[ahIdx]--;

        rngState = (rngState + 0x6d2b79f5) | 0;
        let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        const randVal = ((t ^ (t >>> 14)) >>> 0) / 4294967296;

        if (randVal < gPHomeFlat[gIdx]) {
          simWins[hIdx]++;
          simLosses[aIdx]++;
          const gEffA = simWins[aIdx] + simLosses[aIdx];
          simMaxW[aIdx] =
            (gEffA > TOTAL_LVBP_REGULAR_GAMES ? gEffA : TOTAL_LVBP_REGULAR_GAMES) - simLosses[aIdx];
        } else {
          simWins[aIdx]++;
          simLosses[hIdx]++;
          const gEffH = simWins[hIdx] + simLosses[hIdx];
          simMaxW[hIdx] =
            (gEffH > TOTAL_LVBP_REGULAR_GAMES ? gEffH : TOTAL_LVBP_REGULAR_GAMES) - simLosses[hIdx];
        }
      }

      for (let i = 0; i < n; i++) dayOrder[i] = i;
      for (let i = 1; i < n; i++) {
        const key = dayOrder[i];
        const maxK = simMaxW[key];
        const winK = simWins[key];
        const rdK = teamRD[key];
        let j = i - 1;
        while (j >= 0) {
          const cur = dayOrder[j];
          const maxC = simMaxW[cur];
          const curBetter =
            maxC !== maxK
              ? maxC > maxK
              : simWins[cur] !== winK
                ? simWins[cur] > winK
                : teamRD[cur] >= rdK;
          if (curBetter) break;
          dayOrder[j + 1] = cur;
          j--;
        }
        dayOrder[j + 1] = key;
      }
      for (let p = 0; p < n; p++) orderPos[dayOrder[p]] = p;

      for (let i = 0; i < n; i++) {
        const iPos = orderPos[i];
        const wI = simWins[i];
        const bufOffset = i * mCount;
        for (let m = 0; m < mCount; m++) {
          const slot = bufOffset + m;
          if (aliveFlags[slot] === 0 || clinchedDayBuf[slot] !== -1) continue;
          if (m > 0 && clinchedDayBuf[slot - 1] !== -1) {
            clinchedDayBuf[slot] = dIdx;
            continue;
          }
          if (wI >= autoClinchWins[slot]) {
            clinchedDayBuf[slot] = dIdx;
            continue;
          }
          const k = cutoffByM[m];
          if (n - 1 < k) {
            clinchedDayBuf[slot] = dIdx;
            continue;
          }
          const keyIdx = dayOrder[iPos < k ? k : k - 1];
          const rawMagic = simMaxW[keyIdx] + 1 - wI;
          if (rawMagic <= 0) {
            clinchedDayBuf[slot] = dIdx;
          } else if (hasCompleteSchedule && k > 1 && rawMagic <= SCHEDULE_CHECK_MAGIC_GUARD) {
            // O(k^2) quick check: if top-k rivals in dayOrder can all reach wI even losing all mutual games inside top-k, they block i
            let collected = 0;
            for (let p = 0; p < n && collected < k; p++) {
              const idxP = dayOrder[p];
              if (idxP !== i) {
                tmpTopSubset[collected++] = idxP;
              }
            }
            let allSafe = true;
            for (let a = 0; a < k; a++) {
              const u = tmpTopSubset[a];
              let degU = 0;
              const uOff = u * n;
              for (let b = 0; b < k; b++) {
                if (a !== b) degU += simPairFlat[uOff + tmpTopSubset[b]];
              }
              if (simMaxW[u] - degU < wI) {
                allSafe = false;
                break;
              }
            }
            if (
              !allSafe &&
              !canSubsetBlockTeamFlat(tmpTopSubset, k, i, wI, simRem[i], n, simWins, simRem, simPairFlat) &&
              !canRivalsBlockTeamFlat(i, k, 0, simWins, simRem, simPairFlat, n)
            ) {
              clinchedDayBuf[slot] = dIdx;
            }
          }
        }
      }
    }

    for (let i = 0; i < n; i++) finalOrder[i] = i;
    for (let i = 1; i < n; i++) {
      const key = finalOrder[i];
      const gpK = simWins[key] + simLosses[key];
      const pctK = gpK > 0 ? simWins[key] / gpK : 0;
      let j = i - 1;
      while (j >= 0) {
        const cur = finalOrder[j];
        const gpC = simWins[cur] + simLosses[cur];
        const pctC = gpC > 0 ? simWins[cur] / gpC : 0;
        const curBetter =
          pctC !== pctK
            ? pctC > pctK
            : simWins[cur] !== simWins[key]
              ? simWins[cur] > simWins[key]
              : teamRD[cur] !== teamRD[key]
                ? teamRD[cur] > teamRD[key]
                : teamElo[cur] >= teamElo[key];
        if (curBetter) break;
        finalOrder[j + 1] = finalOrder[j];
        j--;
      }
      finalOrder[j + 1] = key;
    }

    for (let rankIdx = 0; rankIdx < n; rankIdx++) {
      const tIdx = finalOrder[rankIdx];
      const finalRank = rankIdx + 1;
      const bufOffset = tIdx * mCount;

      if (allNearFullSeason) {
        for (let m = 0; m < mCount; m++) {
          const slot = bufOffset + m;
          if (aliveFlags[slot] !== 0 && clinchedDayBuf[slot] === -1 && finalRank <= cutoffByM[m]) {
            clinchedDayBuf[slot] = lastDayIdx;
          }
        }
      }

      const winsAdded = simWins[tIdx] - baseWins[tIdx];
      if (winsAdded >= 0 && winsAdded < simFinishBuckets[tIdx].length) {
        const bucket = simFinishBuckets[tIdx][winsAdded];
        bucket.total++;
        if (finalRank === 1) bucket.first++;
        if (finalRank <= 4) bucket.top4++;
        if (finalRank <= 5) bucket.top5++;
        if (finalRank <= 6) bucket.top6++;
      }
    }

    for (let slot = 0; slot < n * mCount; slot++) {
      const dIdx = clinchedDayBuf[slot];
      if (dIdx !== -1) {
        clinchedTotalCounts[slot]++;
        clinchedDayHist[slot * numPreDays + dIdx]++;
      }
    }
  }
}

/**
 * Calcula el reporte completo de números mágicos, desempates directos, fechas mínimas,
 * escenarios de hoy, flujo máximo por calendario y fechas probables determinísticas para LVBP.
 */
export function computeMagicNumbersReport(input: ComputeMagicNumbersInput): MagicNumbersReport {
  const {
    season,
    standings,
    playedGames,
    scheduledGames,
    todayDate = getVenezuelanToday().dateString,
    nSimulations = DEFAULT_SIMULATIONS,
  } = input;

  // Una respuesta vacía del calendario no demuestra el fin de temporada.
  // Los juegos dispensados oficialmente requieren una señal explícita de cierre.
  const fullRegularSeason = standings.length === 8 &&
    new Set(standings.map(t => t.teamId)).size === 8 &&
    standings.every(t => t.wins + t.losses === TOTAL_LVBP_REGULAR_GAMES &&
      (t.gamesPlayed ?? t.wins + t.losses) === TOTAL_LVBP_REGULAR_GAMES) &&
    standings.reduce((sum, t) => sum + t.wins - t.losses, 0) === 0;
  // Temporadas históricas pueden haber tenido otro formato; conservar el
  // cierre histórico preexistente sin extrapolar el reglamento 2026-27.
  const legacyCompleted = season < 2026 && (standings.some(t => t.gamesPlayed >= 50) ||
    standings.reduce((sum, t) => sum + t.wins + t.losses, 0) >= 440);
  const isSeasonCompleted = scheduledGames.length === 0 && (fullRegularSeason || legacyCompleted);
  const finalOrder = isSeasonCompleted && season >= 2026
    ? resolveFinalLvbpStandings(standings, playedGames, season) : null;
  const sortedStandings = finalOrder?.standings ?? [...standings].sort(
    (a, b) => b.pct - a.pct || b.runDifferential - a.runDifferential || b.wins - a.wins
  );

  const teams: TeamState[] = sortedStandings.map((s, idx) => ({
    idx,
    teamId: s.teamId,
    teamName: s.teamName,
    teamAbbr: s.abbreviation,
    logoUrl: s.logoUrl,
    wins: s.wins,
    losses: s.losses,
    gamesPlayed: s.gamesPlayed ?? s.wins + s.losses,
    pct: s.pct,
    runDifferential: s.runDifferential,
    elo: Number.isFinite(s.eloRating) && s.eloRating > 0 ? s.eloRating : BASE_ELO,
    currentRank: idx + 1,
  }));

  if (teams.length === 0) {
    return {
      season,
      asOfDate: todayDate,
      totalSeasonGames: TOTAL_LVBP_REGULAR_GAMES,
      isSeasonCompleted: false,
      remainingLeagueGames: scheduledGames.length,
      teams: [],
      byTeamId: {},
      todayScenarios: [],
    };
  }

  const n = teams.length;
  const teamIndexById = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    teamIndexById.set(teams[i].teamId, i);
  }

  const daySchedules = groupScheduledByDate(scheduledGames);
  const todayGames = scheduledGames.filter((g) => (g.date || "").slice(0, 10) === todayDate);

  const baseWins = new Int32Array(n);
  const baseLosses = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    baseWins[i] = teams[i].wins;
    baseLosses[i] = teams[i].losses;
  }

  // Matriz pairwise pairRem[n][n] y remByTeam[n] desde scheduledGames
  const basePair = createZeroMatrix(n);
  const basePairFlat = new Int32Array(n * n);
  const baseRem = new Int32Array(n);
  const homeRemByIdx = new Int32Array(n);
  const awayRemByIdx = new Int32Array(n);

  for (const g of scheduledGames) {
    const hIdx = teamIndexById.get(g.homeTeamId);
    const aIdx = teamIndexById.get(g.awayTeamId);
    if (hIdx !== undefined && aIdx !== undefined && hIdx !== aIdx) {
      basePair[hIdx][aIdx]++;
      basePair[aIdx][hIdx]++;
      basePairFlat[hIdx * n + aIdx]++;
      basePairFlat[aIdx * n + hIdx]++;
      baseRem[hIdx]++;
      baseRem[aIdx]++;
      homeRemByIdx[hIdx]++;
      awayRemByIdx[aIdx]++;
    }
  }

  const expectedTotalRem =
    teams.reduce(
      (acc, t) => acc + Math.max(0, getEffectiveGames(t.wins, t.losses) - (t.wins + t.losses)),
      0
    ) / 2;

  const hasCompleteSchedule =
    !isSeasonCompleted &&
    scheduledGames.length > 0 &&
    expectedTotalRem > 0 &&
    scheduledGames.length >= Math.max(1, expectedTotalRem - 4) &&
    teams.every(
      (t, idx) =>
        Math.abs(
          baseRem[idx] - Math.max(0, getEffectiveGames(t.wins, t.losses) - (t.wins + t.losses))
        ) <= 2
    );

  // Precalcular estatus base (clásico + flujo máximo cuando hay calendario completo)
  const baseMilestoneStatus: MilestoneStatus[][] = Array.from({ length: n }, () =>
    new Array<MilestoneStatus>(MILESTONE_META.length)
  );
  const baseMagicNumbers: (number | null)[][] = Array.from({ length: n }, () =>
    new Array<number | null>(MILESTONE_META.length)
  );
  const baseClassicMagicNumbers: (number | null)[][] = Array.from({ length: n }, () =>
    new Array<number | null>(MILESTONE_META.length).fill(null)
  );
  const baseElimNumbers: (number | null)[][] = Array.from({ length: n }, () =>
    new Array<number | null>(MILESTONE_META.length)
  );
  const baseClassicElimNumbers: (number | null)[][] = Array.from({ length: n }, () =>
    new Array<number | null>(MILESTONE_META.length).fill(null)
  );
  const baseKeyRivalIdx: (number | null)[][] = Array.from({ length: n }, () =>
    new Array<number | null>(MILESTONE_META.length)
  );
  const baseScheduleWins: (number | null)[][] = Array.from({ length: n }, () =>
    new Array<number | null>(MILESTONE_META.length).fill(null)
  );
  const baseScheduleSavings: number[][] = Array.from({ length: n }, () =>
    new Array<number>(MILESTONE_META.length).fill(0)
  );
  const baseScheduleClinched: boolean[][] = Array.from({ length: n }, () =>
    new Array<boolean>(MILESTONE_META.length).fill(false)
  );
  const baseScheduleEliminated: boolean[][] = Array.from({ length: n }, () =>
    new Array<boolean>(MILESTONE_META.length).fill(false)
  );

  for (let i = 0; i < n; i++) {
    const team = teams[i];
    const rivalIndices: number[] = [];
    for (let j = 0; j < n; j++) {
      if (j !== i) rivalIndices.push(j);
    }
    const rivalsMagic = [...rivalIndices].sort((a, b) =>
      compareMagicRivalIdx(a, b, baseWins, baseLosses, teams)
    );
    const rivalsElim = [...rivalIndices].sort((a, b) =>
      compareElimRivalIdx(a, b, baseWins, baseLosses, teams)
    );

    for (let m = 0; m < MILESTONE_META.length; m++) {
      const k = MILESTONE_META[m].cutoffRank;
      const keyIdx = rivalsMagic.length >= k ? rivalsMagic[k - 1] : null;
      const gateIdx = rivalsElim.length >= k ? rivalsElim[k - 1] : null;
      baseKeyRivalIdx[i][m] = keyIdx;

      if (isSeasonCompleted) {
        const range = finalOrder?.rankRanges.get(team.teamId) ?? { best: team.currentRank, worst: team.currentRank };
        if (range.best <= k && range.worst > k) {
          baseMilestoneStatus[i][m] = "pending_tiebreak";
          baseMagicNumbers[i][m] = null;
          baseClassicMagicNumbers[i][m] = null;
          baseElimNumbers[i][m] = null;
          baseClassicElimNumbers[i][m] = null;
        } else if (range.worst <= k) {
          baseMilestoneStatus[i][m] = "clinched";
          baseMagicNumbers[i][m] = 0;
          baseClassicMagicNumbers[i][m] = 0;
          baseElimNumbers[i][m] = null;
          baseClassicElimNumbers[i][m] = null;
        } else {
          baseMilestoneStatus[i][m] = "eliminated";
          baseMagicNumbers[i][m] = null;
          baseClassicMagicNumbers[i][m] = null;
          baseElimNumbers[i][m] = 0;
          baseClassicElimNumbers[i][m] = 0;
        }
        continue;
      }

      if (keyIdx === null) {
        baseMilestoneStatus[i][m] = "clinched";
        baseMagicNumbers[i][m] = 0;
        baseClassicMagicNumbers[i][m] = 0;
        baseElimNumbers[i][m] = null;
        baseClassicElimNumbers[i][m] = null;
        continue;
      }

      const rawMagic = getMaxWins(baseWins[keyIdx], baseLosses[keyIdx]) + 1 - baseWins[i];
      const rawElim =
        gateIdx !== null ? getMaxWins(baseWins[i], baseLosses[i]) + 1 - baseWins[gateIdx] : 999;

      if (rawMagic <= 0) {
        baseMilestoneStatus[i][m] = "clinched";
        baseMagicNumbers[i][m] = 0;
        baseClassicMagicNumbers[i][m] = 0;
        baseElimNumbers[i][m] = null;
        baseClassicElimNumbers[i][m] = null;
        if (hasCompleteSchedule) {
          baseScheduleWins[i][m] = 0;
        }
        continue;
      }

      if (hasCompleteSchedule) {
        const sw = computeScheduleWinsToClinchFlat(i, k, baseWins, baseRem, basePairFlat, n);
        if (sw === 0) {
          baseMilestoneStatus[i][m] = "clinched";
          baseMagicNumbers[i][m] = 0;
          baseClassicMagicNumbers[i][m] = rawMagic;
          baseElimNumbers[i][m] = null;
          baseClassicElimNumbers[i][m] = null;
          baseScheduleWins[i][m] = 0;
          baseScheduleClinched[i][m] = true;
          continue;
        }
        if (rawElim <= 0) {
          baseMilestoneStatus[i][m] = "eliminated";
          baseMagicNumbers[i][m] = null;
          baseClassicMagicNumbers[i][m] = null;
          baseElimNumbers[i][m] = 0;
          baseClassicElimNumbers[i][m] = 0;
          continue;
        }
        const schedElim = computeScheduleElimNumberFlat(
          i,
          k,
          baseWins,
          baseRem,
          basePairFlat,
          n,
          rawElim
        );
        if (schedElim === 0) {
          baseMilestoneStatus[i][m] = "eliminated";
          baseMagicNumbers[i][m] = null;
          baseClassicMagicNumbers[i][m] = null;
          baseElimNumbers[i][m] = 0;
          baseClassicElimNumbers[i][m] = rawElim;
          baseScheduleEliminated[i][m] = true;
          continue;
        }

        const effectiveMagic =
          sw !== null
            ? sw
            : computeScheduleMagicNumberFlat(i, k, baseWins, baseRem, basePairFlat, n, rawMagic);
        const effectiveElim = Math.min(rawElim, schedElim);

        baseMilestoneStatus[i][m] = "alive";
        baseMagicNumbers[i][m] = effectiveMagic;
        baseClassicMagicNumbers[i][m] = rawMagic;
        baseElimNumbers[i][m] = effectiveElim;
        baseClassicElimNumbers[i][m] = rawElim;
        baseScheduleWins[i][m] = sw;
        baseScheduleSavings[i][m] = Math.max(0, rawMagic - effectiveMagic);
      } else {
        if (rawElim <= 0) {
          baseMilestoneStatus[i][m] = "eliminated";
          baseMagicNumbers[i][m] = null;
          baseClassicMagicNumbers[i][m] = null;
          baseElimNumbers[i][m] = 0;
          baseClassicElimNumbers[i][m] = 0;
        } else {
          baseMilestoneStatus[i][m] = "alive";
          baseMagicNumbers[i][m] = rawMagic;
          baseClassicMagicNumbers[i][m] = rawMagic;
          baseElimNumbers[i][m] = rawElim;
          baseClassicElimNumbers[i][m] = rawElim;
        }
      }
    }
  }

  // Simulación determinística día por día con mulberry32 y seguimiento de calendario restante
  const preDays: {
    date: string;
    games: { hIdx: number; aIdx: number; pHome: number }[];
  }[] = [];
  const teamRD = new Int32Array(n);
  const teamElo = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    teamRD[i] = teams[i].runDifferential;
    teamElo[i] = teams[i].elo;
  }
  for (const day of daySchedules) {
    const pGames: { hIdx: number; aIdx: number; pHome: number }[] = [];
    for (const g of day.games) {
      const hIdx = teamIndexById.get(g.homeTeamId);
      const aIdx = teamIndexById.get(g.awayTeamId);
      if (hIdx === undefined || aIdx === undefined) continue;
      pGames.push({
        hIdx,
        aIdx,
        pHome: expectedScore(teamElo[hIdx], teamElo[aIdx]),
      });
    }
    if (pGames.length > 0) {
      preDays.push({ date: day.date, games: pGames });
    }
  }

  const numPreDays = preDays.length;
  const clinchedDayHist = new Int32Array(n * MILESTONE_META.length * Math.max(1, numPreDays));
  const clinchedTotalCounts = new Int32Array(n * MILESTONE_META.length);

  const simFinishBuckets: FinishBucketCounts[][] = Array.from({ length: n }, (_, i) => {
    const remLen =
      (hasCompleteSchedule
        ? baseRem[i]
        : Math.max(0, getEffectiveGames(teams[i].wins, teams[i].losses) - (teams[i].wins + teams[i].losses))) + 1;
    return Array.from({ length: remLen }, () => ({
      total: 0,
      first: 0,
      top4: 0,
      top5: 0,
      top6: 0,
    }));
  });

  const effectiveSims =
    !isSeasonCompleted && numPreDays > 0 && nSimulations > 0 ? nSimulations : 0;

  if (effectiveSims > 0) {
    runScheduleSimulations({
      n,
      effectiveSims,
      season,
      todayDate,
      teams,
      baseWins,
      baseLosses,
      baseRem,
      basePairFlat,
      teamRD,
      teamElo,
      hasCompleteSchedule,
      baseMilestoneStatus,
      baseScheduleWins,
      preDays,
      clinchedDayHist,
      clinchedTotalCounts,
      simFinishBuckets,
    });
  }

  // Primera pasada: construir hitos y rangos por equipo
  const milestonesByTeam: Record<MilestoneKey, MilestoneMagicInfo>[] = new Array(n);
  const rankBoundsByTeam: { best: number; worst: number; gamesRemaining: number }[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const team = teams[i];
    const teamMaxWins = getMaxWins(team.wins, team.losses);
    const gamesRemaining = isSeasonCompleted
      ? 0
      : hasCompleteSchedule
        ? baseRem[i]
        : Math.max(0, getEffectiveGames(team.wins, team.losses) - (team.wins + team.losses));

    let bestPossibleRank: number;
    let worstPossibleRank: number;
    if (isSeasonCompleted) {
      const range = finalOrder?.rankRanges.get(team.teamId) ?? { best: team.currentRank, worst: team.currentRank };
      bestPossibleRank = range.best;
      worstPossibleRank = range.worst;
    } else if (hasCompleteSchedule) {
      bestPossibleRank = n;
      const startBestK =
        baseMilestoneStatus[i][3] === "eliminated"
          ? 7
          : baseMilestoneStatus[i][2] === "eliminated"
            ? 6
            : baseMilestoneStatus[i][1] === "eliminated"
              ? 5
              : 1;
      for (let k = startBestK; k <= n; k++) {
        let eliminatedK = false;
        if (k === 1) eliminatedK = baseMilestoneStatus[i][0] === "eliminated";
        else if (k === 4) eliminatedK = baseMilestoneStatus[i][1] === "eliminated";
        else if (k === 5) eliminatedK = baseMilestoneStatus[i][2] === "eliminated";
        else if (k === 6) eliminatedK = baseMilestoneStatus[i][3] === "eliminated";
        else eliminatedK = isScheduleEliminatedFromTopKFlat(i, k, baseWins, baseRem, basePairFlat, n);
        if (!eliminatedK) {
          bestPossibleRank = k;
          break;
        }
      }

      worstPossibleRank = n;
      const startWorstK =
        baseMilestoneStatus[i][3] !== "clinched"
          ? 7
          : baseMilestoneStatus[i][2] !== "clinched"
            ? 6
            : baseMilestoneStatus[i][1] !== "clinched"
              ? 5
              : 1;
      for (let k = startWorstK; k < n; k++) {
        let clinchedK = false;
        if (k === 1) clinchedK = baseMilestoneStatus[i][0] === "clinched";
        else if (k === 4) clinchedK = baseMilestoneStatus[i][1] === "clinched";
        else if (k === 5) clinchedK = baseMilestoneStatus[i][2] === "clinched";
        else if (k === 6) clinchedK = baseMilestoneStatus[i][3] === "clinched";
        else clinchedK = !canRivalsBlockTeamFlat(i, k, 0, baseWins, baseRem, basePairFlat, n);
        if (clinchedK) {
          worstPossibleRank = k;
          break;
        }
      }
      if (worstPossibleRank < bestPossibleRank) worstPossibleRank = bestPossibleRank;
    } else {
      let rivalsStrictlyAhead = 0;
      let rivalsGuaranteedBehind = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        if (teams[j].wins > teamMaxWins) rivalsStrictlyAhead++;
        if (getMaxWins(teams[j].wins, teams[j].losses) < team.wins) rivalsGuaranteedBehind++;
      }
      bestPossibleRank = 1 + rivalsStrictlyAhead;
      worstPossibleRank = n - rivalsGuaranteedBehind;
    }

    rankBoundsByTeam[i] = { best: bestPossibleRank, worst: worstPossibleRank, gamesRemaining };

    const aliveCutoffsForEarliest: (1 | 4 | 5 | 6 | null)[] = MILESTONE_META.map((meta, m) =>
      baseMilestoneStatus[i][m] === "alive" && !isSeasonCompleted && daySchedules.length > 0
        ? meta.cutoffRank
        : null
    );
    const earliestDatesForTeam = computeEarliestPossibleDatesForTeam(
      i,
      aliveCutoffsForEarliest,
      teams,
      teamIndexById,
      daySchedules,
      baseRem,
      basePairFlat,
      hasCompleteSchedule
    );

    const milestones = {} as Record<MilestoneKey, MilestoneMagicInfo>;

    for (let m = 0; m < MILESTONE_META.length; m++) {
      const meta = MILESTONE_META[m];
      const status = baseMilestoneStatus[i][m];
      const magicNumber = baseMagicNumbers[i][m];
      const classicMagicNumber = baseClassicMagicNumbers[i][m];
      const eliminationNumber = baseElimNumbers[i][m];
      const classicEliminationNumber = baseClassicElimNumbers[i][m];
      const scheduleWinsToClinch = baseScheduleWins[i][m];
      const scheduleSavings = baseScheduleSavings[i][m];
      const scheduleClinched = baseScheduleClinched[i][m];
      const scheduleEliminated = baseScheduleEliminated[i][m];

      const keyIdx = baseKeyRivalIdx[i][m];
      const keyTeam = keyIdx !== null ? teams[keyIdx] : null;

      const keyRival = keyTeam
        ? {
            teamId: keyTeam.teamId,
            teamName: keyTeam.teamName,
            teamAbbr: keyTeam.teamAbbr,
            wins: keyTeam.wins,
            losses: keyTeam.losses,
            maxWins: getMaxWins(keyTeam.wins, keyTeam.losses),
          }
        : null;

      const h2h = keyTeam ? buildH2HRecord(team, keyTeam, playedGames, scheduledGames) : null;
      const directGamesVsKeyRival = h2h ? h2h.remaining : 0;
      const h2hAdjustedMagicNumber =
        status === "alive" && h2h?.ownsTiebreaker && magicNumber !== null
          ? Math.max(0, magicNumber - 1)
          : null;

      const selfControlled = hasCompleteSchedule
        ? status === "clinched" || (status === "alive" && scheduleWinsToClinch !== null)
        : status === "clinched" ||
          (status === "alive" && magicNumber !== null && magicNumber <= gamesRemaining);

      const requiredWinsAlone =
        status === "clinched"
          ? 0
          : hasCompleteSchedule
            ? scheduleWinsToClinch
            : selfControlled
              ? magicNumber
              : null;

      const earliestPossibleDate = earliestDatesForTeam[m];
      const earliestPossibleLabel = earliestPossibleDate
        ? formatShortSpanishDate(earliestPossibleDate)
        : null;

      let clinchProbability: number | null = 0;
      let probableDate: string | null = null;
      let probableDateLabel: string | null = null;
      let probableWindowStart: string | null = null;
      let probableWindowEnd: string | null = null;
      let probableWindowLabel: string | null = null;

      if (status === "clinched") {
        clinchProbability = 1.0;
      } else if (status === "pending_tiebreak") {
        clinchProbability = null;
      } else if (status === "eliminated" || isSeasonCompleted) {
        clinchProbability = 0.0;
      } else if (effectiveSims > 0) {
        const slot = i * MILESTONE_META.length + m;
        const len = clinchedTotalCounts[slot];
        clinchProbability = len / effectiveSims;
        if (clinchProbability >= MIN_PROBABLE_DATE_THRESHOLD && len > 0) {
          const p25Target = Math.min(len - 1, Math.floor((len - 1) * 0.25)) + 1;
          const p50Target = Math.min(len - 1, Math.floor((len - 1) * 0.5)) + 1;
          const p75Target = Math.min(len - 1, Math.floor((len - 1) * 0.75)) + 1;
          const histBase = slot * numPreDays;
          let cum = 0;
          for (let dIdx = 0; dIdx < numPreDays; dIdx++) {
            const c = clinchedDayHist[histBase + dIdx];
            if (c <= 0) continue;
            cum += c;
            if (probableWindowStart === null && cum >= p25Target) {
              probableWindowStart = preDays[dIdx].date;
            }
            if (probableDate === null && cum >= p50Target) {
              probableDate = preDays[dIdx].date;
            }
            if (probableWindowEnd === null && cum >= p75Target) {
              probableWindowEnd = preDays[dIdx].date;
              break;
            }
          }
          if (probableDate) probableDateLabel = formatShortSpanishDate(probableDate);
          if (probableWindowStart && probableWindowEnd) {
            probableWindowLabel = formatDateWindow(probableWindowStart, probableWindowEnd);
          }
        }
      }

      const minPathText = status === "pending_tiebreak"
        ? meta.key === "top6" && finalOrder?.rankRanges.get(team.teamId)?.extraGame
          ? "Desempate pendiente en el terreno (reglas de la LVBP); cupo aún no definido."
          : "Desempate pendiente de confirmación oficial de la LVBP."
        : buildMinPathText(
        meta,
        status,
        magicNumber,
        classicMagicNumber,
        h2hAdjustedMagicNumber,
        keyRival?.teamAbbr ?? null,
        gamesRemaining,
        selfControlled,
        scheduleWinsToClinch,
        scheduleSavings,
        scheduleClinched
      );

      milestones[meta.key] = {
        key: meta.key,
        label: meta.label,
        shortLabel: meta.shortLabel,
        cutoffRank: meta.cutoffRank,
        status,
        magicNumber,
        classicMagicNumber,
        eliminationNumber,
        classicEliminationNumber,
        h2hAdjustedMagicNumber,
        scheduleWinsToClinch,
        scheduleSavings,
        scheduleClinched,
        scheduleEliminated,
        keyRival,
        h2h,
        earliestPossibleDate,
        earliestPossibleLabel,
        probableDate,
        probableDateLabel,
        probableWindowStart,
        probableWindowEnd,
        probableWindowLabel,
        clinchProbability,
        selfControlled,
        requiredWinsAlone,
        directGamesVsKeyRival,
        minPathText,
      };
    }

    milestonesByTeam[i] = milestones;
  }

  // Segunda pasada: construir objetos TeamMagicNumbers, finishScenarios, directMatchups, rivalClashes y todayScenarios
  const teamResults: TeamMagicNumbers[] = [];
  const byTeamId: Record<number, TeamMagicNumbers> = {};
  const todayScenarios: TodayScenarioAlert[] = [];

  for (let i = 0; i < n; i++) {
    const team = teams[i];
    const milestones = milestonesByTeam[i];
    const { best, worst, gamesRemaining } = rankBoundsByTeam[i];
    const compactTop4 = buildCompactTop4Badge(milestones.top4, milestones.top6);

    const finishScenarios =
      isSeasonCompleted || gamesRemaining === 0
        ? []
        : buildFinishScenarios(team, gamesRemaining, simFinishBuckets[i], milestones);

    const { directMatchups, rivalClashes } =
      isSeasonCompleted || gamesRemaining === 0
        ? {
            directMatchups: [],
            rivalClashes: { contenderAbbrs: [], totalMutualGames: 0, upcomingClashes: [] },
          }
        : buildDirectMatchupsAndRivalClashes(
            i,
            teams,
            teamIndexById,
            daySchedules,
            playedGames,
            baseWins,
            baseLosses,
            baseMilestoneStatus,
            milestonesByTeam
          );

    const teamObj: TeamMagicNumbers = {
      teamId: team.teamId,
      teamName: team.teamName,
      teamAbbr: team.teamAbbr,
      logoUrl: team.logoUrl,
      currentRank: team.currentRank,
      wins: team.wins,
      losses: team.losses,
      gamesPlayed: team.gamesPlayed,
      gamesRemaining,
      homeRemaining: isSeasonCompleted ? 0 : homeRemByIdx[i],
      awayRemaining: isSeasonCompleted ? 0 : awayRemByIdx[i],
      bestPossibleRank: best,
      worstPossibleRank: worst,
      milestones,
      compactTop4,
      finishScenarios,
      directMatchups,
      rivalClashes,
    };

    teamResults.push(teamObj);
    byTeamId[team.teamId] = teamObj;

    if (!isSeasonCompleted && todayGames.length > 0) {
      for (const mKey of TODAY_CLINCH_MILESTONES) {
        const info = milestones[mKey];
        if (info.status === "alive" && info.earliestPossibleDate === todayDate) {
          const conditions = findTodayClinchConditions(
            i,
            info.cutoffRank,
            teams,
            teamIndexById,
            todayGames,
            baseRem,
            basePair,
            hasCompleteSchedule
          );
          if (conditions && conditions.length > 0) {
            todayScenarios.push({
              teamId: team.teamId,
              teamName: team.teamName,
              teamAbbr: team.teamAbbr,
              type: "clinch",
              milestoneKey: mKey,
              milestoneLabel: info.label,
              summary: `${team.teamName} puede asegurar ${info.label} hoy`,
              conditions,
            });
          }
        }
      }

      const top6Info = milestones.top6;
      if (top6Info.status === "alive") {
        const elimConditions = findTodayEliminationConditions(
          i,
          top6Info.cutoffRank,
          teams,
          teamIndexById,
          todayGames
        );
        if (elimConditions && elimConditions.length > 0) {
          todayScenarios.push({
            teamId: team.teamId,
            teamName: team.teamName,
            teamAbbr: team.teamAbbr,
            type: "eliminate",
            milestoneKey: "top6",
            milestoneLabel: top6Info.label,
            summary: `${team.teamName} podría quedar eliminado de ${top6Info.label} hoy`,
            conditions: elimConditions,
          });
        }
      }
    }
  }

  const milestoneOrder: Record<MilestoneKey, number> = {
    firstPlace: 0,
    top4: 1,
    top5: 2,
    top6: 3,
  };
  todayScenarios.sort((a, b) => {
    if (a.type !== b.type) return a.type === "clinch" ? -1 : 1;
    if (a.milestoneKey !== b.milestoneKey) {
      return milestoneOrder[a.milestoneKey] - milestoneOrder[b.milestoneKey];
    }
    return (byTeamId[a.teamId]?.currentRank ?? 99) - (byTeamId[b.teamId]?.currentRank ?? 99);
  });

  return {
    season,
    asOfDate: todayDate,
    totalSeasonGames: TOTAL_LVBP_REGULAR_GAMES,
    isSeasonCompleted,
    scheduleIncomplete: !isSeasonCompleted && scheduledGames.length === 0 && expectedTotalRem > 0,
    remainingLeagueGames: isSeasonCompleted ? 0 : scheduledGames.length || Math.ceil(expectedTotalRem),
    teams: teamResults,
    byTeamId,
    todayScenarios,
  };
}
