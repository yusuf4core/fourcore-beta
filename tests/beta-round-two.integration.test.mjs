import { beforeAll, describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

// Run with disposable, signed-in accounts. Never commit session files or log tokens.
const configured = Boolean(process.env["FC_BETA_SESSION_A"] && process.env["FC_BETA_SESSION_B"] && process.env["FC_BETA_FIXTURE"]);
describe.skipIf(!configured)("real beta privacy and storage", () => {
  let a, b, anon, fixture, userA;
  beforeAll(async () => {
    const session = (path) => {
      const state = JSON.parse(readFileSync(path, "utf8"));
      const entry = state.origins.flatMap((o) => o.localStorage).find((v) => v.name.endsWith("auth-token"));
      if (!entry) throw new Error("Missing test session");
      const value = JSON.parse(entry.value);
      if (!value.access_token || !value.user?.id) throw new Error("Invalid test session");
      return value;
    };
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("Missing backend configuration");
    const client = (token) => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}), fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } } });
    const sa = session(process.env["FC_BETA_SESSION_A"]), sb = session(process.env["FC_BETA_SESSION_B"]);
    userA = sa.user.id;
    a = client(sa.access_token); b = client(sb.access_token); anon = client();
    fixture = JSON.parse(readFileSync(process.env["FC_BETA_FIXTURE"], "utf8"));
  });
  test("a chat member reads messages but a non-member cannot", async () => {
    const own = await a.from("messages").select("id,body").eq("chat_id", fixture.groupChat);
    expect(own.error).toBeNull(); expect(own.data.length).toBeGreaterThan(0);
    const outsider = await b.from("messages").select("id,body").eq("chat_id", fixture.groupChat);
    expect(outsider.error).toBeNull(); expect(outsider.data).toEqual([]);
  });
  test("a member cannot move their membership into a private chat", async () => {
    const moved = await b.from("chat_members").update({ chat_id: fixture.groupChat }).eq("chat_id", fixture.dmChat);
    expect(moved.error).not.toBeNull();
    const hidden = await b.from("messages").select("id").eq("chat_id", fixture.groupChat);
    expect(hidden.data).toEqual([]);
  });
  test("clients cannot bypass server moderation with a direct insert or delivery call", async () => {
    const inserted = await b.from("messages").insert({ chat_id: fixture.dmChat, sender_id: userA, body: "Bypass attempt" });
    expect(inserted.error).not.toBeNull();
    const delivered = await b.rpc("deliver_moderated_message", { _chat_id: fixture.dmChat, _sender: userA, _body: "Bypass attempt", _kind: "text", _masked: false });
    expect(delivered.error).not.toBeNull();
  });
  test("a workout share works without login and exposes only allowed fields", async () => {
    const publicRead = await anon.rpc("get_public_share", { _id: fixture.shareId });
    expect(publicRead.error).toBeNull(); expect(publicRead.data).toHaveLength(1);
    const row = publicRead.data[0];
    expect(row.first_name).toBe("Alex");
    expect(row.invite_code).toBe(fixture.inviteCode);
    expect(row).not.toHaveProperty("user_id"); expect(row).not.toHaveProperty("email");
    expect(Object.keys(row.stats).sort()).toEqual(["activity", "distanceKm", "durationMin", "exercises", "kind", "pace", "sets", "volumeKg"].sort());
    const privateRead = await anon.from("workouts").select("id");
    expect(privateRead.error !== null || privateRead.data.length === 0).toBe(true);
  });
  test("an issue saves screenshot and diagnostics, and another user cannot download it", async () => {
    const report = await a.from("feedback").select("screenshot_path,device,route,theme,app_version,console_errors").eq("user_id", userA).eq("message", "Beta round two screenshot report check").single();
    expect(report.error).toBeNull(); expect(report.data.route).toBe("/today"); expect(report.data.device.width).toBe(375);
    expect(report.data.screenshot_path.startsWith(`${userA}/`)).toBe(true);
    const own = await a.storage.from("feedback-screenshots").download(report.data.screenshot_path);
    expect(own.error).toBeNull(); expect(own.data.size).toBeGreaterThan(1000);
    const outsider = await b.storage.from("feedback-screenshots").download(report.data.screenshot_path);
    expect(outsider.error).not.toBeNull();
  });
});