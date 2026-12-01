import { describe, expect, it } from "bun:test";
import { buildCores, canFluidMl, formatLitres, summarizeCores } from "../src/lib/fc/cores.ts";
import { JAKE_PROFILE, computeTargets } from "../src/lib/fc/goals.ts";
import { seedInitialNotifications } from "../src/lib/fc/notifications.ts";
import { refreshSeededDemoForToday } from "../src/lib/fc/store.ts";

const base = {
  kcal: 1500,
  kcalTarget: 3000,
  protein: 75,
  proteinTarget: 150,
  waterMl: 940,
  waterTargetMl: 3000,
  canCount: 2,
  trainingDay: true,
  workoutLoggedToday: false,
  restDayLogged: false,
  sessionTime: "18:00",
  sleepHours: 8,
  readinessScore: 70,
};

describe("4 Cores", () => {
  it("averages capped calorie and protein progress for Energy", () => {
    const cores = buildCores(base);
    expect(cores[0]?.value).toBe(50);
  });

  it("counts every 4Core can as 330 ml of fluid, never caffeine", () => {
    expect(canFluidMl([{ kind: "4core", qty: 1 }, { kind: "4core", qty: 0.5 }, { kind: "food", qty: 1 }])).toBe(495);
    const cores = buildCores(base);
    expect(cores[2]?.value).toBe(53);
  });

  it("closes Performance for a logged rest day", () => {
    const cores = buildCores({ ...base, trainingDay: false, restDayLogged: true });
    expect(cores[1]?.value).toBe(100);
  });

  it("requires both the sleep goal and readiness of 60 for Recovery", () => {
    expect(buildCores(base)[3]?.value).toBe(100);
    expect(buildCores({ ...base, readinessScore: 59 })[3]?.closed).toBe(false);
  });

  it("closes all four cores for the perfect-day demo control", () => {
    expect(buildCores({ ...base, forceClosed: true }).every((core) => core.value === 100)).toBe(true);
  });

  it("keeps Performance empty with session time until today's workout is logged", () => {
    const cores = buildCores({ ...base, trainingDay: true, workoutLoggedToday: false, sessionTime: "18:00" });
    expect(cores[1]?.value).toBe(0);
    expect(cores[1]?.closed).toBe(false);
    expect(cores[1]?.detail).toBe("Session at 18:00");
    const done = buildCores({ ...base, trainingDay: true, workoutLoggedToday: true, sessionTime: "18:00" });
    expect(done[1]?.value).toBe(100);
    expect(done[1]?.closed).toBe(true);
    expect(done[1]?.detail).toBe("Session done");
  });

  it("keeps unclosed Recovery visibly below 100 and matches closedCount everywhere", () => {
    const cores = buildCores({ ...base, sleepHours: 7.6, readinessScore: 78 });
    expect(cores[3]?.closed).toBe(false);
    expect(cores[3]?.value).toBeLessThanOrEqual(92);
    expect(summarizeCores(cores).closedCount).toBe(0);
  });

  it("formats hydration litres without trailing .0", () => {
    expect(formatLitres(0)).toBe("0");
    expect(formatLitres(3000)).toBe("3");
    expect(formatLitres(1600)).toBe("1.6");
    const cores = buildCores({ ...base, waterMl: 0, canCount: 0, waterTargetMl: 3000 });
    expect(cores[2]?.detail).toBe("0 of 3 L");
  });

  it("computes Jake's training-day target around 3,390 kcal and refreshes stale seeded demo dates", () => {
    const targets = computeTargets(JAKE_PROFILE, 32, true);
    expect(targets.kcal).toBe(3390);
    const refreshed = refreshSeededDemoForToday(
      {
        email: "jake.morgan@icloud.com",
        log: [{ id: "seed-oats", date: "2026-11-20", time: "06:40", meal: "breakfast", kind: "food", name: "Porridge", servingLabel: "1 bowl", qty: 1, nutrients: { kcal: 300, protein: 12, carbs: 50, sugar: 2, fat: 5, satFat: 1, fibre: 5, sodium: 50, potassium: 200, caffeine: 0, creatine: 0, nitrosigine: 0 }, source: "search", pts: 0 }],
        waterMl: { "2026-11-20": 1250 },
        workoutLog: [],
        notifications: [
          { id: "n1", type: "protein-gap", category: "fuel", title: "A", body: "B", route: "/intake", createdAt: "2026-11-30T18:00:00.000Z", read: false },
          { id: "n2", type: "protein-gap", category: "fuel", title: "A", body: "B", route: "/intake", createdAt: "2026-11-30T18:05:00.000Z", read: false },
        ],
      },
      "2026-11-30",
    );
    expect(refreshed.log[0]?.date).toBe("2026-11-30");
    expect(refreshed.waterMl["2026-11-30"]).toBe(1250);
    expect(refreshed.notifications.length).toBe(1);
  });

  it("seeds at most 2 unread demo notifications", () => {
    const seeded = seedInitialNotifications();
    const unread = seeded.filter((n) => !n.read).length;
    expect(unread).toBeLessThanOrEqual(2);
  });
});
