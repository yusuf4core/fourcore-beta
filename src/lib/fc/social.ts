import type { PrivacySettings } from "./game";

export type ReactionKey = "highFive" | "fire" | "flex";

export type SocialPerson = {
  id: string;
  name: string;
  handle: string;
  initials: string;
  level: number;
  title: string;
  streak: number;
  weeklyXp: number;
  badges: string[];
  recentWorkouts: string[];
  recentPrs: string[];
  mutualCrews: string[];
  activeToday: boolean;
  privacy: PrivacySettings;
};

export type FriendRequest = {
  id: string;
  direction: "incoming" | "outgoing";
  person: SocialPerson;
  createdAt: string;
};

export type FeedItemKind =
  | "workout"
  | "pr"
  | "streak"
  | "level"
  | "badge"
  | "perfect_day"
  | "train_together";

export type FeedItem = {
  id: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  kind: FeedItemKind;
  headline: string;
  detail: string;
  createdAt: string;
  reactions: Record<ReactionKey, number>;
  userReactions: ReactionKey[];
};

export type ChallengeType = "duel" | "goal" | "streak_together";

export type Challenge = {
  id: string;
  type: ChallengeType;
  title: string;
  opponentIds: string[];
  opponentNames: string[];
  lengthDays: number;
  status: "pending" | "live" | "finished";
  startDate: string;
  endDate: string;
  myProgress: number;
  opponentProgress: number;
  target?: number;
  unit: "XP" | "sessions" | "days";
  winnerId?: "self" | string | "tie";
};

export type TrainTogetherSession = {
  id: string;
  friendId: string;
  friendName: string;
  sessionId: string;
  sessionTitle: string;
  mode: "in_person" | "remote";
  status: "invited" | "active" | "completed";
  userDone: boolean;
  friendDone: boolean;
  createdAt: string;
};

export type CrewMember = {
  id: string;
  name: string;
  initials: string;
  weeklyXp: number;
  activeToday: boolean;
  streak?: number;
  isUser?: boolean;
};

export type Crew = {
  id: string;
  name: string;
  inviteCode: string;
  maxMembers: number;
  partnerBadgeSlot: string | null;
  streakDays: number;
  members: CrewMember[];
};

export type DemoContact = {
  id: string;
  name: string;
  initials: string;
  phoneMask: string;
  on4Core: boolean;
  person?: SocialPerson;
};

export type SocialState = {
  handle: string;
  friends: SocialPerson[];
  requests: FriendRequest[];
  blockedIds: string[];
  reportedIds: string[];
  feed: FeedItem[];
  challenges: Challenge[];
  trainTogether: TrainTogetherSession[];
  crews: Crew[];
  gameSocialPushTimestamps: number[];
  reactionBatchTimestamps: number[];
};

export const SOCIAL_MIN_AGE = 16;

export function isSocialLocked(age: number): boolean {
  return age < SOCIAL_MIN_AGE;
}

export function canSendGameSocialPush(timestamps: number[], nowMs = Date.now()): boolean {
  const dayMs = 24 * 3_600_000;
  return timestamps.filter((t) => nowMs - t < dayMs).length < 1;
}

export function canSendReactionBatch(timestamps: number[], nowMs = Date.now()): boolean {
  const hourMs = 3_600_000;
  return timestamps.filter((t) => nowMs - t < hourMs).length < 1;
}

export function crewActiveCount(crew: Crew): number {
  return crew.members.filter((m) => m.activeToday).length;
}

export function crewStreakQualified(crew: Crew): boolean {
  if (crew.members.length === 0) return false;
  return crewActiveCount(crew) >= Math.ceil(crew.members.length / 2);
}

export function visibleFriends(friends: SocialPerson[], blockedIds: string[]): SocialPerson[] {
  return friends.filter((f) => !blockedIds.includes(f.id));
}

export function visibleFeedItems(
  feed: FeedItem[],
  friends: SocialPerson[],
  blockedIds: string[],
  userPrivacy: PrivacySettings,
): FeedItem[] {
  const byId = new Map(friends.map((f) => [f.id, f]));
  return feed.filter((item) => {
    if (blockedIds.includes(item.authorId)) return false;
    if (item.authorId === "self") {
      if (userPrivacy.visibility === "private") return false;
      if (item.kind === "workout" && !userPrivacy.shareWorkouts) return false;
      if (item.kind === "pr" && !userPrivacy.sharePrs) return false;
      if (item.kind === "streak" && !userPrivacy.shareStreak) return false;
      if (item.kind === "level" && !userPrivacy.shareLevel) return false;
      return true;
    }
    const author = byId.get(item.authorId);
    if (!author) return false;
    if (author.privacy.visibility === "private") return false;
    if (item.kind === "workout" && !author.privacy.shareWorkouts) return false;
    if (item.kind === "pr" && !author.privacy.sharePrs) return false;
    if (item.kind === "streak" && !author.privacy.shareStreak) return false;
    if (item.kind === "level" && !author.privacy.shareLevel) return false;
    return true;
  });
}

export function friendsLeaderboard(
  friends: SocialPerson[],
  blockedIds: string[],
  user: { name: string; initials: string; weeklyXp: number },
) {
  const list = [
    ...visibleFriends(friends, blockedIds).map((f) => ({
      id: f.id,
      name: f.name,
      initials: f.initials,
      weeklyXp: f.weeklyXp,
      isUser: false,
    })),
    { id: "self", name: `${user.name.split(" ")[0] ?? "You"} (You)`, initials: user.initials, weeklyXp: user.weeklyXp, isUser: true },
  ];
  return list
    .sort((a, b) => b.weeklyXp - a.weeklyXp || a.name.localeCompare(b.name))
    .slice(0, 5)
    .map((row, idx) => ({ ...row, rank: idx + 1 }));
}

export function blockPersonInState(state: SocialState, personId: string): SocialState {
  const blockedIds = state.blockedIds.includes(personId) ? state.blockedIds : [...state.blockedIds, personId];
  return {
    ...state,
    blockedIds,
    friends: state.friends.filter((f) => f.id !== personId),
    requests: state.requests.filter((r) => r.person.id !== personId),
    feed: state.feed.filter((item) => item.authorId !== personId),
    challenges: state.challenges.filter((c) => !c.opponentIds.includes(personId)),
    trainTogether: state.trainTogether.filter((t) => t.friendId !== personId),
  };
}

export function finishChallengeInState(
  state: SocialState,
  challengeId: string,
): { state: SocialState; finished: Challenge | null; xpBonus: number; won: boolean } {
  const target = state.challenges.find((c) => c.id === challengeId);
  if (!target || target.status === "finished") {
    return { state, finished: null, xpBonus: 0, won: false };
  }
  const won = target.myProgress >= target.opponentProgress;
  const winnerId =
    target.myProgress > target.opponentProgress
      ? "self"
      : target.myProgress < target.opponentProgress
        ? (target.opponentIds[0] ?? "opponent")
        : "tie";
  const finished: Challenge = {
    ...target,
    status: "finished",
    winnerId,
  };
  const xpBonus = winnerId === "self" ? 50 : 20;
  return {
    finished,
    xpBonus,
    won: winnerId === "self",
    state: {
      ...state,
      challenges: state.challenges.map((c) => (c.id === challengeId ? finished : c)),
    },
  };
}

const DEFAULT_PRIVACY: PrivacySettings = {
  visibility: "friends",
  leagues: true,
  shareWorkouts: true,
  sharePrs: true,
  shareStreak: true,
  shareLevel: true,
};

export const DEMO_DIRECTORY: SocialPerson[] = [
  {
    id: "dir-rory",
    name: "Rory Campbell",
    handle: "@roryc",
    initials: "RC",
    level: 10,
    title: "Contender",
    streak: 14,
    weeklyXp: 640,
    badges: ["consistency-7", "strength-first"],
    recentWorkouts: ["Lower A · 46 min"],
    recentPrs: ["Back Squat 115 kg x 5"],
    mutualCrews: ["Cambridge Lifters"],
    activeToday: true,
    privacy: DEFAULT_PRIVACY,
  },
  {
    id: "dir-maya",
    name: "Maya Lin",
    handle: "@mayalin",
    initials: "ML",
    level: 14,
    title: "Contender",
    streak: 29,
    weeklyXp: 790,
    badges: ["consistency-7", "consistency-14", "fuel-perfect"],
    recentWorkouts: ["Upper A · 44 min"],
    recentPrs: ["Incline Press 52 kg x 8"],
    mutualCrews: [],
    activeToday: true,
    privacy: DEFAULT_PRIVACY,
  },
  {
    id: "dir-sam",
    name: "Sam Taylor",
    handle: "@samtaylor",
    initials: "ST",
    level: 8,
    title: "Rookie",
    streak: 6,
    weeklyXp: 420,
    badges: ["strength-first"],
    recentWorkouts: ["Full Body · 40 min"],
    recentPrs: [],
    mutualCrews: [],
    activeToday: false,
    privacy: DEFAULT_PRIVACY,
  },
];

export const DEMO_CONTACTS: DemoContact[] = [
  { id: "ct-1", name: "Rory Campbell", initials: "RC", phoneMask: "07700 900142", on4Core: true, person: DEMO_DIRECTORY[0]! },
  { id: "ct-2", name: "Maya Lin", initials: "ML", phoneMask: "07700 900288", on4Core: true, person: DEMO_DIRECTORY[1]! },
  { id: "ct-3", name: "Dan Hughes", initials: "DH", phoneMask: "07700 900419", on4Core: false },
  { id: "ct-4", name: "Sophie Clarke", initials: "SC", phoneMask: "07700 900571", on4Core: false },
];

export function seedJakeSocialState(nowMs = Date.now()): SocialState {
  const friends: SocialPerson[] = [
    {
      id: "fr-callum",
      name: "Callum Reid",
      handle: "@callumr",
      initials: "CR",
      level: 13,
      title: "Contender",
      streak: 19,
      weeklyXp: 890,
      badges: ["consistency-7", "consistency-14", "strength-first", "strength-10", "strength-pr"],
      recentWorkouts: ["Upper B · 48 min", "Lower A · 52 min"],
      recentPrs: ["Bench Press 95 kg x 6"],
      mutualCrews: ["Cambridge Lifters"],
      activeToday: true,
      privacy: DEFAULT_PRIVACY,
    },
    {
      id: "fr-priya",
      name: "Priya Shah",
      handle: "@priyas",
      initials: "PS",
      level: 15,
      title: "Contender",
      streak: 34,
      weeklyXp: 960,
      badges: ["consistency-7", "consistency-30", "fuel-perfect", "strength-pr", "social-crew"],
      recentWorkouts: ["Lower B · 50 min"],
      recentPrs: ["Romanian Deadlift 90 kg x 8"],
      mutualCrews: ["Cambridge Lifters"],
      activeToday: true,
      privacy: DEFAULT_PRIVACY,
    },
    {
      id: "fr-theo",
      name: "Theo Brooks",
      handle: "@theob",
      initials: "TB",
      level: 9,
      title: "Rookie",
      streak: 11,
      weeklyXp: 610,
      badges: ["consistency-7", "strength-first"],
      recentWorkouts: ["Push · 42 min"],
      recentPrs: ["Overhead Press 55 kg x 6"],
      mutualCrews: ["Cambridge Lifters"],
      activeToday: false,
      privacy: DEFAULT_PRIVACY,
    },
    {
      id: "fr-hannah",
      name: "Hannah Patel",
      handle: "@hannahp",
      initials: "HP",
      level: 12,
      title: "Contender",
      streak: 21,
      weeklyXp: 780,
      badges: ["consistency-7", "consistency-14", "fuel-protein-7"],
      recentWorkouts: ["Upper A · 45 min"],
      recentPrs: ["Weighted Pull-up +10 kg x 5"],
      mutualCrews: ["Cambridge Lifters"],
      activeToday: true,
      privacy: DEFAULT_PRIVACY,
    },
    {
      id: "fr-owen",
      name: "Owen Davies",
      handle: "@owend",
      initials: "OD",
      level: 11,
      title: "Contender",
      streak: 16,
      weeklyXp: 720,
      badges: ["consistency-7", "strength-10"],
      recentWorkouts: ["Legs · 54 min"],
      recentPrs: ["Front Squat 85 kg x 6"],
      mutualCrews: [],
      activeToday: true,
      privacy: DEFAULT_PRIVACY,
    },
    {
      id: "fr-nadia",
      name: "Nadia Khan",
      handle: "@nadiak",
      initials: "NK",
      level: 10,
      title: "Contender",
      streak: 8,
      weeklyXp: 540,
      badges: ["consistency-7", "explorer-wearable"],
      recentWorkouts: ["Upper B · 40 min"],
      recentPrs: [],
      mutualCrews: ["Cambridge Lifters"],
      activeToday: false,
      privacy: DEFAULT_PRIVACY,
    },
  ];

  const incoming: FriendRequest = {
    id: "req-kieran",
    direction: "incoming",
    createdAt: new Date(nowMs - 3 * 3_600_000).toISOString(),
    person: {
      id: "fr-kieran",
      name: "Kieran Bell",
      handle: "@kieranb",
      initials: "KB",
      level: 11,
      title: "Contender",
      streak: 12,
      weeklyXp: 670,
      badges: ["consistency-7", "strength-first"],
      recentWorkouts: ["Upper A · 45 min"],
      recentPrs: ["Deadlift 150 kg x 3"],
      mutualCrews: ["Cambridge Lifters"],
      activeToday: true,
      privacy: DEFAULT_PRIVACY,
    },
  };

  const feed: FeedItem[] = [
    {
      id: "feed-1",
      authorId: "fr-priya",
      authorName: "Priya Shah",
      authorInitials: "PS",
      kind: "pr",
      headline: "Set a new Romanian Deadlift PR",
      detail: "90 kg x 8 · Lower B",
      createdAt: new Date(nowMs - 45 * 60_000).toISOString(),
      reactions: { highFive: 4, fire: 6, flex: 3 },
      userReactions: [],
    },
    {
      id: "feed-2",
      authorId: "fr-callum",
      authorName: "Callum Reid",
      authorInitials: "CR",
      kind: "workout",
      headline: "Finished Upper B",
      detail: "48 min · 8,420 kg volume",
      createdAt: new Date(nowMs - 2 * 3_600_000).toISOString(),
      reactions: { highFive: 3, fire: 2, flex: 1 },
      userReactions: ["highFive"],
    },
    {
      id: "feed-3",
      authorId: "fr-hannah",
      authorName: "Hannah Patel",
      authorInitials: "HP",
      kind: "perfect_day",
      headline: "Closed all 4 Cores",
      detail: "Perfect day · 21-day streak",
      createdAt: new Date(nowMs - 5 * 3_600_000).toISOString(),
      reactions: { highFive: 5, fire: 4, flex: 2 },
      userReactions: [],
    },
    {
      id: "feed-4",
      authorId: "fr-owen",
      authorName: "Owen Davies",
      authorInitials: "OD",
      kind: "level",
      headline: "Reached Level 11",
      detail: "Contender",
      createdAt: new Date(nowMs - 9 * 3_600_000).toISOString(),
      reactions: { highFive: 2, fire: 1, flex: 1 },
      userReactions: [],
    },
  ];

  const today = new Date(nowMs).toISOString().slice(0, 10);
  const nextWeek = new Date(nowMs + 4 * 86_400_000).toISOString().slice(0, 10);

  const challenges: Challenge[] = [
    {
      id: "ch-live-duel",
      type: "duel",
      title: "1v1 XP duel with Callum",
      opponentIds: ["fr-callum"],
      opponentNames: ["Callum Reid"],
      lengthDays: 7,
      status: "live",
      startDate: today,
      endDate: nextWeek,
      myProgress: 840,
      opponentProgress: 790,
      unit: "XP",
    },
    {
      id: "ch-hist-1",
      type: "streak_together",
      title: "7-day streak with Priya",
      opponentIds: ["fr-priya"],
      opponentNames: ["Priya Shah"],
      lengthDays: 7,
      status: "finished",
      startDate: "2026-11-16",
      endDate: "2026-11-23",
      myProgress: 7,
      opponentProgress: 7,
      target: 7,
      unit: "days",
      winnerId: "self",
    },
  ];

  const cambridgeMembers: CrewMember[] = [
    { id: "fr-priya", name: "Priya Shah", initials: "PS", weeklyXp: 960, activeToday: true },
    { id: "fr-callum", name: "Callum Reid", initials: "CR", weeklyXp: 890, activeToday: true },
    { id: "self", name: "Jake Morgan (You)", initials: "JM", weeklyXp: 840, activeToday: true, isUser: true },
    { id: "fr-hannah", name: "Hannah Patel", initials: "HP", weeklyXp: 780, activeToday: true },
    { id: "cm-5", name: "Kieran Bell", initials: "KB", weeklyXp: 670, activeToday: true },
    { id: "cm-6", name: "Rory Campbell", initials: "RC", weeklyXp: 640, activeToday: true },
    { id: "fr-theo", name: "Theo Brooks", initials: "TB", weeklyXp: 610, activeToday: false },
    { id: "cm-8", name: "Freya Ward", initials: "FW", weeklyXp: 580, activeToday: true },
    { id: "fr-nadia", name: "Nadia Khan", initials: "NK", weeklyXp: 540, activeToday: false },
    { id: "cm-10", name: "Liam Scott", initials: "LS", weeklyXp: 490, activeToday: false },
    { id: "cm-11", name: "Zara Ali", initials: "ZA", weeklyXp: 430, activeToday: false },
    { id: "cm-12", name: "Toby Green", initials: "TG", weeklyXp: 380, activeToday: false },
  ];

  const crews: Crew[] = [
    {
      id: "crew-cambridge",
      name: "Cambridge Lifters",
      inviteCode: "CAMBRIDGE-4C",
      maxMembers: 20,
      partnerBadgeSlot: null,
      streakDays: 14,
      members: cambridgeMembers,
    },
  ];

  return {
    handle: "@jakemorgan",
    friends,
    requests: [incoming],
    blockedIds: [],
    reportedIds: [],
    feed,
    challenges,
    trainTogether: [],
    crews,
    gameSocialPushTimestamps: [],
    reactionBatchTimestamps: [],
  };
}

export function freshSocialState(handle = "@alex"): SocialState {
  return {
    handle,
    friends: [],
    requests: [],
    blockedIds: [],
    reportedIds: [],
    feed: [],
    challenges: [],
    trainTogether: [],
    crews: [],
    gameSocialPushTimestamps: [],
    reactionBatchTimestamps: [],
  };
}