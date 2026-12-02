import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MESSAGES_PER_HOUR, messagingAllowed, moderateLocal, noteFor, type ModerationReason } from "./moderation";

export type SendResult =
  | { sent: true; id: string }
  | { sent: false; reason: ModerationReason | "error"; note: string; supportive: boolean };

export const sendChatMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ chatId: z.string().uuid(), body: z.string().trim().min(1).max(1000), kind: z.enum(["text", "nudge", "cheer", "train"]).default("text") }).parse(d))
  .handler(async ({ data, context }): Promise<SendResult> => {
    const { aiModerate, ageFromDob, notifyAdmins } = await import("./safety.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const me = context.userId;
    const { data: member, error: membershipError } = await context.supabase.rpc("is_chat_member", { _chat_id: data.chatId, _user_id: me });
    if (membershipError) return { sent: false, reason: "error", note: "Could not check chat access. Try again.", supportive: false };
    if (!member) return { sent: false, reason: "error", note: "You're not in this chat.", supportive: false };
    const [{ data: profile }, { data: suspended }] = await Promise.all([
      supabaseAdmin.from("profiles").select("date_of_birth,social_enabled,messaging_enabled").eq("id", me).single(),
      supabaseAdmin.from("user_suspensions").select("user_id").eq("user_id", me).maybeSingle(),
    ]);
    if (suspended) return { sent: false, reason: "locked", note: "Your messaging is paused while we review a report. Contact hello@4corefuel.com.", supportive: false };
    const age = ageFromDob(profile?.date_of_birth ?? null);
    const gate = messagingAllowed(age, Boolean(profile?.social_enabled), profile?.messaging_enabled !== false);
    if (!gate.ok) return { sent: false, reason: "locked", note: gate.reason, supportive: false };

    const { data: chat } = await supabaseAdmin.from("chats").select("kind").eq("id", data.chatId).single();
    if (chat?.kind === "dm") {
      const { data: others } = await supabaseAdmin.from("chat_members").select("user_id").eq("chat_id", data.chatId).neq("user_id", me);
      const other = others?.[0]?.user_id;
      if (other) {
        const { data: blocked } = await supabaseAdmin.from("blocks").select("blocker_id").or(`and(blocker_id.eq.${me},blocked_id.eq.${other}),and(blocker_id.eq.${other},blocked_id.eq.${me})`).limit(1);
        if (blocked?.length) return { sent: false, reason: "error", note: "You can't message this person.", supportive: false };
      }
    }

    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await supabaseAdmin.from("messages").select("id", { count: "exact", head: true }).eq("sender_id", me).gte("created_at", since);
    if ((count ?? 0) >= MESSAGES_PER_HOUR) return { sent: false, reason: "rate_limit", note: noteFor("rate_limit"), supportive: false };

    const local = moderateLocal(data.body, { age: age ?? 16 });
    let blockReason: ModerationReason | null = local.action === "block" ? local.reason : null;
    if (!blockReason) {
      try { blockReason = await aiModerate(data.body, age ?? 16); }
      catch { return { sent: false, reason: "error", note: "The safety check is unavailable. Your message wasn't sent. Try again shortly.", supportive: false }; }
    }
    if (blockReason) {
      if (blockReason === "self_harm" || blockReason === "threat") {
        await supabaseAdmin.from("message_flags").insert({ chat_id: data.chatId, sender_id: me, body: data.body, category: blockReason });
        await notifyAdmins(blockReason === "self_harm" ? "Safety flag: possible self-harm" : "Safety flag: threat", "A blocked message needs a look in Beta admin.", "/admin");
      }
      return { sent: false, reason: blockReason, note: noteFor(blockReason), supportive: blockReason === "self_harm" };
    }
    const text = local.action === "allow" ? local.text : data.body;
    const masked = local.action === "allow" && local.masked;
    const { data: delivered, error } = await supabaseAdmin.rpc("deliver_moderated_message", { _chat_id: data.chatId, _sender: me, _body: text, _kind: data.kind, _masked: masked });
    const row = delivered?.[0];
    if (row?.limited) return { sent: false, reason: "rate_limit", note: noteFor("rate_limit"), supportive: false };
    if (error || !row?.message_id) {
      console.error("Message insert failed", error?.message);
      return { sent: false, reason: "error", note: "That message didn't send. Try again.", supportive: false };
    }
    await supabaseAdmin.from("chat_members").update({ last_read_at: new Date().toISOString() }).eq("chat_id", data.chatId).eq("user_id", me);
    return { sent: true, id: row.message_id };
  });
