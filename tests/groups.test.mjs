import { describe, expect, test } from "vitest";
import {
  groupLeaderWindow,
  groupLeaderStandings,
  pickGroupLeader,
  canJoinGroup,
  nextGroupOwner,
  incrementRepeatableBadge,
} from "../src/lib/fc/game.ts";
import { sanitizePublicBadge } from "../src/lib/fc/group-share.ts";
const iso = (n) => new Date(n).toISOString();
const ms = (s) => Date.parse(s);
describe("Group leader windows and ranking", () => {
  test("starts on 2 December 2026 at 09:00 and closes Friday at 09:00", () => {
    const w = groupLeaderWindow(ms("2026-12-02T09:00:00Z"));
    expect(iso(w.start)).toBe("2026-12-02T09:00:00.000Z");
    expect(iso(w.end)).toBe("2026-12-04T09:00:00.000Z");
    expect(groupLeaderWindow(w.end - 1).start).toBe(w.start);
    expect(groupLeaderWindow(w.end).start).toBe(w.end);
  });
  test("BST window boundaries stay 09:00 UK at the spring change", () => {
    const w = groupLeaderWindow(ms("2027-03-27T12:00:00Z"));
    expect(iso(w.start)).toBe("2027-03-26T09:00:00.000Z");
    expect(iso(w.end)).toBe("2027-03-28T08:00:00.000Z");
    expect(w.end - w.start).toBe(47 * 3600000);
    expect(groupLeaderWindow(w.end).start).toBe(w.end);
  });
  test("GMT window boundaries stay 09:00 UK at the autumn change", () => {
    const w = groupLeaderWindow(ms("2027-10-29T12:00:00Z"));
    expect(iso(w.start)).toBe("2027-10-28T08:00:00.000Z");
    expect(iso(w.end)).toBe("2027-10-30T08:00:00.000Z");
    const next = groupLeaderWindow(w.end);
    expect(iso(next.end)).toBe("2027-11-01T09:00:00.000Z");
    expect(next.end - next.start).toBe(49 * 3600000);
  });
  const members = [
    { id: "sam", joinedAt: 0 },
    { id: "alex", joinedAt: 0 },
  ];
  test("equal XP goes to whoever reached the total first", () => {
    expect(
      pickGroupLeader(
        members,
        [
          { userId: "sam", at: 15, xp: 100, key: "workout" },
          { userId: "alex", at: 10, xp: 50, key: "workout" },
          { userId: "alex", at: 20, xp: 50, key: "workout" },
        ],
        0,
        30,
      )?.id,
    ).toBe("sam");
  });
  test("zero XP gives no winner", () => {
    expect(pickGroupLeader(members, [], 0, 30)).toBeNull();
  });
  test("a group with fewer than two members gives no winner", () => {
    expect(
      pickGroupLeader(
        members.slice(0, 1),
        [{ userId: "sam", at: 15, xp: 100, key: "workout" }],
        0,
        30,
      ),
    ).toBeNull();
  });
  test("a mid-window member earns only XP after joining", () => {
    const rows = groupLeaderStandings(
      [{ id: "sam", joinedAt: 15 }, members[1]],
      [
        { userId: "sam", at: 10, xp: 100, key: "workout" },
        { userId: "sam", at: 16, xp: 10, key: "workout" },
      ],
      0,
      30,
    );
    expect(rows.find((r) => r.id === "sam")?.xp).toBe(10);
  });
  test("25 XP bonus cannot win the next window", () => {
    expect(
      pickGroupLeader(
        members,
        [{ userId: "sam", at: 10, xp: 25, key: "group_leader_bonus:award" }],
        0,
        30,
      ),
    ).toBeNull();
  });
  test("each group/window awards only once", () => {
    const a = incrementRepeatableBadge({}, [], "group-leader", "group-1:window-1");
    const b = incrementRepeatableBadge(a.counts, a.awarded, "group-leader", "group-1:window-1");
    expect(b.counts["group-leader"]).toBe(1);
    expect(b.bonus).toBe(0);
  });
  test("repeat badges increment without limit and award 25 XP", () => {
    const a = incrementRepeatableBadge(
      { "group-leader": 5 },
      [],
      "group-leader",
      "group-1:window-2",
    );
    expect(a.counts["group-leader"]).toBe(6);
    expect(a.bonus).toBe(25);
  });
  test("any repeatable badge can have a count", () => {
    const a = incrementRepeatableBadge({ "training-star": 8 }, [], "training-star", "new-award");
    expect(a.counts["training-star"]).toBe(9);
    expect(a.bonus).toBe(0);
  });
  test("the 20-member cap rejects the 21st member", () => {
    expect(canJoinGroup(19)).toBe(true);
    expect(canJoinGroup(20)).toBe(false);
  });
  test("leaving transfers ownership to longest-standing member", () => {
    expect(
      nextGroupOwner(
        [
          { id: "owner", joinedAt: 0 },
          { id: "new", joinedAt: 30 },
          { id: "old", joinedAt: 10 },
        ],
        "owner",
      ),
    ).toBe("old");
  });
  test("the last member leaving deletes the group", () => {
    expect(nextGroupOwner([{ id: "owner", joinedAt: 0 }], "owner")).toBeNull();
  });
  test("public badge page projects only permitted fields and first name", () => {
    const out = sanitizePublicBadge({
      id: "AbCd123456",
      firstName: "Sam Private",
      groupName: "Leg Day Legends",
      start: "2026-12-02",
      end: "2026-12-04",
      xp: 120,
      inviteCode: "INVITE1234",
      hasImage: true,
      email: "private@example.com",
      user_id: "secret",
      weight: 80,
      imagePath: "private/path",
    });
    expect(out.firstName).toBe("Sam");
    expect(Object.keys(out).sort()).toEqual(
      ["id", "firstName", "groupName", "start", "end", "xp", "inviteCode", "hasImage"].sort(),
    );
  });
});
