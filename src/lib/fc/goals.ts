export type Sex = "male" | "female";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active" | "athlete";
export type DietType = "omnivore" | "pescatarian" | "vegetarian" | "vegan" | "halal";
export type GoalType = "build" | "lean" | "perform" | "maintain";

export type UserProfile = {
  sex: Sex;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
  trainingDays: number;
  diet: DietType;
  goal: GoalType;
  units: "metric" | "imperial";
};

export type DailyTargets = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  sodium: number;
  potassium: number;
  waterMl: number;
  caffeineCap: number;
  creatine: number;
};

export const JAKE_PROFILE: UserProfile = {
  sex: "male",
  heightCm: 182,
  weightKg: 84,
  activity: "active",
  trainingDays: 4,
  diet: "omnivore",
  goal: "build",
  units: "metric",
};

export const FRESH_PROFILE: UserProfile = {
  sex: "male",
  heightCm: 0,
  weightKg: 0,
  activity: "moderate",
  trainingDays: 4,
  diet: "omnivore",
  goal: "build",
  units: "metric",
};

export const GOALS: Array<{ id: GoalType; label: string; desc: string }> = [
  { id: "build", label: "Build muscle", desc: "Lean surplus, high protein" },
  { id: "lean", label: "Lean out", desc: "Controlled deficit, keep muscle" },
  { id: "perform", label: "Perform", desc: "Fuel endurance and sport" },
  { id: "maintain", label: "Maintain", desc: "Hold weight, stay sharp" },
];

export const ACTIVITIES: Array<{ id: ActivityLevel; label: string; mult: number }> = [
  { id: "sedentary", label: "Desk-based", mult: 1.2 },
  { id: "light", label: "Lightly active", mult: 1.375 },
  { id: "moderate", label: "Moderate", mult: 1.55 },
  { id: "active", label: "Active", mult: 1.725 },
  { id: "athlete", label: "Athlete", mult: 1.9 },
];

export const DIETS: Array<{ id: DietType; label: string }> = [
  { id: "omnivore", label: "Omnivore" },
  { id: "pescatarian", label: "Pescatarian" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "halal", label: "Halal" },
];

const ACTIVITY_MULT: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  athlete: 1.9,
};

const PROTEIN_PER_KG: Record<GoalType, number> = {
  build: 2.0,
  lean: 2.2,
  perform: 1.7,
  maintain: 1.6,
};

export function computeTargets(profile: UserProfile, age: number, isTrainingDay: boolean): DailyTargets {
  const safeAge = Math.max(13, Math.min(99, age || 30));
  const safeWeight = Math.max(35, Math.min(250, profile.weightKg || 75));
  const safeHeight = Math.max(120, Math.min(240, profile.heightCm || 175));

  // Mifflin-St Jeor BMR
  const bmr =
    profile.sex === "male"
      ? 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge + 5
      : 10 * safeWeight + 6.25 * safeHeight - 5 * safeAge - 161;

  const tdee = bmr * ACTIVITY_MULT[profile.activity];

  let kcalAdj = 0;
  if (profile.goal === "build") kcalAdj = isTrainingDay ? 250 : 100;
  else if (profile.goal === "lean") kcalAdj = isTrainingDay ? -400 : -500;
  else if (profile.goal === "perform") kcalAdj = isTrainingDay ? 150 : 0;
  else kcalAdj = isTrainingDay ? 75 : -75;

  const kcal = Math.max(1200, Math.round((tdee + kcalAdj) / 10) * 10);
  const protein = Math.round(safeWeight * PROTEIN_PER_KG[profile.goal]);
  const fatShare = isTrainingDay ? 0.24 : 0.27;
  const fat = Math.round((kcal * fatShare) / 9);
  const carbs = Math.max(50, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const hasWeight = Number.isFinite(profile.weightKg) && profile.weightKg > 0;
  const waterMl = hasWeight
    ? Math.round((safeWeight * 35 + (isTrainingDay ? (safeAge < 18 ? 250 : 500) : 0)) / 50) * 50
    : safeAge < 18
      ? 2000
      : 2250;

  return {
    kcal,
    protein,
    carbs,
    fat,
    fibre: 30,
    sodium: isTrainingDay ? 2800 : 2300,
    potassium: 3500,
    waterMl,
    caffeineCap: 400,
    creatine: 5,
  };
}

export function goalLabel(goal: GoalType): string {
  return GOALS.find((g) => g.id === goal)?.label ?? "Build muscle";
}

export function activityLabel(activity: ActivityLevel): string {
  return ACTIVITIES.find((a) => a.id === activity)?.label ?? "Active";
}

export function dietLabel(diet: DietType): string {
  return DIETS.find((d) => d.id === diet)?.label ?? "Omnivore";
}