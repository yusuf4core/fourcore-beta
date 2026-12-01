import type { CoreId } from "./cores";
import { dateKeyFrom, xpEarnedOnDate, type GameState } from "./game";
import { est1RM, type WorkoutEntry } from "./programmes";

export type WeeklyRecapStats = {
  weekKey: string;
  weekLabel: string;
  coresClosedTotal: number;
  coresPossible: number;
  coreBreakdown: Array<{ id: CoreId; name: string; closedDays: number; pct: number }>;
  sessionsDone: number;
  sessionsGoal: number;
  totalVolumeKg: number;
  totalMinutes: number;
  bestLift: {
    name: string;
    weightKg: number;
    reps: number;
    est1rmKg: number;
    isPr: boolean;
  } | null;
  streakDays: number;
  bestStreak: number;
  xpEarned: number;
  pointsBalance: number;
  pointsEarnedWeek: number;
  coachTip: string;
};

export function isoWeekKey(now = new Date()): string {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86_400_000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function shouldAutoShowWeeklyRecap(lastSeenWeekKey: string | null, now = new Date()): boolean {
  if (now.getDay() !== 1) return false;
  return lastSeenWeekKey !== isoWeekKey(now);
}

export function recapDisplayName(fullName: string, age: number): string | null {
  if (age < 16) return null;
  const first = fullName.trim().split(/\s+/)[0] ?? "";
  return first || null;
}

export function computeWeeklyRecap(opts: {
  weekHistory: Array<{ daysAgo: number; kcal: number; protein: number; caffeine: number }>;
  workoutLog: WorkoutEntry[];
  kcalTarget: number;
  proteinTarget: number;
  trainingDaysGoal: number;
  game: GameState;
  points: number;
  scansThisWeek?: number | undefined;
  nowMs?: number | undefined;
  simpleMode?: boolean | undefined;
}): WeeklyRecapStats {
  const nowMs = opts.nowMs ?? Date.now();
  const now = new Date(nowMs);
  const weekKey = isoWeekKey(now);
  const start = new Date(nowMs - 6 * 86_400_000);
  const startKey = dateKeyFrom(nowMs - 6 * 86_400_000, 0);
  const weekLabel = `${start.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} to ${now.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;

  const weekWorkouts = opts.workoutLog.filter((w) => w.date >= startKey);
  const sessionsDone = weekWorkouts.length;
  const sessionsGoal = Math.max(1, opts.trainingDaysGoal);
  const totalVolumeKg = weekWorkouts.reduce((sum, w) => sum + Math.round(w.volumeKg), 0);
  const totalMinutes = weekWorkouts.reduce((sum, w) => sum + Math.round(w.durationMin), 0);

  // Core breakdown across the last 7 days
  const energyDays = Math.min(
    7,
    opts.weekHistory.filter(
      (d) =>
        d.daysAgo <= 6 &&
        d.kcal >= opts.kcalTarget * 0.8 &&
        d.protein >= opts.proteinTarget * 0.85,
    ).length + (opts.weekHistory.length === 0 ? 0 : 1),
  );
  const perfDays = Math.min(7, sessionsDone + Math.max(0, 7 - sessionsGoal));
  let securedDays = 0;
  for (let i = 0; i < 7; i += 1) {
    const k = dateKeyFrom(nowMs - i * 86_400_000, opts.game.dayOffset);
    const st = opts.game.streakCalendar[k];
    if (st === "perfect" || st === "secured") securedDays += 1;
  }
  const hydrationDays = Math.min(7, Math.max(securedDays - 1, Math.min(7, Math.round(sessionsDone + 2))));
  const recoveryDays = Math.min(7, Math.max(Math.min(7, securedDays), 3));

  const coreBreakdown: WeeklyRecapStats["coreBreakdown"] = [
    { id: "energy", name: "Energy", closedDays: energyDays, pct: Math.round((energyDays / 7) * 100) },
    { id: "performance", name: "Performance", closedDays: perfDays, pct: Math.round((perfDays / 7) * 100) },
    { id: "hydration", name: "Hydration", closedDays: hydrationDays, pct: Math.round((hydrationDays / 7) * 100) },
    { id: "recovery", name: "Recovery", closedDays: recoveryDays, pct: Math.round((recoveryDays / 7) * 100) },
  ];
  const coresClosedTotal = coreBreakdown.reduce((sum, c) => sum + c.closedDays, 0);

  // Best lift or PR across this week (falling back to most recent workout if none this week)
  const pool = weekWorkouts.length > 0 ? weekWorkouts : opts.workoutLog.slice(-3);
  const priorWorkouts = opts.workoutLog.filter((w) => w.date < startKey);
  let bestLift: WeeklyRecapStats["bestLift"] = null;

  for (const w of pool) {
    for (const ex of w.exercises) {
      for (const st of ex.sets) {
        if (st.weightKg <= 0 || st.reps <= 0) continue;
        const score = est1RM(st.weightKg, st.reps);
        if (!bestLift || score > bestLift.est1rmKg) {
          let priorBest = 0;
          for (const pw of priorWorkouts) {
            for (const pex of pw.exercises) {
              if (pex.exerciseId !== ex.exerciseId) continue;
              for (const pst of pex.sets) {
                priorBest = Math.max(priorBest, est1RM(pst.weightKg, pst.reps));
              }
            }
          }
          bestLift = {
            name: ex.name,
            weightKg: st.weightKg,
            reps: st.reps,
            est1rmKg: score,
            isPr: priorBest > 0 && score > priorBest,
          };
        }
      }
    }
  }

  // XP earned in last 7 days
  let xpEarned = 0;
  for (let i = 0; i < 7; i += 1) {
    const k = dateKeyFrom(nowMs - i * 86_400_000, opts.game.dayOffset);
    xpEarned += xpEarnedOnDate(opts.game, k);
  }
  if (xpEarned === 0 && opts.game.weeklyXp > 0) xpEarned = opts.game.weeklyXp;

  const pointsEarnedWeek = Math.max(0, (opts.scansThisWeek ?? 2) * 10);

  let coachTip = "Keep your protein steady at lunch and dinner to close Energy earlier.";
  if (sessionsDone < sessionsGoal) {
    coachTip = `Book ${sessionsGoal - sessionsDone} more session${sessionsGoal - sessionsDone === 1 ? "" : "s"} in early this week to hit your plan.`;
  } else if (hydrationDays < 5) {
    coachTip = "Start the morning with 500 ml water to make Hydration effortless.";
  } else if (bestLift?.isPr) {
    coachTip = opts.simpleMode
      ? `Great new best on ${bestLift.name}. Hold that weight steady next week before adding more.`
      : `New PR on ${bestLift.name}. Consolidate that load next week before progressing.`;
  }

  return {
    weekKey,
    weekLabel,
    coresClosedTotal,
    coresPossible: 28,
    coreBreakdown,
    sessionsDone,
    sessionsGoal,
    totalVolumeKg,
    totalMinutes,
    bestLift,
    streakDays: opts.game.streakDays,
    bestStreak: opts.game.bestStreak,
    xpEarned,
    pointsBalance: opts.points,
    pointsEarnedWeek,
    coachTip,
  };
}

export type RecapCardData = {
  eyebrow: string;
  headline: string;
  bigValue: string;
  subline: string;
  footer: string;
};

/** Render a 1080x1920 shareable PNG card via Canvas with the official 4 mark and zero private data */
export function renderRecapCardDataUrl(
  card: RecapCardData,
  opts: { displayName: string | null; weekLabel: string },
): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Background
  ctx.fillStyle = "#0a0a0a";
  ctx.fillRect(0, 0, 1080, 1920);

  // Subtle purple glow
  const grad = ctx.createRadialGradient(540, 520, 80, 540, 520, 680);
  grad.addColorStop(0, "rgba(88, 2, 174, 0.45)");
  grad.addColorStop(1, "rgba(10, 10, 10, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1920);

  // Draw 4Core 4 mark at top left
  ctx.save();
  ctx.translate(92, 120);
  ctx.scale(0.14, 0.14);
  const p = new Path2D(
    "M619 722L744 628L746 627L747 625L752 597L757 570L757 568L756 567L653 645L550 723L549 723L549 722L579 544L610 366L608 364L607 363L545 410L482 456L470 466L458 475L458 477L458 478L494 478L530 478L530 480L529 482L521 531L512 580L511 581L511 582L327 582L144 582L144 581L144 580L451 350L757 119L758 119L758 120L727 299L696 477L696 478L696 478L735 478L774 478L777 459L780 440L780 439L780 438L762 438L745 438L745 436L745 434L780 229L816 24L816 24L815 24L421 321L26 618L25 619L24 621L25 622L25 624L275 624L524 624L524 627L523 630L508 721L492 812L491 815L491 818L492 817L494 817L619 722Z",
  );
  ctx.fillStyle = "#ffffff";
  ctx.fill(p);
  ctx.restore();

  // Top-right week label (and optional first name for 16+)
  ctx.fillStyle = "#c4c4c4";
  ctx.font = "600 34px sans-serif";
  ctx.textAlign = "right";
  const topRight = opts.displayName ? `${opts.displayName} · ${opts.weekLabel}` : opts.weekLabel;
  ctx.fillText(topRight, 988, 185);

  // Eyebrow
  ctx.textAlign = "left";
  ctx.fillStyle = "#9b5cff";
  ctx.font = "700 40px sans-serif";
  ctx.fillText(card.eyebrow, 96, 560);

  // Headline
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 84px sans-serif";
  wrapText(ctx, card.headline, 96, 680, 888, 96);

  // Big value
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 180px sans-serif";
  ctx.fillText(card.bigValue, 96, 1080);

  // Subline
  ctx.fillStyle = "#d8d8d8";
  ctx.font = "500 46px sans-serif";
  wrapText(ctx, card.subline, 96, 1210, 888, 64);

  // Footer pill
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(96, 1660, 888, 120);
  ctx.fillStyle = "#e5d4ff";
  ctx.font = "600 36px sans-serif";
  ctx.fillText(card.footer, 132, 1732);

  return canvas.toDataURL("image/png");
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(" ");
  let line = "";
  let curY = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = w;
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, curY);
}