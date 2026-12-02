import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { issueReportSchema, issueRow } from "./issue";

const ISSUE_LABEL: Record<string, string> = { bug: "Bug", looks_wrong: "Looks wrong", idea: "Idea", other: "Other" };

export const submitIssueReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => issueReportSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.from("feedback").insert(issueRow(data, context.userId)).select("id").single();
    if (error || !row) throw new Error("Could not save your report. Try again.");
    const { notifyAdmins } = await import("./safety.server");
    await notifyAdmins(`New ${ISSUE_LABEL[data.issueType]?.toLowerCase() ?? "issue"} report`, `${data.route}: ${data.message.slice(0, 120)}`, "/admin");
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const setting = await supabaseAdmin.from("beta_settings").select("email_alerts_requested").eq("id", true).single();
      if (setting.data?.email_alerts_requested) {
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        const d = data.device;
        const device = [d["platform"], d["browser"], d["width"] && d["height"] ? `${d["width"]}x${d["height"]}` : null].filter(Boolean).join(", ");
        await sendTemplateEmail("issue-alert", "yusuf@4corenutrition.com", {
          templateData: { issueType: ISSUE_LABEL[data.issueType]?.toLowerCase() ?? "issue", route: data.route, message: data.message.slice(0, 1000), device, adminUrl: "https://beta.4corefuel.com/admin" },
          idempotencyKey: `issue-alert-${row.id}`,
        });
      }
    } catch (e) { console.error("Issue alert email failed", e); }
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
      // Read context through the caller's policies: unreported private messages stay private.
      const { data: around } = await context.supabase.from("messages").select("sender_id,body,created_at").eq("chat_id", r.message.chat_id).lte("created_at", r.message.created_at).order("created_at", { ascending: false }).limit(5);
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
    const target = await supabaseAdmin.from(table).select("message_id").eq("id", data.id).single();
    if (target.error || !target.data) throw new Error("Report not found");
    const messageId = target.data.message_id;
    let senderId: string | null = null;
    if (data.target === "flag") {
      const flag = await supabaseAdmin.from("message_flags").select("sender_id").eq("id", data.id).single();
      senderId = flag.data?.sender_id ?? null;
    } else if (messageId) {
      const message = await supabaseAdmin.from("messages").select("sender_id").eq("id", messageId).single();
      senderId = message.data?.sender_id ?? null;
    }
    if (data.action === "delete_message" && messageId) { const result = await supabaseAdmin.from("messages").update({ deleted_at: new Date().toISOString() }).eq("id", messageId); if (result.error) throw new Error("Could not remove message"); }
    if (data.action === "suspend_user" && senderId) { const result = await supabaseAdmin.from("user_suspensions").upsert({ user_id: senderId, reason: `From ${data.target}`, created_by: context.userId }); if (result.error) throw new Error("Could not suspend messaging"); }
    if (data.action === "unsuspend_user" && senderId) await supabaseAdmin.from("user_suspensions").delete().eq("user_id", senderId);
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

export const getBetaEmailSetting = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await assertAdmin(context.supabase, context.userId);
  const result = await context.supabase.from("beta_settings").select("email_alerts_requested").eq("id", true).single();
  return { requested: result.data?.email_alerts_requested ?? false, ready: true };
});
export const setBetaEmailSetting = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ requested: z.boolean() }).parse(d)).handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const result = await context.supabase.from("beta_settings").update({ email_alerts_requested: data.requested }).eq("id", true);
    if (result.error) throw new Error("Could not save email preference");
    return { ok: true };
  });
