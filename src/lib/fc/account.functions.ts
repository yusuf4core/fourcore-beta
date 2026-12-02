import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const userId = context.userId;
    const { data: files } = await supabaseAdmin.storage.from("feedback-screenshots").list(userId, { limit: 1000 });
    if (files?.length) {
      await supabaseAdmin.storage.from("feedback-screenshots").remove(files.map((file) => `${userId}/${file.name}`));
    }
    const cards = await supabaseAdmin.storage.from("share-cards").list(userId, { limit: 1000 });
    if (cards.data?.length) await supabaseAdmin.storage.from("share-cards").remove(cards.data.map((file) => `${userId}/${file.name}`));
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) {
      console.error("Account deletion failed", error.code, error.message);
      throw new Error("Your account could not be deleted. Please try again.");
    }
    return { ok: true };
  });

export const exportMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = context.supabase;
    const userId = context.userId;
    const [profile, consents, appState, foodLogs, waterLogs, savedMeals, savedFoods, workouts, workoutSets, plannedSessions, personalRecords, dailyProgress, userGame, xpEvents, badges, quests, conversations, messages, notificationSettings, notifications, gettingStarted, settings, friendships, squads, feedback] = await Promise.all([
      db.from("profiles").select("*").eq("id", userId).maybeSingle(),
      db.from("consents").select("*").eq("user_id", userId),
      db.from("app_state").select("state,updated_at").eq("user_id", userId).maybeSingle(),
      db.from("food_logs").select("*").eq("user_id", userId),
      db.from("water_logs").select("*").eq("user_id", userId),
      db.from("saved_meals").select("*").eq("user_id", userId),
      db.from("saved_foods").select("*").eq("user_id", userId),
      db.from("workouts").select("*").eq("user_id", userId),
      db.from("workout_sets").select("*").eq("user_id", userId),
      db.from("planned_sessions").select("*").eq("user_id", userId),
      db.from("personal_records").select("*").eq("user_id", userId),
      db.from("daily_progress").select("*").eq("user_id", userId),
      db.from("user_game").select("*").eq("user_id", userId).maybeSingle(),
      db.from("xp_events").select("*").eq("user_id", userId),
      db.from("user_badges").select("*").eq("user_id", userId),
      db.from("user_quests").select("*").eq("user_id", userId),
      db.from("coach_conversations").select("*").eq("user_id", userId),
      db.from("coach_messages").select("*").eq("user_id", userId),
      db.from("notification_settings").select("*").eq("user_id", userId).maybeSingle(),
      db.from("notifications").select("*").eq("user_id", userId),
      db.from("getting_started").select("*").eq("user_id", userId),
      db.from("user_settings").select("*").eq("user_id", userId).maybeSingle(),
      db.from("friendships").select("*").or(`requester_id.eq.${userId},addressee_id.eq.${userId}`),
      db.from("squad_members").select("squad_id,joined_at,squads(name,invite_code)").eq("user_id", userId),
      db.from("feedback").select("*").eq("user_id", userId),
    ]);
    const failure = [profile, consents, appState, foodLogs, waterLogs, savedMeals, savedFoods, workouts, workoutSets, plannedSessions, personalRecords, dailyProgress, userGame, xpEvents, badges, quests, conversations, messages, notificationSettings, notifications, gettingStarted, settings, friendships, squads, feedback].find((result) => result.error);
    if (failure?.error) throw new Error("Your export could not be prepared. Please try again.");
    return {
      exportedAt: new Date().toISOString(),
      profile: profile.data,
      consents: consents.data,
      appState: appState.data,
      foodLogs: foodLogs.data,
      waterLogs: waterLogs.data,
      savedMeals: savedMeals.data,
      savedFoods: savedFoods.data,
      workouts: workouts.data,
      workoutSets: workoutSets.data,
      plannedSessions: plannedSessions.data,
      personalRecords: personalRecords.data,
      dailyProgress: dailyProgress.data,
      game: userGame.data,
      xpEvents: xpEvents.data,
      badges: badges.data,
      quests: quests.data,
      coachConversations: conversations.data,
      coachMessages: messages.data,
      notificationSettings: notificationSettings.data,
      notifications: notifications.data,
      gettingStarted: gettingStarted.data,
      settings: settings.data,
      friendships: friendships.data,
      squadMemberships: squads.data,
      feedback: feedback.data,
    };
  });

export const recordClientError = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ message: z.string().max(2000), stack: z.string().max(12000).optional(), screen: z.string().max(200), metadata: z.record(z.string(), z.unknown()).optional() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("error_logs").insert({ user_id: context.userId, message: data.message, stack: data.stack ?? null, screen_name: data.screen, app_version: "0.1.0-beta", metadata: (data.metadata ?? {}) as NonNullable<Json> });
    if (error) throw new Error("Could not record error");
    return { ok: true };
  });

export const getAdminOverview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: { user } } = await context.supabase.auth.getUser();
    let { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const configured = (process.env["ADMIN_EMAILS"] ?? "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);
    if (!isAdmin && user?.email && configured.includes(user.email.toLowerCase())) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.from("user_roles").upsert({ user_id: context.userId, role: "admin" }, { onConflict: "user_id,role" });
      const checked = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
      isAdmin = Boolean(checked.data);
    }
    if (!isAdmin) return { allowed: false as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const today = new Date().toISOString().slice(0, 10);
    const [users, active, feedback, errors] = await Promise.all([
      supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("app_sessions").select("user_id", { count: "exact", head: true }).eq("active_on", today),
      supabaseAdmin.from("feedback").select("id,user_id,screen_name,app_version,message,screenshot_path,created_at,status,admin_reply,issue_type,route,theme,device,console_errors,profiles(display_name)").order("created_at", { ascending: false }).limit(50),
      supabaseAdmin.from("error_logs").select("id,user_id,message,stack,screen_name,app_version,created_at,profiles(display_name)").order("created_at", { ascending: false }).limit(50),
    ]);
    return {
      allowed: true as const,
      userCount: users.count ?? 0,
      dailyActiveUsers: active.count ?? 0,
      feedback: feedback.data ?? [],
      errors: errors.data ?? [],
      configuredAdmin: Boolean(user?.email && configured.includes(user.email.toLowerCase())),
    };
  });
