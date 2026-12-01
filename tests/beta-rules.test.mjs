import { describe, expect, test } from "vitest";
import { calculateStreakFromDates, dateKeyInTimeZone, freshUserGameState, londonWeekStartKey, resolveSundayLeague, weeklyXpFromLedger } from "../src/lib/fc/game";
import { freshData } from "../src/lib/fc/store";

describe("real beta rules", () => {
  test("weekly XP resets at Monday 00:00 UK time and excludes Sunday", () => {
    const monday = Date.parse("2026-11-30T00:00:00Z");
    const events = [{ date: "2026-11-29", xp: 40 }, { date: "2026-11-30", xp: 10 }];
    expect(londonWeekStartKey(monday)).toBe("2026-11-30");
    expect(weeklyXpFromLedger(events, monday)).toBe(10);
    expect(weeklyXpFromLedger(events, Date.parse("2026-12-07T00:00:00Z"))).toBe(0);
  });

  test("streaks use the user's local date across timezones", () => {
    const instant = Date.parse("2026-12-03T00:30:00Z");
    expect(dateKeyInTimeZone(instant, "America/Los_Angeles")).toBe("2026-12-02");
    expect(dateKeyInTimeZone(instant, "Europe/London")).toBe("2026-12-03");
    expect(calculateStreakFromDates(["2026-12-01"], dateKeyInTimeZone(instant, "America/Los_Angeles"))).toBe(1);
    expect(calculateStreakFromDates(["2026-12-01"], dateKeyInTimeZone(instant, "Europe/London"))).toBe(0);
  });

  test("a new account has no demo people, logs, history or points", () => {
    const data = freshData();
    expect(data.log).toEqual([]);
    expect(data.workoutLog).toEqual([]);
    expect(data.social.friends).toEqual([]);
    expect(data.social.crews).toEqual([]);
    expect(data.game.leagueMembers).toEqual([]);
    expect(data.points).toBe(0);
    expect(data.onboarded).toBe(false);
  });

  test("league resolution never awards pre-launch points", () => {
    const state = { ...freshUserGameState(), leagueMembers: [{ id: "self", name: "You", initials: "Y", weeklyXp: 100, isUser: true }] };
    const result = resolveSundayLeague(state, Date.parse("2026-12-06T12:00:00Z"));
    expect(result.result.pointsWon).toBe(0);
  });
});
