import { nextReward, nowTime, todayKey } from "./data";
import { computeReadiness, est1RM, getWeekSchedule, programmeById, type ReadinessMetrics, type WorkoutEntry } from "./programmes";
import type { DailyTargets, UserProfile } from "./goals";
import type { Nutrients } from "./foods";
import { loadLabel, recoveryStatus, sessionDisplayName } from "./simple";
import { isUnder16, normalizeMealType, useDemo, useTodayTotals, userAge, type DaySummary, type MealType } from "./store";

export type CoachContextPayload = {
  name: string;
  age: number;
  under16: boolean;
  under18: boolean;
  simpleMode: boolean;
  sex: string;
  heightCm: number;
  weightKg: number;
  goal: string;
  diet: string;
  activity: string;
  trainingDays: number;
  isTrainingDay: boolean;
  currentTime: string;
  localHour: number;
  timeOfDay: "morning" | "afternoon" | "evening";
  consumed: {
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
    fibre: number;
    sodium: number;
    potassium: number;
    waterMl: number;
    caffeine: number;
    creatine: number;
  };
  target: {
    kcal: number;
    protein: number;
    carbs: number;
    fat: number;
    fibre: number;
    waterMl: number;
    caffeineCap: number;
    creatine: number;
  };
  remaining: {
    kcal: number;
    kcalDelta: number;
    protein: number;
    carbs: number;
    fat: number;
    waterMl: number;
    caffeine: number;
    creatine: number;
  };
  status: {
    kcal_hit: boolean;
    protein_hit: boolean;
    carbs_hit: boolean;
    fat_hit: boolean;
    water_hit: boolean;
    creatine_hit: boolean;
    caffeine_over_cap: boolean;
    after_caffeine_cutoff: boolean;
    can_have_high_stim: boolean;
    can_have_low_stim: boolean;
    can_have_non_stim: boolean;
  };
  from4Core: { protein: number; caffeine: number; creatine: number };
  weekAvg: { kcal: number; protein: number; caffeine: number };
  sessions: {
    doneThisWeek: number;
    plannedThisWeek: number;
    loggedToday: boolean;
    nextSessionId: string;
    nextSessionTitle: string;
    nextSessionTime: string | null;
    nextSessionMinutes: number;
    nextSessionLoad: string;
    programmeName: string;
    programmeWeek: number;
    hasTweak: boolean;
  };
  stalledLift: { id: string; label: string; best1rm: number } | null;
  nextReward: { title: string; at: number; remainingPts: number };
  sessionPreferences: string[];
  readiness: { score: number; label: string; sleepHours: number; restingHr: number; hrvMs: number };
  recentWorkouts: Array<{ date: string; title: string; volumeKg: number; topSet: string }>;
};

export type MealSuggestion = {
  name: string;
  meal: MealType;
  servingLabel: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  caffeine: number;
  estimate?: boolean | undefined;
  items?: string[] | undefined;
};

export type ReminderSuggestion = {
  title: string;
  body: string;
  time: string;
  route: "/today" | "/intake" | "/train" | "/coach" | "/rewards" | "/offers";
};

export type WorkoutTweakSuggestion = {
  kind: "lighter" | "swap";
  title: string;
  detail: string;
  dayId: string;
  exerciseId?: string | undefined;
  swapTo?: string | undefined;
};

export type WaterSuggestion = {
  ml: number;
  label: string;
};

export type CanSuggestion = {
  skuId: string;
  reason: string;
};

export type ParsedCoachReply = {
  cleanText: string;
  meal: MealSuggestion | null;
  reminder: ReminderSuggestion | null;
  workoutTweak: WorkoutTweakSuggestion | null;
  water: WaterSuggestion | null;
  can: CanSuggestion | null;
  quickReplies: string[];
  followUps: string[];
};

const MAIN_LIFTS = [
  { id: "back-squat", label: "Back Squat" },
  { id: "bench-press", label: "Bench Press" },
  { id: "rdl", label: "Romanian Deadlift" },
  { id: "ohp", label: "Overhead Press" },
];

export function plainEffortFromRpe(rpe: number): string {
  if (rpe >= 9.5) return "all-out effort";
  if (rpe >= 8.5) return "very hard, 1 rep left";
  if (rpe >= 7.5) return "hard but you had 2 reps left";
  if (rpe >= 6.5) return "solid effort, 3 reps left";
  return "light and controlled";
}

function findStalledLift(workoutLog: WorkoutEntry[]): { id: string; label: string; best1rm: number } | null {
  for (const lift of MAIN_LIFTS) {
    const points = workoutLog
      .map((w) => {
        const ex = w.exercises.find((e) => e.exerciseId === lift.id);
        if (!ex || ex.sets.length === 0) return null;
        return Math.max(...ex.sets.map((s) => est1RM(s.weightKg, s.reps)));
      })
      .filter((v): v is number => v !== null && v > 0);
    if (points.length >= 2) {
      const last = points[points.length - 1]!;
      const prev = points[points.length - 2]!;
      if (last <= prev) return { id: lift.id, label: lift.label, best1rm: Math.max(...points) };
    }
  }
  return null;
}

export function parseTimeMinutes(hhmm: string | null | undefined): number | null {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return null;
  const [h, m] = hhmm.split(":").map(Number);
  if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export function defaultMealSlotForTime(hour: number, sessionTime: string | null): MealType {
  const nowMins = hour * 60;
  const sessMins = parseTimeMinutes(sessionTime);
  if (sessMins !== null) {
    const diff = sessMins - nowMins;
    if (diff >= 0 && diff <= 150) return "before-training";
    if (diff < 0 && diff >= -120) return "after-training";
  }
  if (hour < 11) return "breakfast";
  if (hour < 15) return "lunch";
  if (hour >= 17) return "dinner";
  return "snacks";
}

export function buildCoachContext(args: {
  name: string;
  age: number;
  under16: boolean;
  simpleMode?: boolean;
  profile: UserProfile;
  isTrainingDay: boolean;
  targets: DailyTargets;
  today: Nutrients;
  from4Core: Nutrients;
  waterMl: number;
  weekHistory: DaySummary[];
  programmeId: string;
  programmeWeek: number;
  readiness: ReadinessMetrics;
  workoutLog: WorkoutEntry[];
  usualTrainingTime: string;
  sessionTimes: Record<string, string>;
  hasTweakForDay?: (dayId: string) => boolean;
  points: number;
  foundersClaimed: number;
  sessionPreferences: string[];
}): CoachContextPayload {
  const prog = programmeById(args.programmeId);
  const simpleMode = args.simpleMode ?? true;
  const schedule = getWeekSchedule(prog, args.workoutLog, args.programmeWeek);
  const nextDay = schedule.todaySession ?? schedule.nextSession;
  const rd = computeReadiness(args.readiness);
  const todayStr = todayKey();
  const loggedToday = args.workoutLog.some((w) => w.date === todayStr);
  const now = new Date();
  const localHour = now.getHours();
  const currentTime = nowTime();
  const timeOfDay: "morning" | "afternoon" | "evening" =
    localHour < 12 ? "morning" : localHour < 17 ? "afternoon" : "evening";

  const nextSessionTime = args.sessionTimes[nextDay.id] ?? (args.usualTrainingTime || null);

  const allKcal = [...args.weekHistory.map((d) => d.kcal), args.today.kcal];
  const allProt = [...args.weekHistory.map((d) => d.protein), args.today.protein];
  const allCaf = [...args.weekHistory.map((d) => d.caffeine), args.today.caffeine];
  const avg = (arr: number[]) => Math.round(arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length));

  const recentWorkouts = [...args.workoutLog]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3)
    .map((w) => {
      const firstEx = w.exercises[0];
      const top = firstEx?.sets[0];
      return {
        date: w.date,
        title: sessionDisplayName(w.dayId, w.title, simpleMode),
        volumeKg: w.volumeKg,
        topSet:
          firstEx && top
            ? `${firstEx.name} ${top.weightKg}kg x ${top.reps}${simpleMode ? ` (${plainEffortFromRpe(top.rpe)})` : ` @ RPE ${top.rpe}`}`
            : "Completed",
      };
    });

  const consumed = {
    kcal: Math.round(args.today.kcal),
    protein: Math.round(args.today.protein),
    carbs: Math.round(args.today.carbs),
    fat: Math.round(args.today.fat),
    fibre: Math.round(args.today.fibre),
    sodium: Math.round(args.today.sodium),
    potassium: Math.round(args.today.potassium),
    waterMl: Math.round(args.waterMl),
    caffeine: Math.round(args.today.caffeine),
    creatine: Math.round(args.today.creatine * 10) / 10,
  };

  const target = {
    kcal: args.targets.kcal,
    protein: args.targets.protein,
    carbs: args.targets.carbs,
    fat: args.targets.fat,
    fibre: args.targets.fibre,
    waterMl: args.targets.waterMl,
    caffeineCap: args.targets.caffeineCap,
    creatine: args.targets.creatine,
  };

  const remaining = {
    kcal: Math.max(0, target.kcal - consumed.kcal),
    kcalDelta: target.kcal - consumed.kcal,
    protein: Math.max(0, target.protein - consumed.protein),
    carbs: Math.max(0, target.carbs - consumed.carbs),
    fat: Math.max(0, target.fat - consumed.fat),
    waterMl: Math.max(0, target.waterMl - consumed.waterMl),
    caffeine: Math.max(0, target.caffeineCap - consumed.caffeine),
    creatine: Math.max(0, Math.round((target.creatine - consumed.creatine) * 10) / 10),
  };

  const under18 = args.age < 18;
  const afterCutoff = localHour >= 16;
  const status = {
    kcal_hit: consumed.kcal >= target.kcal * 0.95,
    protein_hit: consumed.protein >= target.protein,
    carbs_hit: consumed.carbs >= target.carbs * 0.95,
    fat_hit: consumed.fat >= target.fat * 0.95,
    water_hit: consumed.waterMl >= target.waterMl,
    creatine_hit: consumed.creatine >= 3,
    caffeine_over_cap: consumed.caffeine >= target.caffeineCap,
    after_caffeine_cutoff: afterCutoff,
    can_have_high_stim: !args.under16 && !under18 && !afterCutoff && consumed.caffeine + 180 <= target.caffeineCap,
    can_have_low_stim: !args.under16 && !under18 && !afterCutoff && consumed.caffeine + 60 <= target.caffeineCap,
    can_have_non_stim: true,
  };

  const reward = nextReward(args.points, args.foundersClaimed);

  return {
    name: args.name,
    age: args.age,
    under16: args.under16,
    under18,
    simpleMode,
    sex: args.profile.sex,
    heightCm: args.profile.heightCm,
    weightKg: args.profile.weightKg,
    goal: args.profile.goal,
    diet: args.profile.diet,
    activity: args.profile.activity,
    trainingDays: args.profile.trainingDays,
    isTrainingDay: args.isTrainingDay,
    currentTime,
    localHour,
    timeOfDay,
    consumed,
    target,
    remaining,
    status,
    from4Core: {
      protein: Math.round(args.from4Core.protein),
      caffeine: args.from4Core.caffeine,
      creatine: args.from4Core.creatine,
    },
    weekAvg: {
      kcal: avg(allKcal),
      protein: avg(allProt),
      caffeine: avg(allCaf),
    },
    sessions: {
      doneThisWeek: schedule.doneCount,
      plannedThisWeek: prog.days.length,
      loggedToday,
      nextSessionId: nextDay.id,
      nextSessionTitle: sessionDisplayName(nextDay.id, nextDay.title, simpleMode),
      nextSessionTime,
      nextSessionMinutes: nextDay.estMinutes,
      nextSessionLoad: loadLabel(nextDay.load, simpleMode),
      programmeName: prog.name,
      programmeWeek: args.programmeWeek,
      hasTweak: args.hasTweakForDay ? args.hasTweakForDay(nextDay.id) : false,
    },
    stalledLift: findStalledLift(args.workoutLog),
    nextReward: {
      title: reward.title,
      at: reward.at,
      remainingPts: reward.remaining,
    },
    sessionPreferences: args.sessionPreferences,
    readiness: {
      score: rd.score,
      label: simpleMode ? `Recovery: ${recoveryStatus(rd.score)}` : rd.label,
      sleepHours: args.readiness.sleepHours,
      restingHr: args.readiness.restingHr,
      hrvMs: args.readiness.hrvMs,
    },
    recentWorkouts,
  };
}

export function useCoachContext(): CoachContextPayload {
  const s = useDemo();
  const { total, from4Core, waterMl, targets } = useTodayTotals();
  const today = todayKey();
  const prefs = s.coachSessionPrefs.date === today ? s.coachSessionPrefs.items : [];
  return buildCoachContext({
    name: s.name,
    age: userAge(s.dob),
    under16: isUnder16(s.dob),
    simpleMode: !s.advancedStats,
    profile: s.profile,
    isTrainingDay: s.isTrainingDay,
    targets,
    today: total,
    from4Core,
    waterMl,
    weekHistory: s.weekHistory,
    programmeId: s.programmeId,
    programmeWeek: s.programmeWeek,
    readiness: s.readiness,
    workoutLog: s.workoutLog,
    usualTrainingTime: s.usualTrainingTime,
    sessionTimes: s.sessionTimes,
    hasTweakForDay: (dayId) => Boolean(s.workoutTweaks[dayId] && s.workoutTweaks[dayId]?.date === today),
    points: s.points,
    foundersClaimed: s.foundersClaimed,
    sessionPreferences: prefs,
  });
}

const round10 = (n: number) => Math.round(n / 10) * 10;
const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);

export function sanitisePlainText(text: string): string {
  return text
    .replace(/^[-*•\d.)\s#]+/, "")
    .replace(/\*\*/g, "")
    .replace(/__/g, "")
    .replace(/`/g, "")
    .replace(/(^|\s)\*(?!\s)|(?<!\s)\*(\s|$|[.,!?;:])/g, "$1$2")
    .replace(/—/g, ", ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function sanitiseCoachMarkdown(text: string): string {
  return text
    .replace(/—/g, ", ")
    .split("\n")
    .map((raw) => {
      let line = raw.replace(/^\s*#{1,6}\s+/, "");
      // Remove unmatched ** on a line so stray bold markers never leak to the UI
      const doubleStars = line.match(/\*\*/g);
      if (doubleStars && doubleStars.length % 2 === 1) {
        const trimmed = line.trim();
        if (trimmed.endsWith("**") && !trimmed.startsWith("**")) {
          line = line.replace(/\*\*\s*$/, "");
        } else if (trimmed.startsWith("**") && !trimmed.endsWith("**")) {
          line = line.replace(/^\s*\*\*/, "");
        } else {
          line = line.replace(/\*\*/g, "");
        }
      }
      // Strip empty bold markers or stray backticks
      line = line.replace(/\*\*\s*\*\*/g, "").replace(/`/g, "");
      return line;
    })
    .join("\n")
    .trim();
}

function formatClockMinutes(totalMins: number): string {
  const wrapped = ((totalMins % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function buildRulesBriefing(ctx: CoachContextPayload): string[] {
  const eatenKcal = round10(ctx.consumed.kcal).toLocaleString("en-GB");
  const targetKcal = round10(ctx.target.kcal).toLocaleString("en-GB");
  const protLeft = ctx.remaining.protein;
  const waterLeftL = (ctx.remaining.waterMl / 1000).toFixed(1);
  const sessionTime = ctx.sessions.nextSessionTime;

  let b1: string;
  if (ctx.status.protein_hit && ctx.status.kcal_hit) {
    b1 = `You're right on target at ${eatenKcal} of ${targetKcal} kcal with ${ctx.consumed.protein}g protein banked.`;
  } else if (protLeft > 0) {
    const mealsLeft = ctx.localHour < 12 ? 2 : 1;
    const perMeal = round5(protLeft / mealsLeft);
    b1 =
      mealsLeft === 2
        ? `Fuel: ${eatenKcal} of ${targetKcal} kcal logged. Plan lunch and dinner with about ${perMeal}g protein each.`
        : `Fuel: ${eatenKcal} of ${targetKcal} kcal logged with about ${round5(protLeft)}g protein to go. One balanced dinner closes it.`;
  } else {
    b1 = `Fuel: protein is done at ${ctx.consumed.protein}g. Add roughly ${round10(ctx.remaining.kcal)} kcal of carbs and veg across your next meals.`;
  }

function isCardioSessionTitle(title: string): boolean {
  return /\b(run|cardio|bike|cycle|row|swim|interval|tempo|zone 2|erg)\b/i.test(title);
}

function cardioTrainingCue(title: string): string {
  if (/\b(fast|threshold|interval|tempo)\b/i.test(title)) {
    return "Keep the 1 km reps hard but steady, you should be able to say a few words.";
  }
  return "Keep the pace easy and steady, you should be able to hold a short conversation.";
}

  const b2 = ctx.sessions.loggedToday
    ? `Training: session banked (${ctx.sessions.doneThisWeek}/${ctx.sessions.plannedThisWeek} this week). Keep the rest of today light.`
    : sessionTime
      ? isCardioSessionTitle(ctx.sessions.nextSessionTitle)
        ? `Training: ${ctx.sessions.nextSessionTitle} is set for ${sessionTime}. ${cardioTrainingCue(ctx.sessions.nextSessionTitle)}`
        : ctx.simpleMode
          ? `Training: ${ctx.sessions.nextSessionTitle} is set for ${sessionTime}. Keep your top sets hard, with 2 reps left.`
          : `Training: ${ctx.sessions.nextSessionTitle} is set for ${sessionTime}. Hit your top sets at RPE 8 with clean reps.`
      : `Training: ${ctx.sessions.nextSessionTitle} is next (${ctx.sessions.doneThisWeek}/${ctx.sessions.plannedThisWeek} done). Set a time on Train to lock it in.`;

  const recoveryLead = ctx.simpleMode
    ? ctx.readiness.label
    : `Recovery: readiness is ${ctx.readiness.score}/100`;
  const b3 =
    ctx.status.after_caffeine_cutoff || ctx.consumed.caffeine >= 300
      ? `${recoveryLead}. Skip caffeine for the rest of today and drink about ${waterLeftL} L water to go.`
      : `${recoveryLead} after ${ctx.readiness.sleepHours}h sleep. About ${waterLeftL} L water to go today.`;

  return [b1, b2, b3];
}

export function buildStarterPrompts(ctx: CoachContextPayload): string[] {
  const prompts: string[] = [];
  if (ctx.localHour < 11) {
    prompts.push("Plan my fuel for today");
  }
  if (ctx.sessions.loggedToday) {
    prompts.push("Help me recover after today's session");
  } else if (ctx.sessions.nextSessionTime) {
    prompts.push(`Fuel me for my ${ctx.sessions.nextSessionTime} session`);
  } else {
    prompts.push(`Plan fuel for ${ctx.sessions.nextSessionTitle}`);
  }
  if (!ctx.status.protein_hit && ctx.remaining.protein >= 15) {
    prompts.push(`Close my ${ctx.remaining.protein}g protein gap`);
  } else if (!ctx.status.water_hit) {
    prompts.push("Check my hydration and macros today");
  } else {
    prompts.push("Am I on track with my macros today?");
  }
  if (ctx.readiness.score < 70) {
    prompts.push(ctx.simpleMode ? "Should I go lighter with low recovery today?" : `Should I go lighter at ${ctx.readiness.score} readiness?`);
  } else {
    prompts.push(`How close am I to ${ctx.nextReward.title}?`);
  }
  const fallbacks = [
    "Plan my fuel for today",
    "Build a quick high-protein dinner",
    "Should I push hard today?",
    "How is my week looking?",
  ];
  for (const f of fallbacks) {
    if (prompts.length >= 4) break;
    if (!prompts.includes(f)) prompts.push(f);
  }
  return prompts.slice(0, 4);
}

export function detectContradiction(text: string, ctx: CoachContextPayload): string | null {
  const lower = text.toLowerCase();
  if (!ctx.status.protein_hit && ctx.remaining.protein >= 10) {
    if (/(already |have |you've |you have )?(hit|met|reached|nailed|covered) (your )?(daily )?(protein|protein and creatine)/.test(lower)) {
      return `protein is NOT hit (${ctx.consumed.protein}g of ${ctx.target.protein}g, ${ctx.remaining.protein}g remaining)`;
    }
  }
  if (!ctx.status.kcal_hit && ctx.remaining.kcal >= 250) {
    if (/(already |have |you've |you have )?(hit|met|reached) (your )?(daily )?(calorie|kcal)/.test(lower)) {
      return `calories are NOT hit (${ctx.consumed.kcal} of ${ctx.target.kcal} kcal, ${ctx.remaining.kcal} kcal remaining)`;
    }
  }
  if (!ctx.status.creatine_hit && ctx.remaining.creatine >= 2) {
    if (/(already |have |you've |you have )?(hit|met|reached) (your )?(daily )?creatine/.test(lower)) {
      return `creatine is NOT hit (${ctx.consumed.creatine}g of ${ctx.target.creatine}g)`;
    }
  }
  if (!ctx.status.water_hit && ctx.remaining.waterMl >= 500) {
    if (/(already |have |you've |you have )?(hit|met|reached) (your )?(daily )?(water|hydration)/.test(lower)) {
      return `water is NOT hit (${ctx.consumed.waterMl}ml of ${ctx.target.waterMl}ml)`;
    }
  }
  return null;
}

export function buildRulesFallbackReply(ctx: CoachContextPayload): string {
  const kcalLeft = round10(ctx.remaining.kcal);
  const protLeft = ctx.remaining.protein;
  const waterLeft = (ctx.remaining.waterMl / 1000).toFixed(1);
  const slot = defaultMealSlotForTime(ctx.localHour, ctx.sessions.nextSessionTime);
  const veg = ctx.sessionPreferences.some((p) => /veg/i.test(p)) || ctx.diet === "vegetarian" || ctx.diet === "vegan";
  const mealName = veg ? "Tofu, Lentil & Rice Bowl" : "Chicken Breast, Rice & Greens";
  const mealProt = Math.min(55, Math.max(30, protLeft || 40));
  const mealKcal = Math.min(720, Math.max(450, Math.round(kcalLeft * 0.5) || 580));
  const nowMins = parseTimeMinutes(ctx.currentTime) ?? ctx.localHour * 60;
  const sessMins = parseTimeMinutes(ctx.sessions.nextSessionTime);
  let sessionLine = `- **Next session**: ${ctx.sessions.nextSessionTitle}. Set a session time so we can time your food.`;
  if (ctx.sessions.nextSessionTime && sessMins !== null) {
    const mealMins = sessMins - 90;
    const preMealTime = formatClockMinutes(mealMins);
    const minsUntilMeal = mealMins - nowMins;
    const timingCue =
      minsUntilMeal >= -15 && minsUntilMeal <= 30
        ? "Eat now before you lift."
        : `Eat at ${preMealTime} before you lift.`;
    sessionLine = `- **${ctx.sessions.nextSessionTime}**: ${ctx.sessions.nextSessionTitle}. ${timingCue}`;
  }

  return [
    `**You have ${kcalLeft} kcal and ${protLeft}g protein to go today.**`,
    "",
    `- **At ${ctx.currentTime}**: You're at ${ctx.consumed.kcal} of ${ctx.target.kcal} kcal and ${ctx.consumed.protein}g of ${ctx.target.protein}g protein.`,
    sessionLine,
    `- **Hydration**: About ${waterLeft}L water to go today.${ctx.status.after_caffeine_cutoff ? " Skip caffeine for the rest of today to protect sleep." : ""}`,
    "",
    "```meal-suggestion",
    JSON.stringify({
      name: mealName,
      meal: slot,
      servingLabel: "1 bowl (450g)",
      kcal: mealKcal,
      protein: mealProt,
      carbs: Math.round((mealKcal - mealProt * 4 - 14 * 9) / 4),
      fat: 14,
      caffeine: 0,
    }),
    "```",
    "```follow-ups",
    JSON.stringify(["Make it vegetarian", "Quicker option", "What about after training?"]),
    "```",
  ].join("\n");
}

export function extractSessionPreferences(userText: string): string[] {
  const found: string[] = [];
  const patterns: Array<[RegExp, string]> = [
    [/\bvegetarian\b/i, "Vegetarian today"],
    [/\bvegan\b/i, "Vegan today"],
    [/\bdairy[- ]?free\b/i, "Dairy-free"],
    [/\bgluten[- ]?free\b/i, "Gluten-free"],
    [/\bno caffeine\b|\bcaffeine[- ]?free\b|\bskip caffeine\b/i, "No caffeine today"],
    [/\bquick\b|\bno time\b|\bshort on time\b|\b10 min/i, "Quick meals only"],
    [/\bsore\b|\btired\b|\bfatigued\b/i, "Feeling sore/tired"],
    [/\blow carb\b/i, "Lower carb today"],
  ];
  for (const [re, label] of patterns) {
    if (re.test(userText)) found.push(label);
  }
  return found;
}

function extractJsonBlock<T>(text: string, tag: string): { nextText: string; value: T | null } {
  const re = new RegExp("```" + tag + "\\s*([\\s\\S]*?)```");
  const m = text.match(re);
  if (!m || !m[1]) return { nextText: text, value: null };
  const nextText = text.replace(re, "").trim();
  try {
    return { nextText, value: JSON.parse(m[1].trim()) as T };
  } catch {
    return { nextText, value: null };
  }
}

export function parseCoachReply(text: string, ctx?: CoachContextPayload): ParsedCoachReply {
  let work = text;
  const mealRes = extractJsonBlock<Partial<MealSuggestion>>(work, "meal-suggestion");
  work = mealRes.nextText;
  const remRes = extractJsonBlock<Partial<ReminderSuggestion>>(work, "reminder");
  work = remRes.nextText;
  const tweakRes = extractJsonBlock<Partial<WorkoutTweakSuggestion>>(work, "workout-tweak");
  work = tweakRes.nextText;
  const waterRes = extractJsonBlock<Partial<WaterSuggestion>>(work, "water");
  work = waterRes.nextText;
  const canRes = extractJsonBlock<Partial<CanSuggestion>>(work, "can");
  work = canRes.nextText;
  const qrRes = extractJsonBlock<unknown>(work, "quick-replies");
  work = qrRes.nextText;
  const fuRes = extractJsonBlock<unknown>(work, "follow-ups");
  work = fuRes.nextText;

  // Strip any incomplete trailing fenced block during streaming
  work = work.replace(/```(meal-suggestion|reminder|workout-tweak|water|can|quick-replies|follow-ups)[\s\S]*$/, "").trim();

  const validMeals: MealType[] = ["breakfast", "lunch", "dinner", "snacks", "before-training", "after-training"];
  let meal: MealSuggestion | null = null;
  if (mealRes.value?.name && typeof mealRes.value.kcal === "number") {
    const defaultSlot = ctx ? defaultMealSlotForTime(ctx.localHour, ctx.sessions.nextSessionTime) : "dinner";
    const normalized = normalizeMealType(mealRes.value.meal);
    const mealSlot = validMeals.includes(normalized) ? normalized : defaultSlot;
    meal = {
      name: String(mealRes.value.name),
      meal: mealSlot,
      servingLabel: String(mealRes.value.servingLabel || "1 serving"),
      kcal: Math.max(0, Math.round(mealRes.value.kcal)),
      protein: Math.max(0, Math.round(mealRes.value.protein ?? 0)),
      carbs: Math.max(0, Math.round(mealRes.value.carbs ?? 0)),
      fat: Math.max(0, Math.round(mealRes.value.fat ?? 0)),
      caffeine: Math.max(0, Math.round(mealRes.value.caffeine ?? 0)),
      ...(mealRes.value.estimate ? { estimate: true } : {}),
      ...(Array.isArray(mealRes.value.items) ? { items: mealRes.value.items.map(String) } : {}),
    };
  }

  let reminder: ReminderSuggestion | null = null;
  if (remRes.value?.title && remRes.value?.time) {
    const validRoutes = ["/today", "/intake", "/train", "/coach", "/rewards", "/offers"] as const;
    const route = validRoutes.includes(remRes.value.route as (typeof validRoutes)[number])
      ? (remRes.value.route as ReminderSuggestion["route"])
      : "/intake";
    reminder = {
      title: String(remRes.value.title),
      body: String(remRes.value.body || remRes.value.title),
      time: String(remRes.value.time),
      route,
    };
  }

  let workoutTweak: WorkoutTweakSuggestion | null = null;
  if (tweakRes.value?.title) {
    workoutTweak = {
      kind: tweakRes.value.kind === "swap" ? "swap" : "lighter",
      title: String(tweakRes.value.title),
      detail: String(tweakRes.value.detail || "Adjusted for today's readiness."),
      dayId: String(tweakRes.value.dayId || ctx?.sessions.nextSessionId || "ul-lower-a"),
      ...(tweakRes.value.exerciseId ? { exerciseId: String(tweakRes.value.exerciseId) } : {}),
      ...(tweakRes.value.swapTo ? { swapTo: String(tweakRes.value.swapTo) } : {}),
    };
  }

  let water: WaterSuggestion | null = null;
  if (waterRes.value && typeof waterRes.value.ml === "number" && waterRes.value.ml > 0) {
    const ml = Math.min(1000, Math.max(200, Math.round(waterRes.value.ml / 50) * 50));
    water = {
      ml,
      label: String(waterRes.value.label || `Add ${ml}ml water`),
    };
  }

  let can: CanSuggestion | null = null;
  if (canRes.value?.skuId) {
    can = {
      skuId: String(canRes.value.skuId),
      reason: String(canRes.value.reason || "30g protein and 5g creatine in one can."),
    };
  }

  const quickReplies = Array.isArray(qrRes.value)
    ? qrRes.value.map(String).filter(Boolean).slice(0, 4)
    : [];

  const followUps = Array.isArray(fuRes.value)
    ? fuRes.value.map(String).filter(Boolean).slice(0, 3)
    : [];

  return {
    cleanText: sanitiseCoachMarkdown(work),
    meal,
    reminder,
    workoutTweak,
    water,
    can,
    quickReplies,
    followUps,
  };
}

export function parseMealSuggestion(text: string): { cleanText: string; meal: MealSuggestion | null } {
  const parsed = parseCoachReply(text);
  return { cleanText: parsed.cleanText, meal: parsed.meal };
}