import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import "../../designs/4core-styles.css";
import { FourSplash } from "@/components/fc/Brand";
import { ExerciseHowToSheet, ExerciseInstructionalGraphic } from "@/components/fc/ExerciseFigure";
import { ExerciseBrowser, SwapExerciseSheet } from "@/components/fc/ExerciseLibrarySheet";
import { ConfettiBurst } from "@/components/fc/Feedback";
import { BackIcon, CheckIcon, MoreHorizontalIcon, TimerIcon } from "@/components/fc/icons";
import { F, Sheet, card } from "@/components/fc/ui";
import { todayKey } from "@/lib/fc/data";
import { cardioKindFor, exerciseById, findExerciseByName, type Exercise, type TrackingType } from "@/lib/fc/exercises";
import { formatDuration, parseCardioTarget } from "@/lib/fc/cardio";
import { NiceWorkScreen } from "@/components/fc/share/NiceWorkScreen";
import { pageHead } from "@/lib/fc/head";
import { dayById, est1RM, type LoggedSet } from "@/lib/fc/programmes";
import { sessionDisplayName } from "@/lib/fc/simple";
import { useDemo, useHydrated } from "@/lib/fc/store";
import {
  addRestTime,
  createRestTimer,
  deleteExerciseAt,
  deleteSetAt,
  formatSetsDone,
  nextIncompleteFocus,
  playSoftChime,
  restSecondsRemaining,
  restoreExerciseAt,
  restoreSetAt,
  skipRestTimer,
  starterWeightKg,
  triggerHaptic,
  type ActiveExercise,
  type RestTimerState,
} from "@/lib/fc/workout-session";

export const Route = createFileRoute("/_authenticated/workout/$dayId")({
  head: pageHead("Workout", "Log your session one exercise at a time with rest timers and form graphics."),
  component: WorkoutLogger,
});

function resolveExerciseMeta(exerciseId: string, name: string): Exercise | undefined {
  return exerciseById(exerciseId) ?? findExerciseByName(name);
}

function trackingOf(meta: Exercise | undefined): TrackingType {
  return meta?.trackingType ?? "strength";
}

function setLabel(st: LoggedSet, tracking: TrackingType): string {
  if (tracking === "strength") return `${st.reps} reps · ${st.weightKg} kg`;
  if (tracking === "bodyweight") return `${st.reps} reps`;
  const time = formatDuration(st.durationSec ?? 0);
  return tracking === "cardio" && st.distanceKm ? `${time} · ${st.distanceKm.toFixed(1)} km` : time;
}

function defaultDurationSec(repsText: string, tracking: TrackingType): number {
  const t = parseCardioTarget(repsText);
  if (t.durationMin) return t.durationMin * 60;
  const sec = repsText.match(/(\d+)\s*s\b/);
  if (sec) return Number(sec[1]);
  return tracking === "time" ? 45 : 600;
}

function Stepper({ label, onMinus, onPlus, minusLabel, plusLabel }: { label: string; onMinus: () => void; onPlus: () => void; minusLabel: string; plusLabel: string }) {
  const b = { width: 48, height: 48, border: 0, borderRadius: 10, background: "var(--fc-surface-2)", color: "var(--fc-text)", fontSize: 22, fontWeight: 700 } as const;
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--fc-surface)", borderRadius: 12, padding: 4 }}>
      <button type="button" aria-label={minusLabel} className="fc-press" onClick={onMinus} style={b}>−</button>
      <span style={{ ...F.data, fontWeight: 700 }}>{label}</span>
      <button type="button" aria-label={plusLabel} className="fc-press" onClick={onPlus} style={b}>+</button>
    </div>
  );
}

/** Bodyweight, timed and cardio sets: never reps x kg. */
function SetEditor({ tracking, set, onChange, onOpenTracker }: { tracking: TrackingType; set: LoggedSet; onChange: (patch: Partial<LoggedSet>) => void; onOpenTracker?: (() => void) | undefined }) {
  const hero = { ...F.hero, fontSize: "clamp(32px, 8.5vw, 42px)" } as const;
  if (tracking === "bodyweight") {
    return (
      <>
        <div style={{ textAlign: "center" }}><span style={{ ...hero, color: "var(--fc-text)" }}>{set.reps} reps</span></div>
        <Stepper label="Reps" minusLabel="Decrease reps" plusLabel="Increase reps" onMinus={() => onChange({ reps: Math.max(1, set.reps - 1) })} onPlus={() => onChange({ reps: set.reps + 1 })} />
      </>
    );
  }
  const dur = set.durationSec ?? (tracking === "time" ? 45 : 600);
  const step = tracking === "time" ? 15 : 60;
  return (
    <>
      <div style={{ textAlign: "center" }}>
        <span style={{ ...hero, color: "var(--fc-text)" }}>{formatDuration(dur)}</span>
        {tracking === "cardio" && <><span style={{ ...hero, color: "var(--fc-text-muted)", margin: "0 10px" }}>·</span><span style={{ ...hero, color: "var(--fc-accent-text)" }}>{(set.distanceKm ?? 0).toFixed(1)} km</span></>}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: tracking === "cardio" ? "1fr 1fr" : "1fr", gap: 10 }}>
        <Stepper label={tracking === "time" ? "Time" : "Minutes"} minusLabel={`Decrease time by ${step} seconds`} plusLabel={`Increase time by ${step} seconds`} onMinus={() => onChange({ durationSec: Math.max(step, dur - step) })} onPlus={() => onChange({ durationSec: dur + step })} />
        {tracking === "cardio" && <Stepper label="km" minusLabel="Decrease distance" plusLabel="Increase distance" onMinus={() => onChange({ distanceKm: Math.max(0, Math.round(((set.distanceKm ?? 0) - 0.1) * 10) / 10) })} onPlus={() => onChange({ distanceKm: Math.round(((set.distanceKm ?? 0) + 0.1) * 10) / 10 })} />}
      </div>
      {onOpenTracker && <button type="button" className="fc-btn-secondary" onClick={onOpenTracker}>Open cardio tracker</button>}
    </>
  );
}

function formatClock(sec: number): string {
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function WorkoutLogger() {
  const { dayId } = Route.useParams();
  const nav = useNavigate();
  const hydrated = useHydrated();
  const s = useDemo();
  const match = dayById(dayId);
  const today = todayKey();

  const findLastSets = (exerciseId: string): LoggedSet[] | null => {
    const previous = [...s.workoutLog]
      .sort((a, b) => b.date.localeCompare(a.date))
      .find((workout) => workout.exercises.some((exercise) => exercise.exerciseId === exerciseId));
    return previous?.exercises.find((exercise) => exercise.exerciseId === exerciseId)?.sets ?? null;
  };

  const existingDraft =
    s.activeWorkout && s.activeWorkout.dayId === dayId && s.activeWorkout.date === today
      ? s.activeWorkout
      : null;

  const [exercises, setExercises] = useState<ActiveExercise[]>(() => {
    if (existingDraft) return existingDraft.exercises;
    if (!match) return [];
    return match.day.exercises.map((exercise, slotIndex) => {
      const swappedId = s.planSwaps?.[`${match.day.id}:${slotIndex}`];
      const swappedMeta = swappedId ? exerciseById(swappedId) : undefined;
      const effectiveId = swappedMeta?.id ?? exercise.id;
      const effectiveName = swappedMeta?.name ?? exercise.name;
      const effectiveLower = swappedMeta?.isLower ?? exercise.isLower;
      const meta = swappedMeta ?? resolveExerciseMeta(effectiveId, effectiveName);
      const last = findLastSets(effectiveId);
      const hasHistory = Boolean(last && last.length > 0);
      const defaultWeight = hasHistory
        ? (last?.[0]?.weightKg ?? starterWeightKg(meta, effectiveLower))
        : starterWeightKg(meta, effectiveLower);
      const defaultReps = last?.[0]?.reps ?? (parseInt(exercise.reps, 10) || 8);
      return {
        slotIndex,
        exerciseId: effectiveId,
        name: effectiveName,
        isLower: effectiveLower,
        restSec: exercise.restSec,
        hasHistory,
        sets: Array.from({ length: exercise.sets }, (_, index) => {
          const tracking = trackingOf(meta);
          if (tracking === "time" || tracking === "cardio" || tracking === "intervals") {
            const target = parseCardioTarget(exercise.reps);
            return {
              weightKg: 0,
              reps: 0,
              rpe: exercise.targetRpe,
              done: false,
              durationSec: last?.[index]?.durationSec ?? defaultDurationSec(exercise.reps, tracking),
              ...(tracking === "cardio" ? { distanceKm: last?.[index]?.distanceKm ?? target.distanceKm ?? 0 } : {}),
            };
          }
          return {
            weightKg: tracking === "bodyweight" ? 0 : (last?.[index]?.weightKg ?? defaultWeight),
            reps: last?.[index]?.reps ?? defaultReps,
            rpe: exercise.targetRpe,
            done: false,
          };
        }),
      };
    });
  });

  const [focusExIdx, setFocusExIdx] = useState<number>(existingDraft?.focusExerciseIdx ?? 0);
  const [focusSetIdx, setFocusSetIdx] = useState<number>(existingDraft?.focusSetIdx ?? 0);
  const [elapsedSec, setElapsedSec] = useState<number>(existingDraft?.elapsedSec ?? 0);
  const [restTimer, setRestTimer] = useState<RestTimerState>({ active: false, endsAtMs: 0, totalSec: 0 });
  const [restRemaining, setRestRemaining] = useState<number>(0);
  const [tickPopKey, setTickPopKey] = useState<number>(0);
  const [finished, setFinished] = useState<{
    volumeKg: number;
    durationMin: number;
    prs: string[];
    setsDone: number;
    xpEarned: number;
    perfBefore: number;
    entryId: string;
  } | null>(null);
  const [howTo, setHowTo] = useState<Exercise | null>(null);
  const [swapIdx, setSwapIdx] = useState<number | null>(null);
  const [menuTarget, setMenuTarget] = useState<{ exIdx: number; setIdx?: number } | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const startedAtRef = useRef<number>(existingDraft?.startedAt ?? Date.now());

  const cardioOnly = Boolean(match && match.day.exercises.length > 0 && match.day.exercises.every((e) => {
    const meta = resolveExerciseMeta(e.id, e.name);
    return meta && (meta.trackingType === "cardio" || meta.trackingType === "intervals");
  }));
  useEffect(() => {
    if (!match || !cardioOnly || existingDraft) return;
    const first = match.day.exercises[0]!;
    const meta = resolveExerciseMeta(first.id, first.name);
    const kind = (meta && cardioKindFor(meta)) ?? "run";
    void nav({ to: "/cardio", replace: true, search: { kind, target: `${match.day.title} ${first.name} ${first.reps}`, title: match.day.title, dayId: match.day.id } });
  }, [cardioOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  const simple = !s.advancedStats;
  const displayTitle = match ? sessionDisplayName(match.day.id, match.day.title, simple) : "Workout";

  useEffect(() => {
    if (!hydrated || finished) return;
    const id = window.setInterval(() => setElapsedSec((v) => v + 1), 1000);
    return () => window.clearInterval(id);
  }, [hydrated, finished]);

  useEffect(() => {
    if (!restTimer.active) {
      setRestRemaining(0);
      return;
    }
    const tick = () => {
      const rem = restSecondsRemaining(restTimer, Date.now());
      setRestRemaining(rem);
      if (rem <= 0) {
        setRestTimer(skipRestTimer());
        triggerHaptic([20, 40, 20]);
        playSoftChime(s.workoutSound);
      }
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [restTimer, s.workoutSound]);

  const matchedDayId = match?.day.id ?? null;

  useEffect(() => {
    if (!hydrated || !matchedDayId || finished) return;
    const anyDone = exercises.some((ex) => ex.sets.some((st) => st.done));
    if (anyDone || elapsedSec > 5) {
      useDemo.getState().saveActiveWorkout({
        dayId: matchedDayId,
        dayTitle: displayTitle,
        date: today,
        startedAt: startedAtRef.current,
        elapsedSec,
        focusExerciseIdx: focusExIdx,
        focusSetIdx,
        exercises,
      });
    }
  }, [hydrated, matchedDayId, finished, exercises, focusExIdx, focusSetIdx, displayTitle, today]);

  if (!hydrated) return <FourSplash />;
  if (!match) {
    return (
      <div className="fourcore-design" style={{ background: "#000000", color: "#ffffff", minHeight: "100dvh", padding: 32 }}>
        <div style={{ maxWidth: 520, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ ...F.big, fontSize: 48 }}>Session not found.</div>
          <button type="button" className="fc-btn" onClick={() => nav({ to: "/train" })}>Back to Training</button>
        </div>
      </div>
    );
  }

  const safeExIdx = Math.min(Math.max(0, focusExIdx), Math.max(0, exercises.length - 1));
  const focusedExercise = exercises[safeExIdx];
  const safeSetIdx = focusedExercise
    ? Math.min(Math.max(0, focusSetIdx), Math.max(0, focusedExercise.sets.length - 1))
    : 0;
  const focusedSet = focusedExercise?.sets[safeSetIdx];
  const focusedMeta = focusedExercise ? resolveExerciseMeta(focusedExercise.exerciseId, focusedExercise.name) : undefined;
  const totalSetsDone = exercises.reduce((sum, ex) => sum + ex.sets.filter((st) => st.done).length, 0);

  const updateSet = (exIdx: number, setIdx: number, patch: Partial<LoggedSet>) => {
    setExercises((prev) =>
      prev.map((ex, i) =>
        i !== exIdx ? ex : { ...ex, sets: ex.sets.map((st, j) => (j !== setIdx ? st : { ...st, ...patch })) },
      ),
    );
  };

  const completeCurrentSet = () => {
    if (!focusedExercise || !focusedSet) return;
    const nextDone = !focusedSet.done;
    const nextExercises = exercises.map((ex, i) =>
      i !== safeExIdx
        ? ex
        : { ...ex, sets: ex.sets.map((st, j) => (j !== safeSetIdx ? st : { ...st, done: nextDone })) },
    );
    setExercises(nextExercises);
    if (nextDone) {
      setTickPopKey((k) => k + 1);
      triggerHaptic(22);
      playSoftChime(s.workoutSound);
      const restDuration = focusedExercise.restSec ?? 90;
      if (restDuration > 0) setRestTimer(createRestTimer(restDuration, Date.now()));
      const next = nextIncompleteFocus(nextExercises, safeExIdx, safeSetIdx);
      setFocusExIdx(next.exIdx);
      setFocusSetIdx(next.setIdx);
    }
  };

  const addSet = (exIdx: number) => {
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1] ?? { weightKg: 40, reps: 8, rpe: 8, done: false };
        return { ...ex, sets: [...ex.sets, { ...last, done: false }] };
      }),
    );
  };

  const handleDeleteSet = (exIdx: number, setIdx: number) => {
    const { next, removed } = deleteSetAt(exercises, exIdx, setIdx);
    if (!removed) return;
    setExercises(next);
    setMenuTarget(null);
    toast("Set deleted", {
      duration: 5000,
      action: {
        label: "Undo",
        onClick: () => setExercises((prev) => restoreSetAt(prev, exIdx, setIdx, removed)),
      },
    });
  };

  const handleDeleteExercise = (exIdx: number) => {
    const { next, removed } = deleteExerciseAt(exercises, exIdx);
    if (!removed) return;
    setExercises(next);
    setMenuTarget(null);
    if (safeExIdx >= next.length) {
      setFocusExIdx(Math.max(0, next.length - 1));
      setFocusSetIdx(0);
    }
    toast(`Removed ${removed.name}`, {
      duration: 5000,
      action: {
        label: "Undo",
        onClick: () => setExercises((prev) => restoreExerciseAt(prev, exIdx, removed)),
      },
    });
  };

  const applySwap = (exIdx: number, replacement: Exercise, scope: "today" | "plan") => {
    const current = exercises[exIdx];
    if (!current) return;
    const history = findLastSets(replacement.id);
    const fallbackWeight = replacement.equipment === "bodyweight" ? 0 : replacement.isLower ? 60 : 30;
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          exerciseId: replacement.id,
          name: replacement.name,
          isLower: replacement.isLower,
          sets: ex.sets.map((st, idx) => ({
            ...st,
            weightKg: history?.[idx]?.weightKg ?? history?.[0]?.weightKg ?? fallbackWeight,
            done: false,
          })),
        };
      }),
    );
    if (scope === "plan" && current.slotIndex !== undefined) {
      s.setPlanSwap(match.day.id, current.slotIndex, replacement.id);
      toast.success(`Swapped to ${replacement.name} in your plan`);
    } else {
      toast.success(`Swapped to ${replacement.name} for today`);
    }
  };

  const addExerciseFromLibrary = (ex: Exercise) => {
    const last = findLastSets(ex.id);
    const defaultWeight = last?.[0]?.weightKg ?? (ex.equipment === "bodyweight" ? 0 : ex.isLower ? 60 : 30);
    const defaultReps = last?.[0]?.reps ?? 10;
    setExercises((prev) => [
      ...prev,
      {
        exerciseId: ex.id,
        name: ex.name,
        isLower: ex.isLower,
        restSec: 90,
        sets: Array.from({ length: 3 }, (_, idx) => ({
          weightKg: last?.[idx]?.weightKg ?? defaultWeight,
          reps: last?.[idx]?.reps ?? defaultReps,
          rpe: 8,
          done: false,
        })),
      },
    ]);
    setAddOpen(false);
    toast.success(`Added ${ex.name}`);
  };

  const finishWorkout = () => {
    const completed = exercises
      .map((ex) => ({ ...ex, sets: ex.sets.filter((st) => st.done) }))
      .filter((ex) => ex.sets.length > 0);
    const used = (completed.length > 0 ? completed : exercises).map(({ exerciseId, name, isLower, sets }) => ({
      exerciseId,
      name,
      isLower,
      sets,
    }));
    const volumeKg = used.reduce((tot, ex) => tot + ex.sets.reduce((sum, st) => sum + st.weightKg * st.reps, 0), 0);
    const setsDone = used.reduce((tot, ex) => tot + ex.sets.length, 0);
    const durationMin = Math.max(1, Math.round(elapsedSec / 60));
    const prs: string[] = [];
    for (const ex of used) {
      let historicBest = 0;
      for (const w of s.workoutLog) {
        for (const prevEx of w.exercises) {
          if (prevEx.exerciseId !== ex.exerciseId) continue;
          for (const st of prevEx.sets) historicBest = Math.max(historicBest, est1RM(st.weightKg, st.reps));
        }
      }
      let todayBest = 0;
      let todayLabel = "";
      for (const st of ex.sets) {
        const est = est1RM(st.weightKg, st.reps);
        if (est > todayBest) {
          todayBest = est;
          todayLabel = `${ex.name} ${st.weightKg} kg × ${st.reps}`;
        }
      }
      if (todayBest > historicBest && todayBest > 0) prs.push(todayLabel);
    }
    const xpBefore = s.game.xp;
    const hadWorkoutToday = s.workoutLog.some((w) => w.date === today);
    s.logWorkout({
      date: today,
      week: s.programmeWeek,
      programmeId: match.programme.id,
      dayId: match.day.id,
      title: match.day.title,
      durationMin,
      volumeKg,
      prs,
      exercises: used,
    });
    s.saveActiveWorkout(null);
    const after = useDemo.getState();
    const entryId = after.workoutLog[after.workoutLog.length - 1]?.id ?? "";
    const xpAfter = after.game.xp;
    const xpEarned = Math.max(0, xpAfter - xpBefore);
    triggerHaptic(prs.length > 0 ? [30, 50, 30, 50, 40] : [25, 40, 25]);
    setFinished({ volumeKg, durationMin, prs, setsDone, xpEarned: xpEarned || 40, perfBefore: hadWorkoutToday ? 100 : 0, entryId });
  };

  const leaveMidWorkout = () => {
    if (totalSetsDone > 0) {
      s.saveActiveWorkout({
        dayId: match.day.id,
        dayTitle: displayTitle,
        date: today,
        startedAt: startedAtRef.current,
        elapsedSec,
        focusExerciseIdx: safeExIdx,
        focusSetIdx: safeSetIdx,
        exercises,
      });
      toast("Progress saved. Resume anytime from Your day.");
    }
    void nav({ to: "/today" });
  };

  if (finished) {
    const entry = s.workoutLog.find((w) => w.id === finished.entryId);
    if (entry) {
      return (
        <>
          <ConfettiBurst triggerKey="workout-finish" size={finished.prs.length > 0 ? "big" : "small"} />
          <NiceWorkScreen entry={entry} xpEarned={finished.xpEarned} prs={finished.prs} onDone={() => void nav({ to: "/today" })} />
        </>
      );
    }
  }

  const bottomSpace = (restRemaining > 0 ? 84 : 0) + (totalSetsDone > 0 ? 82 : 24);

  return (
    <div className="fourcore-design" style={{ background: "var(--fc-bg)", minHeight: "100dvh", paddingBottom: bottomSpace }}>
      <header style={{ background: "#000000", color: "#ffffff", padding: "10px clamp(12px,3vw,28px)", paddingTop: "max(10px, env(safe-area-inset-top))", position: "sticky", top: 0, zIndex: 25 }}>
        <div style={{ maxWidth: 560, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
            <button
              type="button"
              aria-label="Leave workout"
              onClick={leaveMidWorkout}
              style={{ width: 44, height: 44, minHeight: 44, marginLeft: -8, border: 0, borderRadius: 999, background: "transparent", color: "#ffffff", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
            >
              <BackIcon size={22} color="#ffffff" />
            </button>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ ...F.title, fontSize: 20, margin: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{displayTitle}</h1>
              <div style={{ ...F.data, color: "#c4c4c4" }}>{formatClock(elapsedSec)} · {formatSetsDone(totalSetsDone)}</div>
            </div>
          </div>
          <button
            type="button"
            aria-label={s.workoutSound ? "Sound on, tap to mute" : "Sound off, tap to turn on"}
            onClick={() => {
              s.setWorkoutSound(!s.workoutSound);
              toast(s.workoutSound ? "Rest chime muted" : "Rest chime on");
            }}
            style={{ minHeight: 44, height: 44, padding: "0 12px", borderRadius: 999, border: "1px solid rgba(255,255,255,0.24)", background: "transparent", color: "#ffffff", fontSize: 13, fontWeight: 600 }}
          >
            {s.workoutSound ? "Sound on" : "Muted"}
          </button>
        </div>
      </header>

      <main className="fc-page" style={{ maxWidth: 560, margin: "0 auto", padding: "16px 16px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
        {focusedExercise && focusedSet ? (
          <section style={{ ...card, gap: 16 }} aria-label="Current exercise">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ ...F.label, color: "var(--fc-accent-text)" }}>
                  Exercise {safeExIdx + 1} of {exercises.length} · Set {safeSetIdx + 1} of {focusedExercise.sets.length}
                </div>
                <h2 style={{ ...F.title, fontSize: 26, margin: "4px 0 0" }}>{focusedExercise.name}</h2>
              </div>
              <button
                type="button"
                aria-label={`Options for ${focusedExercise.name}`}
                onClick={() => setMenuTarget({ exIdx: safeExIdx, setIdx: safeSetIdx })}
                style={{ width: 48, height: 48, minHeight: 48, borderRadius: 12, border: 0, background: "var(--fc-surface-2)", color: "var(--fc-text)", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
              >
                <MoreHorizontalIcon size={20} />
              </button>
            </div>

            {focusedMeta && (
              <button
                type="button"
                onClick={() => setHowTo(focusedMeta)}
                aria-label={`View form guide for ${focusedExercise.name}`}
                style={{ border: 0, padding: 0, background: "transparent", textAlign: "left", width: "100%" }}
              >
                <ExerciseInstructionalGraphic exercise={focusedMeta} height={110} />
              </button>
            )}

            <div style={{ background: "var(--fc-surface-2)", borderRadius: 16, padding: 16, display: "flex", flexDirection: "column", gap: 14 }}>
              {trackingOf(focusedMeta) === "strength" ? (
              <>
              <div style={{ textAlign: "center" }}>
                <span style={{ ...F.hero, fontSize: "clamp(32px, 8.5vw, 42px)", color: "var(--fc-text)" }}>
                  {focusedSet.reps} reps
                </span>
                <span style={{ ...F.hero, fontSize: "clamp(32px, 8.5vw, 42px)", color: "var(--fc-text-muted)", margin: "0 10px" }}>·</span>
                <span style={{ ...F.hero, fontSize: "clamp(32px, 8.5vw, 42px)", color: "var(--fc-accent-text)" }}>
                  {focusedSet.weightKg} kg
                </span>
                {safeSetIdx === 0 && !focusedExercise.hasHistory && focusedMeta?.type !== "cardio" && focusedMeta?.equipment !== "bodyweight" && (
                  <p style={{ ...F.sub, margin: "8px 0 0", fontSize: 14 }}>
                    Pick a weight you can do 8 times with good form
                  </p>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--fc-surface)", borderRadius: 12, padding: 4 }}>
                  <button
                    type="button"
                    aria-label="Decrease reps"
                    className="fc-press"
                    onClick={() => updateSet(safeExIdx, safeSetIdx, { reps: Math.max(1, focusedSet.reps - 1) })}
                    style={{ width: 48, height: 48, border: 0, borderRadius: 10, background: "var(--fc-surface-2)", color: "var(--fc-text)", fontSize: 22, fontWeight: 700 }}
                  >
                    −
                  </button>
                  <span style={{ ...F.data, fontWeight: 700 }}>Reps</span>
                  <button
                    type="button"
                    aria-label="Increase reps"
                    className="fc-press"
                    onClick={() => updateSet(safeExIdx, safeSetIdx, { reps: focusedSet.reps + 1 })}
                    style={{ width: 48, height: 48, border: 0, borderRadius: 10, background: "var(--fc-surface-2)", color: "var(--fc-text)", fontSize: 22, fontWeight: 700 }}
                  >
                    +
                  </button>
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--fc-surface)", borderRadius: 12, padding: 4 }}>
                  <button
                    type="button"
                    aria-label="Decrease weight by 2.5 kg"
                    className="fc-press"
                    onClick={() => updateSet(safeExIdx, safeSetIdx, { weightKg: Math.max(0, Math.round((focusedSet.weightKg - 2.5) * 10) / 10) })}
                    style={{ width: 48, height: 48, border: 0, borderRadius: 10, background: "var(--fc-surface-2)", color: "var(--fc-text)", fontSize: 22, fontWeight: 700 }}
                  >
                    −
                  </button>
                  <span style={{ ...F.data, fontWeight: 700 }}>kg</span>
                  <button
                    type="button"
                    aria-label="Increase weight by 2.5 kg"
                    className="fc-press"
                    onClick={() => updateSet(safeExIdx, safeSetIdx, { weightKg: Math.round((focusedSet.weightKg + 2.5) * 10) / 10 })}
                    style={{ width: 48, height: 48, border: 0, borderRadius: 10, background: "var(--fc-surface-2)", color: "var(--fc-text)", fontSize: 22, fontWeight: 700 }}
                  >
                    +
                  </button>
                </div>
              </div>

              </>
              ) : (
                <SetEditor
                  tracking={trackingOf(focusedMeta)}
                  set={focusedSet}
                  onChange={(patch) => updateSet(safeExIdx, safeSetIdx, patch)}
                  onOpenTracker={focusedMeta && cardioKindFor(focusedMeta) ? () => void nav({ to: "/cardio", search: { kind: cardioKindFor(focusedMeta)!, title: focusedExercise.name } }) : undefined}
                />
              )}

              <div style={{ display: "flex", justifyContent: "center", paddingTop: 4 }}>
                <button
                  key={tickPopKey}
                  type="button"
                  aria-label={focusedSet.done ? "Mark set not done" : "Complete set"}
                  aria-pressed={focusedSet.done}
                  onClick={completeCurrentSet}
                  className={`fc-press${tickPopKey > 0 ? " fc-tick-pop" : ""}`}
                  style={{
                    width: 72,
                    height: 72,
                    minHeight: 72,
                    borderRadius: 999,
                    border: 0,
                    background: "#5802ae",
                    color: "#ffffff",
                    boxShadow: "0 12px 30px -8px rgba(88, 2, 174, 0.55)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <CheckIcon size={32} color="#ffffff" />
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section style={card}>
            <p style={{ ...F.body, margin: 0 }}>No exercises left in this session.</p>
            <button type="button" className="fc-btn" onClick={() => setAddOpen(true)}>Add exercise</button>
          </section>
        )}

        <section style={{ ...card, gap: 12 }} aria-label="Session sets and exercises">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ ...F.title, fontSize: 18, margin: 0 }}>Up next</h3>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              style={{ minHeight: 44, border: 0, background: "transparent", color: "var(--fc-accent-text)", fontSize: 14, fontWeight: 600 }}
            >
              + Add exercise
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {exercises.map((ex, exIdx) => (
              <div
                key={`${ex.exerciseId}-${exIdx}`}
                style={{
                  padding: 12,
                  borderRadius: 12,
                  background: exIdx === safeExIdx ? "var(--fc-accent-soft)" : "var(--fc-surface-2)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setFocusExIdx(exIdx);
                      const firstOpen = ex.sets.findIndex((st) => !st.done);
                      setFocusSetIdx(firstOpen >= 0 ? firstOpen : 0);
                    }}
                    style={{ flex: 1, minWidth: 0, minHeight: 44, border: 0, background: "transparent", padding: 0, textAlign: "left", color: "var(--fc-text)", fontWeight: 700, fontSize: 16 }}
                  >
                    {ex.name}
                  </button>
                  <button
                    type="button"
                    aria-label={`Options for ${ex.name}`}
                    onClick={() => setMenuTarget({ exIdx })}
                    style={{ width: 44, height: 44, minHeight: 44, borderRadius: 10, border: 0, background: "transparent", color: "var(--fc-text-muted)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                  >
                    <MoreHorizontalIcon size={18} />
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {ex.sets.map((st, setIdx) => {
                    const isFocused = exIdx === safeExIdx && setIdx === safeSetIdx;
                    return (
                      <div
                        key={setIdx}
                        onTouchStart={(e) => {
                          const t = e.touches[0];
                          if (t) swipeStart.current = { x: t.clientX, y: t.clientY };
                        }}
                        onTouchEnd={(e) => {
                          const t = e.changedTouches[0];
                          if (!t || !swipeStart.current) return;
                          const dx = t.clientX - swipeStart.current.x;
                          const dy = Math.abs(t.clientY - swipeStart.current.y);
                          swipeStart.current = null;
                          if (dx < -60 && dy < 40) handleDeleteSet(exIdx, setIdx);
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
                          padding: "4px 8px",
                          borderRadius: 10,
                          background: isFocused ? "var(--fc-surface)" : "transparent",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setFocusExIdx(exIdx);
                            setFocusSetIdx(setIdx);
                          }}
                          style={{
                            flex: 1,
                            minHeight: 44,
                            border: 0,
                            background: "transparent",
                            padding: 0,
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            textAlign: "left",
                            color: st.done ? "var(--fc-text-muted)" : "var(--fc-text)",
                          }}
                        >
                          <span style={{ ...F.data, fontWeight: 700, width: 44 }}>Set {setIdx + 1}</span>
                          <span style={{ ...F.data, fontSize: 14, fontWeight: 600 }}>
                            {setLabel(st, trackingOf(resolveExerciseMeta(ex.exerciseId, ex.name)))}
                          </span>
                          {st.done && <CheckIcon size={16} color="var(--fc-accent-text)" />}
                        </button>
                        <button
                          type="button"
                          aria-label={`Set ${setIdx + 1} options`}
                          onClick={() => setMenuTarget({ exIdx, setIdx })}
                          style={{ width: 44, height: 44, minHeight: 44, border: 0, borderRadius: 8, background: "transparent", color: "var(--fc-text-muted)", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                        >
                          <MoreHorizontalIcon size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {(restRemaining > 0 || totalSetsDone > 0) && (
        <div
          data-testid="workout-bottom-bar"
          style={{
            position: "fixed",
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 35,
            background: "var(--fc-surface)",
            borderTop: "1px solid var(--fc-border)",
            padding: "10px 16px max(14px, env(safe-area-inset-bottom))",
          }}
        >
        <div style={{ maxWidth: 560, margin: "0 auto", display: "flex", flexDirection: "column", gap: 10 }}>
          {restRemaining > 0 && (
            <div
              role="status"
              aria-live="polite"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                background: "var(--fc-surface-2)",
                borderRadius: 12,
                padding: "8px 12px",
              }}
            >
              <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <TimerIcon size={18} color="var(--fc-accent-text)" />
                <span style={{ ...F.data, fontSize: 16, fontWeight: 700 }}>Rest {formatClock(restRemaining)}</span>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="fc-btn-secondary"
                  style={{ height: 44, minHeight: 44, padding: "0 12px", fontSize: 14 }}
                  onClick={() => setRestTimer((t) => addRestTime(t, 15, Date.now()))}
                >
                  +15s
                </button>
                <button
                  type="button"
                  className="fc-btn-secondary"
                  style={{ height: 44, minHeight: 44, padding: "0 12px", fontSize: 14 }}
                  onClick={() => setRestTimer(skipRestTimer())}
                >
                  Skip
                </button>
              </div>
            </div>
          )}

          {totalSetsDone > 0 && (
            <button type="button" className="fc-btn" style={{ width: "100%" }} onClick={finishWorkout}>
              Finish workout
            </button>
          )}
        </div>
        </div>
      )}

      <ExerciseHowToSheet exercise={howTo} open={Boolean(howTo)} onClose={() => setHowTo(null)} />

      <SwapExerciseSheet
        open={swapIdx !== null}
        currentExerciseId={swapIdx !== null ? (exercises[swapIdx]?.exerciseId ?? "") : ""}
        currentName={swapIdx !== null ? (exercises[swapIdx]?.name ?? "") : ""}
        onClose={() => setSwapIdx(null)}
        onConfirm={(rep, scope) => {
          if (swapIdx !== null) applySwap(swapIdx, rep, scope);
        }}
      />

      <Sheet
        open={menuTarget !== null}
        onClose={() => setMenuTarget(null)}
        title={menuTarget !== null ? (exercises[menuTarget.exIdx]?.name ?? "Options") : "Options"}
      >
        {menuTarget !== null && exercises[menuTarget.exIdx] && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <button
              type="button"
              className="fc-btn-secondary"
              onClick={() => {
                const ex = exercises[menuTarget.exIdx];
                const meta = ex ? resolveExerciseMeta(ex.exerciseId, ex.name) : undefined;
                setMenuTarget(null);
                if (meta) setHowTo(meta);
              }}
            >
              How to do this exercise
            </button>
            <button
              type="button"
              className="fc-btn-secondary"
              onClick={() => {
                const idx = menuTarget.exIdx;
                setMenuTarget(null);
                setSwapIdx(idx);
              }}
            >
              Swap exercise
            </button>
            <button
              type="button"
              className="fc-btn-secondary"
              onClick={() => {
                addSet(menuTarget.exIdx);
                setMenuTarget(null);
                toast.success("Set added");
              }}
            >
              Add set
            </button>
            {menuTarget.setIdx !== undefined && (
              <button
                type="button"
                className="fc-btn-secondary"
                style={{ color: "var(--fc-danger)", borderColor: "var(--fc-danger)" }}
                onClick={() => handleDeleteSet(menuTarget.exIdx, menuTarget.setIdx!)}
              >
                Delete set {menuTarget.setIdx + 1}
              </button>
            )}
            <button
              type="button"
              className="fc-btn-secondary"
              style={{ color: "var(--fc-danger)", borderColor: "var(--fc-danger)" }}
              onClick={() => handleDeleteExercise(menuTarget.exIdx)}
            >
              Delete exercise
            </button>
          </div>
        )}
      </Sheet>

      <Sheet open={addOpen} onClose={() => setAddOpen(false)} title="Add exercise" sidePanel>
        <ExerciseBrowser onPick={addExerciseFromLibrary} pickLabel="Add" />
      </Sheet>
    </div>
  );
}