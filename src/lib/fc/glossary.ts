export type GlossaryCategory = "4core" | "fuel" | "training" | "recovery" | "game";

export type GlossaryEntry = {
  id: string;
  term: string;
  shortTitle?: string | undefined;
  category: GlossaryCategory;
  definition: string;
  why: string;
  example: string;
};

export const GLOSSARY_CATEGORIES: ReadonlyArray<{ id: GlossaryCategory | "all"; label: string }> = [
  { id: "all", label: "All" },
  { id: "4core", label: "4Core" },
  { id: "fuel", label: "Fuel" },
  { id: "training", label: "Training" },
  { id: "recovery", label: "Recovery" },
  { id: "game", label: "XP & Squad" },
];

export const GLOSSARY: ReadonlyArray<GlossaryEntry> = [
  /* ---------- 4Core & 4 Cores ---------- */
  {
    id: "four-cores",
    term: "4 Cores",
    category: "4core",
    definition: "Your four daily pillars: Energy, Performance, Hydration and Recovery.",
    why: "Closing all four gives a balanced day instead of chasing just one number.",
    example: "Hit your meals, finish your session, drink to target and sleep 8 hours.",
  },
  {
    id: "core-energy",
    term: "Energy core",
    category: "4core",
    definition: "Tracks your daily calories and protein together.",
    why: "Getting both calories and protein near target fuels training and muscle repair.",
    example: "Hitting 100% of your calorie and protein targets closes Energy.",
  },
  {
    id: "core-performance",
    term: "Performance core",
    category: "4core",
    definition: "Tracks today's planned training session or a logged rest day.",
    why: "Showing up for both training and planned rest keeps progress steady.",
    example: "Finish Upper B on a training day, or tap Log rest day on a rest day.",
  },
  {
    id: "core-hydration",
    term: "Hydration core",
    category: "4core",
    definition: "Tracks water and fluid intake across the day, including 330 ml per 4Core can.",
    why: "Even mild dehydration slows strength, focus and recovery.",
    example: "Log 2.6 L of water plus one 4Core can to pass a 2.9 L target.",
  },
  {
    id: "core-recovery",
    term: "Recovery core",
    category: "4core",
    definition: "Tracks your sleep and daily readiness score.",
    why: "Muscle and fitness grow while you recover, not only while you train.",
    example: "At least 8 hours of sleep and a readiness score of 60 or more closes Recovery.",
  },
  {
    id: "points-vs-xp",
    term: "Points vs XP",
    category: "4core",
    definition: "Points come from scanning 4Core cans and unlock free cans. XP comes from healthy habits.",
    why: "10 pts per scan. Points never spend when you claim a reward, and you never need to drink more cans to level up or win a league.",
    example: "Scanning a can gives +10 points and 0 XP. Claiming a free can at 50 pts keeps your lifetime total at 50 pts.",
  },
  {
    id: "stim-tiers",
    term: "High, low and non-stim",
    category: "4core",
    definition: "The three caffeine levels across 4Core cans: 180 mg high-stim, 60 mg low-stim, and 0 mg non-stim.",
    why: "Picking the right tier matches your session time and protects your sleep.",
    example: "Choose non-stim after 16:00 or if you are under 16.",
  },
  {
    id: "nitrosigine",
    term: "Nitrosigine",
    category: "4core",
    definition: "A patented form of arginine and silicon included at 1.5 g per 4Core can.",
    why: "Included in the 4Core formula alongside protein and creatine.",
    example: "Each 500 ml 4Core can lists 1.5 g Nitrosigine on the label.",
  },

  /* ---------- Fuel ---------- */
  {
    id: "kcal",
    term: "kcal (Calories)",
    category: "fuel",
    definition: "A unit of food energy your body uses to move, think and recover.",
    why: "Eating close to your daily target supports your goal without guesswork.",
    example: "A chicken and rice bowl gives about 640 kcal.",
  },
  {
    id: "macros",
    term: "Macros",
    category: "fuel",
    definition: "Short for macronutrients: protein, carbs and fat.",
    why: "Where your calories come from shapes energy, fullness and muscle repair.",
    example: "A balanced dinner might have 45 g protein, 75 g carbs and 18 g fat.",
  },
  {
    id: "macro-targets",
    term: "Protein, carbs and fat targets",
    category: "fuel",
    definition: "Daily gram goals calculated from your weight, height, activity and goal.",
    why: "Protein repairs muscle, carbs power training, and fat supports hormones.",
    example: "At 84 kg building muscle, your protein target sits around 168 g a day.",
  },
  {
    id: "training-vs-rest-targets",
    term: "Training day vs rest day targets",
    category: "fuel",
    definition: "Higher calories, carbs and water on days you train; slightly lighter on rest days.",
    why: "Matching food to workload fuels hard sessions without overshooting on quiet days.",
    example: "Training day: 3,390 kcal and 3.7 L water. Rest day: 3,240 kcal and 2.9 L water.",
  },
  {
    id: "creatine",
    term: "Creatine",
    category: "fuel",
    definition: "A naturally occurring compound stored in muscle for short, hard efforts.",
    why: "Daily creatine supports strength and power over time, best taken consistently.",
    example: "A typical adult daily intake is 3 to 5 g; one 4Core can contains 5 g.",
  },
  {
    id: "caffeine-400",
    term: "400 mg caffeine guideline",
    category: "fuel",
    definition: "The widely used daily upper guideline for healthy adults from all drinks and foods.",
    why: "Staying under 400 mg avoids jitters, racing heart and poor sleep.",
    example: "Two coffees (~180 mg) plus one high-stim can (180 mg) equals 360 mg.",
  },
  {
    id: "caffeine-cutoff",
    term: "16:00 caffeine cut-off",
    category: "fuel",
    definition: "A sensible afternoon cut-off for caffeinated drinks.",
    why: "Caffeine stays in your system for hours and can cut deep sleep even if you fall asleep fast.",
    example: "Training at 18:00? Go for a non-stim can or water instead of caffeine.",
  },

  /* ---------- Training ---------- */
  {
    id: "rpe",
    term: "RPE",
    category: "training",
    definition: "Rate of perceived exertion. How hard a set felt from 1 to 10.",
    why: "Helps you pick the right weight on good and tired days without burning out.",
    example: "RPE 8 means you had about 2 reps left in the tank.",
  },
  {
    id: "reps",
    term: "Reps",
    category: "training",
    definition: "Short for repetitions: how many times you complete a movement in one go.",
    why: "Rep ranges steer whether a set trains strength, muscle size or endurance.",
    example: "Squatting the bar up and down 8 times is 8 reps.",
  },
  {
    id: "sets",
    term: "Sets",
    category: "training",
    definition: "A group of consecutive reps followed by a rest period.",
    why: "Total hard sets per week drive strength and muscle growth.",
    example: "3 x 8 means 3 sets of 8 reps, resting between each set.",
  },
  {
    id: "1rm",
    term: "1RM (Estimated max)",
    category: "training",
    definition: "An estimate of the heaviest weight you could lift for one clean rep.",
    why: "Lets you track strength gains safely without testing true one-rep maxes.",
    example: "Lifting 80 kg for 8 reps gives an estimated 1RM of about 101 kg.",
  },
  {
    id: "pr",
    term: "PR (Personal record)",
    category: "training",
    definition: "Your best logged performance on an exercise so far.",
    why: "Shows that your training, food and recovery are paying off.",
    example: "Squatting 112.5 kg for 6 reps when your previous best was 110 kg for 6.",
  },
  {
    id: "volume",
    term: "Volume",
    category: "training",
    definition: "Total work done in a session, calculated as weight multiplied by reps across sets.",
    why: "Tracks how much load your body handled across a session or week.",
    example: "3 sets of 10 reps at 60 kg equals 1,800 kg of volume.",
  },
  {
    id: "deload",
    term: "Deload",
    category: "training",
    definition: "A planned lighter training week with lower weight or fewer sets.",
    why: "Clears built-up fatigue so you come back stronger and reduce injury risk.",
    example: "Drop working weights by 20 to 30% in Week 4 and keep reps crisp.",
  },
  {
    id: "tempo",
    term: "Tempo",
    category: "training",
    definition: "The speed of each phase of a rep: lowering, pause, lifting and top.",
    why: "Controlled lowering builds strength and keeps joints safe.",
    example: "3-1-1 means 3 seconds down, 1 second pause, 1 second up.",
  },
  {
    id: "progressive-overload",
    term: "Progressive overload",
    category: "training",
    definition: "Gradually making training slightly harder over weeks.",
    why: "Your body only gets stronger when you give it a small new challenge.",
    example: "Add 2.5 kg to the bar or 1 extra rep once your sets feel below RPE 8.",
  },
  {
    id: "supersets",
    term: "Supersets",
    category: "training",
    definition: "Doing two exercises back to back with little rest before resting.",
    why: "Saves time in the gym while keeping effort high.",
    example: "A set of rows straight into a set of press-ups, then rest 90 seconds.",
  },

  /* ---------- Recovery ---------- */
  {
    id: "readiness",
    term: "Readiness",
    category: "recovery",
    definition: "A 0 to 100 daily score based on sleep, HRV, resting heart rate and recent training load.",
    why: "Tells you when to push hard and when to take a lighter day.",
    example: "A score of 78 means you are ready for normal planned training.",
  },
  {
    id: "hrv",
    term: "HRV",
    category: "recovery",
    definition: "Heart rate variability: tiny shifts in time between heartbeats, in milliseconds.",
    why: "Higher than your normal usually means you have recovered well.",
    example: "If your baseline is 60 ms and today is 68 ms, recovery looks strong.",
  },
  {
    id: "resting-hr",
    term: "Resting heart rate",
    category: "recovery",
    definition: "Your heartbeats per minute when fully rested, usually measured during sleep.",
    why: "A sudden jump of 5+ bpm can flag fatigue, stress or poor recovery.",
    example: "A resting heart rate of 52 bpm is calm and well recovered.",
  },

  /* ---------- Game & Social ---------- */
  {
    id: "xp",
    term: "XP",
    category: "game",
    definition: "Experience points earned from healthy habits like logging food, water, workouts and rest days.",
    why: "Drives your level, quests and weekly league without rewarding over-consumption.",
    example: "Finishing a workout earns +30 XP. Closing all 4 Cores earns +50 XP.",
  },
  {
    id: "level",
    term: "Level",
    category: "game",
    definition: "Your long-term milestone rank built from total XP earned over time.",
    why: "Reflects steady weeks and months of showing up, with titles from Starter to Legend.",
    example: "Level 12 earns the Contender title.",
  },
  {
    id: "streak",
    term: "Streak",
    category: "game",
    definition: "Consecutive days where you showed up with at least one healthy action.",
    why: "Consistency beats occasional big days. Planned rest days count too.",
    example: "Log a meal, water, a workout or a rest day to secure today's streak.",
  },
  {
    id: "streak-freeze",
    term: "Streak freeze",
    category: "game",
    definition: "A safety net that protects your streak if you miss one day.",
    why: "Life happens. A freeze stops one busy day from wiping out weeks of work.",
    example: "Earn freezes from milestones or claim one for 200 XP (up to 2 held).",
  },
  {
    id: "streak-repair",
    term: "Streak repair",
    category: "game",
    definition: "A once-a-month way to restore a broken streak within 48 hours.",
    why: "Gives you a fair second chance if a freeze was not available.",
    example: "Complete a workout or close 3 Cores within 48 hours to restore your streak.",
  },
  {
    id: "quests",
    term: "Quests",
    category: "game",
    definition: "Three daily goals and weekly challenges tailored to your fuel and training.",
    why: "Break a big day into clear, bite-sized wins that earn bonus XP.",
    example: "Log breakfast, hit your water target and finish today's planned session.",
  },
  {
    id: "leagues",
    term: "Leagues and tiers",
    category: "game",
    definition: "Weekly 30-person XP tables across six tiers: Bronze, Silver, Gold, Platinum, Diamond and Apex.",
    why: "Resets Mon 00:00 and locks Sun 20:00. Top 7 move up, bottom 5 drop a tier, and top 3 earn 30 / 20 / 10 bonus points.",
    example: "Finish 1st in Gold to move up to Platinum and bank +30 bonus points.",
  },
  {
    id: "perfect-day",
    term: "Perfect day",
    category: "game",
    definition: "A day where you close all 4 Cores: Energy, Performance, Hydration and Recovery.",
    why: "Rewards balanced days with +50 XP and secures your daily streak.",
    example: "Hit your fuel, finish your session, meet water target and sleep 8 hours.",
  },
  {
    id: "crew-streak",
    term: "Group streak",
    category: "game",
    definition: "A shared daily streak for your training group.",
    why: "At least half your group needs to show up each day, keeping everyone accountable without pressure.",
    example: "In a 12-person group, 6 active members extend the group streak.",
  },
];

const BY_ID = new Map(GLOSSARY.map((item) => [item.id, item]));

export function glossaryById(id: string): GlossaryEntry | undefined {
  return BY_ID.get(id);
}