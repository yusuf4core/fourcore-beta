import type { Dob } from "./data";
import type { GoalType } from "./goals";
import { programmeForGoal, type ProgrammeDay } from "./programmes";
import { sessionDisplayName } from "./simple";

export type AgeBand = "under16" | "16-17" | "18+";
export type TrainingTimeSlot = "morning" | "after-work" | "evening";

export type PendingOnboarding = {
  dob: Dob;
  goal: GoalType | null;
  trainingDays: number;
  timeSlot: TrainingTimeSlot;
  canCode: string | null;
  inviteCode: string | null;
  firstDrinkLogged: boolean;
  healthConsent: boolean;
  marketingConsent: boolean;
};

export type InviteSquadMember = {
  id: string;
  name: string;
  initials: string;
  streak: number;
  weeklyXp: number;
  activeToday: boolean;
};

export type InviteProfile = {
  code: string;
  inviterId: string;
  inviterName: string;
  inviterInitials: string;
  inviterStreak: number;
  squadId: string;
  squadName: string;
  sessionTime: string;
  members: InviteSquadMember[];
};

export const ONBOARDING_GOALS: ReadonlyArray<{ id: GoalType; label: string; desc: string }> = [
  { id: "build", label: "Build muscle", desc: "Progressive strength and steady surplus fuel." },
  { id: "perform", label: "Get fitter for sport", desc: "Hybrid conditioning, power and session fuelling." },
  { id: "maintain", label: "More energy", desc: "Balanced daily fuel, hydration and consistent habits." },
  { id: "lean", label: "Recover better", desc: "Smart training load, sleep habits and lean fuel." },
];

export const TRAINING_TIME_SLOTS: ReadonlyArray<{ id: TrainingTimeSlot; label: string; time: string }> = [
  { id: "morning", label: "Morning", time: "07:30" },
  { id: "after-work", label: "After school or work", time: "17:00" },
  { id: "evening", label: "Evening", time: "18:30" },
];

export const INVITE_PROFILES: Record<string, InviteProfile> = {
  sam: {
    code: "sam",
    inviterId: "fr-sam",
    inviterName: "Sam",
    inviterInitials: "S",
    inviterStreak: 12,
    squadId: "crew-leg-day-legends",
    squadName: "Leg Day Legends",
    sessionTime: "18:00",
    members: [
      { id: "fr-sam", name: "Sam", initials: "S", streak: 12, weeklyXp: 820, activeToday: true },
      { id: "fr-jas", name: "Jas", initials: "J", streak: 4, weeklyXp: 540, activeToday: true },
      { id: "fr-maya", name: "Maya", initials: "M", streak: 9, weeklyXp: 710, activeToday: true },
    ],
  },
  jake: {
    code: "jake",
    inviterId: "fr-jake",
    inviterName: "Jake",
    inviterInitials: "J",
    inviterStreak: 23,
    squadId: "crew-cambridge",
    squadName: "Cambridge Lifters",
    sessionTime: "18:00",
    members: [
      { id: "fr-jake", name: "Jake", initials: "J", streak: 23, weeklyXp: 940, activeToday: true },
      { id: "fr-callum", name: "Callum", initials: "C", streak: 18, weeklyXp: 790, activeToday: true },
      { id: "fr-priya", name: "Priya", initials: "P", streak: 14, weeklyXp: 680, activeToday: true },
    ],
  },
};

export function inviteByCode(code: string | null | undefined): InviteProfile | null {
  if (!code) return null;
  const key = code.trim().toLowerCase();
  return INVITE_PROFILES[key] ?? INVITE_PROFILES["sam"]!;
}

export function defaultPendingOnboarding(): PendingOnboarding {
  return {
    dob: { d: "", m: "", y: "" },
    goal: null,
    trainingDays: 4,
    timeSlot: "evening",
    canCode: null,
    inviteCode: null,
    firstDrinkLogged: false,
    healthConsent: false,
    marketingConsent: false,
  };
}

export const ONBOARDING_QUESTION_COUNT = 3;

export function formatQuestionProgress(index: number): string {
  const safe = Math.max(1, Math.min(ONBOARDING_QUESTION_COUNT, Math.round(index)));
  return `${safe} of ${ONBOARDING_QUESTION_COUNT} quick questions`;
}

export function ageBand(age: number): AgeBand {
  if (age < 16) return "under16";
  if (age < 18) return "16-17";
  return "18+";
}

export function ageBandDefaults(age: number): {
  band: AgeBand;
  socialLocked: boolean;
  socialEnabledByDefault: boolean;
  marketingEnabledByDefault: boolean;
  hideMarketingCheckbox: boolean;
  hideCaffeinatedOffers: boolean;
  canJoinSquad: boolean;
} {
  const band = ageBand(age);
  if (band === "under16") {
    return {
      band,
      socialLocked: true,
      socialEnabledByDefault: false,
      marketingEnabledByDefault: false,
      hideMarketingCheckbox: true,
      hideCaffeinatedOffers: true,
      canJoinSquad: false,
    };
  }
  if (band === "16-17") {
    return {
      band,
      socialLocked: false,
      socialEnabledByDefault: false,
      marketingEnabledByDefault: false,
      hideMarketingCheckbox: false,
      hideCaffeinatedOffers: true,
      canJoinSquad: true,
    };
  }
  return {
    band,
    socialLocked: false,
    socialEnabledByDefault: false,
    marketingEnabledByDefault: false,
    hideMarketingCheckbox: false,
    hideCaffeinatedOffers: false,
    canJoinSquad: true,
  };
}

export function timeForTrainingSlot(slot: TrainingTimeSlot): string {
  return TRAINING_TIME_SLOTS.find((s) => s.id === slot)?.time ?? "18:30";
}

export function onboardingGoalLabel(goal: GoalType): string {
  return ONBOARDING_GOALS.find((g) => g.id === goal)?.label ?? "Build muscle";
}

export function onboardingGoalPhrase(goal: GoalType | null | undefined): string {
  if (goal === "perform") return "getting fitter for sport";
  if (goal === "maintain") return "more energy";
  if (goal === "lean") return "better recovery";
  return "building muscle";
}

export function firstLogDrinksRemaining(waterMl: number, targetMl: number, glassMl = 250): number {
  const remaining = Math.max(0, targetMl - waterMl);
  if (remaining <= 0) return 0;
  return Math.ceil(remaining / Math.max(1, glassMl));
}

const DAY_SETS: Record<number, string[]> = {
  2: ["Mon", "Thu"],
  3: ["Mon", "Wed", "Fri"],
  4: ["Mon", "Tue", "Thu", "Sat"],
  5: ["Mon", "Tue", "Thu", "Fri", "Sat"],
  6: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

export type PlannedWeekRow = {
  dayLabel: string;
  title: string;
  time: string;
  dayId: string;
};

export function buildOnboardingWeekPlan(
  goal: GoalType,
  daysPerWeek: number,
  timeSlot: TrainingTimeSlot,
): PlannedWeekRow[] {
  const prog = programmeForGoal(goal);
  const count = Math.max(2, Math.min(6, Math.round(daysPerWeek)));
  const labels = DAY_SETS[count] ?? DAY_SETS[4]!;
  const time = timeForTrainingSlot(timeSlot);
  return labels.map((dayLabel, idx) => {
    const source: ProgrammeDay = prog.days[idx % prog.days.length]!;
    return {
      dayLabel,
      title: sessionDisplayName(source.id, source.title, true),
      time,
      dayId: source.id,
    };
  });
}

export function formatStreakLabel(days: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(days) ? days : 0));
  return `${safe}-day streak`;
}

export type GettingStartedItemId =
  | "first-drink"
  | "connect-health"
  | "reminders"
  | "find-friends"
  | "body-stats"
  | "ask-coach";

export type GettingStartedItem = {
  id: GettingStartedItemId;
  label: string;
  done: boolean;
  why: string;
  cta: string;
};

export function buildGettingStartedItems(args: {
  age: number;
  waterMlToday: number;
  hasConnectedApp: boolean;
  remindersEnabled: boolean;
  hasFriendsOrCrew: boolean;
  profilePersonalised: boolean;
  hasAskedCoach: boolean;
}): GettingStartedItem[] {
  const all: GettingStartedItem[] = [
    {
      id: "first-drink",
      label: "Log your first drink",
      done: args.waterMlToday > 0,
      why: "Tracking water keeps your Hydration core moving all day.",
      cta: "Add 250 ml water",
    },
    {
      id: "connect-health",
      label: "Health connections: coming soon",
      done: args.hasConnectedApp,
      why: "Sync sleep and workouts automatically so your Recovery and Performance cores stay up to date.",
      cta: "Connect now",
    },
    {
      id: "reminders",
      label: "Turn on session reminders",
      done: args.remindersEnabled,
      why: "Get one calm nudge before your planned session so you never miss a fuel window.",
      cta: "Turn on reminders",
    },
    {
      id: "find-friends",
      label: "Find friends",
      done: args.hasFriendsOrCrew,
      why: "Train alongside friends, share streaks and join weekly challenges.",
      cta: "Open Squad",
    },
    {
      id: "body-stats",
      label: "Add your height and weight",
      done: args.profilePersonalised,
      why: "Personalises your daily calories, protein and hydration targets.",
      cta: "Add stats",
    },
    {
      id: "ask-coach",
      label: "Ask the coach a question",
      done: args.hasAskedCoach,
      why: "Get meal ideas, session tweaks and recovery tips built around your day.",
      cta: "Ask coach",
    },
  ];
  return args.age < 16 ? all.filter((item) => item.id !== "find-friends") : all;
}