import { describe, expect, test } from "vitest";
import {
  blockPersonInState,
  canSendGameSocialPush,
  canSendReactionBatch,
  crewStreakQualified,
  finishChallengeInState,
  friendsLeaderboard,
  isSocialLocked,
  seedJakeSocialState,
  visibleFeedItems,
} from "../src/lib/fc/social";

const NOW = Date.parse("2026-11-30T14:00:00Z");

describe("4Core social rules", () => {
  test("Jake seed has 6 friends, 1 incoming request, 1 live duel, 1 finished challenge and Cambridge Lifters (12 members)", () => {
    const s = seedJakeSocialState(NOW);
    expect(s.friends.length).toBe(6);
    expect(s.requests.filter((r) => r.direction === "incoming").length).toBe(1);
    expect(s.challenges.filter((c) => c.status === "live").length).toBe(1);
    expect(s.challenges.filter((c) => c.status === "finished").length).toBe(1);
    expect(s.crews[0]?.name).toBe("Cambridge Lifters");
    expect(s.crews[0]?.members.length).toBe(12);
  });

  test("under-16 age gate locks social features", () => {
    expect(isSocialLocked(15)).toBe(true);
    expect(isSocialLocked(16)).toBe(false);
  });

  test("blocking removes a person from friends, feed, leaderboards and challenges, and private users do not appear in feeds", () => {
    const s = seedJakeSocialState(NOW);
    const callum = s.friends.find((f) => f.id === "fr-callum");
    expect(callum).toBeTruthy();

    const blocked = blockPersonInState(s, "fr-callum");
    expect(blocked.friends.some((f) => f.id === "fr-callum")).toBe(false);
    expect(blocked.feed.some((i) => i.authorId === "fr-callum")).toBe(false);
    expect(blocked.challenges.some((c) => c.opponentIds.includes("fr-callum"))).toBe(false);
    const lb = friendsLeaderboard(blocked.friends, blocked.blockedIds, { name: "Jake", initials: "JM", weeklyXp: 840 });
    expect(lb.some((r) => r.id === "fr-callum")).toBe(false);

    // Private friend is filtered out of feed
    const privFriends = s.friends.map((f) =>
      f.id === "fr-priya" ? { ...f, privacy: { ...f.privacy, visibility: "private" } } : f,
    );
    const vis = visibleFeedItems(s.feed, privFriends, [], {
      visibility: "friends",
      leagues: true,
      shareWorkouts: true,
      sharePrs: true,
      shareStreak: true,
      shareLevel: true,
    });
    expect(vis.some((i) => i.authorId === "fr-priya")).toBe(false);
  });

  test("finishing a challenge awards +50 XP to the winner and +20 XP for finishing (never points)", () => {
    const s = seedJakeSocialState(NOW);
    const winRes = finishChallengeInState(s, "ch-live-duel");
    expect(winRes.won).toBe(true);
    expect(winRes.xpBonus).toBe(50);

    const losingState = {
      ...s,
      challenges: s.challenges.map((c) => (c.id === "ch-live-duel" ? { ...c, myProgress: 400, opponentProgress: 900 } : c)),
    };
    const loseRes = finishChallengeInState(losingState, "ch-live-duel");
    expect(loseRes.won).toBe(false);
    expect(loseRes.xpBonus).toBe(20);
  });

  test("crew streak counts only when at least half the crew shows up", () => {
    const s = seedJakeSocialState(NOW);
    const crew = s.crews[0];
    expect(crewStreakQualified(crew)).toBe(true); // 7 of 12 active

    const underHalf = {
      ...crew,
      members: crew.members.map((m, i) => ({ ...m, activeToday: i < 5 })), // 5 of 12
    };
    expect(crewStreakQualified(underHalf)).toBe(false);
  });

  test("game/social push cap is 1 per day and reactions batch once per hour", () => {
    expect(canSendGameSocialPush([], NOW)).toBe(true);
    expect(canSendGameSocialPush([NOW - 2 * 3_600_000], NOW)).toBe(false);
    expect(canSendGameSocialPush([NOW - 25 * 3_600_000], NOW)).toBe(true);

    expect(canSendReactionBatch([], NOW)).toBe(true);
    expect(canSendReactionBatch([NOW - 10 * 60_000], NOW)).toBe(false);
    expect(canSendReactionBatch([NOW - 65 * 60_000], NOW)).toBe(true);
  });
});