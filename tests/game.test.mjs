import { describe, expect, test } from "vitest";
import {
  applyMissedDay,
  applyStreakMilestones,
  awardXp,
  buyFreeze,
  freshUserGameState,
  levelFromXp,
  rankedLeague,
  repairStreak,
  resolveSundayLeague,
  seedJakeGameState,
  xpForLevel,
} from "../src/lib/fc/game";

const NOW = Date.parse("2026-11-30T14:00:00Z");

describe("4Core game layer rules", () => {
  test("can scans never award XP", () => {
    const state = freshUserGameState(NOW);
    const res = awardXp(state, { id: "scan-1", type: "can_scan", date: "2026-11-30" }, NOW);
    expect(res.awarded).toBe(0);
    expect(res.state.xp).toBe(0);
  });

  test("XP events are idempotent by event id and enforce 24-hour recency", () => {
    const state = freshUserGameState(NOW);
    const first = awardXp(state, { id: "meal-1", type: "meal_logged", date: "2026-11-30", timestamp: NOW }, NOW);
    expect(first.awarded).toBe(10);
    const dup = awardXp(first.state, { id: "meal-1", type: "meal_logged", date: "2026-11-30", timestamp: NOW }, NOW);
    expect(dup.awarded).toBe(0);

    const stale = awardXp(
      first.state,
      { id: "meal-old", type: "meal_logged", date: "2026-11-28", timestamp: NOW - 30 * 3_600_000 },
      NOW,
    );
    expect(stale.awarded).toBe(0);
  });

  test("per-action limits and 300 XP daily everyday soft cap apply while quests sit outside it", () => {
    let cur = freshUserGameState(NOW);
    // 5 meals in one day -> max 4 awarded (40 XP)
    for (let i = 1; i <= 5; i += 1) {
      cur = awardXp(cur, { id: `m-${i}`, type: "meal_logged", date: "2026-11-30" }, NOW).state;
    }
    expect(cur.xp).toBe(40);

    // 4 PRs in one workout -> max 3 awarded (30 XP)
    for (let i = 1; i <= 4; i += 1) {
      cur = awardXp(cur, { id: `pr-${i}`, type: "new_pr", workoutId: "wk-1", date: "2026-11-30" }, NOW).state;
    }
    expect(cur.xp).toBe(70);

    // Unplanned rest day earns 0 XP; planned earns 15 XP
    const unplanned = awardXp(cur, { id: "rest-no", type: "rest_day_logged", isPlannedRestDay: false, date: "2026-11-30" }, NOW);
    expect(unplanned.awarded).toBe(0);
    cur = awardXp(cur, { id: "rest-yes", type: "rest_day_logged", isPlannedRestDay: true, date: "2026-11-30" }, NOW).state;
    expect(cur.xp).toBe(85);

    // Fill remaining everyday cap up to 300 XP
    cur = awardXp(cur, { id: "wk-1", type: "workout_finished", date: "2026-11-30" }, NOW).state; // +50 -> 135
    cur = awardXp(cur, { id: "wk-2", type: "workout_finished", date: "2026-11-30" }, NOW).state; // +50 -> 185
    cur = awardXp(cur, { id: "pro-1", type: "protein_target_hit", date: "2026-11-30" }, NOW).state; // +25 -> 210
    cur = awardXp(cur, { id: "full-1", type: "food_log_complete", date: "2026-11-30" }, NOW).state; // +20 -> 230
    cur = awardXp(cur, { id: "wat-1", type: "water_target_hit", date: "2026-11-30" }, NOW).state; // +10 -> 240
    cur = awardXp(cur, { id: "c-1", type: "coach_action", date: "2026-11-30" }, NOW).state; // +10 -> 250
    cur = awardXp(cur, { id: "c-2", type: "coach_action", date: "2026-11-30" }, NOW).state; // +10 -> 260
    // 3 more PRs on a second workout -> +30 -> 290, 2nd workout 4th PR blocked, coach 3rd blocked
    for (let i = 1; i <= 3; i += 1) {
      cur = awardXp(cur, { id: `pr2-${i}`, type: "new_pr", workoutId: "wk-2", date: "2026-11-30" }, NOW).state;
    }
    expect(cur.xp).toBe(290);
    // PR on wk-3 only gets 10 XP (hits 300 everyday cap); second PR on wk-3 gets 0
    const capHit = awardXp(cur, { id: "pr3-1", type: "new_pr", workoutId: "wk-3", date: "2026-11-30" }, NOW);
    expect(capHit.awarded).toBe(10);
    const overCap = awardXp(capHit.state, { id: "pr3-2", type: "new_pr", workoutId: "wk-3", date: "2026-11-30" }, NOW);
    expect(overCap.awarded).toBe(0);

    // Quests, perfect day and friend invites sit outside the 300 XP everyday cap
    const qRes = awardXp(overCap.state, { id: "dq-1", type: "daily_quest", date: "2026-11-30" }, NOW);
    expect(qRes.awarded).toBe(20);
    const pRes = awardXp(qRes.state, { id: "pd-1", type: "perfect_day", date: "2026-11-30" }, NOW);
    expect(pRes.awarded).toBe(50);
    const fRes = awardXp(pRes.state, { id: "fr-1", type: "friend_joined", date: "2026-11-30" }, NOW);
    expect(fRes.awarded).toBe(100);
  });

  test("levels follow 50 * L * (L - 1) and Jake seed matches spec", () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(12)).toBe(6600);
    expect(xpForLevel(13)).toBe(7800);
    expect(levelFromXp(0).title).toBe("Rookie");
    expect(levelFromXp(7040)).toMatchObject({ level: 12, title: "Contender" });
    expect(levelFromXp(xpForLevel(20)).title).toBe("Athlete");
    expect(levelFromXp(xpForLevel(35)).title).toBe("Elite");
    expect(levelFromXp(xpForLevel(50)).title).toBe("Core");

    const jake = seedJakeGameState(NOW);
    expect(levelFromXp(jake.xp)).toMatchObject({ level: 12, title: "Contender" });
    expect(jake.streakDays).toBe(23);
    expect(jake.bestStreak).toBe(31);
    expect(jake.freezes).toBe(1);
    expect(jake.badges.length).toBe(9);
    expect(jake.leagueTier).toBe("Gold");
    const jakeRank = rankedLeague(jake.leagueMembers).find((m) => m.isUser)?.rank;
    expect(jakeRank).toBe(6);
  });

  test("streaks use freezes automatically, allow 48h repair once a month, and enforce under-16 30-day non-stim reward", () => {
    const jake = seedJakeGameState(NOW);
    // Buy 1 freeze for 100 pts (1 -> 2), cannot buy 3rd
    const bought = buyFreeze(jake, 260);
    expect(bought.ok).toBe(true);
    expect(bought.pointsAfter).toBe(160);
    expect(bought.state.freezes).toBe(2);
    expect(buyFreeze(bought.state, 160).ok).toBe(false);

    // Miss day with 1 freeze -> frozen
    const frozen = applyMissedDay(jake, "2026-11-29", NOW);
    expect(frozen.outcome).toBe("frozen");
    expect(frozen.state.freezes).toBe(0);
    expect(frozen.state.streakDays).toBe(23);

    // Miss day with 0 freezes -> broken with 48h repair offer
    const broken = applyMissedDay(frozen.state, "2026-11-30", NOW);
    expect(broken.outcome).toBe("broken");
    expect(broken.state.streakDays).toBe(0);
    expect(broken.state.repairOffer?.previousStreak).toBe(23);

    // Repair for 200 pts
    const repaired = repairStreak(broken.state, 260, NOW);
    expect(repaired.ok).toBe(true);
    expect(repaired.pointsAfter).toBe(60);
    expect(repaired.state.streakDays).toBe(23);

    // 30-day milestone for under-16 -> non-stim free can
    const under16 = applyStreakMilestones({ ...jake, streakDays: 30, milestoneDays: 30 }, { under16: true, nowMs: NOW });
    const rw = under16.state.walletRewards.find((r) => r.milestoneDays === 30);
    expect(rw?.nonStimOnly).toBe(true);
    expect(rw?.detail.toLowerCase()).toContain("non-stim");
  });

  test("weekly leagues promote top 7, award no pre-launch points, and never demote below Bronze", () => {
    const jake = seedJakeGameState(NOW);
    const promo = resolveSundayLeague(jake, NOW);
    expect(promo.result.rank).toBe(6);
    expect(promo.result.outcome).toBe("promoted");
    expect(promo.result.toTier).toBe("Platinum");
    expect(promo.result.pointsWon).toBe(0);

    // Rank 1 earns no points while products are unreleased
    const firstPlace = {
      ...jake,
      leagueMembers: jake.leagueMembers.map((m) => (m.isUser ? { ...m, weeklyXp: 9999 } : m)),
    };
    const topRes = resolveSundayLeague(firstPlace, NOW);
    expect(topRes.result.rank).toBe(1);
    expect(topRes.result.pointsWon).toBe(0);

    // Bottom of Bronze stays in Bronze
    const bronzeBottom = {
      ...jake,
      leagueTier: "Bronze",
      leagueMembers: jake.leagueMembers.map((m) => (m.isUser ? { ...m, weeklyXp: 0 } : m)),
    };
    const bronzeRes = resolveSundayLeague(bronzeBottom, NOW);
    expect(bronzeRes.result.outcome).toBe("stayed");
    expect(bronzeRes.result.toTier).toBe("Bronze");
  });
});