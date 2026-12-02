import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const member = z.object({ id: z.string(), name: z.string(), xp: z.number(), joined: z.string() });
export const groupSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  colour: z.string(),
  ownerId: z.string(),
  inviteCode: z.string(),
  memberCount: z.number(),
  nextEnd: z.string(),
  leaderId: z.string().nullable(),
  members: z.array(member),
});
export type Group = z.infer<typeof groupSchema>;
export type LeaderAward = {
  id: string;
  group_name: string;
  window_start: string;
  window_end: string;
  xp: number;
  badge_number: number | null;
  seen_at: string | null;
  winner_first_name: string | null;
};
export const loadGroups = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("get_groups_dashboard");
    if (error) throw new Error("Could not load Groups. Try again.");
    return z
      .object({
        groups: z.array(groupSchema),
        invites: z.array(z.object({ id: z.string(), name: z.string() })),
      })
      .parse(data);
  });
export const manageGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        groupId: z.string().uuid(),
        action: z.enum(["leave", "edit", "remove", "invite"]),
        name: z.string().max(40).default(""),
        description: z.string().max(160).default(""),
        colour: z.enum(["purple", "green", "blue", "red"]).default("purple"),
        personId: z.string().uuid().nullable().default(null),
        friendCode: z.string().max(30).default(""),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("manage_group", {
      _group: data.groupId,
      _action: data.action,
      _name: data.name,
      _description: data.description,
      _colour: data.colour,
      ...(data.personId ? { _person: data.personId } : {}),
      _friend_code: data.friendCode,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
export const respondGroupInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), accept: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("respond_group_invite", {
      _invite: data.id,
      _accept: data.accept,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
export const loadLeaderAwards = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const final = await context.supabase.rpc("get_groups_dashboard");
    if (final.error) throw new Error("Could not check Group leader awards.");
    const awards: LeaderAward[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await context.supabase
        .from("group_leader_windows")
        .select("id,group_name,window_start,window_end,xp,badge_number,seen_at,winner_first_name")
        .eq("winner_id", context.userId)
        .order("window_end", { ascending: false })
        .order("id")
        .range(offset, offset + 999);
      if (error) throw new Error("Could not load your badges.");
      awards.push(...data);
      if (data.length < 1000) break;
    }
    return awards;
  });
export const markLeaderSeen = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("mark_group_award_seen", { _id: data.id });
    if (error) throw new Error("Could not save this badge. Try again.");
    return { ok: true };
  });

export const createGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        name: z.string().trim().min(2).max(40),
        description: z.string().max(160),
        colour: z.enum(["purple", "green", "blue", "red"]),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc("create_group", {
      _name: data.name,
      _description: data.description,
      _colour: data.colour,
    });
    if (error) throw new Error(error.message);
    return id;
  });
