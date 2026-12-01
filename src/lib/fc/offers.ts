import { nextReward, todayKey, type Dob } from "./data";
import type { WorkoutEntry } from "./programmes";
import type { LogEntry } from "./store";

export type OfferType = "discount" | "bundle" | "drop" | "double-points" | "partner" | "foundation";

export type OfferAudience = {
  minAge?: number;
  requiresMarketingForPush?: boolean;
  stimRelevant?: boolean;
  caffeineRelevant?: boolean;
  promotional?: boolean;
};

export type Offer = {
  id: string;
  title: string;
  body: string;
  type: OfferType;
  code?: string;
  value: string;
  expiresAt: string;
  audience: OfferAudience;
  priority: number;
  cta: string;
  reason: string;
  genericReason: string;
  status: "active" | "redeemed" | "expired";
  route?: string;
};

export type OfferContext = {
  points: number;
  foundersClaimed: number;
  scans: number;
  log: LogEntry[];
  workoutLog: WorkoutEntry[];
  age: number;
  dob: Dob | null;
  marketingConsent: boolean;
  redeemedIds: string[];
};

function hoursFromNowIso(hours: number): string {
  return new Date(Date.now() + hours * 3_600_000).toISOString();
}

function daysSinceLastScan(log: LogEntry[]): number {
  const canEntries = log.filter((l) => l.kind === "4core");
  if (canEntries.length === 0) return 99;
  const latest = canEntries.map((l) => l.date).sort().pop();
  if (!latest) return 99;
  const diff = (new Date(todayKey()).getTime() - new Date(latest).getTime()) / 86_400_000;
  return Math.max(0, Math.floor(diff));
}

function sessionsThisWeek(workouts: WorkoutEntry[]): number {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  const cutKey = cutoff.toISOString().slice(0, 10);
  return workouts.filter((w) => w.date >= cutKey).length;
}

/** Hard regulatory and consent rules for offers */
export function isOfferAllowedInApp(offer: Offer, age: number): boolean {
  if (age < 16 && offer.audience.stimRelevant) return false;
  if (age < 18 && offer.audience.caffeineRelevant && offer.audience.promotional) return false;
  if (offer.audience.minAge && age < offer.audience.minAge) return false;
  return true;
}

export function isOfferAllowedAsPush(offer: Offer, age: number, marketingConsent: boolean): boolean {
  if (!isOfferAllowedInApp(offer, age)) return false;
  if (offer.audience.promotional && !marketingConsent) return false;
  return true;
}

export function getTargetedOffers(ctx: OfferContext): Offer[] {
  const next = nextReward(ctx.points, ctx.foundersClaimed);
  const gapDays = daysSinceLastScan(ctx.log);
  const weekSessions = sessionsThisWeek(ctx.workoutLog);
  const nextName =
    next.kind === "founders"
      ? "the Founders Package"
      : next.kind === "raffle"
        ? "a raffle entry"
        : next.kind === "sixpack"
          ? "a 6-pack"
          : "a free can";

  const raw: Offer[] = [];

  // 1. Points tier: within 50 pts of a reward
  if (next.remaining <= 50) {
    raw.push({
      id: "offer-double-points",
      title: "Double points this weekend",
      body: `Every 4Core can you scan Friday to Sunday earns 20 points instead of 10. Reach ${nextName} in half the cans.`,
      type: "double-points",
      value: "2x PTS",
      expiresAt: hoursFromNowIso(42),
      audience: { minAge: 18, promotional: true, caffeineRelevant: true, stimRelevant: false, requiresMarketingForPush: true },
      priority: 100,
      cta: "Scan a can",
      reason: `Because you're ${next.remaining} pts from ${nextName}`,
      genericReason: "Weekend member bonus",
      status: ctx.redeemedIds.includes("offer-double-points") ? "redeemed" : "active",
      route: "/scan",
    });
  }

  // 2. New flavour/SKU launch drop
  raw.push({
    id: "offer-berry-drop",
    title: "The Berry One lands Friday",
    body: "Members get 48-hour early access to The Berry One non-stim before general release.",
    type: "drop",
    code: "BERRY48",
    value: "48H EARLY",
    expiresAt: hoursFromNowIso(64),
    audience: { promotional: true, caffeineRelevant: false, stimRelevant: false, requiresMarketingForPush: true },
    priority: 92,
    cta: "Copy early access code",
    reason: "Because you're a 4Core member",
    genericReason: "Member early access",
    status: ctx.redeemedIds.includes("offer-berry-drop") ? "redeemed" : "active",
  });

  // 3. Training streak milestone (or near milestone)
  if (weekSessions >= 3) {
    raw.push({
      id: "offer-streak-can",
      title: "Streak reward: free can on your next order",
      body: "Add any non-stim can free when you order a 6-pack or 12-pack this week.",
      type: "bundle",
      code: "STREAKCAN",
      value: "FREE CAN",
      expiresAt: hoursFromNowIso(96),
      audience: { promotional: true, caffeineRelevant: false, stimRelevant: false, requiresMarketingForPush: true },
      priority: 88,
      cta: "Copy reward code",
      reason: `Because you logged ${weekSessions} sessions this week`,
      genericReason: "Training member offer",
      status: ctx.redeemedIds.includes("offer-streak-can") ? "redeemed" : "active",
    });
  }

  // 4. Can stock estimate (no scan for 3+ days) or stock-up bundle
  raw.push({
    id: "offer-restock-12",
    title: gapDays >= 3 ? "Running low? 15% off a 12-pack" : "15% off your next 12-pack",
    body: "Build your own mix of 12 cans with free UK next-day delivery.",
    type: "discount",
    code: "FUEL15",
    value: "15% OFF",
    expiresAt: hoursFromNowIso(72),
    audience: { minAge: 18, promotional: true, caffeineRelevant: true, stimRelevant: true, requiresMarketingForPush: true },
    priority: gapDays >= 3 ? 95 : 80,
    cta: "Copy 15% code",
    reason: gapDays >= 3 ? `Because it's been ${gapDays} days since your last scan` : "Because you're training 4 days a week",
    genericReason: "12-pack member discount",
    status: ctx.redeemedIds.includes("offer-restock-12") ? "redeemed" : "active",
  });

  // 5. Partner offer: PureGym day pass
  raw.push({
    id: "offer-puregym",
    title: "Free PureGym day pass",
    body: "Train at any UK PureGym location on us. Show your member code at the kiosk or enter online.",
    type: "partner",
    code: "4COREPG1",
    value: "FREE PASS",
    expiresAt: hoursFromNowIso(168),
    audience: { promotional: true, caffeineRelevant: false, stimRelevant: false, requiresMarketingForPush: true },
    priority: 74,
    cta: "Copy partner code",
    reason: "Because you're on the Build 4-day programme",
    genericReason: "4Core gym partner perk",
    status: ctx.redeemedIds.includes("offer-puregym") ? "redeemed" : "active",
  });

  // 6. 4Core Foundation community offer (described generally, no per-can figures)
  raw.push({
    id: "offer-foundation",
    title: "4Core Foundation community session",
    body: "Join our Saturday strength clinic in London. Entry is free for members and supports youth sports nutrition through the 4Core Foundation.",
    type: "foundation",
    value: "COMMUNITY",
    expiresAt: hoursFromNowIso(120),
    audience: { promotional: false, caffeineRelevant: false, stimRelevant: false, requiresMarketingForPush: false },
    priority: 70,
    cta: "Reserve spot",
    reason: "Open to all 4Core community members",
    genericReason: "4Core Foundation community",
    status: ctx.redeemedIds.includes("offer-foundation") ? "redeemed" : "active",
  });

  // 7. Lapsed user win-back (shown when user has 0 scans)
  if (ctx.scans === 0) {
    raw.push({
      id: "offer-winback",
      title: "Welcome back: 20% off a starter 6-pack",
      body: "Pick any non-stim mix and get straight back into your training block.",
      type: "discount",
      code: "BACK20",
      value: "20% OFF",
      expiresAt: hoursFromNowIso(48),
      audience: { promotional: true, caffeineRelevant: false, stimRelevant: false, requiresMarketingForPush: true },
      priority: 96,
      cta: "Copy 20% code",
      reason: "Because you haven't scanned a can yet",
      genericReason: "Starter 6-pack offer",
      status: ctx.redeemedIds.includes("offer-winback") ? "redeemed" : "active",
    });
  }

  // 8. Expired sample offer so users can see expired state
  raw.push({
    id: "offer-expired-autumn",
    title: "Autumn launch: free shaker with 12-pack",
    body: "Limited launch bundle for early members.",
    type: "bundle",
    code: "AUTUMNSHAKER",
    value: "EXPIRED",
    expiresAt: new Date(Date.now() - 48 * 3_600_000).toISOString(),
    audience: { promotional: true, caffeineRelevant: false, stimRelevant: false, requiresMarketingForPush: true },
    priority: 10,
    cta: "Ended",
    reason: "Previous member drop",
    genericReason: "Previous member drop",
    status: "expired",
  });

  return raw
    .filter((o) => isOfferAllowedInApp(o, ctx.age))
    .map((o) => ({
      ...o,
      reason: ctx.marketingConsent ? o.reason : o.genericReason,
    }))
    .sort((a, b) => {
      const rank = (s: Offer["status"]) => (s === "active" ? 0 : s === "redeemed" ? 1 : 2);
      if (rank(a.status) !== rank(b.status)) return rank(a.status) - rank(b.status);
      return b.priority - a.priority;
    });
}

export function formatCountdown(iso: string, nowMs = Date.now()): string {
  const diff = new Date(iso).getTime() - nowMs;
  if (diff <= 0) return "Ended";
  const hrs = Math.floor(diff / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  if (hrs >= 24) {
    const days = Math.floor(hrs / 24);
    return `${days}d ${hrs % 24}h left`;
  }
  return `${hrs}h ${mins}m left`;
}

export function offerTypeLabel(type: OfferType): string {
  switch (type) {
    case "double-points":
      return "Double points";
    case "discount":
      return "Discount";
    case "bundle":
      return "Bundle";
    case "drop":
      return "Launch drop";
    case "partner":
      return "Partner";
    case "foundation":
      return "Foundation";
  }
}