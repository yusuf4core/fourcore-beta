import { nextReward } from "./data";
import type { DailyTargets } from "./goals";
import type { Nutrients } from "./foods";

export type NotifType =
  | "admin-alert"
  | "issue-reply"
  | "group-invite"
  | "group-leader"
  | "morning-digest"
  | "fuel-window"
  | "protein-gap"
  | "hydration"
  | "caffeine-cutoff"
  | "streak-risk"
  | "reward-unlocked"
  | "offer-drop"
  | "weekly-checkin"
  | "coach-briefing"
  | "evening-recap"
  | "league-update"
  | "friend-request"
  | "challenge-invite"
  | "challenge-result"
  | "train-together"
  | "crew-milestone"
  | "post-reaction";

export type NotifCategory = "fuel" | "training" | "rewards" | "offers" | "weeklyCheckin" | "coach" | "social";

export type NotifPrefs = {
  morningDigest?: boolean;
  morningDigestTime?: string; // "08:00"
  sessionReminders?: boolean;
  streakAtRisk?: boolean;
  squadActivity?: boolean;
  fuel: boolean;
  training: boolean;
  rewards: boolean;
  offers: boolean;
  weeklyCheckin: boolean;
  coach: boolean;
  social: boolean;
};

export type QuietHours = {
  enabled: boolean;
  start: string; // "22:00"
  end: string; // "07:00"
};

export type AppNotification = {
  id: string;
  type: NotifType;
  category: NotifCategory;
  title: string;
  body: string;
  route: string;
  createdAt: string;
  read: boolean;
  promotional?: boolean;
  server?: boolean;
};

export const NOTIF_TYPE_LABELS: Array<{ type: NotifType; label: string; category: NotifCategory }> = [
  { type: "morning-digest", label: "Morning digest", category: "coach" },
  { type: "fuel-window", label: "Fuel window", category: "fuel" },
  { type: "protein-gap", label: "Protein gap (18:00)", category: "fuel" },
  { type: "hydration", label: "Hydration nudge", category: "fuel" },
  { type: "caffeine-cutoff", label: "Caffeine cut-off", category: "fuel" },
  { type: "streak-risk", label: "Streak at risk", category: "training" },
  { type: "reward-unlocked", label: "Reward unlocked", category: "rewards" },
  { type: "offer-drop", label: "Offer drop", category: "offers" },
  { type: "weekly-checkin", label: "Weekly check-in", category: "weeklyCheckin" },
  { type: "coach-briefing", label: "Coach briefing ready", category: "coach" },
  { type: "evening-recap", label: "Evening recap (21:00)", category: "coach" },
  { type: "league-update", label: "League update", category: "training" },
  { type: "friend-request", label: "Friend request", category: "social" },
  { type: "challenge-invite", label: "Challenge invite", category: "social" },
  { type: "challenge-result", label: "Challenge result", category: "social" },
  { type: "train-together", label: "Train together", category: "social" },
  { type: "crew-milestone", label: "Group milestone", category: "social" },
  { type: "post-reaction", label: "Post reactions", category: "social" },
];

export function isInQuietHours(qh: QuietHours, now = new Date()): boolean {
  if (!qh.enabled) return false;
  const [sh = 22, sm = 0] = qh.start.split(":").map(Number);
  const [eh = 7, em = 0] = qh.end.split(":").map(Number);
  const cur = now.getHours() * 60 + now.getMinutes();
  const start = sh * 60 + sm;
  const end = eh * 60 + em;
  if (start <= end) return cur >= start && cur < end;
  return cur >= start || cur < end;
}

export function promoPushesThisWeek(timestamps: number[], nowMs = Date.now()): number {
  const weekMs = 7 * 86_400_000;
  return timestamps.filter((t) => nowMs - t < weekMs).length;
}

export function canDeliverScheduledPush(opts: {
  category: NotifCategory;
  promotional?: boolean;
  prefs: NotifPrefs;
  quietHours: QuietHours;
  marketingConsent: boolean;
  age: number;
  promoPushTimestamps: number[];
}): { allowed: boolean; reason?: string } {
  if (!opts.prefs[opts.category]) return { allowed: false, reason: "Notification toggle is off" };
  if (isInQuietHours(opts.quietHours)) return { allowed: false, reason: "Quiet hours active" };
  if (opts.promotional) {
    if (!opts.marketingConsent) return { allowed: false, reason: "Marketing consent is off" };
    if (opts.age < 18) return { allowed: false, reason: "Under 18 promotional guardrail" };
    if (promoPushesThisWeek(opts.promoPushTimestamps) >= 3) {
      return { allowed: false, reason: "Weekly promo cap reached (3/week)" };
    }
  }
  return { allowed: true };
}

export type NotifBuildState = {
  total: Nutrients;
  targets: DailyTargets;
  waterMl: number;
  points: number;
  foundersClaimed: number;
  sessionsThisWeek: number;
  trainingDaysGoal: number;
  age: number;
  nextSessionName: string;
  nextSessionTime?: string;
  isRestToday?: boolean;
  streakDays?: number;
  xpToday?: number;
  leagueRank?: number;
  leagueTier?: string;
};

export function defaultNotifPrefsForAge(age: number): NotifPrefs {
  const isAdult = age >= 18;
  return {
    morningDigest: true,
    morningDigestTime: "08:00",
    sessionReminders: true,
    streakAtRisk: true,
    squadActivity: isAdult,
    fuel: true,
    training: true,
    rewards: true,
    offers: false,
    weeklyCheckin: true,
    coach: true,
    social: isAdult,
  };
}

export function formatLitresShort(ml: number): string {
  const l = ml / 1000;
  const rounded = Math.round(l * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded} L` : `${rounded.toFixed(1)} L`;
}

export function buildMorningDigestBody(opts: {
  nextSessionName: string;
  sessionTime: string;
  waterTargetMl: number;
  isRestToday?: boolean | undefined;
}): string {
  const water = formatLitresShort(opts.waterTargetMl);
  if (opts.isRestToday) {
    return `Morning. Rest day today. Aim for ${water} water.`;
  }
  return `Morning. ${opts.sessionTime} ${opts.nextSessionName} today. Aim for ${water} water.`;
}

export function buildNotification(type: NotifType, st: NotifBuildState): Omit<AppNotification, "id" | "createdAt" | "read"> {
  const proteinLeft = Math.max(0, Math.round(st.targets.protein - st.total.protein));
  const waterLeft = Math.max(0, st.targets.waterMl - st.waterMl);
  const next = nextReward(st.points, st.foundersClaimed);
  const under16 = st.age < 16;

  switch (type) {
    case "group-invite":
    case "group-leader":
      return { type, category: "social", title: type === "group-invite" ? "Group invite" : "Group leader", body: "You have a group update.", route: "/squad" };
    case "admin-alert":
    case "issue-reply":
      return { type, category: "coach", title: "4Core team", body: "You have an update from the 4Core team.", route: type === "admin-alert" ? "/admin" : "/profile" };
    case "morning-digest":
      return {
        type,
        category: "coach",
        title: "Morning digest",
        body: buildMorningDigestBody({
          nextSessionName: st.nextSessionName,
          sessionTime: st.nextSessionTime ?? "18:00",
          waterTargetMl: st.targets.waterMl,
          isRestToday: st.isRestToday,
        }),
        route: "/today",
      };
    case "fuel-window":
      return {
        type,
        category: "fuel",
        title: "Session in 45 min",
        body: under16
          ? `Good time for a non-stim can and 30g carbs before ${st.nextSessionName}.`
          : `Good time for your can before ${st.nextSessionName}.`,
        route: "/train",
      };
    case "protein-gap":
      return {
        type,
        category: "fuel",
        title: "Evening protein check",
        body:
          proteinLeft > 0
            ? `${proteinLeft}g protein left for today. A high-protein dinner closes the gap.`
            : "Protein target hit for today. Strong consistency.",
        route: "/intake",
      };
    case "hydration":
      return {
        type,
        category: "fuel",
        title: "Hydration nudge",
        body:
          waterLeft > 0
            ? `You're at ${st.waterMl}ml. Drink ${Math.min(500, waterLeft)}ml now to stay on pace.`
            : "Hydration target hit. Keep sipping through the evening.",
        route: "/intake",
      };
    case "caffeine-cutoff":
      return {
        type,
        category: "fuel",
        title: "Caffeine cut-off at 16:00",
        body: `${st.total.caffeine}mg logged today. Switch to non-stim or water now to protect sleep.`,
        route: "/intake",
      };
    case "streak-risk":
      {
        const days = st.streakDays ?? 23;
        return {
          type,
          category: "training",
          title: "Streak at risk",
          body: `Your ${days}-day streak needs one log. Takes 10 seconds.`,
          route: "/today?quick=1",
        };
      }
    case "reward-unlocked":
      return {
        type,
        category: "rewards",
        title: "Reward unlocked",
        body: `${next.remaining <= 0 ? next.title : "One can, your choice"} is ready to claim. Points stay on your total.`,
        route: "/rewards",
      };
    case "offer-drop":
      return {
        type,
        category: "offers",
        title: "New member drop: The Berry One",
        body: "Members get 48h early access before Friday's launch. Tap to copy code BERRY48.",
        route: "/offers",
        promotional: true,
      };
    case "weekly-checkin":
      return {
        type,
        category: "weeklyCheckin",
        title: "Sunday check-in",
        body: `This week: ${st.sessionsThisWeek}/${st.trainingDaysGoal} sessions done, 86% protein hit rate, ${st.points} lifetime pts.`,
        route: "/today",
      };
    case "coach-briefing":
      return {
        type,
        category: "coach",
        title: "Daily briefing ready",
        body: `Your nutrition gap, ${st.nextSessionName} focus and recovery check are ready.`,
        route: "/coach",
      };
    case "evening-recap":
      return {
        type,
        category: "coach",
        title: "Your evening recap is ready",
        body: `${st.xpToday ?? 60} XP today, ${st.streakDays ?? 23}-day streak, #${st.leagueRank ?? 6} in ${st.leagueTier ?? "Gold"} league.`,
        route: "/today",
      };
    case "league-update":
      return {
        type,
        category: "training",
        title: `${st.leagueTier ?? "Gold"} league update`,
        body: `You're #${st.leagueRank ?? 6} of 30. Top 7 move up on Sunday at 20:00.`,
        route: "/squad",
      };
    case "friend-request":
      return {
        type,
        category: "social",
        title: "New friend request",
        body: "Kieran Bell wants to be your friend on 4Core.",
        route: "/squad",
      };
    case "challenge-invite":
      return {
        type,
        category: "social",
        title: "Challenge invite",
        body: "Callum invited you to a 1v1 XP duel this week.",
        route: "/squad",
      };
    case "challenge-result":
      return {
        type,
        category: "social",
        title: "Challenge finished",
        body: "You won the 1v1 XP duel with Callum. +50 XP banked.",
        route: "/squad",
      };
    case "train-together":
      return {
        type,
        category: "social",
        title: "Train together invite",
        body: "Callum invited you to Upper B today. +20 XP when you both finish.",
        route: "/train",
      };
    case "crew-milestone":
      return {
        type,
        category: "social",
        title: "Cambridge Lifters streak",
        body: "Half the group showed up today. Group streak hit 15 days.",
        route: "/squad",
      };
    case "post-reaction":
      return {
        type,
        category: "social",
        title: "Squad reactions",
        body: "3 friends reacted to your latest workout.",
        route: "/squad",
      };
  }
}

export function seedInitialNotifications(): AppNotification[] {
  const now = Date.now();
  return [
    {
      id: "notif-seed-1",
      type: "coach-briefing",
      category: "coach",
      title: "Daily briefing ready",
      body: "3 bullets on your protein gap, Upper B focus and 84 readiness score.",
      route: "/coach",
      createdAt: new Date(now - 25 * 60_000).toISOString(),
      read: false,
    },
    {
      id: "notif-seed-2",
      type: "fuel-window",
      category: "fuel",
      title: "Session in 45 min",
      body: "Good time for your can before today's strength session.",
      route: "/train",
      createdAt: new Date(now - 2 * 3_600_000).toISOString(),
      read: false,
    },
    {
      id: "notif-seed-3",
      type: "offer-drop",
      category: "offers",
      title: "Double points this weekend",
      body: "You're 40 pts from the Founders Package. Scan Fri to Sun for 20 pts a can.",
      route: "/offers",
      createdAt: new Date(now - 5 * 3_600_000).toISOString(),
      read: true,
      promotional: true,
    },
  ];
}

/** Trigger native Web Notification API (via active SW if present, else Notification constructor) */
export async function tryWebNotification(title: string, body: string): Promise<boolean> {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;
  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && "showNotification" in reg) {
        await reg.showNotification(title, {
          body,
          icon: "/apple-touch-icon.png",
          badge: "/favicon.png",
        });
        return true;
      }
    }
    new Notification(title, { body, icon: "/apple-touch-icon.png" });
    return true;
  } catch {
    return false;
  }
}

export async function requestWebNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}