import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { ageOf, parseDob, todayKey } from "./data";
import { freshSocialState } from "./social";
import { timeForTrainingSlot } from "./onboarding";
import { programmeForGoal, type WorkoutEntry } from "./programmes";
import { firstNameFromUser } from "./auth-store";
import { freshData, useDemo, type Data, type LogEntry } from "./store";

export const POLICY_VERSION = "2026-12-01";
export const APP_VERSION = "0.1.0-beta";

const TRANSIENT_KEYS = new Set([
  "xpToast",
  "activeCelebration",
  "sessionCelebrationShown",
  "activeBanner",
  "offline",
]);

export function cloudSnapshot(): Record<string, Json | undefined> {
  const state = useDemo.getState() as unknown as Record<string, unknown>;
  const entries = Object.entries(state).filter(([key, value]) => typeof value !== "function" && !TRANSIENT_KEYS.has(key));
  return JSON.parse(JSON.stringify(Object.fromEntries(entries))) as Record<string, Json | undefined>;
}

function queueKey(userId: string) {
  return `4core-cloud-queue-${userId}`;
}

function saveOfflineCopy(userId: string, snapshot: Record<string, Json | undefined>) {
  try {
    window.localStorage.setItem(queueKey(userId), JSON.stringify(snapshot));
  } catch {
    // The normal Zustand cache remains available if storage is full.
  }
}

export async function flushCloudQueue(userId: string): Promise<boolean> {
  let queued: string | null = null;
  try {
    queued = window.localStorage.getItem(queueKey(userId));
  } catch {
    return false;
  }
  if (!queued) return true;
  const snapshot = JSON.parse(queued) as Record<string, Json | undefined>;
  const { error } = await supabase.from("app_state").upsert({ user_id: userId, state: snapshot, updated_at: new Date().toISOString() });
  if (error) return false;
  try {
    await mirrorStructuredState(userId);
  } catch {
    return false;
  }
  window.localStorage.removeItem(queueKey(userId));
  return true;
}

export async function saveCloudSnapshot(userId: string): Promise<boolean> {
  const snapshot = cloudSnapshot();
  if (!navigator.onLine) {
    saveOfflineCopy(userId, snapshot);
    return false;
  }
  const { error } = await supabase.from("app_state").upsert({ user_id: userId, state: snapshot, updated_at: new Date().toISOString() });
  if (error) {
    saveOfflineCopy(userId, snapshot);
    return false;
  }
  try {
    await mirrorStructuredState(userId);
    window.localStorage.removeItem(queueKey(userId));
    return true;
  } catch {
    saveOfflineCopy(userId, snapshot);
    return false;
  }
}

function dobToIso(dob: Data["dob"]): string | null {
  if (!dob) return null;
  const parsed = parseDob(dob);
  if (!parsed) return null;
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
}

function isoToDob(value: string | null): Data["dob"] {
  if (!value) return null;
  const [y, m, d] = value.split("-");
  return y && m && d ? { y, m: String(Number(m)), d: String(Number(d)) } : null;
}

export async function saveOnboardingToCloud(user: User, firstName?: string): Promise<{ ok: boolean; reason?: string }> {
  const current = useDemo.getState();
  const pending = current.pendingOnboarding;
  if (!pending.healthConsent) return { ok: false, reason: "Please agree to health and training data use to continue." };
  const parsedDob = parseDob(pending.dob);
  if (!parsedDob) return { ok: false, reason: "Check your date of birth." };
  const age = ageOf(parsedDob);
  const name = firstName?.trim() || firstNameFromUser(user);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/London";
  const { error: profileError } = await supabase.from("profiles").update({
    display_name: name,
    date_of_birth: dobToIso(pending.dob),
    goal: pending.goal ?? "build",
    training_days: pending.trainingDays,
    usual_training_time: timeForTrainingSlot(pending.timeSlot),
    timezone,
    onboarding_complete: true,
    social_enabled: age >= 18,
    updated_at: new Date().toISOString(),
  }).eq("id", user.id);
  if (profileError) return { ok: false, reason: profileError.message };

  const { error: consentError } = await supabase.from("consents").upsert({
    user_id: user.id,
    policy_version: POLICY_VERSION,
    health_accepted: true,
    marketing_accepted: age >= 16 && pending.marketingConsent,
    accepted_at: new Date().toISOString(),
  }, { onConflict: "user_id,policy_version" });
  if (consentError) return { ok: false, reason: consentError.message };

  const committed = current.commitOnboarding({ provider: user.app_metadata.provider === "google" ? "google" : "email", ...(user.email ? { email: user.email } : {}), firstName: name });
  if (!committed.ok) return committed;

  const today = todayKey();
  if (pending.firstDrinkLogged) {
    const { error: waterError } = await supabase.from("water_logs").insert({ user_id: user.id, logged_on: today, amount_ml: 250 });
    if (waterError) return { ok: false, reason: waterError.message };
  }

  const programme = programmeForGoal(pending.goal ?? "build");
  const planned = programme.days.map((day, index) => ({
    id: crypto.randomUUID(),
    user_id: user.id,
    scheduled_for: today,
    day_id: day.id,
    title: day.title,
    session_time: timeForTrainingSlot(pending.timeSlot),
    plan: { programmeId: programme.id, week: 1, position: index } as unknown as NonNullable<Json>,
  }));
  const { error: planError } = await supabase.from("planned_sessions").insert(planned);
  if (planError) return { ok: false, reason: planError.message };

  if (pending.inviteCode) {
    const friend = await supabase.rpc("request_friend", { _code: pending.inviteCode });
    if (!friend.error && !friend.data?.[0]?.ok) {
      await supabase.rpc("join_squad", { _code: pending.inviteCode });
    }
  }

  const { data: profile } = await supabase.from("profiles").select("welcome_seen_at").eq("id", user.id).single();
  if (!profile?.welcome_seen_at) {
    useDemo.getState().pushNotification({
      type: "coach-briefing",
      category: "coach",
      title: "Welcome to the 4Core beta",
      body: "You're in the 4Core beta. Tell us what you think from Profile, Send feedback.",
      route: "/profile",
    }, { force: true });
    await supabase.from("profiles").update({ welcome_seen_at: new Date().toISOString() }).eq("id", user.id);
  }
  await supabase.from("app_sessions").upsert({ user_id: user.id, active_on: today, last_seen_at: new Date().toISOString() });
  await saveCloudSnapshot(user.id);
  return { ok: true };
}

export async function loadCloudAccount(user: User): Promise<{ onboardingComplete: boolean; loaded: boolean; error?: string }> {
  const { data: profile, error: profileError } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (profileError) return { onboardingComplete: false, loaded: false, error: profileError.message };
  if (!profile) return { onboardingComplete: false, loaded: false };
  const { data: saved, error: stateError } = await supabase.from("app_state").select("state").eq("user_id", user.id).maybeSingle();
  if (stateError) return { onboardingComplete: profile.onboarding_complete, loaded: false, error: stateError.message };
  const localState = useDemo.getState();
  const appearance = localState.appearance;
  const localPending = localState.pendingOnboarding;
  const snapshot = saved?.state && typeof saved.state === "object" && !Array.isArray(saved.state) ? saved.state as Partial<Data> : {};
  const hasLocalProgress = Boolean(parseDob(localPending.dob) || localPending.goal || localPending.firstDrinkLogged || localPending.healthConsent);
  const pendingOnboarding = hasLocalProgress ? localPending : (snapshot.pendingOnboarding ?? localPending);
  const onboardStep = hasLocalProgress ? localState.onboardStep : (snapshot.onboardStep ?? localState.onboardStep);
  useDemo.setState({
    ...freshData(),
    ...snapshot,
    appearance,
    pendingOnboarding,
    onboardStep,
    onboarded: profile.onboarding_complete,
    name: profile.display_name,
    email: user.email ?? "",
    dob: isoToDob(profile.date_of_birth),
    usualTrainingTime: profile.usual_training_time.slice(0, 5),
    profile: {
      ...freshData().profile,
      goal: (profile.goal === "perform" || profile.goal === "maintain" || profile.goal === "lean" ? profile.goal : "build"),
      trainingDays: profile.training_days,
      ...(profile.height_cm !== null ? { heightCm: Number(profile.height_cm) } : {}),
      ...(profile.weight_kg !== null ? { weightKg: Number(profile.weight_kg) } : {}),
    },
    points: 0,
    social: freshSocialState(`@${profile.friend_code.toLowerCase()}`),
    activeBanner: null,
    activeCelebration: null,
    xpToast: null,
  });
  await supabase.from("app_sessions").upsert({ user_id: user.id, active_on: todayKey(), last_seen_at: new Date().toISOString() });
  return { onboardingComplete: profile.onboarding_complete, loaded: Boolean(saved) };
}

function hashUuid(key: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  let c = 0x9e3779b9;
  let d = 0x85ebca6b;
  for (let i = 0; i < key.length; i += 1) {
    const code = key.charCodeAt(i);
    a = Math.imul(a ^ code, 16777619);
    b = Math.imul(b ^ code, 2246822519);
    c = Math.imul(c ^ code, 3266489917);
    d = Math.imul(d ^ code, 668265263);
  }
  const hex = [a, b, c, d].map((n) => (n >>> 0).toString(16).padStart(8, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const idFor = (key: string) => UUID.test(key) ? key : hashUuid(key);

let lastMirror: { userId: string; logIds: Set<string>; water: Record<string, number>; savedMealIds: Set<string>; workoutIds: Set<string>; xpIds: Set<string> } | null = null;

export function resetCloudMirror() {
  lastMirror = null;
}

async function mirrorStructuredState(userId: string) {
  const state = useDemo.getState();
  let previous = lastMirror?.userId === userId ? lastMirror : null;
  const initialising = !previous;
  if (!previous) {
    const [logs, meals, workouts, xp, water] = await Promise.all([
      supabase.from("food_logs").select("id").eq("user_id", userId),
      supabase.from("saved_meals").select("id").eq("user_id", userId),
      supabase.from("workouts").select("id").eq("user_id", userId),
      supabase.from("xp_events").select("id").eq("user_id", userId),
      supabase.from("water_logs").select("logged_on,amount_ml").eq("user_id", userId),
    ]);
    const failure = [logs, meals, workouts, xp, water].find((result) => result.error);
    if (failure?.error) throw new Error(failure.error.message);
    const waterTotals: Record<string, number> = {};
    for (const row of water.data ?? []) waterTotals[row.logged_on] = (waterTotals[row.logged_on] ?? 0) + row.amount_ml;
    previous = {
      userId,
      logIds: new Set((logs.data ?? []).map((row) => row.id)),
      water: waterTotals,
      savedMealIds: new Set((meals.data ?? []).map((row) => row.id)),
      workoutIds: new Set((workouts.data ?? []).map((row) => row.id)),
      xpIds: new Set((xp.data ?? []).map((row) => row.id)),
    };
  }

  const nextLogs = state.log.filter((entry) => !previous.logIds.has(idFor(entry.id)) && !previous.logIds.has(entry.id));
  if (nextLogs.length) {
    const { error } = await supabase.from("food_logs").insert(nextLogs.map((entry: LogEntry) => ({
      id: idFor(entry.id), user_id: userId, logged_on: entry.date, meal: entry.meal, kind: entry.kind,
      name: entry.name, brand: entry.brand ?? null, serving_label: entry.servingLabel, quantity: entry.qty,
      nutrients: entry.nutrients as unknown as NonNullable<Json>, source: entry.source, external_id: entry.sku ?? null,
    })));
    if (error) throw new Error(error.message);
  }
  if (!initialising) {
    const removedLogs = [...previous.logIds].filter((id) => !state.log.some((entry) => idFor(entry.id) === id || entry.id === id));
    for (const id of removedLogs) await supabase.from("food_logs").delete().eq("user_id", userId).eq("id", idFor(id));
  }

  for (const [date, amount] of Object.entries(state.waterMl)) {
    const before = previous.water[date] ?? 0;
    if (amount > before) {
      const { error } = await supabase.from("water_logs").insert({ user_id: userId, logged_on: date, amount_ml: Math.round(amount - before) });
      if (error) throw new Error(error.message);
    }
  }

  const nextMeals = state.savedMeals.filter((meal) => !previous.savedMealIds.has(idFor(meal.id)) && !previous.savedMealIds.has(meal.id));
  if (nextMeals.length) await supabase.from("saved_meals").insert(nextMeals.map((meal) => ({ id: idFor(meal.id), user_id: userId, name: meal.name, meal: meal.meal ?? null, items: meal.items as unknown as NonNullable<Json> })));
  if (!initialising) {
    const removedMeals = [...previous.savedMealIds].filter((id) => !state.savedMeals.some((meal) => idFor(meal.id) === id || meal.id === id));
    for (const id of removedMeals) await supabase.from("saved_meals").delete().eq("user_id", userId).eq("id", idFor(id));
  }

  const savedFoods = [
    ...state.favourites.map((food) => ({ id: idFor(`favourite-${food.id}`), user_id: userId, list_kind: "favourite", food: food as unknown as NonNullable<Json> })),
    ...state.recents.map((food) => ({ id: idFor(`recent-${food.id}`), user_id: userId, list_kind: "recent", food: food as unknown as NonNullable<Json> })),
  ];
  if (savedFoods.length) await supabase.from("saved_foods").upsert(savedFoods, { onConflict: "id" });

  const nextWorkouts = state.workoutLog.filter((workout) => !previous.workoutIds.has(idFor(workout.id)) && !previous.workoutIds.has(workout.id));
  if (nextWorkouts.length) {
    const { error } = await supabase.from("workouts").insert(nextWorkouts.map((workout: WorkoutEntry) => ({
      id: idFor(workout.id), user_id: userId, programme_id: workout.programmeId, day_id: workout.dayId,
      title: workout.title, scheduled_for: workout.date, completed_at: `${workout.date}T12:00:00Z`, status: "completed",
      data: workout as unknown as NonNullable<Json>,
    })));
    if (error) throw new Error(error.message);
    const sets = nextWorkouts.flatMap((workout) => workout.exercises.flatMap((exercise, position) => exercise.sets.map((set, index) => ({
      user_id: userId, workout_id: idFor(workout.id), exercise_id: exercise.exerciseId, position,
      set_number: index + 1, weight_kg: set.weightKg, reps: set.reps, effort: set.rpe, completed: set.done,
    }))));
    if (sets.length) await supabase.from("workout_sets").insert(sets);
  }

  const bestLifts = new Map<string, { workout: WorkoutEntry; weightKg: number; reps: number; estimated: number }>();
  for (const workout of state.workoutLog) for (const exercise of workout.exercises) for (const set of exercise.sets) {
    if (!set.done || set.weightKg <= 0 || set.reps <= 0) continue;
    const estimated = Math.round(set.weightKg * (1 + set.reps / 30));
    const best = bestLifts.get(exercise.exerciseId);
    if (!best || estimated > best.estimated) bestLifts.set(exercise.exerciseId, { workout, weightKg: set.weightKg, reps: set.reps, estimated });
  }
  const records = [...bestLifts.entries()].map(([exerciseId, best]) => ({ id: idFor(`pr-${exerciseId}`), user_id: userId, exercise_id: exerciseId, achieved_on: best.workout.date, weight_kg: best.weightKg, reps: best.reps, estimated_max_kg: best.estimated }));
  if (records.length) await supabase.from("personal_records").upsert(records, { onConflict: "id" });

  const nextXp = state.game.xpLedger.filter((event) => !previous.xpIds.has(idFor(event.id)) && !previous.xpIds.has(event.id) && event.xp > 0);
  if (nextXp.length) {
    await supabase.from("xp_events").insert(nextXp.map((event) => ({ id: idFor(event.id), user_id: userId, amount: event.xp, event_key: event.type, label: event.label, occurred_on: event.date })));
    const activity = nextXp.filter((event) => ["workout_finished", "perfect_day", "streak_milestone", "new_pr"].includes(event.type)).map((event) => ({
      id: idFor(`activity-${event.id}`), user_id: userId,
      event_type: event.type === "workout_finished" ? "workout_completed" : event.type === "perfect_day" ? "core_closed" : event.type === "new_pr" ? "personal_record" : "streak_milestone",
      label: event.type === "workout_finished" ? "Finished a workout" : event.type === "perfect_day" ? "Closed all 4 Cores" : event.type === "new_pr" ? "Set a personal record" : "Reached a streak milestone",
    }));
    if (activity.length) await supabase.from("activity_events").upsert(activity, { onConflict: "id" });
  }

  const progress = Object.entries(state.game.streakCalendar).map(([date, status]) => ({
    user_id: userId, progress_on: date, cores: { status } as NonNullable<Json>,
    energy_percent: status === "perfect" ? 100 : 0, performance_percent: status === "perfect" || state.restDaysLogged.includes(date) ? 100 : 0,
    hydration_percent: status === "perfect" ? 100 : 0, recovery_percent: status === "perfect" ? 100 : 0, perfect_day: status === "perfect",
  }));
  if (progress.length) await supabase.from("daily_progress").upsert(progress, { onConflict: "user_id,progress_on" });
  if (state.game.badges.length) await supabase.from("user_badges").upsert(state.game.badges.filter((badge) => badge !== "group-leader").map((badge) => ({ id: idFor(`badge-${badge}`), user_id: userId, badge_key: badge, label: badge.replaceAll("-", " ") })), { onConflict: "user_id,badge_key", ignoreDuplicates: true });
  if (state.notifications.length) await supabase.from("notifications").upsert(state.notifications.filter((notification) => !notification.server).map((notification) => ({ id: idFor(notification.id), user_id: userId, type: notification.type, title: notification.title, body: notification.body, data: { category: notification.category, route: notification.route } as NonNullable<Json>, read_at: notification.read ? new Date().toISOString() : null, created_at: notification.createdAt })), { onConflict: "id" });

  await supabase.from("user_game").upsert({ user_id: userId, xp: state.game.xp, level: Math.max(1, Math.floor(state.game.xp / 500) + 1), current_streak: state.game.streakDays, longest_streak: state.game.bestStreak, last_activity_on: state.game.streakLastSecuredDate, freezes: state.game.freezes, game: state.game as unknown as NonNullable<Json>, updated_at: new Date().toISOString() });
  await supabase.from("user_settings").upsert({ user_id: userId, theme: state.appearance, simple_mode: !state.advancedStats, settings: { equipmentOwned: state.equipmentOwned, planSwaps: state.planSwaps, workoutSound: state.workoutSound } as NonNullable<Json>, updated_at: new Date().toISOString() });
  await supabase.from("notification_settings").upsert({ user_id: userId, preferences: state.notif as unknown as NonNullable<Json>, quiet_hours: state.quietHours as NonNullable<Json>, updated_at: new Date().toISOString() });
  const gettingStartedRows = [
    { item_key: "card", completed_at: null, dismissed_at: state.gettingStartedDismissed ? new Date().toISOString() : null },
    { item_key: "first-drink", completed_at: Object.values(state.waterMl).some((amount) => amount > 0) ? new Date().toISOString() : null, dismissed_at: null },
    { item_key: "body-stats", completed_at: state.profilePersonalised ? new Date().toISOString() : null, dismissed_at: null },
    { item_key: "find-friends", completed_at: state.social.friends.length || state.social.crews.length ? new Date().toISOString() : null, dismissed_at: null },
    { item_key: "coach", completed_at: state.coachHistory.length || state.coachMessages.some((message) => message.role === "user") ? new Date().toISOString() : null, dismissed_at: null },
  ];
  await supabase.from("getting_started").upsert(gettingStartedRows.map((row) => ({ ...row, user_id: userId })), { onConflict: "user_id,item_key" });
  await supabase.rpc("recalculate_streak", { _user_id: userId });

  lastMirror = { userId, logIds: new Set(state.log.map((item) => idFor(item.id))), water: { ...state.waterMl }, savedMealIds: new Set(state.savedMeals.map((item) => idFor(item.id))), workoutIds: new Set(state.workoutLog.map((item) => idFor(item.id))), xpIds: new Set(state.game.xpLedger.map((item) => idFor(item.id))) };
}
