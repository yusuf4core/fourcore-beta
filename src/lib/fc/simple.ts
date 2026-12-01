import type { ProgrammeDay } from "./programmes";

export function fmtInt(n: number): string {
  const safe = Number.isFinite(n) ? Math.round(n) : 0;
  return safe.toLocaleString("en-GB");
}

export function fmtGrams(n: number): string {
  return `${fmtInt(n)}g`;
}

export function fmtKcal(n: number): string {
  return `${fmtInt(n)} kcal`;
}

const PLAIN_DAY_TITLES: Record<string, string> = {
  "bul-upper-a": "Chest & shoulders",
  "bul-lower-a": "Legs",
  "bul-upper-b": "Back & arms",
  "bul-lower-b": "Legs & glutes",
  "lfb-a": "Full body",
  "lfb-b": "Full body",
  "lfb-c": "Full body",
  "ph-lower": "Legs",
  "ph-run-1": "Fast run · 8 km",
  "ph-upper": "Upper body",
  "ph-run-2": "Easy run · 12 km",
  "mm-1": "Legs & chest",
  "mm-2": "Back & glutes",
  "mm-3": "Full body",
};

export function sessionDisplayName(dayId: string, technicalTitle: string, simpleMode: boolean): string {
  if (!simpleMode) return technicalTitle;
  return PLAIN_DAY_TITLES[dayId] ?? technicalTitle.replace(/\s*·\s*(Push|Pull|Squat|Hinge)\s*Focus/i, "").trim();
}

export function loadLabel(load: ProgrammeDay["load"], simpleMode: boolean): string {
  if (simpleMode) {
    if (load === "high") return "Hard session";
    if (load === "moderate") return "Medium session";
    return "Easy session";
  }
  if (load === "high") return "High load";
  if (load === "moderate") return "Moderate load";
  return "Low load";
}

export function recoveryStatus(score: number): "good" | "okay" | "low" {
  if (score >= 70) return "good";
  if (score >= 52) return "okay";
  return "low";
}

export function effortLabel(simpleMode: boolean): string {
  return simpleMode ? "Effort 1-10" : "RPE";
}

export function bestLiftLabel(simpleMode: boolean): string {
  return simpleMode ? "Best lift" : "Estimated 1RM";
}