import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getTeamNotifications = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const result = await context.supabase.from("notifications").select("id,type,title,body,data,read_at,created_at").eq("user_id", context.userId).in("type", ["admin-alert", "issue-reply", "group_invite", "group_leader"]).order("created_at", { ascending: false }).limit(40);
  if (result.error) throw new Error("Could not load notifications");
  return result.data;
});
export const readTeamNotifications = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ ids: z.array(z.string().uuid()).max(40) }).parse(d)).handler(async ({ context, data }) => {
    const result = await context.supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", context.userId).in("id", data.ids);
    if (result.error) throw new Error("Could not mark notifications read");
    return { ok: true };
  });