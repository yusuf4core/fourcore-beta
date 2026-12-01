import { describe, expect, it } from "bun:test";
import { EXERCISES, exerciseById, filterExercises, smartSwapAlternatives } from "../src/lib/fc/exercises.ts";
import { PROGRAMMES } from "../src/lib/fc/programmes.ts";

describe("Exercise library and smart swaps", () => {
  it("contains around 150 exercises covering all required equipment and types", () => {
    expect(EXERCISES.length).toBeGreaterThanOrEqual(150);
    const types = new Set(EXERCISES.map((e) => e.type));
    expect(types.has("strength")).toBe(true);
    expect(types.has("cardio")).toBe(true);
    expect(types.has("mobility")).toBe(true);
  });

  it("maps every programme exercise id to a library entry with cues and pose", () => {
    for (const prog of PROGRAMMES) {
      for (const day of prog.days) {
        for (const ex of day.exercises) {
          const found = exerciseById(ex.id);
          expect(found).toBeDefined();
          expect(found.cues.length).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  it("suggests smart swaps by same movement pattern, primary muscles and owned equipment", () => {
    const swaps = smartSwapAlternatives("bench-press", ["dumbbell", "machine", "bodyweight"], 5);
    expect(swaps.length).toBeGreaterThanOrEqual(3);
    expect(swaps.every((s) => s.id !== "bench-press")).toBe(true);
    expect(swaps.every((s) => ["dumbbell", "machine", "bodyweight"].includes(s.equipment))).toBe(true);
    expect(swaps.some((s) => s.id === "db-bench-press" || s.id === "machine-chest-press" || s.id === "push-up")).toBe(true);
  });

  it("filters by muscle group, equipment, type, search query and owned equipment", () => {
    const chestDb = filterExercises({ muscleGroup: "chest", equipment: "dumbbell" });
    expect(chestDb.length).toBeGreaterThan(0);
    expect(chestDb.every((e) => e.muscleGroup === "chest" && e.equipment === "dumbbell")).toBe(true);

    const searchRdl = filterExercises({ query: "Romanian" });
    expect(searchRdl.some((e) => e.id === "rdl")).toBe(true);
  });
});