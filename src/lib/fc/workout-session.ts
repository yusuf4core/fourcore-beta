import type { LoggedExercise, LoggedSet } from "./programmes";
import type { Exercise } from "./exercises";

export type ActiveExercise = LoggedExercise & {
  slotIndex?: number | undefined;
  note?: string | undefined;
  restSec?: number | undefined;
  hasHistory?: boolean | undefined;
};

export function starterWeightKg(
  exercise: Pick<Exercise, "equipment" | "isLower" | "type"> | undefined,
  fallbackIsLower: boolean,
): number {
  if (!exercise) return fallbackIsLower ? 20 : 10;
  if (
    exercise.type === "cardio" ||
    exercise.type === "mobility" ||
    exercise.equipment === "bodyweight" ||
    exercise.equipment === "band"
  ) {
    return 0;
  }
  if (exercise.equipment === "barbell") return 20;
  if (exercise.equipment === "dumbbell") return exercise.isLower ? 10 : 6;
  if (exercise.equipment === "kettlebell") return exercise.isLower ? 12 : 8;
  if (exercise.equipment === "cable") return 10;
  if (exercise.equipment === "machine") return exercise.isLower ? 25 : 15;
  return 0;
}

export function formatSetsDone(count: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(count) ? count : 0));
  return safe === 1 ? "1 set done" : `${safe} sets done`;
}

export type ActiveWorkoutDraft = {
  dayId: string;
  dayTitle: string;
  date: string;
  startedAt: number;
  elapsedSec: number;
  focusExerciseIdx: number;
  focusSetIdx: number;
  exercises: ActiveExercise[];
};

export type RestTimerState = {
  active: boolean;
  endsAtMs: number;
  totalSec: number;
};

export function createRestTimer(durationSec: number, nowMs = Date.now()): RestTimerState {
  const safe = Math.max(0, Math.round(durationSec));
  if (safe <= 0) return { active: false, endsAtMs: nowMs, totalSec: 0 };
  return { active: true, endsAtMs: nowMs + safe * 1000, totalSec: safe };
}

export function restSecondsRemaining(timer: RestTimerState, nowMs = Date.now()): number {
  if (!timer.active) return 0;
  return Math.max(0, Math.ceil((timer.endsAtMs - nowMs) / 1000));
}

export function addRestTime(timer: RestTimerState, deltaSec: number, nowMs = Date.now()): RestTimerState {
  const remaining = restSecondsRemaining(timer, nowMs);
  const nextRemaining = Math.max(0, remaining + Math.round(deltaSec));
  if (nextRemaining <= 0) return { active: false, endsAtMs: nowMs, totalSec: 0 };
  return {
    active: true,
    endsAtMs: nowMs + nextRemaining * 1000,
    totalSec: Math.max(timer.totalSec, nextRemaining),
  };
}

export function skipRestTimer(): RestTimerState {
  return { active: false, endsAtMs: 0, totalSec: 0 };
}

export function deleteSetAt(
  exercises: ActiveExercise[],
  exerciseIndex: number,
  setIndex: number,
): { next: ActiveExercise[]; removed: LoggedSet | null } {
  const target = exercises[exerciseIndex];
  const removed = target?.sets[setIndex] ?? null;
  if (!target || !removed) return { next: exercises, removed: null };
  const next = exercises.map((ex, i) =>
    i !== exerciseIndex ? ex : { ...ex, sets: ex.sets.filter((_, j) => j !== setIndex) },
  );
  return { next, removed };
}

export function restoreSetAt(
  exercises: ActiveExercise[],
  exerciseIndex: number,
  setIndex: number,
  set: LoggedSet,
): ActiveExercise[] {
  return exercises.map((ex, i) => {
    if (i !== exerciseIndex) return ex;
    const sets = [...ex.sets];
    sets.splice(Math.min(Math.max(0, setIndex), sets.length), 0, set);
    return { ...ex, sets };
  });
}

export function deleteExerciseAt(
  exercises: ActiveExercise[],
  exerciseIndex: number,
): { next: ActiveExercise[]; removed: ActiveExercise | null } {
  const removed = exercises[exerciseIndex] ?? null;
  if (!removed) return { next: exercises, removed: null };
  return { next: exercises.filter((_, i) => i !== exerciseIndex), removed };
}

export function restoreExerciseAt(
  exercises: ActiveExercise[],
  exerciseIndex: number,
  exercise: ActiveExercise,
): ActiveExercise[] {
  const next = [...exercises];
  next.splice(Math.min(Math.max(0, exerciseIndex), next.length), 0, exercise);
  return next;
}

export function nextIncompleteFocus(
  exercises: ActiveExercise[],
  currentExIdx: number,
  currentSetIdx: number,
): { exIdx: number; setIdx: number } {
  const curEx = exercises[currentExIdx];
  if (curEx) {
    for (let j = currentSetIdx + 1; j < curEx.sets.length; j += 1) {
      if (!curEx.sets[j]?.done) return { exIdx: currentExIdx, setIdx: j };
    }
  }
  for (let i = currentExIdx + 1; i < exercises.length; i += 1) {
    const idx = exercises[i]!.sets.findIndex((s) => !s.done);
    if (idx !== -1) return { exIdx: i, setIdx: idx };
  }
  for (let i = 0; i < exercises.length; i += 1) {
    const idx = exercises[i]!.sets.findIndex((s) => !s.done);
    if (idx !== -1) return { exIdx: i, setIdx: idx };
  }
  const safeEx = Math.min(Math.max(0, currentExIdx), Math.max(0, exercises.length - 1));
  const safeSet = Math.min(Math.max(0, currentSetIdx), Math.max(0, (exercises[safeEx]?.sets.length ?? 1) - 1));
  return { exIdx: safeEx, setIdx: safeSet };
}

export function triggerHaptic(pattern: number | number[] = 18): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported environments.
  }
}

export function playSoftChime(enabled: boolean): void {
  if (!enabled || typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(792, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Audio playback blocked or unavailable.
  }
}