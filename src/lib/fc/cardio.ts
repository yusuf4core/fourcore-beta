import type { CardioKind } from "./exercises";

export type { CardioKind } from "./exercises";

export const CARDIO_KINDS: ReadonlyArray<{ id: CardioKind; label: string; distance: boolean; gps: boolean }> = [
  { id: "run", label: "Run", distance: true, gps: true },
  { id: "walk", label: "Walk", distance: true, gps: true },
  { id: "cycle", label: "Cycle", distance: true, gps: true },
  { id: "row", label: "Row", distance: true, gps: false },
  { id: "swim", label: "Swim", distance: true, gps: false },
  { id: "intervals", label: "Intervals", distance: true, gps: false },
  { id: "hiit", label: "HIIT", distance: false, gps: false },
  { id: "skipping", label: "Skipping", distance: false, gps: false },
  { id: "sports", label: "Sports", distance: false, gps: false },
  { id: "other", label: "Other", distance: true, gps: false },
];

export function cardioKindMeta(kind: CardioKind) {
  return CARDIO_KINDS.find((k) => k.id === kind) ?? CARDIO_KINDS[0]!;
}

export type Effort = "easy" | "steady" | "hard" | "all_out";
export const EFFORTS: ReadonlyArray<{ id: Effort; label: string; rpe: number }> = [
  { id: "easy", label: "Easy", rpe: 3 },
  { id: "steady", label: "Steady", rpe: 5 },
  { id: "hard", label: "Hard", rpe: 7 },
  { id: "all_out", label: "All out", rpe: 10 },
];
export function effortFromRpe(rpe: number): Effort {
  if (rpe >= 9) return "all_out";
  if (rpe >= 7) return "hard";
  if (rpe >= 5) return "steady";
  return "easy";
}

export type LatLng = [number, number];

export type CardioData = {
  kind: CardioKind;
  durationSec: number;
  distanceKm: number | null;
  avgHr: number | null;
  effort: Effort | null;
  rpe: number | null;
  gps: boolean;
  route?: LatLng[];
  intervals?: IntervalPlanInput;
  manual?: boolean;
  outdoor?: boolean;
};

/* ---------- Timer: timestamps, never tick counting, so a locked phone keeps true time ---------- */

export type CardioTimer = { running: boolean; startedAtMs: number | null; accumulatedMs: number };

export const newTimer = (): CardioTimer => ({ running: false, startedAtMs: null, accumulatedMs: 0 });

export function startTimer(t: CardioTimer, nowMs: number): CardioTimer {
  if (t.running) return t;
  return { running: true, startedAtMs: nowMs, accumulatedMs: t.accumulatedMs };
}
export function pauseTimer(t: CardioTimer, nowMs: number): CardioTimer {
  if (!t.running || t.startedAtMs === null) return t;
  return { running: false, startedAtMs: null, accumulatedMs: t.accumulatedMs + Math.max(0, nowMs - t.startedAtMs) };
}
export function elapsedMs(t: CardioTimer, nowMs: number): number {
  return t.accumulatedMs + (t.running && t.startedAtMs !== null ? Math.max(0, nowMs - t.startedAtMs) : 0);
}

/* ---------- Pace and speed ---------- */

export const KM_PER_MI = 1.609344;
export const kmToMi = (km: number) => km / KM_PER_MI;
export const miToKm = (mi: number) => mi * KM_PER_MI;

/** Seconds per km (or per mile when imperial). Null when there is no distance. */
export function paceSecPer(durationSec: number, distanceKm: number | null, units: "metric" | "imperial" = "metric"): number | null {
  if (!distanceKm || distanceKm <= 0 || durationSec <= 0) return null;
  const dist = units === "imperial" ? kmToMi(distanceKm) : distanceKm;
  return durationSec / dist;
}
export function speedPerHour(durationSec: number, distanceKm: number | null, units: "metric" | "imperial" = "metric"): number | null {
  if (!distanceKm || distanceKm <= 0 || durationSec <= 0) return null;
  const dist = units === "imperial" ? kmToMi(distanceKm) : distanceKm;
  return dist / (durationSec / 3600);
}
export function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return `${h > 0 ? `${h}:` : ""}${mm}:${String(s).padStart(2, "0")}`;
}
export function formatPace(secPer: number | null, units: "metric" | "imperial" = "metric"): string {
  if (secPer === null || !Number.isFinite(secPer)) return "--";
  const total = Math.round(secPer);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")} /${units === "imperial" ? "mi" : "km"}`;
}
/** Cycling reads better as speed; everything else as pace. */
export function usesSpeed(kind: CardioKind): boolean {
  return kind === "cycle";
}
export function paceOrSpeedLabel(kind: CardioKind, durationSec: number, distanceKm: number | null, units: "metric" | "imperial" = "metric"): string {
  if (usesSpeed(kind)) {
    const v = speedPerHour(durationSec, distanceKm, units);
    return v === null ? "--" : `${v.toFixed(1)} ${units === "imperial" ? "mph" : "km/h"}`;
  }
  return formatPace(paceSecPer(durationSec, distanceKm, units), units);
}
export function formatDistance(km: number | null, units: "metric" | "imperial" = "metric"): string {
  if (km === null || km <= 0) return "--";
  const v = units === "imperial" ? kmToMi(km) : km;
  return `${v.toFixed(2)} ${units === "imperial" ? "mi" : "km"}`;
}

/* ---------- GPS ---------- */

export function haversineM(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
/** Accept a new GPS fix only when it is accurate enough and moved a believable amount. */
export function acceptFix(prev: LatLng | null, next: LatLng, accuracyM: number, secondsSincePrev: number, maxSpeedMs = 15): boolean {
  if (accuracyM > 35) return false;
  if (!prev) return true;
  const d = haversineM(prev, next);
  if (d < 3) return false;
  return secondsSincePrev <= 0 ? false : d / secondsSincePrev <= maxSpeedMs;
}
export function routeDistanceKm(points: LatLng[]): number {
  let m = 0;
  for (let i = 1; i < points.length; i += 1) m += haversineM(points[i - 1]!, points[i]!);
  return m / 1000;
}

/* ---------- Intervals ---------- */

export type IntervalPlanInput = { workSec: number; restSec: number; rounds: number };
export type IntervalPhase = { kind: "work" | "rest"; round: number; durationSec: number };

export function buildIntervalPlan(p: IntervalPlanInput): IntervalPhase[] {
  const phases: IntervalPhase[] = [];
  const rounds = Math.max(1, Math.min(50, Math.round(p.rounds)));
  for (let r = 1; r <= rounds; r += 1) {
    phases.push({ kind: "work", round: r, durationSec: Math.max(5, p.workSec) });
    if (r < rounds && p.restSec > 0) phases.push({ kind: "rest", round: r, durationSec: p.restSec });
  }
  return phases;
}
export function intervalStateAt(plan: IntervalPhase[], elapsedSec: number): { index: number; phase: IntervalPhase | null; remainingSec: number; done: boolean } {
  let t = elapsedSec;
  for (let i = 0; i < plan.length; i += 1) {
    const ph = plan[i]!;
    if (t < ph.durationSec) return { index: i, phase: ph, remainingSec: Math.ceil(ph.durationSec - t), done: false };
    t -= ph.durationSec;
  }
  return { index: plan.length, phase: null, remainingSec: 0, done: true };
}
export const intervalTotalSec = (plan: IntervalPhase[]) => plan.reduce((s, p) => s + p.durationSec, 0);

/* ---------- Programme targets ---------- */

export type CardioTarget = { distanceKm?: number; durationMin?: number; intervals?: IntervalPlanInput & { workKm?: number } };

/** Reads targets like "8 km", "Fast run 8 km", "4 x 1 km intervals", "1000m", "20 min". */
export function parseCardioTarget(text: string): CardioTarget {
  const t = text.toLowerCase().replace(/,/g, ".");
  const rep = t.match(/(\d+)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(km|m|min|s)\b/);
  if (rep) {
    const rounds = Number(rep[1]);
    const n = Number(rep[2]);
    const unit = rep[3];
    if (unit === "min" || unit === "s") return { intervals: { rounds, workSec: unit === "min" ? n * 60 : n, restSec: 90 } };
    const km = unit === "m" ? n / 1000 : n;
    return { distanceKm: rounds * km, intervals: { rounds, workSec: Math.round(km * 300), restSec: 90, workKm: km } };
  }
  const km = t.match(/(\d+(?:\.\d+)?)\s*km\b/);
  if (km) return { distanceKm: Number(km[1]) };
  const m = t.match(/(\d{3,5})\s*m\b/);
  if (m) return { distanceKm: Number(m[1]) / 1000 };
  const min = t.match(/(\d+)\s*min/);
  if (min) return { durationMin: Number(min[1]) };
  return {};
}

/* ---------- Cardio personal records ---------- */

type HistoryItem = { cardio?: CardioData | undefined };

function bestTimeFor(kmTarget: number, c: CardioData): number | null {
  if (!c.distanceKm || c.distanceKm < kmTarget || c.durationSec <= 0) return null;
  return (c.durationSec / c.distanceKm) * kmTarget;
}
const KIND_WORD: Partial<Record<CardioKind, string>> = { run: "run", walk: "walk", cycle: "ride", row: "row", swim: "swim" };

/** Fastest 1 km, fastest 5 km and longest distance, compared with earlier sessions of the same kind. */
export function cardioPrs(history: HistoryItem[], c: CardioData): string[] {
  const prev = history.map((h) => h.cardio).filter((x): x is CardioData => Boolean(x && x.kind === c.kind));
  const word = KIND_WORD[c.kind] ?? "session";
  const out: string[] = [];
  for (const target of [1, 5]) {
    const now = bestTimeFor(target, c);
    if (now === null) continue;
    const best = prev.map((p) => bestTimeFor(target, p)).filter((x): x is number => x !== null);
    if (best.length === 0 || now < Math.min(...best)) out.push(`Fastest ${target} km ${word} ${formatDuration(now)}`);
  }
  if (c.distanceKm && c.distanceKm > 0) {
    const longest = Math.max(0, ...prev.map((p) => p.distanceKm ?? 0));
    if (c.distanceKm > longest) out.push(`Longest ${word} ${c.distanceKm.toFixed(2)} km`);
  }
  return out;
}

/** Pace points for charts, oldest first. */
export function paceSeries(history: Array<{ date: string; cardio?: CardioData | undefined }>, kind: CardioKind): Array<{ date: string; secPerKm: number }> {
  return history
    .flatMap((h) => {
      if (!h.cardio || h.cardio.kind !== kind) return [];
      const secPerKm = paceSecPer(h.cardio.durationSec, h.cardio.distanceKm);
      return secPerKm === null ? [] : [{ date: h.date, secPerKm }];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
