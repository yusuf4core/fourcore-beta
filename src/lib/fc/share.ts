import { exerciseById, findExerciseByName, type MuscleGroup } from "./exercises";
import { cardioKindMeta, formatDistance, formatDuration, paceOrSpeedLabel, type CardioKind, type LatLng } from "./cardio";
import type { WorkoutEntry } from "./programmes";

export const SHARE_HOST = "https://demo.4corefuel.com";
export const shareUrl = (id: string) => `${SHARE_HOST}/w/${id}`;
export const shareImageUrl = (id: string) => `${SHARE_HOST}/api/public/share-image/${id}`;
/** The share page's Join button starts onboarding through the sharer's invite. */
export const shareJoinPath = (inviteCode: string | null | undefined) => (inviteCode ? `/invite/${encodeURIComponent(inviteCode)}` : "/onboarding");

export function newShareId(rand: () => number = Math.random): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < 10; i += 1) out += chars[Math.floor(rand() * chars.length)];
  return out;
}

/** The only workout fields that may ever leave the account in a public share. */
export type ShareStats = {
  kind: "strength" | "cardio";
  durationMin: number;
  volumeKg: number | null;
  sets: number | null;
  distanceKm: number | null;
  pace: string | null;
  activity: string | null;
  exercises: string[];
};
const ALLOWED_KEYS: Array<keyof ShareStats> = ["kind", "durationMin", "volumeKg", "sets", "distanceKm", "pace", "activity", "exercises"];

export function sanitizeShareStats(raw: unknown): ShareStats {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const out: ShareStats = {
    kind: r["kind"] === "cardio" ? "cardio" : "strength",
    durationMin: Math.max(0, Math.round(num(r["durationMin"]) ?? 0)),
    volumeKg: num(r["volumeKg"]),
    sets: num(r["sets"]),
    distanceKm: num(r["distanceKm"]),
    pace: typeof r["pace"] === "string" ? r["pace"].slice(0, 20) : null,
    activity: typeof r["activity"] === "string" ? r["activity"].slice(0, 30) : null,
    exercises: Array.isArray(r["exercises"]) ? r["exercises"].filter((x): x is string => typeof x === "string").slice(0, 6).map((x) => x.slice(0, 50)) : [],
  };
  return Object.fromEntries(ALLOWED_KEYS.map((k) => [k, out[k]])) as ShareStats;
}

export function buildShareStats(w: WorkoutEntry, units: "metric" | "imperial" = "metric"): ShareStats {
  if (w.cardio) {
    const c = w.cardio;
    return sanitizeShareStats({
      kind: "cardio",
      durationMin: Math.max(1, Math.round(c.durationSec / 60)),
      distanceKm: c.distanceKm ? Math.round(c.distanceKm * 100) / 100 : null,
      pace: c.distanceKm ? paceOrSpeedLabel(c.kind, c.durationSec, c.distanceKm, units) : null,
      activity: cardioKindMeta(c.kind).label,
      exercises: [],
    });
  }
  const done = w.exercises.filter((e) => e.sets.some((s) => s.done) || e.sets.length > 0);
  return sanitizeShareStats({
    kind: "strength",
    durationMin: w.durationMin,
    volumeKg: Math.round(w.volumeKg),
    sets: done.reduce((t, e) => t + e.sets.length, 0),
    exercises: done.map((e) => e.name),
  });
}

/* ---------- Fun comparisons, UK flavoured ---------- */

export type ComparisonIllustration = "bus" | "cab" | "phonebox" | "piano" | "pitch" | "bridge" | "track" | "marathon";
type Ref = { unit: number; one: string; many: string; illus: ComparisonIllustration };
const WEIGHTS: Ref[] = [
  { unit: 12000, one: "a double-decker bus", many: "double-decker buses", illus: "bus" },
  { unit: 2000, one: "a black cab", many: "black cabs", illus: "cab" },
  { unit: 750, one: "a red phone box", many: "red phone boxes", illus: "phonebox" },
  { unit: 300, one: "a grand piano", many: "grand pianos", illus: "piano" },
];
const DISTANCES: Ref[] = [
  { unit: 42.195, one: "a marathon", many: "marathons", illus: "marathon" },
  { unit: 5.891, one: "a lap of Silverstone", many: "laps of Silverstone", illus: "track" },
  { unit: 0.1, one: "a football pitch", many: "football pitches", illus: "pitch" },
];

function phrase(ref: Ref, ratio: number): string {
  if (ratio < 1.5) return ref.one;
  const n = ratio >= 10 ? Math.round(ratio) : Math.round(ratio * 10) / 10;
  return `${n.toLocaleString("en-GB")} ${ref.many}`;
}

export function comparisonFor(stats: Pick<ShareStats, "kind" | "volumeKg" | "distanceKm" | "durationMin">): { headline: string; line: string; illus: ComparisonIllustration } | null {
  if (stats.kind === "cardio" && stats.distanceKm && stats.distanceKm > 0) {
    const km = stats.distanceKm;
    const ref = km >= 42.195 ? DISTANCES[0]! : km >= 15 ? DISTANCES[1]! : DISTANCES[2]!;
    const kmLabel = km >= 10 ? km.toFixed(1).replace(/\.0$/, "") : String(Math.round(km * 100) / 100);
    return { headline: `You covered ${kmLabel} km.`, line: `That's ${phrase(ref, km / ref.unit)}.`, illus: ref.illus };
  }
  if (stats.kind === "strength" && stats.volumeKg && stats.volumeKg >= 100) {
    const kg = stats.volumeKg;
    const ref = WEIGHTS.find((w) => kg >= w.unit) ?? WEIGHTS[WEIGHTS.length - 1]!;
    return { headline: `You lifted ${Math.round(kg).toLocaleString("en-GB")} kg.`, line: `That's like lifting ${phrase(ref, kg / ref.unit)}.`, illus: ref.illus };
  }
  if (stats.durationMin > 0) return { headline: `${stats.durationMin} minutes done.`, line: `That's ${Math.max(1, Math.round(stats.durationMin / 1.5))} laps of a football pitch at a jog.`, illus: "pitch" };
  return null;
}

/* ---------- Muscle map ---------- */

export const RADAR_GROUPS: MuscleGroup[] = ["chest", "back", "shoulders", "arms", "core", "legs", "glutes"];

export function muscleScores(w: WorkoutEntry): Record<MuscleGroup, number> {
  const out = Object.fromEntries([...RADAR_GROUPS, "full_body"].map((g) => [g, 0])) as Record<MuscleGroup, number>;
  for (const e of w.exercises) {
    const meta = exerciseById(e.exerciseId) ?? findExerciseByName(e.name);
    if (!meta) continue;
    const sets = Math.max(1, e.sets.filter((s) => s.done).length || e.sets.length);
    if (meta.muscleGroup === "full_body") for (const g of RADAR_GROUPS) out[g] += sets * 0.4;
    else out[meta.muscleGroup] += sets;
  }
  const max = Math.max(1, ...RADAR_GROUPS.map((g) => out[g]));
  for (const g of RADAR_GROUPS) out[g] = out[g] / max;
  return out;
}

export function shareText(stats: ShareStats, firstName: string | null, link: string | null): string {
  const who = firstName ? `${firstName} ` : "";
  const main = stats.kind === "cardio"
    ? `${who}finished a ${stats.durationMin} min ${(stats.activity ?? "session").toLowerCase()}${stats.distanceKm ? `, ${stats.distanceKm} km` : ""}${stats.pace ? ` at ${stats.pace}` : ""}.`
    : `${who}finished a ${stats.durationMin} min session: ${stats.sets ?? 0} sets, ${Math.round(stats.volumeKg ?? 0).toLocaleString("en-GB")} kg lifted.`;
  return `${main} Tracked on 4Core.${link ? ` ${link}` : ""}`;
}

export function routeToSvgPath(route: LatLng[] | undefined, w: number, h: number, pad = 40): string {
  if (!route || route.length < 2) return "";
  const lats = route.map((p) => p[0]);
  const lngs = route.map((p) => p[1]);
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  const midLat = (minLat + maxLat) / 2;
  const kx = Math.cos((midLat * Math.PI) / 180);
  const spanX = Math.max(1e-6, (maxLng - minLng) * kx);
  const spanY = Math.max(1e-6, maxLat - minLat);
  const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
  const ox = (w - spanX * scale) / 2;
  const oy = (h - spanY * scale) / 2;
  return route.map((p, i) => `${i ? "L" : "M"}${(ox + (p[1] - minLng) * kx * scale).toFixed(1)},${(oy + (maxLat - p[0]) * scale).toFixed(1)}`).join(" ");
}

export function summaryLines(stats: ShareStats, units: "metric" | "imperial" = "metric"): Array<{ label: string; value: string }> {
  if (stats.kind === "cardio") {
    return [
      { label: "Time", value: formatDuration(stats.durationMin * 60) },
      { label: "Distance", value: formatDistance(stats.distanceKm, units) },
      { label: "Pace", value: stats.pace ?? "--" },
    ];
  }
  return [
    { label: "Time", value: `${stats.durationMin} min` },
    { label: "Volume", value: `${Math.round(stats.volumeKg ?? 0).toLocaleString("en-GB")} kg` },
    { label: "Sets", value: String(stats.sets ?? 0) },
  ];
}

export type { CardioKind };
