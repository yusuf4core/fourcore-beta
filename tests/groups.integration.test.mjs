import { beforeAll, describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
const ready = Boolean(
  process.env["FC_GROUP_A"] && process.env["FC_GROUP_B"] && process.env["FC_GROUP_FIXTURE"],
);
describe.skipIf(!ready)("real Groups, leader awards and public badge privacy", () => {
  let a, b, anon, fixture, userA, userB;
  beforeAll(() => {
    const session = (path) => {
      const state = JSON.parse(readFileSync(path, "utf8"));
      const entry = state.origins
        .flatMap((o) => o.localStorage)
        .find((v) => v.name.endsWith("auth-token"));
      if (!entry) throw new Error("No test session");
      return JSON.parse(entry.value);
    };
    const sa = session(process.env["FC_GROUP_A"]),
      sb = session(process.env["FC_GROUP_B"]);
    userA = sa.user.id;
    userB = sb.user.id;
    const url = process.env["SUPABASE_URL"],
      key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("No backend configuration");
    const client = (token) =>
      createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: {
          ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
          fetch: (input, init) => {
            const h = new Headers(init?.headers);
            if (h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
            h.set("apikey", key);
            return fetch(input, { ...init, headers: h });
          },
        },
      });
    a = client(sa.access_token);
    b = client(sb.access_token);
    anon = client();
    fixture = JSON.parse(readFileSync(process.env["FC_GROUP_FIXTURE"], "utf8"));
  });
  test("server finalisation records the earlier tied member, repeats once per window and increments counts", async () => {
    const r = await b
      .from("group_leader_windows")
      .select("winner_id,xp,badge_number,window_start")
      .eq("group_id", fixture.groupId)
      .order("window_start");
    expect(r.error).toBeNull();
    expect(r.data).toHaveLength(2);
    expect(r.data.map((x) => [x.winner_id, x.xp, x.badge_number])).toEqual([
      [userB, 100, 1],
      [userB, 80, 2],
    ]);
    const badge = await b
      .from("user_badges")
      .select("award_count")
      .eq("badge_key", "group-leader")
      .single();
    expect(badge.data.award_count).toBe(2);
    const bonus = await b
      .from("xp_events")
      .select("amount")
      .like("event_key", "group_leader_bonus:%");
    expect(bonus.data.map((x) => x.amount)).toEqual([25, 25]);
  });
  test("an older device cannot overwrite server-awarded XP", async () => {
    const update = await b.from("user_game").update({ xp: 0 }).eq("user_id", userB);
    expect(update.error).toBeNull();
    const read = await b.from("user_game").select("xp").eq("user_id", userB).single();
    expect(read.data.xp).toBe(230);
  });
  test("database windows keep 09:00 UK through BST and GMT", async () => {
    const spring = await b.rpc("group_window_start", { _at: "2027-03-28T08:00:00Z" });
    expect(spring.error).toBeNull();
    expect(Date.parse(spring.data)).toBe(Date.parse("2027-03-28T08:00:00Z"));
    const autumn = await b.rpc("group_window_start", { _at: "2027-11-01T09:00:00Z" });
    expect(autumn.error).toBeNull();
    expect(Date.parse(autumn.data)).toBe(Date.parse("2027-11-01T09:00:00Z"));
  });
  test("clients cannot award a badge, forge the bonus or finalise a future window", async () => {
    const call = await b.rpc("finalize_one_group", {
      _group: fixture.groupId,
      _now: "2027-01-01T09:00:00Z",
    });
    expect(call.error).not.toBeNull();
    const forged = await b
      .from("xp_events")
      .insert({
        id: crypto.randomUUID(),
        user_id: userB,
        amount: 25,
        event_key: "group_leader_bonus:fake",
        label: "Fake",
        occurred_on: "2026-12-02",
      });
    expect(forged.error).not.toBeNull();
    const count = await b
      .from("user_badges")
      .update({ award_count: 999 })
      .eq("user_id", userB)
      .eq("badge_key", "group-leader")
      .select("award_count");
    expect(count.error !== null || count.data.length === 0).toBe(true);
  });
  test("a public badge works logged out and contains only allowed fields", async () => {
    const r = await anon.rpc("get_public_group_badge", { _id: fixture.shareId });
    expect(r.error).toBeNull();
    expect(Object.keys(r.data).sort()).toEqual(
      ["id", "firstName", "groupName", "start", "end", "xp", "inviteCode", "hasImage"].sort(),
    );
    expect(r.data.firstName).toBe("Sam");
    expect(r.data.xp).toBe(80);
    expect(r.data.inviteCode).toBe(fixture.inviteCode);
    const privateAwards = await anon.from("group_leader_windows").select("winner_id");
    expect(privateAwards.error !== null || privateAwards.data.length === 0).toBe(true);
  });
  test("group invitation is accept-or-decline and no public browsing is available", async () => {
    const publicList = await anon.rpc("get_groups_dashboard");
    expect(publicList.error).not.toBeNull();
    const r = await a.rpc("create_group", {
      _name: "Invite privacy check",
      _description: "Private",
      _colour: "blue",
    });
    expect(r.error).toBeNull();
    const gid = r.data;
    try {
      const sent = await a.rpc("manage_group", { _group: gid, _action: "invite", _person: userB });
      expect(sent.error).toBeNull();
      const invitation = await b.from("group_invites").select("id").eq("group_id", gid).single();
      expect(invitation.error).toBeNull();
      expect(
        (await b.rpc("respond_group_invite", { _invite: invitation.data.id, _accept: false }))
          .error,
      ).toBeNull();
      expect((await b.from("squad_members").select("squad_id").eq("squad_id", gid)).data).toEqual(
        [],
      );
      expect(
        (await a.rpc("manage_group", { _group: gid, _action: "invite", _person: userB })).error,
      ).toBeNull();
      expect(
        (await b.rpc("respond_group_invite", { _invite: invitation.data.id, _accept: true })).error,
      ).toBeNull();
      const outsider = await anon.from("squads").select("name").eq("id", gid);
      expect(outsider.error !== null || outsider.data.length === 0).toBe(true);
    } finally {
      await b.rpc("manage_group", { _group: gid, _action: "leave" });
      await a.rpc("manage_group", { _group: gid, _action: "leave" });
    }
  });
  test("ownership transfers on leave and last member departure deletes the group", async () => {
    const r = await a.rpc("create_group", { _name: "Ownership transfer check" });
    expect(r.error).toBeNull();
    const gid = r.data;
    const list = await a.rpc("get_groups_dashboard");
    const g = list.data.groups.find((x) => x.id === gid);
    expect(g).toBeDefined();
    expect((await b.rpc("join_squad", { _code: g.inviteCode })).data[0].ok).toBe(true);
    expect(
      (await b.rpc("manage_group", { _group: gid, _action: "edit", _name: "Not owner" })).error,
    ).not.toBeNull();
    expect((await a.rpc("manage_group", { _group: gid, _action: "leave" })).error).toBeNull();
    const after = await b.rpc("get_groups_dashboard");
    expect(after.data.groups.find((x) => x.id === gid).ownerId).toBe(userB);
    expect((await b.rpc("manage_group", { _group: gid, _action: "leave" })).error).toBeNull();
    const gone = await b.rpc("get_groups_dashboard");
    expect(gone.data.groups.some((x) => x.id === gid)).toBe(false);
  });
  test("group chat opens with the group name, and owner can remove a member", async () => {
    const r = await a.rpc("create_group", { _name: "Chat and removal check" });
    const gid = r.data;
    expect(r.error).toBeNull();
    const dash = await a.rpc("get_groups_dashboard");
    const g = dash.data.groups.find((x) => x.id === gid);
    expect((await b.rpc("join_squad", { _code: g.inviteCode })).data[0].ok).toBe(true);
    const chat = await b.rpc("open_squad_chat", { _squad: gid });
    expect(chat.error).toBeNull();
    const chats = await b.rpc("get_my_chats");
    expect(chats.error).toBeNull();
    expect(chats.data.find((c) => c.chat_id === chat.data)?.title).toBe("Chat and removal check");
    expect(
      (await a.rpc("manage_group", { _group: gid, _action: "remove", _person: userB })).error,
    ).toBeNull();
    expect((await b.rpc("open_squad_chat", { _squad: gid })).error).not.toBeNull();
    await a.rpc("manage_group", { _group: gid, _action: "leave" });
  });
});
