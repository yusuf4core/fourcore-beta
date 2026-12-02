export type XpEventType =
  | "meal_logged"
  | "food_log_complete"
  | "protein_target_hit"
  | "water_target_hit"
  | "workout_finished"
  | "new_pr"
  | "rest_day_logged"
  | "coach_action"
  | "daily_quest"
  | "weekly_quest"
  | "perfect_day"
  | "friend_joined"
  | "streak_milestone"
  | "challenge_win"
  | "challenge_finish"
  | "train_together"
  | "can_scan"
  | "demo_grant";

export type XpEvent = {
  id: string;
  type: XpEventType;
  label?: string;
  date?: string; // YYYY-MM-DD of the logged activity
  timestamp?: number; // epoch ms when the activity occurred
  workoutId?: string;
  isPlannedRestDay?: boolean;
  amount?: number; // only used for streak_milestone / demo_grant
};

export type XpLedgerEntry = {
  id: string;
  type: XpEventType;
  xp: number;
  everyday: boolean;
  date: string; // YYYY-MM-DD
  weekKey: string; // YYYY-Www
  monthKey: string; // YYYY-MM
  workoutId?: string;
  label: string;
  at: number;
};

export type StreakDayStatus = "secured" | "perfect" | "frozen" | "missed";

export type StreakMilestoneId = 7 | 30 | 60 | 100 | 365;

export type WalletReward = {
  id: string;
  milestoneDays?: StreakMilestoneId;
  source?: "streak" | "league" | "referral";
  kind?: "can" | "discount" | "merch" | "gift" | "points";
  title: string;
  detail: string;
  earnedAt: string;
  claimed: boolean;
  redeemed?: boolean;
  nonStimOnly?: boolean;
};

export type LeagueTier = "Bronze" | "Silver" | "Gold" | "Platinum" | "Diamond" | "Core";

export type LeagueMember = {
  id: string;
  name: string;
  initials: string;
  weeklyXp: number;
  isUser?: boolean;
};

export type SundayResult = {
  weekKey: string;
  fromTier: LeagueTier;
  toTier: LeagueTier;
  rank: number;
  outcome: "promoted" | "stayed" | "demoted";
  pointsWon: number;
  seen: boolean;
};

export type PrivacySettings = {
  visibility: "public" | "friends" | "private";
  leagues: boolean;
  shareWorkouts: boolean;
  sharePrs: boolean;
  shareStreak: boolean;
  shareLevel: boolean;
};

export type QueuedCelebration =
  | { id: string; kind: "level_up"; level: number; title: string; titleChanged: boolean }
  | { id: string; kind: "perfect_day" }
  | { id: string; kind: "league_promoted"; toTier: LeagueTier; rank: number; pointsWon: number };

export type BadgeFamily = "Consistency" | "Strength" | "Fuel" | "Explorer" | "Social";

export type BadgeDef = {
  id: string;
  name: string;
  family: BadgeFamily;
  how: string;
};

export type DailyQuest = {
  id: string;
  title: string;
  detail: string;
  done: boolean;
  route: "/intake" | "/train" | "/today";
  action: "food" | "water" | "workout" | "rest";
};

export type WeeklyQuest = {
  id: string;
  title: string;
  progress: number;
  target: number;
  done: boolean;
};

export type GameState = {
  groupLeaderBonusXp?: number;
  xp: number;
  weeklyXp: number;
  xpLedger: XpLedgerEntry[];
  activeDays: number;
  dayOffset: number; // demo day simulation offset
  streakDays: number;
  bestStreak: number;
  milestoneDays: number; // perfect days count double toward milestones
  streakLastSecuredDate: string | null;
  streakCalendar: Record<string, StreakDayStatus>;
  freezes: number;
  freezeEarnProgress: number; // counts toward next freeze every 7 streak days
  lastFreezeNotice: { date: string; remaining: number } | null;
  repairOffer: { missedDate: string; expiresAt: number; previousStreak: number } | null;
  lastRepairMonth: string | null;
  unlockedMilestones: StreakMilestoneId[];
  walletRewards: WalletReward[];
  badges: string[];
  leagueTier: LeagueTier;
  leagueMembers: LeagueMember[];
  leaguePushTimestamps: number[];
  sundayResult: SundayResult | null;
  privacy: PrivacySettings;
  seenIntros: string[];
  queuedCelebrations: QueuedCelebration[];
  recapForceVisibleDate: string | null;
  friends: Array<{ id: string; name: string; initials: string; streak: number; level: number; activeToday: boolean }>;
  communityProgress: number;
  communityTarget: number;
  allDailyQuestsBonusDate: string | null;
};

export const DAILY_EVERYDAY_XP_CAP = 300;
export const MAX_FREEZES = 2;
export const FREEZE_COST_POINTS = 100;
export const REPAIR_COST_POINTS = 200;
export const REPAIR_WINDOW_MS = 48 * 3_600_000;

export const LEAGUE_TIERS: LeagueTier[] = ["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Core"];

export const XP_RULES: Record<
  Exclude<XpEventType, "streak_milestone" | "demo_grant">,
  { xp: number; everyday: boolean; limit: number; scope: "day" | "workout" | "week" | "month" | "none"; label: string }
> = {
  meal_logged: { xp: 10, everyday: true, limit: 4, scope: "day", label: "Meal logged" },
  food_log_complete: { xp: 20, everyday: true, limit: 1, scope: "day", label: "Full day logged" },
  protein_target_hit: { xp: 25, everyday: true, limit: 1, scope: "day", label: "Protein target hit" },
  water_target_hit: { xp: 10, everyday: true, limit: 1, scope: "day", label: "Water target hit" },
  workout_finished: { xp: 50, everyday: true, limit: 2, scope: "day", label: "Workout finished" },
  new_pr: { xp: 10, everyday: true, limit: 3, scope: "workout", label: "New personal record" },
  rest_day_logged: { xp: 15, everyday: true, limit: 1, scope: "day", label: "Planned rest logged" },
  coach_action: { xp: 10, everyday: true, limit: 2, scope: "day", label: "Coach suggestion used" },
  daily_quest: { xp: 20, everyday: false, limit: 3, scope: "day", label: "Daily quest done" },
  weekly_quest: { xp: 100, everyday: false, limit: 2, scope: "week", label: "Weekly quest done" },
  perfect_day: { xp: 50, everyday: false, limit: 1, scope: "day", label: "Perfect day" },
  friend_joined: { xp: 100, everyday: false, limit: 10, scope: "month", label: "Friend joined" },
  challenge_win: { xp: 50, everyday: false, limit: 5, scope: "week", label: "Challenge winner" },
  challenge_finish: { xp: 20, everyday: false, limit: 5, scope: "week", label: "Challenge finished" },
  train_together: { xp: 20, everyday: false, limit: 2, scope: "day", label: "Trained together" },
  can_scan: { xp: 0, everyday: false, limit: 0, scope: "none", label: "Can scan" },
};

export const STREAK_MILESTONES: Array<{
  days: StreakMilestoneId;
  title: string;
  xp: number;
  freezes: number;
  badgeId?: string;
  walletTitle?: string;
  walletDetail?: string;
  under16Detail?: string;
}> = [
  { days: 7, title: "7-day streak", xp: 100, freezes: 1, badgeId: "consistency-7" },
  {
    days: 30,
    title: "30-day streak",
    xp: 300,
    freezes: 0,
    badgeId: "consistency-30",
    walletTitle: "Free 4Core can of choice",
    walletDetail: "Unlocked at 30 streak days. Claim any can.",
    under16Detail: "Unlocked at 30 streak days. Non-stim cans only (under 16).",
  },
  {
    days: 60,
    title: "60-day streak",
    xp: 0,
    freezes: 0,
    walletTitle: "10% off next shop order",
    walletDetail: "Unlocked at 60 streak days. Use code STREAK10.",
  },
  {
    days: 100,
    title: "100 Club",
    xp: 0,
    freezes: 0,
    badgeId: "consistency-100",
    walletTitle: "4Core merch item",
    walletDetail: "Unlocked at 100 streak days. 100 Club edition.",
  },
  {
    days: 365,
    title: "Full year",
    xp: 0,
    freezes: 0,
    badgeId: "consistency-365",
    walletTitle: "£50 4Core gift card + profile frame",
    walletDetail: "Unlocked at 365 streak days.",
  },
];

export const BADGES: BadgeDef[] = [
  // Consistency
  { id: "consistency-7", name: "First week", family: "Consistency", how: "Reach a 7-day streak" },
  { id: "consistency-14", name: "Two weeks strong", family: "Consistency", how: "Reach a 14-day streak" },
  { id: "consistency-30", name: "Month locked", family: "Consistency", how: "Reach a 30-day streak" },
  { id: "consistency-100", name: "100 Club", family: "Consistency", how: "Reach a 100-day streak" },
  { id: "consistency-365", name: "Year of 4Core", family: "Consistency", how: "Reach a 365-day streak" },
  // Strength
  { id: "strength-first", name: "First session", family: "Strength", how: "Finish your first logged workout" },
  { id: "strength-10", name: "Ten in the bank", family: "Strength", how: "Finish 10 workouts" },
  { id: "strength-pr", name: "New ceiling", family: "Strength", how: "Set 3 personal records" },
  { id: "strength-volume", name: "Heavy hitter", family: "Strength", how: "Lift 25,000 kg total volume" },
  // Fuel
  { id: "fuel-protein-3", name: "Protein rhythm", family: "Fuel", how: "Hit your protein target 3 days" },
  { id: "fuel-protein-7", name: "Protein week", family: "Fuel", how: "Hit your protein target 7 days" },
  { id: "fuel-water-7", name: "Hydrated week", family: "Fuel", how: "Hit your water target 7 days" },
  { id: "fuel-perfect", name: "All 4 closed", family: "Fuel", how: "Close all 4 Cores in one day" },
  // Explorer
  { id: "explorer-wearable", name: "Synced up", family: "Explorer", how: "Connect Apple Health or Strava" },
  { id: "explorer-programmes", name: "Programme switcher", family: "Explorer", how: "Try 2 training programmes" },
  { id: "explorer-all-prog", name: "Full library", family: "Explorer", how: "Try every training programme" },
  { id: "explorer-coach", name: "Coached", family: "Explorer", how: "Act on 3 coach suggestions" },
  // Social
  { id: "social-friend", name: "First friend", family: "Social", how: "Add your first friend" },
  { id: "social-challenge", name: "Challenge winner", family: "Social", how: "Finish a weekly challenge" },
  { id: "social-crew", name: "Group streak", family: "Social", how: "Reach Gold league or higher" },
];

export function dateKeyFrom(nowMs: number, dayOffset = 0): string {
  const d = new Date(nowMs + dayOffset * 86_400_000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Day boundary is local midnight with a 03:00 grace window for late logs. */
export function effectiveStreakDate(nowMs = Date.now(), dayOffset = 0): string {
  const shifted = new Date(nowMs + dayOffset * 86_400_000);
  if (shifted.getHours() < 3) {
    shifted.setDate(shifted.getDate() - 1);
  }
  const y = shifted.getFullYear();
  const m = String(shifted.getMonth() + 1).padStart(2, "0");
  const day = String(shifted.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function isoWeekKey(dateStr: string): string {
  const [y = 2026, m = 1, d = 1] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((dt.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function dateKeyInTimeZone(nowMs: number, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(nowMs));
    const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
    return `${value("year")}-${value("month")}-${value("day")}`;
  } catch {
    return dateKeyInTimeZone(nowMs, "Europe/London");
  }
}

function shiftDateKey(dateKey: string, days: number): string {
  const [year = 2026, month = 1, day = 1] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

export function londonWeekStartKey(nowMs = Date.now()): string {
  const local = dateKeyInTimeZone(nowMs, "Europe/London");
  const [year = 2026, month = 1, day = 1] = local.split("-").map(Number);
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return shiftDateKey(local, dayOfWeek === 0 ? -6 : 1 - dayOfWeek);
}

export function weeklyXpFromLedger(events: Array<{ date: string; xp: number }>, nowMs = Date.now()): number {
  const start = londonWeekStartKey(nowMs);
  const end = shiftDateKey(start, 7);
  return events.filter((event) => event.date >= start && event.date < end).reduce((sum, event) => sum + event.xp, 0);
}

export function calculateStreakFromDates(activityDates: string[], today: string): number {
  const days = [...new Set(activityDates)].filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day) && day <= today).sort((a, b) => b.localeCompare(a));
  const latest = days[0];
  if (!latest || latest < shiftDateKey(today, -1)) return 0;
  let streak = 0;
  let expected = latest;
  for (const day of days) {
    if (day !== expected) break;
    streak += 1;
    expected = shiftDateKey(expected, -1);
  }
  return streak;
}

export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return 50 * level * (level - 1);
}

export function levelTitle(level: number): string {
  if (level >= 50) return "Core";
  if (level >= 35) return "Elite";
  if (level >= 20) return "Athlete";
  if (level >= 10) return "Contender";
  return "Rookie";
}

export function levelFromXp(xp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressXp: number;
  neededXp: number;
  pct: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  while (xpForLevel(level + 1) <= safeXp) level += 1;
  const currentLevelXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const progressXp = safeXp - currentLevelXp;
  const neededXp = Math.max(1, nextLevelXp - currentLevelXp);
  return {
    level,
    title: levelTitle(level),
    currentLevelXp,
    nextLevelXp,
    progressXp,
    neededXp,
    pct: Math.min(100, Math.round((progressXp / neededXp) * 100)),
  };
}

export function awardXp(
  state: GameState,
  event: XpEvent,
  nowMs = Date.now(),
): {
  state: GameState;
  awarded: number;
  reason?: string;
  leveledUp?: { from: number; to: number; title: string; titleChanged: boolean };
} {
  // Scanning or drinking a can NEVER awards XP.
  if (event.type === "can_scan") {
    return { state, awarded: 0, reason: "Can scans earn points only" };
  }
  // Idempotency by event id
  if (state.xpLedger.some((e) => e.id === event.id)) {
    return { state, awarded: 0, reason: "Duplicate event" };
  }

  const effectiveNow = nowMs + state.dayOffset * 86_400_000;
  const today = dateKeyFrom(nowMs, state.dayOffset);
  const eventDate = event.date ?? today;

  // Logs dated more than 24 hours ago earn no XP
  if (event.type !== "demo_grant" && event.type !== "streak_milestone") {
    if (typeof event.timestamp === "number" && effectiveNow - event.timestamp > 86_400_000) {
      return { state, awarded: 0, reason: "Logged more than 24 hours ago" };
    }
    const eventMs = Date.parse(`${eventDate}T23:59:59`);
    if (Number.isFinite(eventMs) && effectiveNow - eventMs > 86_400_000) {
      return { state, awarded: 0, reason: "Logged more than 24 hours ago" };
    }
  }

  // Rest day XP only for planned rest days
  if (event.type === "rest_day_logged" && event.isPlannedRestDay === false) {
    return { state, awarded: 0, reason: "Planned rest days only" };
  }

  const weekKey = isoWeekKey(eventDate);
  const monthKey = eventDate.slice(0, 7);

  let baseXp = 0;
  let everyday = false;
  let label = event.label ?? "";

  if (event.type === "streak_milestone" || event.type === "demo_grant") {
    baseXp = Math.max(0, Math.round(event.amount ?? 0));
    everyday = false;
    label = event.label ?? (event.type === "streak_milestone" ? "Streak milestone" : "Demo XP");
  } else {
    const rule = XP_RULES[event.type];
    baseXp = rule.xp;
    everyday = rule.everyday;
    label = event.label ?? rule.label;

    if (rule.scope === "day") {
      const count = state.xpLedger.filter((e) => e.type === event.type && e.date === eventDate).length;
      if (count >= rule.limit) return { state, awarded: 0, reason: "Daily action limit reached" };
    } else if (rule.scope === "workout") {
      const wid = event.workoutId ?? eventDate;
      const count = state.xpLedger.filter((e) => e.type === event.type && (e.workoutId ?? e.date) === wid).length;
      if (count >= rule.limit) return { state, awarded: 0, reason: "Workout PR limit reached" };
    } else if (rule.scope === "week") {
      const count = state.xpLedger.filter((e) => e.type === event.type && e.weekKey === weekKey).length;
      if (count >= rule.limit) return { state, awarded: 0, reason: "Weekly limit reached" };
    } else if (rule.scope === "month") {
      const count = state.xpLedger.filter((e) => e.type === event.type && e.monthKey === monthKey).length;
      if (count >= rule.limit) return { state, awarded: 0, reason: "Monthly limit reached" };
    }
  }

  let granted = baseXp;
  if (everyday) {
    const everydayToday = state.xpLedger
      .filter((e) => e.everyday && e.date === eventDate)
      .reduce((sum, e) => sum + e.xp, 0);
    const room = Math.max(0, DAILY_EVERYDAY_XP_CAP - everydayToday);
    granted = Math.min(baseXp, room);
    if (granted <= 0) return { state, awarded: 0, reason: "Daily 300 XP everyday cap reached" };
  }

  if (granted <= 0) return { state, awarded: 0 };

  const beforeLevel = levelFromXp(state.xp);
  const nextXp = state.xp + granted;
  const afterLevel = levelFromXp(nextXp);
  const nextWeeklyXp = state.weeklyXp + granted;

  const entry: XpLedgerEntry = {
    id: event.id,
    type: event.type,
    xp: granted,
    everyday,
    date: eventDate,
    weekKey,
    monthKey,
    ...(event.workoutId ? { workoutId: event.workoutId } : {}),
    label,
    at: effectiveNow,
  };

  const updatedMembers = state.leagueMembers.map((m) =>
    m.isUser ? { ...m, weeklyXp: nextWeeklyXp } : m,
  );

  const leveledUp =
    afterLevel.level > beforeLevel.level
      ? {
          from: beforeLevel.level,
          to: afterLevel.level,
          title: afterLevel.title,
          titleChanged: afterLevel.title !== beforeLevel.title,
        }
      : undefined;

  return {
    state: {
      ...state,
      xp: nextXp,
      weeklyXp: nextWeeklyXp,
      xpLedger: [entry, ...state.xpLedger].slice(0, 200),
      leagueMembers: updatedMembers,
    },
    awarded: granted,
    ...(leveledUp ? { leveledUp } : {}),
  };
}

export function xpEarnedOnDate(state: GameState, dateStr: string): number {
  return state.xpLedger.filter((e) => e.date === dateStr).reduce((sum, e) => sum + e.xp, 0);
}

export function everydayXpOnDate(state: GameState, dateStr: string): number {
  return state.xpLedger.filter((e) => e.everyday && e.date === dateStr).reduce((sum, e) => sum + e.xp, 0);
}

export function secureStreakDay(
  state: GameState,
  opts: { perfect?: boolean; under16?: boolean; nowMs?: number } = {},
): {
  state: GameState;
  newlySecured: boolean;
  newMilestones: StreakMilestoneId[];
  milestoneXp: number;
} {
  const nowMs = opts.nowMs ?? Date.now();
  const today = effectiveStreakDate(nowMs, state.dayOffset);
  const prevStatus = state.streakCalendar[today];
  const alreadySecured = prevStatus === "secured" || prevStatus === "perfect";

  let nextStreak = state.streakDays;
  let nextBest = state.bestStreak;
  let nextMilestoneDays = state.milestoneDays;
  let nextActiveDays = state.activeDays;
  let nextFreezes = state.freezes;
  let nextFreezeProgress = state.freezeEarnProgress;

  if (!alreadySecured) {
    nextStreak = state.streakDays + 1;
    nextBest = Math.max(state.bestStreak, nextStreak);
    nextMilestoneDays = state.milestoneDays + (opts.perfect ? 2 : 1);
    nextActiveDays = state.activeDays + 1;
    nextFreezeProgress = state.freezeEarnProgress + 1;
    if (nextFreezeProgress >= 7) {
      nextFreezeProgress -= 7;
      nextFreezes = Math.min(MAX_FREEZES, nextFreezes + 1);
    }
  } else if (opts.perfect && prevStatus !== "perfect") {
    // Upgrading today from secured to perfect adds the second milestone day
    nextMilestoneDays = state.milestoneDays + 1;
  }

  const nextCalendar: Record<string, StreakDayStatus> = {
    ...state.streakCalendar,
    [today]: opts.perfect || prevStatus === "perfect" ? "perfect" : "secured",
  };

  let nextState: GameState = {
    ...state,
    streakDays: nextStreak,
    bestStreak: nextBest,
    milestoneDays: nextMilestoneDays,
    activeDays: nextActiveDays,
    freezes: nextFreezes,
    freezeEarnProgress: nextFreezeProgress,
    streakLastSecuredDate: today,
    streakCalendar: nextCalendar,
    repairOffer: null,
  };

  const milestoneRes = applyStreakMilestones(nextState, { under16: Boolean(opts.under16), nowMs });
  return {
    state: milestoneRes.state,
    newlySecured: !alreadySecured,
    newMilestones: milestoneRes.newMilestones,
    milestoneXp: milestoneRes.milestoneXp,
  };
}

export function applyStreakMilestones(
  state: GameState,
  opts: { under16?: boolean; nowMs?: number } = {},
): { state: GameState; newMilestones: StreakMilestoneId[]; milestoneXp: number } {
  const nowMs = opts.nowMs ?? Date.now();
  const today = dateKeyFrom(nowMs, state.dayOffset);
  let cur = state;
  const newMilestones: StreakMilestoneId[] = [];
  let milestoneXp = 0;

  const effectiveCount = Math.max(cur.streakDays, cur.milestoneDays);
  for (const m of STREAK_MILESTONES) {
    if (effectiveCount >= m.days && !cur.unlockedMilestones.includes(m.days)) {
      newMilestones.push(m.days);
      const badges = m.badgeId && !cur.badges.includes(m.badgeId) ? [...cur.badges, m.badgeId] : cur.badges;
      const freezes = Math.min(MAX_FREEZES, cur.freezes + m.freezes);
      const walletRewards = m.walletTitle
        ? [
            {
              id: `streak-reward-${m.days}`,
              milestoneDays: m.days,
              source: "streak" as const,
              kind: (m.days === 30 ? "can" : m.days === 60 ? "discount" : m.days === 100 ? "merch" : "gift") as "can" | "discount" | "merch" | "gift",
              title: m.walletTitle,
              detail: opts.under16 && m.under16Detail ? m.under16Detail : (m.walletDetail ?? ""),
              earnedAt: today,
              claimed: false,
              redeemed: false,
              ...(opts.under16 && m.days === 30 ? { nonStimOnly: true } : {}),
            },
            ...cur.walletRewards.filter((w) => w.milestoneDays !== m.days),
          ]
        : cur.walletRewards;

      cur = {
        ...cur,
        unlockedMilestones: [...cur.unlockedMilestones, m.days],
        badges,
        freezes,
        walletRewards,
      };

      if (m.xp > 0) {
        const res = awardXp(
          cur,
          { id: `streak-milestone-${m.days}`, type: "streak_milestone", amount: m.xp, label: m.title, date: today },
          nowMs,
        );
        cur = res.state;
        milestoneXp += res.awarded;
      }
    }
  }

  return { state: cur, newMilestones, milestoneXp };
}

export function applyMissedDay(
  state: GameState,
  missedDate: string,
  nowMs = Date.now(),
): { state: GameState; outcome: "frozen" | "broken" } {
  if (state.freezes > 0) {
    const remaining = state.freezes - 1;
    return {
      outcome: "frozen",
      state: {
        ...state,
        freezes: remaining,
        streakCalendar: { ...state.streakCalendar, [missedDate]: "frozen" },
        lastFreezeNotice: { date: missedDate, remaining },
        repairOffer: null,
      },
    };
  }
  const effectiveNow = nowMs + state.dayOffset * 86_400_000;
  const monthKey = missedDate.slice(0, 7);
  const canRepair = state.lastRepairMonth !== monthKey && state.streakDays > 0;
  return {
    outcome: "broken",
    state: {
      ...state,
      streakDays: 0,
      streakCalendar: { ...state.streakCalendar, [missedDate]: "missed" },
      lastFreezeNotice: null,
      repairOffer: canRepair
        ? { missedDate, expiresAt: effectiveNow + REPAIR_WINDOW_MS, previousStreak: state.streakDays }
        : null,
    },
  };
}

export function repairStreak(
  state: GameState,
  points: number,
  nowMs = Date.now(),
): { ok: boolean; state: GameState; pointsAfter: number; reason?: string } {
  if (!state.repairOffer) return { ok: false, state, pointsAfter: points, reason: "No missed day to repair" };
  const effectiveNow = nowMs + state.dayOffset * 86_400_000;
  if (effectiveNow > state.repairOffer.expiresAt) {
    return { ok: false, state: { ...state, repairOffer: null }, pointsAfter: points, reason: "48-hour repair window passed" };
  }
  const monthKey = state.repairOffer.missedDate.slice(0, 7);
  if (state.lastRepairMonth === monthKey) {
    return { ok: false, state, pointsAfter: points, reason: "Streak repair is once a month" };
  }
  if (points < REPAIR_COST_POINTS) {
    return { ok: false, state, pointsAfter: points, reason: `Needs ${REPAIR_COST_POINTS} points` };
  }
  return {
    ok: true,
    pointsAfter: points - REPAIR_COST_POINTS,
    state: {
      ...state,
      streakDays: state.repairOffer.previousStreak,
      streakCalendar: { ...state.streakCalendar, [state.repairOffer.missedDate]: "frozen" },
      repairOffer: null,
      lastRepairMonth: monthKey,
    },
  };
}

export function buyFreeze(
  state: GameState,
  points: number,
): { ok: boolean; state: GameState; pointsAfter: number; reason?: string } {
  if (state.freezes >= MAX_FREEZES) {
    return { ok: false, state, pointsAfter: points, reason: "You already hold the maximum 2 freezes" };
  }
  if (points < FREEZE_COST_POINTS) {
    return { ok: false, state, pointsAfter: points, reason: `Needs ${FREEZE_COST_POINTS} points` };
  }
  return {
    ok: true,
    pointsAfter: points - FREEZE_COST_POINTS,
    state: { ...state, freezes: state.freezes + 1 },
  };
}

export function nextStreakMilestone(streakDays: number, milestoneDays: number) {
  const count = Math.max(streakDays, milestoneDays);
  const next = STREAK_MILESTONES.find((m) => m.days > count) ?? STREAK_MILESTONES[STREAK_MILESTONES.length - 1]!;
  return {
    ...next,
    remaining: Math.max(0, next.days - count),
    pct: Math.min(100, Math.round((count / next.days) * 100)),
  };
}

export function rankedLeague(members: LeagueMember[]): Array<LeagueMember & { rank: number; zone: "promote" | "safe" | "demote" }> {
  const sorted = [...members].sort((a, b) => b.weeklyXp - a.weeklyXp || a.name.localeCompare(b.name));
  return sorted.map((m, idx) => {
    const rank = idx + 1;
    const zone = rank <= 7 ? "promote" : rank > sorted.length - 5 ? "demote" : "safe";
    return { ...m, rank, zone };
  });
}

export function resolveSundayLeague(state: GameState, nowMs = Date.now()): { state: GameState; result: SundayResult } {
  const ranked = rankedLeague(state.leagueMembers);
  const me = ranked.find((m) => m.isUser);
  const rank = me?.rank ?? 15;
  const tierIdx = LEAGUE_TIERS.indexOf(state.leagueTier);

  let outcome: SundayResult["outcome"] = "stayed";
  let toTier = state.leagueTier;
  if (rank <= 7 && tierIdx < LEAGUE_TIERS.length - 1) {
    outcome = "promoted";
    toTier = LEAGUE_TIERS[tierIdx + 1]!;
  } else if (rank > ranked.length - 5 && tierIdx > 0) {
    outcome = "demoted";
    toTier = LEAGUE_TIERS[tierIdx - 1]!;
  }

  const pointsWon = 0;
  const weekKey = isoWeekKey(dateKeyFrom(nowMs, state.dayOffset));
  const result: SundayResult = {
    weekKey,
    fromTier: state.leagueTier,
    toTier,
    rank,
    outcome,
    pointsWon,
    seen: false,
  };

  const nextBadges =
    (toTier === "Gold" || toTier === "Platinum" || toTier === "Diamond" || toTier === "Core") &&
    !state.badges.includes("social-crew")
      ? [...state.badges, "social-crew"]
      : state.badges;

  return {
    result,
    state: {
      ...state,
      leagueTier: toTier,
      sundayResult: result,
      badges: nextBadges,
    },
  };
}

export function buildDailyQuests(input: {
  hasBreakfast: boolean;
  hasLunch: boolean;
  protein: number;
  proteinTarget: number;
  waterMl: number;
  waterTargetMl: number;
  isTrainingDay: boolean;
  workoutLoggedToday: boolean;
  restDayLogged: boolean;
  nextSessionTitle: string;
}): DailyQuest[] {
  const quests: DailyQuest[] = [];

  quests.push({
    id: "dq-breakfast",
    title: "Log breakfast",
    detail: input.hasBreakfast ? "Logged today" : "Start your food log",
    done: input.hasBreakfast,
    route: "/intake",
    action: "food",
  });

  quests.push({
    id: "dq-lunch",
    title: "Log lunch",
    detail: input.hasLunch ? "Logged today" : "Add your midday meal",
    done: input.hasLunch,
    route: "/intake",
    action: "food",
  });

  if (input.isTrainingDay) {
    quests.push({
      id: "dq-session",
      title: `Finish ${input.nextSessionTitle}`,
      detail: input.workoutLoggedToday ? "Session done" : "Log today's session",
      done: input.workoutLoggedToday,
      route: "/train",
      action: "workout",
    });
  } else if (input.protein < input.proteinTarget) {
    quests.push({
      id: "dq-protein",
      title: `Hit ${Math.round(input.proteinTarget)}g protein`,
      detail: `${Math.round(input.protein)} of ${Math.round(input.proteinTarget)}g`,
      done: input.protein >= input.proteinTarget,
      route: "/intake",
      action: "food",
    });
  } else {
    quests.push({
      id: "dq-water",
      title: `Drink ${(input.waterTargetMl / 1000).toFixed(1)}L water`,
      detail: `${(input.waterMl / 1000).toFixed(1)} of ${(input.waterTargetMl / 1000).toFixed(1)} L`,
      done: input.waterMl >= input.waterTargetMl,
      route: "/today",
      action: "water",
    });
  }

  return quests.slice(0, 3);
}

export function canSendLeaguePush(timestamps: number[], nowMs = Date.now()): boolean {
  const weekMs = 7 * 86_400_000;
  return timestamps.filter((t) => nowMs - t < weekMs).length < 2;
}

export function buildWeeklyQuests(input: {
  sessionsThisWeek: number;
  trainingDaysTarget: number;
  proteinDaysHit: number;
}): WeeklyQuest[] {
  const trainTarget = Math.max(2, Math.min(6, input.trainingDaysTarget));
  return [
    {
      id: "wq-train",
      title: `Train ${trainTarget} times`,
      progress: Math.min(trainTarget, input.sessionsThisWeek),
      target: trainTarget,
      done: input.sessionsThisWeek >= trainTarget,
    },
    {
      id: "wq-protein",
      title: "Hit protein 5 days",
      progress: Math.min(5, input.proteinDaysHit),
      target: 5,
      done: input.proteinDaysHit >= 5,
    },
  ];
}

const DEMO_LEAGUE_NAMES = [
  "Callum", "Priya", "Theo", "Hannah", "Dev", "Maya", "Owen", "Nadia", "Kieran", "Chloe",
  "Rory", "Amina", "Sam", "Freya", "Liam", "Zara", "Ben", "Sienna", "Toby", "Leila",
  "Jack", "Imogen", "Marcus", "Grace", "Elliot", "Ruby", "Noah", "Esme", "Dylan",
];

export function seedGoldLeague(userName: string, userWeeklyXp: number): LeagueMember[] {
  const initials = userName.split(" ").map((p) => p[0] ?? "").join("").slice(0, 2).toUpperCase() || "JM";
  // Place Jake at 6th of 30 (5 members above him, 24 below)
  const topScores = [
    userWeeklyXp + 240,
    userWeeklyXp + 185,
    userWeeklyXp + 130,
    userWeeklyXp + 75,
    userWeeklyXp + 35,
  ];
  const belowScores = [
    userWeeklyXp - 25, userWeeklyXp - 55, userWeeklyXp - 85, userWeeklyXp - 110, userWeeklyXp - 140,
    userWeeklyXp - 165, userWeeklyXp - 195, userWeeklyXp - 220, userWeeklyXp - 245, userWeeklyXp - 270,
    userWeeklyXp - 295, userWeeklyXp - 320, userWeeklyXp - 345, userWeeklyXp - 370, userWeeklyXp - 395,
    userWeeklyXp - 420, userWeeklyXp - 450, userWeeklyXp - 480, userWeeklyXp - 510, userWeeklyXp - 540,
    userWeeklyXp - 575, userWeeklyXp - 610, userWeeklyXp - 640, userWeeklyXp - 675,
  ];
  const others: LeagueMember[] = DEMO_LEAGUE_NAMES.map((name, i) => {
    const xp = i < 5 ? topScores[i]! : Math.max(40, belowScores[i - 5]!);
    return {
      id: `demo-lg-${i + 1}`,
      name,
      initials: name.slice(0, 2).toUpperCase(),
      weeklyXp: xp,
    };
  });
  return [
    ...others,
    { id: "user-self", name: `${userName.split(" ")[0] ?? "You"} (You)`, initials, weeklyXp: userWeeklyXp, isUser: true },
  ];
}

export function seedJakeGameState(nowMs = Date.now()): GameState {
  const calendar: Record<string, StreakDayStatus> = {};
  // Seed 23 consecutive streak days ending yesterday (some perfect days)
  for (let i = 1; i <= 23; i += 1) {
    const d = dateKeyFrom(nowMs, -i);
    calendar[d] = i % 4 === 0 ? "perfect" : "secured";
  }
  const today = dateKeyFrom(nowMs, 0);
  const weekKey = isoWeekKey(today);
  const monthKey = today.slice(0, 7);
  const userWeeklyXp = 820;

  // Seed today's ledger with 2 meals + 1 daily quest already done (lunch)
  const seededLedger: XpLedgerEntry[] = [
    { id: `seed-meal-1-${today}`, type: "meal_logged", xp: 10, everyday: true, date: today, weekKey, monthKey, label: "Breakfast logged", at: nowMs - 6 * 3_600_000 },
    { id: `seed-meal-2-${today}`, type: "meal_logged", xp: 10, everyday: true, date: today, weekKey, monthKey, label: "Lunch logged", at: nowMs - 2 * 3_600_000 },
    { id: `seed-dq-1-${today}`, type: "daily_quest", xp: 20, everyday: false, date: today, weekKey, monthKey, label: "Daily quest: Log lunch", at: nowMs - 2 * 3_600_000 },
    { id: `seed-dq-2-${today}`, type: "daily_quest", xp: 20, everyday: false, date: today, weekKey, monthKey, label: "Daily quest: Morning fuel", at: nowMs - 5 * 3_600_000 },
  ];

  return {
    xp: 7040, // Level 12 Contender (6,600 to 7,800)
    weeklyXp: userWeeklyXp,
    xpLedger: seededLedger,
    activeDays: 23,
    dayOffset: 0,
    streakDays: 23,
    bestStreak: 31,
    milestoneDays: 28,
    streakLastSecuredDate: dateKeyFrom(nowMs, -1),
    streakCalendar: calendar,
    freezes: 1,
    freezeEarnProgress: 2,
    lastFreezeNotice: null,
    repairOffer: null,
    lastRepairMonth: null,
    unlockedMilestones: [7],
    walletRewards: [
      {
        id: "wallet-league-silver",
        source: "league",
        kind: "points",
        title: "Silver league 2nd place",
        detail: "20 bonus points banked from last week's league.",
        earnedAt: dateKeyFrom(nowMs, -3),
        claimed: true,
        redeemed: true,
      },
      {
        id: "wallet-ref-1",
        source: "referral",
        kind: "can",
        title: "Friend invite bonus can",
        detail: "Earned when Callum joined from your invite. Redeem for one can.",
        earnedAt: dateKeyFrom(nowMs, -8),
        claimed: false,
        redeemed: false,
      },
    ],
    badges: [
      "consistency-7",
      "consistency-14",
      "strength-first",
      "strength-10",
      "strength-pr",
      "fuel-protein-3",
      "fuel-perfect",
      "explorer-wearable",
      "social-crew",
    ],
    leagueTier: "Gold",
    leagueMembers: seedGoldLeague("Jake Morgan", userWeeklyXp),
    leaguePushTimestamps: [],
    sundayResult: null,
    privacy: {
      visibility: "friends",
      leagues: true,
      shareWorkouts: true,
      sharePrs: true,
      shareStreak: true,
      shareLevel: true,
    },
    seenIntros: ["quests", "badges", "leagues"],
    queuedCelebrations: [],
    recapForceVisibleDate: null,
    friends: [
      { id: "fr-1", name: "Callum Reid", initials: "CR", streak: 19, level: 11, activeToday: true },
      { id: "fr-2", name: "Priya Shah", initials: "PS", streak: 34, level: 15, activeToday: true },
      { id: "fr-3", name: "Theo Brooks", initials: "TB", streak: 9, level: 8, activeToday: false },
    ],
    communityProgress: 18420,
    communityTarget: 25000,
    allDailyQuestsBonusDate: null,
  };
}

export function freshUserGameState(nowMs = Date.now()): GameState {
  return {
    xp: 0,
    weeklyXp: 0,
    xpLedger: [],
    activeDays: 0,
    dayOffset: 0,
    streakDays: 0,
    bestStreak: 0,
    milestoneDays: 0,
    streakLastSecuredDate: null,
    streakCalendar: {},
    freezes: 0,
    freezeEarnProgress: 0,
    lastFreezeNotice: null,
    repairOffer: null,
    lastRepairMonth: null,
    unlockedMilestones: [],
    walletRewards: [],
    badges: [],
    leagueTier: "Bronze",
    leagueMembers: [],
    leaguePushTimestamps: [],
    sundayResult: null,
    privacy: {
      visibility: "friends",
      leagues: true,
      shareWorkouts: true,
      sharePrs: true,
      shareStreak: true,
      shareLevel: true,
    },
    seenIntros: [],
    queuedCelebrations: [],
    recapForceVisibleDate: null,
    friends: [],
    communityProgress: 0,
    communityTarget: 25000,
    allDailyQuestsBonusDate: null,
  };
}
/** Alternate calendar-day windows keep 09:00 UK through GMT/BST (47/49h at DST). */
export function groupLeaderWindow(at = Date.now()): { start: number; end: number } {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(at);
  const part = (key: Intl.DateTimeFormatPartTypes) => Number(parts.find(p => p.type === key)?.value ?? 0);
  const wall = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'), part('second'));
  const anchor = Date.UTC(2026, 11, 2, 9);
  const startWall = Math.max(anchor, anchor + Math.floor((wall - anchor) / 172800000) * 172800000);
  const fromWall = (target: number) => {
    let utc = target;
    for (let i = 0; i < 3; i++) {
      const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(utc);
      const v = (k: Intl.DateTimeFormatPartTypes) => Number(p.find(x => x.type === k)?.value ?? 0);
      const local = Date.UTC(v('year'), v('month') - 1, v('day'), v('hour'));
      utc += target - local;
    }
    return utc;
  };
  return { start: fromWall(startWall), end: fromWall(startWall + 172800000) };
}
export type GroupXpEvent = { userId: string; at: number; xp: number; key: string };
export type GroupStandingMember = { id: string; joinedAt: number };
export function groupLeaderStandings(members: GroupStandingMember[], events: GroupXpEvent[], start: number, end: number) {
  return members.map(m => {
    const counted = events.filter(e => e.userId === m.id && e.at >= Math.max(start, m.joinedAt) && e.at < end && e.xp > 0 && !e.key.startsWith('group_leader_bonus:'));
    return { id: m.id, xp: counted.reduce((n,e) => n + e.xp,0), reachedAt: Math.max(0,...counted.map(e => e.at)) };
  }).sort((a,b) => b.xp - a.xp || a.reachedAt - b.reachedAt || a.id.localeCompare(b.id));
}
export function pickGroupLeader(members: GroupStandingMember[], events: GroupXpEvent[], start: number, end: number) {
  if (members.filter(m => m.joinedAt < end).length < 2) return null;
  const top = groupLeaderStandings(members,events,start,end)[0];
  return top && top.xp > 0 ? top : null;
}
export const GROUP_MEMBER_CAP = 20;
export const GROUP_LEADER_BONUS_XP = 25;
export function canJoinGroup(memberCount: number) { return memberCount < GROUP_MEMBER_CAP; }
export function nextGroupOwner(members: GroupStandingMember[], leavingId: string) {
  return [...members].filter(m => m.id !== leavingId).sort((a,b) => a.joinedAt-b.joinedAt || a.id.localeCompare(b.id))[0]?.id ?? null;
}
export function incrementRepeatableBadge(counts: Record<string, number>, awarded: string[], badge: string, awardId: string) {
  if (awarded.includes(awardId)) return { counts, awarded, bonus: 0 };
  return { counts: { ...counts, [badge]: (counts[badge] ?? 0) + 1 }, awarded: [...awarded, awardId], bonus: badge === "group-leader" ? GROUP_LEADER_BONUS_XP : 0 };
}
