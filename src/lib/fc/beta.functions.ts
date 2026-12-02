import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const ISSUE_LABEL: Record<string, string> = { bug: "Bug", looks_wrong: "Looks wrong", idea: "Idea", other: "Other" };

export const submitIssueReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    message: z.string().trim().min(3).max(4000),
    issueType: z.enum(["bug", "looks_wrong", "idea", "other"]),
    route: z.string().max(300),
    theme: z.string().max(20),
    appVersion: z.string().max(40),
    screenshotPath: z.string().max(300).nullable(),
    device: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
    consoleErrors: z.array(z.string().max(600)).max(20),
  }).parse(d))
  .handler(async ({ data, context }) => {
    if (data.screenshotPath && !data.screenshotPath.startsWith(`${context.userId}/`)) throw new Error("Invalid screenshot");
    const { data: row, error } = await context.supabase.from("feedback").insert({
      user_id: context.userId, kind: "issue", issue_type: data.issueType, message: data.message, screen_name: data.route, route: data.route,
      app_version: data.appVersion, theme: data.theme, screenshot_path: data.screenshotPath, device: data.device, console_errors: data.consoleErrors,
    }).select("id").single();
    if (error || !row) throw new Error("Could not save your report. Try again.");
    const { notifyAdmins } = await import("./safety.server");
    await notifyAdmins(`New ${ISSUE_LABEL[data.issueType]?.toLowerCase() ?? "issue"} report`, `${data.route}: ${data.message.slice(0, 120)}`, "/admin");
    return { id: row.id };
  });

async function assertAdmin(supabase: { rpc: (fn: "has_role", args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: boolean | null }> }, userId: string) {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!data) throw new Error("Admin access only");
}

export const getModerationQueue = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [reports, flags, suspensions] = await Promise.all([
      supabaseAdmin.from("message_reports").select("id,reason,details,status,created_at,reporter_id,message:messages(id,chat_id,sender_id,body,deleted_at,created_at)").eq("status", "open").order("created_at", { ascending: false }).limit(50),
      supabaseAdmin.from("message_flags").select("id,chat_id,sender_id,body,category,status,created_at,message_id").eq("status", "open").order("created_at", { ascending: false }).limit(50),
      supabaseAdmin.from("user_suspensions").select("user_id,reason,created_at"),
    ]);
    const ids = new Set<string>();
    for (const r of reports.data ?? []) { ids.add(r.reporter_id); if (r.message) ids.add(r.message.sender_id); }
    for (const f of flags.data ?? []) ids.add(f.sender_id);
    const { data: people } = ids.size ? await supabaseAdmin.from("profiles").select("id,display_name").in("id", [...ids]) : { data: [] };
    const names = Object.fromEntries((people ?? []).map((p) => [p.id, p.display_name]));
    const withContext = await Promise.all((reports.data ?? []).map(async (r) => {
      if (!r.message) return { ...r, context: [] as Array<{ sender: string; body: string }> };
      const { data: around } = await supabaseAdmin.from("messages").select("sender_id,body,created_at").eq("chat_id", r.message.chat_id).lte("created_at", r.message.created_at).order("created_at", { ascending: false }).limit(5);
      return { ...r, context: (around ?? []).reverse().map((m) => ({ sender: names[m.sender_id] ?? "Member", body: m.body })) };
    }));
    return { reports: withContext, flags: flags.data ?? [], suspended: (suspensions.data ?? []).map((s) => s.user_id), names };
  });

export const moderateAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({
    target: z.enum(["report", "flag"]), id: z.string().uuid(),
    action: z.enum(["dismiss", "delete_message", "suspend_user", "unsuspend_user"]),
    messageId: z.string().uuid().nullable(), userId: z.string().uuid().nullable(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const table = data.target === "report" ? "message_reports" : "message_flags";
    if (data.action === "delete_message" && data.messageId) await supabaseAdmin.from("messages").update({ deleted_at: new Date().toISOString() }).eq("id", data.messageId);
    if (data.action === "suspend_user" && data.userId) await supabaseAdmin.from("user_suspensions").upsert({ user_id: data.userId, reason: `From ${data.target}`, created_by: context.userId });
    if (data.action === "unsuspend_user" && data.userId) await supabaseAdmin.from("user_suspensions").delete().eq("user_id", data.userId);
    if (data.action !== "unsuspend_user") await supabaseAdmin.from(table).update({ status: data.action === "dismiss" ? "dismissed" : "actioned" }).eq("id", data.id);
    return { ok: true };
  });

export const updateFeedbackStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), status: z.enum(["new", "looking", "fixed", "wont_fix"]), reply: z.string().trim().max(2000).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const patch: { status: string; admin_reply?: string; replied_at?: string } = { status: data.status };
    if (data.reply) { patch.admin_reply = data.reply; patch.replied_at = new Date().toISOString(); }
    const { data: row, error } = await supabaseAdmin.from("feedback").update(patch).eq("id", data.id).select("user_id,message").single();
    if (error || !row) throw new Error("Could not update that report.");
    if (data.reply) {
      await supabaseAdmin.from("notifications").insert({ id: crypto.randomUUID(), user_id: row.user_id, type: "issue-reply", title: "The 4Core team replied", body: data.reply.slice(0, 400), data: { route: "/profile", server: true } });
    }
    return { ok: true };
  });

/** Signed links for issue screenshots, admin only. */
export const getScreenshotUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ path: z.string().max(300) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed } = await supabaseAdmin.storage.from("feedback-screenshots").createSignedUrl(data.path, 3600);
    return { url: signed?.signedUrl ?? null };
  });
