import { describe, expect, it } from "bun:test";
import { buildCoachContext, buildRulesBriefing, plainEffortFromRpe } from "../src/lib/fc/coach-context.ts";
import { buildCores, canFluidMl, formatLitres } from "../src/lib/fc/cores.ts";
import { exerciseById } from "../src/lib/fc/exercises.ts";
import { emptyNutrients } from "../src/lib/fc/foods.ts";
import { JAKE_PROFILE, computeTargets } from "../src/lib/fc/goals.ts";
import { PROGRAMMES, getWeekSchedule, programmeById, seedJakeWorkouts } from "../src/lib/fc/programmes.ts";
import { migrateLogEntry, migrateSavedMeal, normalizeMealType } from "../src/lib/fc/store.ts";

describe("Minimal redesign part 1 rules", () => {
  it("matches every programme day's exercises to its movement focus (Pull never contains push)", () => {
    for (const prog of PROGRAMMES) {
      for (const day of prog.days) {
        const title = day.title.toLowerCase();
        const isPullOnly = title.includes("pull") && !title.includes("push");
        const isPushOnly = title.includes("push") && !title.includes("pull");
        for (const ex of day.exercises) {
          const lib = exerciseById(ex.id);
          expect(lib).toBeDefined();
          if (isPullOnly) {
            expect(lib.movementPattern).not.toBe("push");
          }
          if (isPushOnly) {
            expect(lib.movementPattern).not.toBe("pull");
          }
        }
      }
    }
    const upperB = programmeById("build-upper-lower").days.find((d) => d.id === "bul-upper-b");
    expect(upperB).toBeDefined();
    expect(upperB.exercises.some((e) => e.id === "incline-db")).toBe(false);
  });

  it("seeds planned sessions relative to the real calendar date and never marks future days done", () => {
    const prog = programmeById("build-upper-lower");

    // Monday 30 Nov 2026
    const monday = new Date(2026, 10, 30, 10, 0);
    const monWorkouts = seedJakeWorkouts(monday);
    const monSchedule = getWeekSchedule(prog, monWorkouts, 3, monday);
    expect(monSchedule.todaySession?.id).toBe("bul-upper-a");
    expect(monSchedule.doneCount).toBe(0);
    const tueOnMon = monSchedule.items.find((i) => i.day.id === "bul-lower-a");
    expect(tueOnMon?.isFuture).toBe(true);
    expect(tueOnMon?.done).toBe(false);

    // Thursday 3 Dec 2026
    const thursday = new Date(2026, 11, 3, 10, 0);
    const thuWorkouts = seedJakeWorkouts(thursday);
    const thuSchedule = getWeekSchedule(prog, thuWorkouts, 3, thursday);
    expect(thuSchedule.todaySession?.id).toBe("bul-upper-b");
    expect(thuSchedule.doneCount).toBe(2);
    const satOnThu = thuSchedule.items.find((i) => i.day.id === "bul-lower-b");
    expect(satOnThu?.isFuture).toBe(true);
    expect(satOnThu?.done).toBe(false);
  });

  it("sums hydration totals consistently with 330 ml per 4Core can", () => {
    const log = [
      { kind: "4core", qty: 1 },
      { kind: "food", qty: 1 },
      { kind: "4core", qty: 0.5 },
    ];
    expect(canFluidMl(log)).toBe(495);

    const plainWaterMl = 1270;
    const cores = buildCores({
      kcal: 1500,
      kcalTarget: 3000,
      protein: 90,
      proteinTarget: 180,
      waterMl: plainWaterMl,
      waterTargetMl: 3000,
      canCount: 1,
      trainingDay: true,
      workoutLoggedToday: false,
      restDayLogged: false,
      sessionTime: "18:00",
      sleepHours: 8,
      readinessScore: 75,
    });
    const hydration = cores.find((c) => c.id === "hydration");
    expect(hydration?.detail).toBe(`${formatLitres(1600)} of 3 L`);
    expect(hydration?.value).toBe(53);
  });

  it("migrates legacy Pre-workout and Post-workout meal slots and 500ml can labels", () => {
    expect(normalizeMealType("pre-workout")).toBe("before-training");
    expect(normalizeMealType("Pre-workout")).toBe("before-training");
    expect(normalizeMealType("post-workout")).toBe("after-training");
    expect(normalizeMealType("Post-workout")).toBe("after-training");
    expect(normalizeMealType("Before training")).toBe("before-training");
    expect(normalizeMealType("After training")).toBe("after-training");

    const migratedEntry = migrateLogEntry({
      id: "legacy-can",
      date: "2026-12-01",
      time: "17:00",
      meal: "Pre-workout",
      kind: "4core",
      sku: "citrus-high",
      name: "The Citrus One",
      brand: "4Core",
      servingLabel: "1 can (500ml)",
      qty: 1,
      nutrients: emptyNutrients(),
      source: "scan",
      pts: 10,
    });
    expect(migratedEntry.meal).toBe("before-training");
    expect(migratedEntry.servingLabel).toBe("1 can (330 ml)");

    const migratedSaved = migrateSavedMeal({
      id: "saved-1",
      name: "Pre-session usual",
      meal: /** @type {any} */ ("Pre-workout"),
      items: [
        {
          kind: "4core",
          sku: "citrus-high",
          name: "The Citrus One",
          servingLabel: "1 can (500ml)",
          qty: 1,
          nutrients: emptyNutrients(),
        },
      ],
    });
    expect(migratedSaved.meal).toBe("before-training");
    expect(migratedSaved.items[0]?.servingLabel).toBe("1 can (330 ml)");
  });

  it("omits RPE numbers in Simple mode coach context and rules briefing", () => {
    expect(plainEffortFromRpe(8)).toBe("hard but you had 2 reps left");
    const targets = computeTargets(JAKE_PROFILE, 32, true);
    const baseArgs = {
      name: "Jake",
      age: 32,
      under16: false,
      profile: JAKE_PROFILE,
      isTrainingDay: true,
      targets,
      today: { ...emptyNutrients(), kcal: 1332, protein: 112 },
      from4Core: { ...emptyNutrients(), protein: 30, caffeine: 180, creatine: 5 },
      waterMl: 1580,
      weekHistory: [],
      programmeId: "build-upper-lower",
      programmeWeek: 3,
      readiness: { sleepHours: 7.6, restingHr: 54, hrvMs: 64, lastLoad: /** @type {const} */ ("high") },
      workoutLog: seedJakeWorkouts(new Date(2026, 10, 20, 10, 0)),
      usualTrainingTime: "18:00",
      sessionTimes: {},
      points: 260,
      foundersClaimed: 0,
      sessionPreferences: [],
    };

    const simpleCtx = buildCoachContext({ ...baseArgs, simpleMode: true });
    for (const w of simpleCtx.recentWorkouts) {
      expect(w.topSet).not.toContain("RPE");
    }
    expect(simpleCtx.recentWorkouts[0]?.topSet).toContain("hard but you had 2 reps left");
    const simpleBriefing = buildRulesBriefing(simpleCtx);
    expect(simpleBriefing.join(" ")).not.toContain("RPE");

    const advCtx = buildCoachContext({ ...baseArgs, simpleMode: false });
    expect(advCtx.recentWorkouts[0]?.topSet).toContain("RPE");
    const advBriefing = buildRulesBriefing(advCtx);
    expect(advBriefing.join(" ")).toContain("RPE 8");
  });
});