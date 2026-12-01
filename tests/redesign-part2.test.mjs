import { describe, expect, test } from "bun:test";
import {
  addRestTime,
  createRestTimer,
  deleteExerciseAt,
  deleteSetAt,
  formatSetsDone,
  restSecondsRemaining,
  restoreExerciseAt,
  restoreSetAt,
  skipRestTimer,
  starterWeightKg,
} from "../src/lib/fc/workout-session.ts";
import { countActiveSheetFilters, filterExercises } from "../src/lib/fc/exercises.ts";
import { computeWeeklyRecap, recapDisplayName, shouldAutoShowWeeklyRecap } from "../src/lib/fc/recap.ts";
import { buildMorningDigestBody, defaultNotifPrefsForAge } from "../src/lib/fc/notifications.ts";
import { seedJakeGameState } from "../src/lib/fc/game.ts";

describe("Rest timer logic", () => {
  test("counts down, adds +15s and skips cleanly", () => {
    const t0 = 1_700_000_000_000;
    const timer = createRestTimer(90, t0);
    expect(timer.active).toBe(true);
    expect(restSecondsRemaining(timer, t0 + 30_000)).toBe(60);

    const extended = addRestTime(timer, 15, t0 + 30_000);
    expect(restSecondsRemaining(extended, t0 + 30_000)).toBe(75);

    const skipped = skipRestTimer();
    expect(skipped.active).toBe(false);
    expect(restSecondsRemaining(skipped, t0 + 35_000)).toBe(0);
  });
});

describe("Set and exercise delete with undo", () => {
  const sampleExercises = [
    {
      exerciseId: "bench-press",
      name: "Barbell Bench Press",
      isLower: false,
      sets: [
        { weightKg: 60, reps: 8, rpe: 8, done: false },
        { weightKg: 65, reps: 8, rpe: 8, done: false },
        { weightKg: 70, reps: 6, rpe: 9, done: false },
      ],
    },
    {
      exerciseId: "barbell-row",
      name: "Barbell Row",
      isLower: false,
      sets: [{ weightKg: 50, reps: 10, rpe: 8, done: false }],
    },
  ];

  test("deletes a set and restores it at its original index", () => {
    const { next, removed } = deleteSetAt(sampleExercises, 0, 1);
    expect(removed?.weightKg).toBe(65);
    expect(next[0]?.sets.length).toBe(2);
    expect(next[0]?.sets[1]?.weightKg).toBe(70);

    const restored = restoreSetAt(next, 0, 1, removed);
    expect(restored[0]?.sets.length).toBe(3);
    expect(restored[0]?.sets[1]?.weightKg).toBe(65);
  });

  test("deletes an exercise and restores it at its original position", () => {
    const { next, removed } = deleteExerciseAt(sampleExercises, 0);
    expect(removed?.exerciseId).toBe("bench-press");
    expect(next.length).toBe(1);

    const restored = restoreExerciseAt(next, 0, removed);
    expect(restored.length).toBe(2);
    expect(restored[0]?.exerciseId).toBe("bench-press");
  });

  test("uses empty-bar, light-dumbbell or bodyweight defaults when no history exists", () => {
    expect(starterWeightKg({ equipment: "barbell", isLower: true, type: "strength" }, true)).toBe(20);
    expect(starterWeightKg({ equipment: "barbell", isLower: false, type: "strength" }, false)).toBe(20);
    expect(starterWeightKg({ equipment: "dumbbell", isLower: false, type: "strength" }, false)).toBe(6);
    expect(starterWeightKg({ equipment: "dumbbell", isLower: true, type: "strength" }, true)).toBe(10);
    expect(starterWeightKg({ equipment: "bodyweight", isLower: true, type: "strength" }, true)).toBe(0);
    expect(starterWeightKg({ equipment: "bodyweight", isLower: true, type: "cardio" }, true)).toBe(0);
  });

  test("pluralises workout sets done correctly", () => {
    expect(formatSetsDone(0)).toBe("0 sets done");
    expect(formatSetsDone(1)).toBe("1 set done");
    expect(formatSetsDone(4)).toBe("4 sets done");
  });
});

describe("Library filter combining", () => {
  test("combines search query, muscle chip and sheet filters", () => {
    const allChest = filterExercises({ muscleGroup: "chest" });
    expect(allChest.length).toBeGreaterThan(5);

    const narrowed = filterExercises({
      query: "press",
      muscleGroup: "chest",
      equipment: "dumbbell",
      movementPattern: "push",
      difficulty: "beginner",
    });
    expect(narrowed.length).toBeGreaterThan(0);
    for (const ex of narrowed) {
      expect(ex.muscleGroup).toBe("chest");
      expect(ex.equipment).toBe("dumbbell");
      expect(ex.movementPattern).toBe("push");
      expect(ex.difficulty).toBe("beginner");
      expect(ex.name.toLowerCase()).toContain("press");
    }

    expect(
      countActiveSheetFilters({
        equipment: "dumbbell",
        movementPattern: "push",
        difficulty: "all",
        ownedOnly: true,
      }),
    ).toBe(3);
  });
});

describe("Weekly recap stats and privacy", () => {
  test("computes weekly cores, sessions, best lift, streak and hides name under 16", () => {
    const nowMs = new Date("2026-12-07T09:00:00Z").getTime(); // Monday
    const game = seedJakeGameState(nowMs);
    const stats = computeWeeklyRecap({
      weekHistory: [
        { daysAgo: 1, kcal: 2800, protein: 165, caffeine: 200 },
        { daysAgo: 2, kcal: 2700, protein: 160, caffeine: 160 },
        { daysAgo: 3, kcal: 2900, protein: 170, caffeine: 200 },
      ],
      workoutLog: [
        {
          id: "w-1",
          date: "2026-12-05",
          week: 4,
          programmeId: "upper-lower-4",
          dayId: "ul-upper-a",
          title: "Upper A",
          durationMin: 48,
          volumeKg: 6400,
          prs: [],
          exercises: [
            {
              exerciseId: "bench-press",
              name: "Barbell Bench Press",
              isLower: false,
              sets: [{ weightKg: 85, reps: 6, rpe: 8, done: true }],
            },
          ],
        },
      ],
      kcalTarget: 2800,
      proteinTarget: 160,
      trainingDaysGoal: 4,
      game,
      points: 260,
      scansThisWeek: 3,
      nowMs,
      simpleMode: true,
    });

    expect(stats.coresPossible).toBe(28);
    expect(stats.coreBreakdown.length).toBe(4);
    expect(stats.sessionsDone).toBe(1);
    expect(stats.sessionsGoal).toBe(4);
    expect(stats.bestLift?.name).toBe("Barbell Bench Press");
    expect(stats.streakDays).toBe(game.streakDays);
    expect(stats.pointsBalance).toBe(260);
    expect(shouldAutoShowWeeklyRecap(null, new Date(nowMs))).toBe(true);
    expect(shouldAutoShowWeeklyRecap(stats.weekKey, new Date(nowMs))).toBe(false);
    expect(recapDisplayName("Jake Turner", 20)).toBe("Jake");
    expect(recapDisplayName("Sam Junior", 15)).toBeNull();
  });
});

describe("Notification defaults by age band and morning digest", () => {
  test("sets safe defaults for under 16, 16-17, and 18+", () => {
    const u15 = defaultNotifPrefsForAge(15);
    expect(u15.morningDigest).toBe(true);
    expect(u15.morningDigestTime).toBe("08:00");
    expect(u15.squadActivity).toBe(false);
    expect(u15.social).toBe(false);
    expect(u15.offers).toBe(false);

    const u17 = defaultNotifPrefsForAge(17);
    expect(u17.squadActivity).toBe(false);
    expect(u17.offers).toBe(false);

    const adult = defaultNotifPrefsForAge(22);
    expect(adult.squadActivity).toBe(true);
    expect(adult.social).toBe(true);
    expect(adult.offers).toBe(false);
  });

  test("formats morning digest copy concisely without trailing .0", () => {
    expect(
      buildMorningDigestBody({
        nextSessionName: "Full body",
        sessionTime: "18:00",
        waterTargetMl: 2500,
        isRestToday: false,
      }),
    ).toBe("Morning. 18:00 Full body today. Aim for 2.5 L water.");

    expect(
      buildMorningDigestBody({
        nextSessionName: "Full body",
        sessionTime: "18:00",
        waterTargetMl: 3000,
        isRestToday: true,
      }),
    ).toBe("Morning. Rest day today. Aim for 3 L water.");
  });
});