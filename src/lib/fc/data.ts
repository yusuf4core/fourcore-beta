export type Flavour = "citrus" | "berry" | "tropical";
export type Stim = "high" | "low" | "non";
export type Sku = { id: string; flavour: Flavour; stim: Stim; name: string; img: string; caffeine: number; launched: boolean };

const IMG = {
  "citrus-high": "/4core/29df3cc7-8a5a-42fc-97d6-29da7ccf756f.png",
  "berry-high": "/4core/6f403956-4c60-4d5f-bf3e-b5f41b0da018.png",
  "tropical-high": "/4core/6c29bf2e-0bce-41d2-ad03-02af1f261b29.png",
  "citrus-low": "/4core/62985ee6-5f25-41ba-892d-bb0e0d4f6101.png",
  "berry-low": "/4core/1857d6b7-36a2-4706-9d6a-98e37bbdb81d.png",
  "tropical-low": "/4core/c229f646-6ae8-4f6a-9f94-ed9c2b6a0edd.png",
  "citrus-non": "/4core/6d6c80b4-a237-490e-b764-e8280bd3e707.png",
  "berry-non": "/4core/585dcb7e-e959-4f80-bb43-bd188c6d094b.png",
  "tropical-non": "/4core/2b6406fb-8831-47e5-9265-f0eff941ed02.png",
} as Record<string, string>;
const NAMES: Record<Flavour, string> = { citrus: "The Citrus One", berry: "The Berry One", tropical: "The Tropical One" };
const CAF: Record<Stim, number> = { high: 180, low: 60, non: 0 };

export const SKUS: Sku[] = (["high", "low", "non"] as Stim[]).flatMap((stim) =>
  (["citrus", "berry", "tropical"] as Flavour[]).map((flavour) => ({
    id: `${flavour}-${stim}`,
    flavour,
    stim,
    name: NAMES[flavour],
    img: IMG[`${flavour}-${stim}`] ?? "",
    caffeine: CAF[stim],
    launched: stim === "high",
  })),
);
export const skuById = (id: string): Sku => SKUS.find((s) => s.id === id) ?? SKUS[0]!;
export const stimLabel = (s: Stim) => `${s}-stim`;
export const PER_CAN = {
  kcal: 150,
  protein: 30,
  carbs: 8,
  sugar: 0,
  fat: 1,
  satFat: 0,
  fibre: 0,
  sodium: 400,
  potassium: 300,
  creatine: 5,
  nitrosigine: 1.5,
};

export const LOGO = "/4core/a88af4cc-d547-4658-a1d5-bf69f78bdc5c.png";
export const FOUNDATION = "/4core/1526c664-8291-4956-b495-eb3d6fbe9446.png";
export const ICONS = {
  coach: "/4core/d2b3c31e-b4ce-425b-98e5-90e676b71060.svg",
  timing: "/4core/84142890-f3ec-41e4-8771-9f133adbfa98.svg",
  caffeine: "/4core/6a92ae93-d2e5-4a3b-bcf6-17023894e7e0.svg",
  hydration: "/4core/66b652ed-7470-469a-80a3-bff280434ce0.svg",
  whichCan: "/4core/b2486754-4267-4d86-9345-1d19aa76d80e.svg",
  protein: "/4core/13ef3954-4815-4c51-abd9-d159f18cfc8e.svg",
  creatine: "/4core/243b0ce1-dc5a-44f6-9848-d1bf1d6b814d.svg",
} as const;

/* ---------- Rewards ---------- */
export type RewardKind = "can" | "founders" | "sixpack" | "raffle";
export type Reward = { at: number; kind: RewardKind; title: string; desc: string };

export function rewardAt(at: number, foundersClaimed: number): Reward {
  if (at === 50) return { at, kind: "can", title: "One can, your choice", desc: "Gifted. Pick any launched SKU." };
  if (at === 300)
    return foundersClaimed >= 300
      ? { at, kind: "sixpack", title: "6-pack, your mix", desc: "Founders slots are gone. Mix any 6 from the launched range." }
      : { at, kind: "founders", title: "Founders Package", desc: `All 9 SKUs. First 300 members only. ${300 - foundersClaimed} slots left.` };
  if (isRaffle(at))
    return { at, kind: "raffle", title: "Quarterly raffle entry", desc: "A month's supply of 4Core. One entry per draw, extras roll over. Next draw 31 December." };
  return { at, kind: "can", title: "One can, your choice", desc: at === 500 ? "Then another at every 200 points." : "" };
}

export const isRaffle = (t: number) => t > 0 && t % 1000 === 0;

/** merged can (every 200 from 500) + raffle (every 1000) ladder, up to and including the first threshold above `limit` */
export function thresholds(limit: number): number[] {
  const set = new Set<number>([50, 300]);
  const cap = Math.max(limit, 0);
  for (let t = 500; ; t += 200) {
    set.add(t);
    if (t > cap) break;
  }
  for (let t = 1000; ; t += 1000) {
    set.add(t);
    if (t > cap) break;
  }
  const sorted = [...set].sort((a, b) => a - b);
  const firstAbove = sorted.find((t) => t > cap)!;
  return sorted.filter((t) => t <= firstAbove);
}

export function nextReward(points: number, foundersClaimed: number) {
  const at = thresholds(points).find((t) => t > points)!;
  const r = rewardAt(at, foundersClaimed);
  const remaining = at - points;
  return { ...r, remaining, scans: Math.ceil(remaining / 10), pct: Math.min(100, (points / at) * 100) };
}

export function claimableList(points: number, claimed: number[], foundersClaimed: number): Reward[] {
  return thresholds(points)
    .filter((t) => t <= points && !isRaffle(t) && !claimed.includes(t))
    .map((t) => rewardAt(t, foundersClaimed));
}

export function nextCopy(points: number, founders: number) {
  const n = nextReward(points, founders);
  const name = n.kind === "founders" ? "the Founders Package" : n.kind === "raffle" ? "a raffle entry" : n.kind === "sixpack" ? "a 6-pack" : "a free can";
  const extra = n.kind === "founders" ? ` ${300 - founders} of 300 founders slots left.` : "";
  return `${n.scans} scan${n.scans === 1 ? "" : "s"} to ${name}.${extra}`;
}

/* ---------- Caffeine ---------- */
export const PURPLE = "#5802ae";
export function caffeineState(total: number) {
  if (total >= 400)
    return { color: "#eb0448", chip: "over guideline", msg: `${total - 400}mg over the 400mg daily guideline for adults. No more caffeine today.` };
  if (total >= 300)
    return { color: "#ef6003", chip: "caution", msg: `${400 - total}mg left before the 400mg daily guideline for adults. Skip caffeine for the rest of today.` };
  return { color: PURPLE, chip: "in range", msg: `${400 - total}mg left before the 400mg daily guideline for adults.` };
}
export const WEEK_FIXED = [180, 360, 0, 180, 180, 0];

/* ---------- Dates ---------- */
export function localDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
export const todayKey = () => localDateKey();
export const nowTime = () => new Date().toTimeString().slice(0, 5);
export const longDate = (d = new Date()) =>
  d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

export type Dob = { d: string; m: string; y: string };
export function parseDob(dob: Dob): Date | null {
  const d = Number(dob.d), m = Number(dob.m), y = Number(dob.y);
  if (!/^\d{1,2}$/.test(dob.d) || !/^\d{1,2}$/.test(dob.m) || !/^\d{4}$/.test(dob.y)) return null;
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  if (dt > new Date() || y < 1900) return null;
  return dt;
}
export function ageOf(dt: Date) {
  const n = new Date();
  let a = n.getFullYear() - dt.getFullYear();
  if (n.getMonth() < dt.getMonth() || (n.getMonth() === dt.getMonth() && n.getDate() < dt.getDate())) a--;
  return a;
}
