import { describe, expect, test } from "vitest";
import { elapsedMs, newTimer, startTimer, pauseTimer, paceSecPer, speedPerHour, miToKm, parseCardioTarget } from "../src/lib/fc/cardio";
import { EXERCISES, exerciseById } from "../src/lib/fc/exercises";
import { sanitizeShareStats, shareJoinPath, shareUrl } from "../src/lib/fc/share";
import { moderateLocal, messagingAllowed, MESSAGES_PER_HOUR } from "../src/lib/fc/moderation";
import { issueReportSchema, issueRow } from "../src/lib/fc/issue";

describe("cardio rules", () => {
  test("timestamps include locked-screen time and exclude pauses across resume", () => {
    let timer = startTimer(newTimer(), 1000);
    expect(elapsedMs(timer, 61000)).toBe(60000);
    timer = pauseTimer(timer, 61000);
    expect(elapsedMs(timer, 121000)).toBe(60000);
    timer = startTimer(timer, 121000);
    expect(elapsedMs(timer, 151000)).toBe(90000);
    expect(elapsedMs(pauseTimer(timer, 151000), 200000)).toBe(90000);
  });
  test("5 km in 25 minutes is 5 minute pace and 12 km/h", () => {
    expect(paceSecPer(1500, 5)).toBe(300);
    expect(speedPerHour(1500, 5)).toBe(12);
    expect(paceSecPer(300, miToKm(1), "imperial")).toBeCloseTo(300);
    expect(paceSecPer(300, null)).toBeNull();
  });
  test("every cardio exercise uses time, distance or intervals, never reps or kg", () => {
    const cardio = EXERCISES.filter((exercise) => exercise.type === "cardio");
    expect(cardio.length).toBeGreaterThan(10);
    for (const exercise of cardio) expect(["cardio", "intervals", "time"]).toContain(exercise.trackingType);
  });
  test("weighted pull-ups and weighted push-ups accept kg", () => {
    expect(exerciseById("lat-pulldown")?.trackingType).toBe("strength");
    expect(exerciseById("weighted-push-up")?.trackingType).toBe("strength");
    expect(exerciseById("chin-up")?.trackingType).toBe("bodyweight");
  });
  test("planned 8 km and four 1 km intervals carry targets", () => {
    expect(parseCardioTarget("Fast run 8 km").distanceKm).toBe(8);
    const target = parseCardioTarget("4 x 1 km intervals");
    expect(target.intervals?.rounds).toBe(4);
    expect(target.distanceKm).toBe(4);
  });
});
describe("share privacy", () => {
  test("public stats omit body, account, GPS and private workout data", () => {
    const stats = sanitizeShareStats({ kind: "cardio", durationMin: 25, distanceKm: 5, email: "private@example.com", weightKg: 80, dateOfBirth: "2000-01-01", route: [[51, 0]], notes: "private", exercises: [] });
    expect(Object.keys(stats).sort()).toEqual(["activity", "distanceKm", "durationMin", "exercises", "kind", "pace", "sets", "volumeKg"].sort());
    expect(stats.distanceKm).toBe(5);
    expect(JSON.stringify(stats)).not.toContain("private");
  });
  test("a share join carries the sharer's invite code", () => {
    expect(shareJoinPath("ABCD1234")).toBe("/invite/ABCD1234");
    expect(shareUrl("abcd1234")).toBe("https://demo.4corefuel.com/w/abcd1234");
  });
});
describe("message safety", () => {
  test("a hateful slur is blocked before delivery", () => {
    expect(moderateLocal("you paki", { age: 20 })).toEqual({ action: "block", reason: "hate", supportive: false });
  });
  test("a 17-year-old cannot send a phone number", () => {
    expect(moderateLocal("call me 07700 900123", { age: 17 })).toEqual({ action: "block", reason: "contact", supportive: false });
  });
  test("under 16 cannot use messaging, even with both switches enabled", () => {
    expect(messagingAllowed(15, true, true).ok).toBe(false);
    expect(messagingAllowed(16, true, true).ok).toBe(true);
    expect(messagingAllowed(17, false, true).ok).toBe(false);
    expect(messagingAllowed(20, true, false).ok).toBe(false);
  });
  test("the hourly limit is 60 messages", () => { expect(MESSAGES_PER_HOUR).toBe(60); });
});
describe("issue records", () => {
  test("an issue keeps screenshot and diagnostic metadata against its owner", () => {
    const report = issueReportSchema.parse({ message: "Timer stopped", issueType: "bug", route: "/cardio", theme: "dark", appVersion: "0.1.0-beta", screenshotPath: "owner/screenshot.png", device: { width: 375, height: 667, browser: "Safari" }, consoleErrors: ["Timer error"] });
    const row = issueRow(report, "owner");
    expect(row.user_id).toBe("owner"); expect(row.screenshot_path).toBe("owner/screenshot.png"); expect(row.device.width).toBe(375); expect(row.console_errors).toEqual(["Timer error"]);
    expect(() => issueRow(report, "another-user")).toThrow("Invalid screenshot");
  });
});