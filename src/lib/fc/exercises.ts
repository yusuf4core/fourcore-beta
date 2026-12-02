export type MovementPattern = "push" | "pull" | "squat" | "hinge" | "lunge" | "carry" | "core" | "cardio" | "mobility";
export type MuscleGroup = "chest" | "back" | "shoulders" | "arms" | "legs" | "glutes" | "core" | "full_body";
export type MuscleZone =
  | "chest"
  | "front_delts"
  | "side_delts"
  | "rear_delts"
  | "biceps"
  | "triceps"
  | "forearms"
  | "abs"
  | "obliques"
  | "quads"
  | "upper_back"
  | "lats"
  | "lower_back"
  | "glutes"
  | "hamstrings"
  | "calves";
export type EquipmentType = "barbell" | "dumbbell" | "kettlebell" | "machine" | "cable" | "bodyweight" | "band";
export type ExerciseType = "strength" | "cardio" | "mobility";
export type TrackingType = "strength" | "bodyweight" | "time" | "cardio" | "intervals";
export type Difficulty = "beginner" | "intermediate" | "advanced";
export type PoseKey =
  | "bench"
  | "press"
  | "pushup"
  | "fly"
  | "dip"
  | "row"
  | "pulldown"
  | "pullup"
  | "curl"
  | "tricep"
  | "squat"
  | "hinge"
  | "lunge"
  | "leg_ext"
  | "calf"
  | "carry"
  | "plank"
  | "crunch"
  | "twist"
  | "run"
  | "bike"
  | "row_erg"
  | "jump"
  | "stretch";

export type Exercise = {
  id: string;
  name: string;
  movementPattern: MovementPattern;
  muscleGroup: MuscleGroup;
  primaryMuscles: MuscleZone[];
  secondaryMuscles: MuscleZone[];
  equipment: EquipmentType;
  type: ExerciseType;
  difficulty: Difficulty;
  isLower: boolean;
  pose: PoseKey;
  trackingType: TrackingType;
  cues: string[];
  mistakes: string[];
};

export const MUSCLE_GROUPS: ReadonlyArray<{ id: MuscleGroup; label: string }> = [
  { id: "chest", label: "Chest" },
  { id: "back", label: "Back" },
  { id: "shoulders", label: "Shoulders" },
  { id: "arms", label: "Arms" },
  { id: "legs", label: "Legs" },
  { id: "glutes", label: "Glutes" },
  { id: "core", label: "Core" },
  { id: "full_body", label: "Full body" },
];

export const EQUIPMENT_TYPES: ReadonlyArray<{ id: EquipmentType; label: string }> = [
  { id: "barbell", label: "Barbell" },
  { id: "dumbbell", label: "Dumbbell" },
  { id: "kettlebell", label: "Kettlebell" },
  { id: "machine", label: "Machine" },
  { id: "cable", label: "Cable" },
  { id: "bodyweight", label: "Bodyweight" },
  { id: "band", label: "Band" },
];

export const ALL_EQUIPMENT: EquipmentType[] = EQUIPMENT_TYPES.map((e) => e.id);

export const EXERCISE_TYPES: ReadonlyArray<{ id: ExerciseType; label: string }> = [
  { id: "strength", label: "Strength" },
  { id: "cardio", label: "Cardio" },
  { id: "mobility", label: "Mobility" },
];

export const MOVEMENT_PATTERNS: ReadonlyArray<{ id: MovementPattern; label: string }> = [
  { id: "squat", label: "Squat" },
  { id: "hinge", label: "Hinge" },
  { id: "push", label: "Push" },
  { id: "pull", label: "Pull" },
  { id: "lunge", label: "Lunge" },
  { id: "carry", label: "Carry" },
  { id: "core", label: "Core" },
  { id: "cardio", label: "Cardio" },
  { id: "mobility", label: "Mobility" },
];

export const DIFFICULTIES: ReadonlyArray<{ id: Difficulty; label: string }> = [
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "Intermediate" },
  { id: "advanced", label: "Advanced" },
];

export const MUSCLE_LABELS: Record<MuscleZone, string> = {
  chest: "Chest",
  front_delts: "Front shoulders",
  side_delts: "Side shoulders",
  rear_delts: "Rear shoulders",
  biceps: "Biceps",
  triceps: "Triceps",
  forearms: "Forearms",
  abs: "Abs",
  obliques: "Obliques",
  quads: "Quads",
  upper_back: "Upper back",
  lats: "Lats",
  lower_back: "Lower back",
  glutes: "Glutes",
  hamstrings: "Hamstrings",
  calves: "Calves",
};

const DEFAULT_CUES: Record<MovementPattern, string[]> = {
  push: ["Set your shoulder blades back and down.", "Lower under control for 2 to 3 seconds.", "Drive smoothly to lockout without shrugging."],
  pull: ["Keep your chest proud and ribs stacked.", "Lead with your elbows, not your wrists.", "Pause briefly at the squeeze, then lower slowly."],
  squat: ["Brace your core and root your whole foot.", "Track knees over toes as you sit down.", "Drive up smoothly through mid-foot."],
  hinge: ["Soften your knees and push your hips straight back.", "Keep the load close and spine neutral.", "Drive hips forward to stand tall without leaning back."],
  lunge: ["Keep your torso tall and front foot flat.", "Drop the back knee smoothly under control.", "Push through the front foot to return."],
  carry: ["Stand tall with shoulders packed down.", "Brace your trunk and avoid leaning to one side.", "Take short, steady steps."],
  core: ["Tuck your ribs down toward your pelvis.", "Breathe steadily while keeping tension.", "Move slowly without swinging."],
  cardio: ["Keep an even rhythm you can sustain.", "Relax your jaw and shoulders.", "Hold steady form as fatigue builds."],
  mobility: ["Move slowly to a comfortable end range.", "Breathe out as you ease into the position.", "Keep the movement smooth, never forced."],
};

const DEFAULT_MISTAKES: Record<MovementPattern, string[]> = {
  push: ["Flaring elbows straight out to 90 degrees.", "Bouncing the weight at the bottom."],
  pull: ["Using momentum from your lower back.", "Shrugging shoulders up toward your ears."],
  squat: ["Letting heels lift off the floor.", "Knees caving inward on the way up."],
  hinge: ["Rounding the lower back under load.", "Turning the hinge into a squat."],
  lunge: ["Front heel lifting or knee collapsing inward.", "Rushing the lowering phase."],
  carry: ["Leaning sideways or shrugging the traps.", "Taking overly long strides."],
  core: ["Arching the lower back off the floor.", "Holding your breath through the set."],
  cardio: ["Starting too fast and fading early.", "Letting posture collapse late in the effort."],
  mobility: ["Bouncing at the end range.", "Holding your breath during the stretch."],
};

type Row = [
  id: string,
  name: string,
  pattern: MovementPattern,
  group: MuscleGroup,
  primary: MuscleZone[],
  secondary: MuscleZone[],
  equipment: EquipmentType,
  type: ExerciseType,
  difficulty: Difficulty,
  pose: PoseKey,
  cues?: string[],
  mistakes?: string[],
];

const ROWS: Row[] = [
  // CHEST (20)
  ["bench-press", "Barbell Bench Press", "push", "chest", ["chest"], ["triceps", "front_delts"], "barbell", "strength", "intermediate", "bench", ["Plant feet flat and pull shoulder blades together.", "Lower the bar to mid-chest with elbows around 45 degrees.", "Press up and slightly back to lockout."], ["Bouncing the bar off your chest.", "Lifting your hips off the bench."]],
  ["incline-db", "Incline Dumbbell Press", "push", "chest", ["chest", "front_delts"], ["triceps"], "dumbbell", "strength", "beginner", "bench", ["Set the bench to 30 degrees.", "Lower dumbbells to the outer chest with control.", "Press up smoothly without clanging the weights."], ["Setting the bench too steep so shoulders take over.", "Dropping elbows too far behind the torso."]],
  ["db-bench-press", "Dumbbell Bench Press", "push", "chest", ["chest"], ["triceps", "front_delts"], "dumbbell", "strength", "beginner", "bench"],
  ["incline-bb-press", "Incline Barbell Press", "push", "chest", ["chest", "front_delts"], ["triceps"], "barbell", "strength", "intermediate", "bench"],
  ["decline-bb-press", "Decline Barbell Press", "push", "chest", ["chest"], ["triceps", "front_delts"], "barbell", "strength", "intermediate", "bench"],
  ["machine-chest-press", "Machine Chest Press", "push", "chest", ["chest"], ["triceps", "front_delts"], "machine", "strength", "beginner", "bench"],
  ["incline-machine-press", "Incline Machine Press", "push", "chest", ["chest", "front_delts"], ["triceps"], "machine", "strength", "beginner", "bench"],
  ["push-up", "Push-up", "push", "chest", ["chest"], ["triceps", "front_delts", "abs"], "bodyweight", "strength", "beginner", "pushup"],
  ["incline-push-up", "Incline Push-up", "push", "chest", ["chest"], ["triceps", "abs"], "bodyweight", "strength", "beginner", "pushup"],
  ["decline-push-up", "Decline Push-up", "push", "chest", ["chest", "front_delts"], ["triceps", "abs"], "bodyweight", "strength", "intermediate", "pushup"],
  ["weighted-push-up", "Weighted Push-up", "push", "chest", ["chest"], ["triceps", "abs"], "bodyweight", "strength", "advanced", "pushup"],
  ["chest-dip", "Chest Dip", "push", "chest", ["chest", "triceps"], ["front_delts"], "bodyweight", "strength", "intermediate", "dip"],
  ["cable-chest-fly", "Cable Chest Fly", "push", "chest", ["chest"], ["front_delts"], "cable", "strength", "beginner", "fly"],
  ["low-to-high-fly", "Low-to-High Cable Fly", "push", "chest", ["chest", "front_delts"], ["biceps"], "cable", "strength", "beginner", "fly"],
  ["high-to-low-fly", "High-to-Low Cable Fly", "push", "chest", ["chest"], ["front_delts"], "cable", "strength", "beginner", "fly"],
  ["pec-deck-fly", "Pec Deck Machine Fly", "push", "chest", ["chest"], ["front_delts"], "machine", "strength", "beginner", "fly"],
  ["db-chest-fly", "Dumbbell Chest Fly", "push", "chest", ["chest"], ["front_delts"], "dumbbell", "strength", "beginner", "fly"],
  ["floor-press-db", "Dumbbell Floor Press", "push", "chest", ["chest", "triceps"], ["front_delts"], "dumbbell", "strength", "beginner", "bench"],
  ["band-chest-press", "Band Chest Press", "push", "chest", ["chest"], ["triceps", "front_delts"], "band", "strength", "beginner", "pushup"],
  ["kb-floor-press", "Kettlebell Floor Press", "push", "chest", ["chest", "triceps"], ["front_delts"], "kettlebell", "strength", "beginner", "bench"],

  // BACK (22)
  ["barbell-row", "Barbell Row", "pull", "back", ["upper_back", "lats"], ["biceps", "lower_back"], "barbell", "strength", "intermediate", "row", ["Hinge to roughly 45 degrees with a flat back.", "Pull the bar to your lower ribs.", "Lower smoothly without losing your brace."], ["Jerking the bar with your lower back.", "Standing too upright so the range shrinks."]],
  ["lat-pulldown", "Weighted Pull-up", "pull", "back", ["lats", "upper_back"], ["biceps", "forearms"], "bodyweight", "strength", "advanced", "pullup", ["Start from a controlled dead hang.", "Drive elbows down toward your hips.", "Lower all the way down with control."], ["Kipping or swinging legs for momentum.", "Stopping halfway down."]],
  ["cable-lat-pulldown", "Lat Pulldown", "pull", "back", ["lats"], ["biceps", "upper_back"], "cable", "strength", "beginner", "pulldown"],
  ["neutral-pullup", "Neutral-Grip Pull-up", "pull", "back", ["lats", "upper_back"], ["biceps"], "bodyweight", "strength", "intermediate", "pullup"],
  ["chin-up", "Chin-up", "pull", "back", ["lats", "biceps"], ["upper_back"], "bodyweight", "strength", "intermediate", "pullup"],
  ["assisted-pullup", "Machine Assisted Pull-up", "pull", "back", ["lats"], ["biceps", "upper_back"], "machine", "strength", "beginner", "pullup"],
  ["chest-supported-row", "Chest-Supported DB Row", "pull", "back", ["upper_back", "lats"], ["biceps", "rear_delts"], "dumbbell", "strength", "beginner", "row"],
  ["single-arm-db-row", "Single-Arm Dumbbell Row", "pull", "back", ["lats", "upper_back"], ["biceps"], "dumbbell", "strength", "beginner", "row"],
  ["cable-seated-row", "Seated Cable Row", "pull", "back", ["upper_back", "lats"], ["biceps", "rear_delts"], "cable", "strength", "beginner", "row"],
  ["t-bar-row", "T-Bar Row", "pull", "back", ["upper_back", "lats"], ["biceps", "lower_back"], "barbell", "strength", "intermediate", "row"],
  ["pendlay-row", "Pendlay Row", "pull", "back", ["upper_back", "lats"], ["lower_back", "biceps"], "barbell", "strength", "advanced", "row"],
  ["machine-row", "Seated Machine Row", "pull", "back", ["upper_back", "lats"], ["biceps"], "machine", "strength", "beginner", "row"],
  ["straight-arm-pulldown", "Straight-Arm Pulldown", "pull", "back", ["lats"], ["triceps", "abs"], "cable", "strength", "beginner", "pulldown"],
  ["inverted-row", "Inverted Bodyweight Row", "pull", "back", ["upper_back", "lats"], ["biceps", "abs"], "bodyweight", "strength", "beginner", "row"],
  ["kb-gorilla-row", "Kettlebell Gorilla Row", "pull", "back", ["lats", "upper_back"], ["lower_back", "biceps"], "kettlebell", "strength", "intermediate", "row"],
  ["band-row", "Seated Band Row", "pull", "back", ["upper_back", "lats"], ["biceps"], "band", "strength", "beginner", "row"],
  ["band-pulldown", "Band Lat Pulldown", "pull", "back", ["lats"], ["biceps"], "band", "strength", "beginner", "pulldown"],
  ["seal-row", "Barbell Seal Row", "pull", "back", ["upper_back", "lats"], ["biceps", "rear_delts"], "barbell", "strength", "intermediate", "row"],
  ["meadows-row", "Landmine Single-Arm Row", "pull", "back", ["lats", "upper_back"], ["biceps", "forearms"], "barbell", "strength", "intermediate", "row"],
  ["back-extension", "45-Degree Back Extension", "hinge", "back", ["lower_back", "glutes"], ["hamstrings"], "bodyweight", "strength", "beginner", "hinge"],
  ["db-pullover", "Dumbbell Pullover", "pull", "back", ["lats", "chest"], ["triceps"], "dumbbell", "strength", "intermediate", "fly"],
  ["bb-shrug", "Barbell Shrug", "pull", "back", ["upper_back"], ["forearms"], "barbell", "strength", "beginner", "carry"],

  // SHOULDERS (18)
  ["ohp", "Overhead Press", "push", "shoulders", ["front_delts", "side_delts"], ["triceps", "abs"], "barbell", "strength", "intermediate", "press", ["Squeeze glutes and brace your ribs down.", "Press the bar straight up, moving your head slightly back then through.", "Lock out directly over mid-foot."], ["Leaning far back into the lower spine.", "Pressing the bar out in front of your face."]],
  ["seated-db-press", "Seated Dumbbell Press", "push", "shoulders", ["front_delts", "side_delts"], ["triceps"], "dumbbell", "strength", "beginner", "press"],
  ["arnold-press", "Arnold Dumbbell Press", "push", "shoulders", ["front_delts", "side_delts"], ["triceps"], "dumbbell", "strength", "intermediate", "press"],
  ["machine-shoulder-press", "Machine Shoulder Press", "push", "shoulders", ["front_delts", "side_delts"], ["triceps"], "machine", "strength", "beginner", "press"],
  ["landmine-press", "Half-Kneeling Landmine Press", "push", "shoulders", ["front_delts", "chest"], ["triceps", "abs"], "barbell", "strength", "beginner", "press"],
  ["push-press", "Barbell Push Press", "push", "shoulders", ["front_delts", "quads"], ["triceps", "glutes"], "barbell", "strength", "advanced", "press"],
  ["kb-overhead-press", "Single-Arm Kettlebell Press", "push", "shoulders", ["front_delts", "side_delts"], ["triceps", "abs"], "kettlebell", "strength", "intermediate", "press"],
  ["pike-push-up", "Pike Push-up", "push", "shoulders", ["front_delts", "triceps"], ["upper_back"], "bodyweight", "strength", "intermediate", "pushup"],
  ["lateral-raise", "Lateral Raise", "push", "shoulders", ["side_delts"], ["upper_back"], "dumbbell", "strength", "beginner", "fly"],
  ["cable-lateral-raise", "Cable Lateral Raise", "push", "shoulders", ["side_delts"], ["upper_back"], "cable", "strength", "beginner", "fly"],
  ["machine-lateral-raise", "Machine Lateral Raise", "push", "shoulders", ["side_delts"], ["upper_back"], "machine", "strength", "beginner", "fly"],
  ["band-lateral-raise", "Band Lateral Raise", "push", "shoulders", ["side_delts"], ["upper_back"], "band", "strength", "beginner", "fly"],
  ["face-pull", "Cable Face Pull", "pull", "shoulders", ["rear_delts", "upper_back"], ["biceps"], "cable", "strength", "beginner", "row"],
  ["rear-delt-fly", "Dumbbell Rear Delt Fly", "pull", "shoulders", ["rear_delts", "upper_back"], ["lats"], "dumbbell", "strength", "beginner", "fly"],
  ["reverse-pec-deck", "Reverse Pec Deck Fly", "pull", "shoulders", ["rear_delts", "upper_back"], [], "machine", "strength", "beginner", "fly"],
  ["band-pull-apart", "Band Pull-Apart", "pull", "shoulders", ["rear_delts", "upper_back"], [], "band", "strength", "beginner", "fly"],
  ["upright-row-cable", "Cable Upright Row", "pull", "shoulders", ["side_delts", "upper_back"], ["biceps"], "cable", "strength", "intermediate", "row"],
  ["front-raise-db", "Dumbbell Front Raise", "push", "shoulders", ["front_delts"], ["side_delts"], "dumbbell", "strength", "beginner", "press"],

  // ARMS (20)
  ["bb-bicep-curl", "Barbell Bicep Curl", "pull", "arms", ["biceps"], ["forearms"], "barbell", "strength", "beginner", "curl"],
  ["ez-bar-curl", "EZ-Bar Curl", "pull", "arms", ["biceps"], ["forearms"], "barbell", "strength", "beginner", "curl"],
  ["db-bicep-curl", "Alternating Dumbbell Curl", "pull", "arms", ["biceps"], ["forearms"], "dumbbell", "strength", "beginner", "curl"],
  ["hammer-curl", "Dumbbell Hammer Curl", "pull", "arms", ["biceps", "forearms"], [], "dumbbell", "strength", "beginner", "curl"],
  ["incline-db-curl", "Incline Dumbbell Curl", "pull", "arms", ["biceps"], ["forearms"], "dumbbell", "strength", "intermediate", "curl"],
  ["preacher-curl", "Machine Preacher Curl", "pull", "arms", ["biceps"], ["forearms"], "machine", "strength", "beginner", "curl"],
  ["cable-bicep-curl", "Cable Bicep Curl", "pull", "arms", ["biceps"], ["forearms"], "cable", "strength", "beginner", "curl"],
  ["concentration-curl", "Concentration Curl", "pull", "arms", ["biceps"], ["forearms"], "dumbbell", "strength", "beginner", "curl"],
  ["band-bicep-curl", "Band Bicep Curl", "pull", "arms", ["biceps"], ["forearms"], "band", "strength", "beginner", "curl"],
  ["cable-tricep-pushdown", "Cable Tricep Pushdown", "push", "arms", ["triceps"], [], "cable", "strength", "beginner", "tricep"],
  ["rope-tricep-pushdown", "Rope Tricep Pushdown", "push", "arms", ["triceps"], [], "cable", "strength", "beginner", "tricep"],
  ["overhead-cable-ext", "Overhead Cable Tricep Extension", "push", "arms", ["triceps"], [], "cable", "strength", "beginner", "tricep"],
  ["db-overhead-tricep", "Dumbbell Overhead Tricep Extension", "push", "arms", ["triceps"], [], "dumbbell", "strength", "beginner", "tricep"],
  ["skullcrusher", "EZ-Bar Skullcrusher", "push", "arms", ["triceps"], ["forearms"], "barbell", "strength", "intermediate", "tricep"],
  ["close-grip-bench", "Close-Grip Barbell Bench Press", "push", "arms", ["triceps", "chest"], ["front_delts"], "barbell", "strength", "intermediate", "bench"],
  ["bench-dip", "Bench Tricep Dip", "push", "arms", ["triceps"], ["front_delts", "chest"], "bodyweight", "strength", "beginner", "dip"],
  ["diamond-push-up", "Diamond Push-up", "push", "arms", ["triceps", "chest"], ["front_delts"], "bodyweight", "strength", "intermediate", "pushup"],
  ["band-tricep-pushdown", "Band Tricep Pushdown", "push", "arms", ["triceps"], [], "band", "strength", "beginner", "tricep"],
  ["reverse-curl", "Barbell Reverse Curl", "pull", "arms", ["forearms", "biceps"], [], "barbell", "strength", "beginner", "curl"],
  ["wrist-curl", "Dumbbell Wrist Curl", "pull", "arms", ["forearms"], [], "dumbbell", "strength", "beginner", "curl"],

  // LEGS (24)
  ["back-squat", "Back Squat", "squat", "legs", ["quads", "glutes"], ["hamstrings", "lower_back", "abs"], "barbell", "strength", "intermediate", "squat", ["Set the bar snugly on your upper back and brace.", "Sit down between your hips while keeping knees tracking over toes.", "Drive up smoothly through the whole foot."], ["Heels lifting off the floor.", "Knees caving inward out of the bottom."]],
  ["front-squat", "Front Squat", "squat", "legs", ["quads"], ["glutes", "abs", "upper_back"], "barbell", "strength", "advanced", "squat"],
  ["goblet-squat", "Goblet Squat", "squat", "legs", ["quads", "glutes"], ["abs"], "dumbbell", "strength", "beginner", "squat"],
  ["kb-goblet-squat", "Kettlebell Goblet Squat", "squat", "legs", ["quads", "glutes"], ["abs"], "kettlebell", "strength", "beginner", "squat"],
  ["hack-squat", "Machine Hack Squat", "squat", "legs", ["quads"], ["glutes"], "machine", "strength", "beginner", "squat"],
  ["leg-press", "45-Degree Leg Press", "squat", "legs", ["quads", "glutes"], ["hamstrings"], "machine", "strength", "beginner", "squat"],
  ["pendulum-squat", "Pendulum Squat", "squat", "legs", ["quads"], ["glutes"], "machine", "strength", "intermediate", "squat"],
  ["bodyweight-squat", "Bodyweight Squat", "squat", "legs", ["quads", "glutes"], ["abs"], "bodyweight", "strength", "beginner", "squat"],
  ["box-squat", "Barbell Box Squat", "squat", "legs", ["quads", "glutes"], ["hamstrings"], "barbell", "strength", "intermediate", "squat"],
  ["rdl", "Romanian Deadlift", "hinge", "legs", ["hamstrings", "glutes"], ["lower_back", "forearms"], "barbell", "strength", "intermediate", "hinge", ["Unlock knees slightly and push hips straight back.", "Keep the bar skimming your thighs and shins.", "Stand tall by driving your hips forward."], ["Rounding your lower back to reach lower.", "Letting the bar drift away from your legs."]],
  ["db-rdl", "Dumbbell Romanian Deadlift", "hinge", "legs", ["hamstrings", "glutes"], ["lower_back"], "dumbbell", "strength", "beginner", "hinge"],
  ["conv-deadlift", "Conventional Deadlift", "hinge", "legs", ["hamstrings", "glutes", "lower_back"], ["quads", "upper_back", "forearms"], "barbell", "strength", "advanced", "hinge"],
  ["trap-bar-deadlift", "Trap Bar Deadlift", "hinge", "legs", ["quads", "glutes", "hamstrings"], ["lower_back", "upper_back"], "barbell", "strength", "intermediate", "hinge"],
  ["single-leg-rdl", "Single-Leg Dumbbell RDL", "hinge", "legs", ["hamstrings", "glutes"], ["abs", "calves"], "dumbbell", "strength", "intermediate", "hinge"],
  ["split-squat", "Bulgarian Split Squat", "lunge", "legs", ["quads", "glutes"], ["hamstrings", "abs"], "dumbbell", "strength", "intermediate", "lunge"],
  ["walking-lunge", "Dumbbell Walking Lunge", "lunge", "legs", ["quads", "glutes"], ["hamstrings", "calves"], "dumbbell", "strength", "beginner", "lunge"],
  ["reverse-lunge", "Reverse Lunge", "lunge", "legs", ["quads", "glutes"], ["hamstrings"], "dumbbell", "strength", "beginner", "lunge"],
  ["step-up", "Dumbbell Step-Up", "lunge", "legs", ["quads", "glutes"], ["calves"], "dumbbell", "strength", "beginner", "lunge"],
  ["leg-extension", "Seated Leg Extension", "squat", "legs", ["quads"], [], "machine", "strength", "beginner", "leg_ext"],
  ["leg-curl", "Seated Leg Curl", "hinge", "legs", ["hamstrings"], ["calves"], "machine", "strength", "beginner", "leg_ext"],
  ["lying-leg-curl", "Lying Leg Curl", "hinge", "legs", ["hamstrings"], ["calves"], "machine", "strength", "beginner", "leg_ext"],
  ["nordic-curl", "Nordic Hamstring Curl", "hinge", "legs", ["hamstrings"], ["glutes", "abs"], "bodyweight", "strength", "advanced", "leg_ext"],
  ["calf-raise", "Standing Calf Raise", "squat", "legs", ["calves"], [], "machine", "strength", "beginner", "calf"],
  ["seated-calf-raise", "Seated Calf Raise", "squat", "legs", ["calves"], [], "machine", "strength", "beginner", "calf"],

  // GLUTES (10)
  ["hip-thrust", "Barbell Hip Thrust", "hinge", "glutes", ["glutes"], ["hamstrings", "quads"], "barbell", "strength", "intermediate", "hinge"],
  ["glute-bridge", "Bodyweight Glute Bridge", "hinge", "glutes", ["glutes"], ["hamstrings", "abs"], "bodyweight", "strength", "beginner", "hinge"],
  ["single-leg-bridge", "Single-Leg Glute Bridge", "hinge", "glutes", ["glutes"], ["hamstrings", "abs"], "bodyweight", "strength", "intermediate", "hinge"],
  ["cable-pull-through", "Cable Pull-Through", "hinge", "glutes", ["glutes", "hamstrings"], ["lower_back"], "cable", "strength", "beginner", "hinge"],
  ["kb-swing", "Kettlebell Swing", "hinge", "glutes", ["glutes", "hamstrings"], ["lower_back", "abs"], "kettlebell", "strength", "intermediate", "hinge"],
  ["cable-glute-kickback", "Cable Glute Kickback", "hinge", "glutes", ["glutes"], ["hamstrings"], "cable", "strength", "beginner", "lunge"],
  ["hip-abduction", "Seated Hip Abduction Machine", "lunge", "glutes", ["glutes"], [], "machine", "strength", "beginner", "leg_ext"],
  ["banded-lateral-walk", "Banded Monster Walk", "lunge", "glutes", ["glutes"], ["quads"], "band", "strength", "beginner", "lunge"],
  ["sumo-deadlift", "Sumo Deadlift", "hinge", "glutes", ["glutes", "quads", "hamstrings"], ["lower_back"], "barbell", "strength", "advanced", "hinge"],
  ["curtsy-lunge", "Dumbbell Curtsy Lunge", "lunge", "glutes", ["glutes", "quads"], ["hamstrings"], "dumbbell", "strength", "beginner", "lunge"],

  // CORE & CARRIES (16)
  ["front-plank", "Forearm Plank", "core", "core", ["abs"], ["obliques", "front_delts"], "bodyweight", "strength", "beginner", "plank"],
  ["side-plank", "Side Plank", "core", "core", ["obliques", "abs"], ["glutes"], "bodyweight", "strength", "beginner", "plank"],
  ["dead-bug", "Dead Bug", "core", "core", ["abs"], ["obliques"], "bodyweight", "strength", "beginner", "crunch"],
  ["hollow-body-hold", "Hollow Body Hold", "core", "core", ["abs"], ["obliques", "quads"], "bodyweight", "strength", "intermediate", "crunch"],
  ["hanging-knee-raise", "Hanging Knee Raise", "core", "core", ["abs"], ["forearms"], "bodyweight", "strength", "intermediate", "pullup"],
  ["hanging-leg-raise", "Hanging Straight-Leg Raise", "core", "core", ["abs"], ["forearms", "obliques"], "bodyweight", "strength", "advanced", "pullup"],
  ["cable-crunch", "Kneeling Cable Crunch", "core", "core", ["abs"], ["obliques"], "cable", "strength", "beginner", "crunch"],
  ["pallof-press", "Cable Pallof Press", "core", "core", ["obliques", "abs"], [], "cable", "strength", "beginner", "twist"],
  ["band-pallof-press", "Band Pallof Press", "core", "core", ["obliques", "abs"], [], "band", "strength", "beginner", "twist"],
  ["cable-woodchop", "Cable Woodchop", "core", "core", ["obliques", "abs"], ["front_delts"], "cable", "strength", "intermediate", "twist"],
  ["ab-wheel-rollout", "Ab Wheel Rollout", "core", "core", ["abs"], ["lats", "front_delts"], "bodyweight", "strength", "advanced", "plank"],
  ["bicycle-crunch", "Bicycle Crunch", "core", "core", ["abs", "obliques"], [], "bodyweight", "strength", "beginner", "crunch"],
  ["russian-twist", "Russian Twist", "core", "core", ["obliques", "abs"], [], "bodyweight", "strength", "beginner", "twist"],
  ["farmers-carry", "Dumbbell Farmer's Carry", "carry", "full_body", ["forearms", "upper_back", "abs"], ["glutes", "calves"], "dumbbell", "strength", "beginner", "carry"],
  ["suitcase-carry", "Kettlebell Suitcase Carry", "carry", "core", ["obliques", "forearms"], ["upper_back", "abs"], "kettlebell", "strength", "beginner", "carry"],
  ["overhead-carry", "Kettlebell Overhead Carry", "carry", "full_body", ["front_delts", "abs"], ["upper_back", "triceps"], "kettlebell", "strength", "intermediate", "carry"],

  // FULL BODY & CONDITIONING / CARDIO (14)
  ["run-thresh", "Threshold Intervals (4 x 1km)", "cardio", "full_body", ["quads", "calves", "hamstrings"], ["glutes", "abs"], "bodyweight", "cardio", "intermediate", "run"],
  ["run-z2", "Zone 2 Aerobic Run", "cardio", "full_body", ["quads", "calves"], ["hamstrings", "glutes"], "bodyweight", "cardio", "beginner", "run"],
  ["tempo-run", "Tempo Run (20 min)", "cardio", "full_body", ["quads", "calves", "hamstrings"], ["glutes"], "bodyweight", "cardio", "intermediate", "run"],
  ["hill-sprints", "Hill Sprints", "cardio", "full_body", ["glutes", "quads", "calves"], ["hamstrings"], "bodyweight", "cardio", "advanced", "run"],
  ["zone2-bike", "Zone 2 Stationary Bike", "cardio", "legs", ["quads", "glutes"], ["calves"], "machine", "cardio", "beginner", "bike"],
  ["assault-bike-intervals", "Air Bike Intervals", "cardio", "full_body", ["quads", "front_delts"], ["glutes", "upper_back"], "machine", "cardio", "intermediate", "bike"],
  ["rowing-erg", "Rowing Machine (2km / Intervals)", "cardio", "full_body", ["lats", "quads", "upper_back"], ["hamstrings", "biceps"], "machine", "cardio", "beginner", "row_erg"],
  ["ski-erg", "SkiErg Intervals", "cardio", "full_body", ["lats", "triceps", "abs"], ["glutes"], "machine", "cardio", "intermediate", "row_erg"],
  ["skipping-rope", "Skipping Rope", "cardio", "full_body", ["calves", "quads"], ["forearms"], "bodyweight", "cardio", "beginner", "jump"],
  ["box-jump", "Box Jump", "squat", "full_body", ["quads", "glutes", "calves"], ["hamstrings"], "bodyweight", "cardio", "intermediate", "jump"],
  ["burpee", "Burpee", "cardio", "full_body", ["chest", "quads", "abs"], ["front_delts", "triceps"], "bodyweight", "cardio", "intermediate", "jump"],
  ["sled-push", "Sled Push", "carry", "full_body", ["quads", "glutes", "calves"], ["abs"], "machine", "cardio", "intermediate", "carry"],
  ["outdoor-run", "Outdoor Run", "cardio", "full_body", ["quads", "calves", "hamstrings"], ["glutes"], "bodyweight", "cardio", "beginner", "run"],
  ["outdoor-walk", "Walk", "cardio", "legs", ["calves", "quads"], ["glutes"], "bodyweight", "cardio", "beginner", "run"],
  ["outdoor-cycle", "Outdoor Cycle", "cardio", "legs", ["quads", "glutes"], ["calves", "hamstrings"], "machine", "cardio", "beginner", "bike"],
  ["swim", "Swim", "cardio", "full_body", ["lats", "front_delts", "upper_back"], ["abs", "triceps"], "bodyweight", "cardio", "beginner", "row_erg"],
  ["hiit-circuit", "HIIT Circuit", "cardio", "full_body", ["quads", "glutes", "abs"], ["chest", "calves"], "bodyweight", "cardio", "intermediate", "jump"],
  ["sports-session", "Sports Session", "cardio", "full_body", ["quads", "calves", "glutes"], ["abs", "hamstrings"], "bodyweight", "cardio", "beginner", "run"],
  ["kb-clean-press", "Kettlebell Clean & Press", "push", "full_body", ["front_delts", "glutes"], ["hamstrings", "triceps", "abs"], "kettlebell", "strength", "advanced", "press"],
  ["thruster-db", "Dumbbell Thruster", "squat", "full_body", ["quads", "front_delts", "glutes"], ["triceps", "abs"], "dumbbell", "strength", "intermediate", "squat"],

  // MOBILITY (10)
  ["worlds-greatest-stretch", "World's Greatest Stretch", "mobility", "full_body", ["glutes", "hamstrings", "upper_back"], ["abs"], "bodyweight", "mobility", "beginner", "stretch"],
  ["cat-cow", "Cat-Cow Thoracic Flow", "mobility", "back", ["upper_back", "lower_back"], ["abs"], "bodyweight", "mobility", "beginner", "stretch"],
  ["90-90-hip-switch", "90/90 Hip Switches", "mobility", "glutes", ["glutes"], ["hamstrings"], "bodyweight", "mobility", "beginner", "stretch"],
  ["couch-stretch", "Kneeling Couch Stretch", "mobility", "legs", ["quads"], ["glutes"], "bodyweight", "mobility", "beginner", "stretch"],
  ["thoracic-open-book", "Side-Lying Thoracic Open Book", "mobility", "back", ["upper_back", "chest"], ["rear_delts"], "bodyweight", "mobility", "beginner", "stretch"],
  ["band-shoulder-dislocate", "Band Shoulder Pass-Through", "mobility", "shoulders", ["front_delts", "chest"], ["upper_back"], "band", "mobility", "beginner", "stretch"],
  ["ankle-knee-to-wall", "Knee-to-Wall Ankle Mobilisation", "mobility", "legs", ["calves"], [], "bodyweight", "mobility", "beginner", "stretch"],
  ["pigeon-stretch", "Glute Pigeon Stretch", "mobility", "glutes", ["glutes"], ["lower_back"], "bodyweight", "mobility", "beginner", "stretch"],
  ["downward-dog", "Downward Dog Calf & Hamstring Stretch", "mobility", "full_body", ["hamstrings", "calves"], ["lats"], "bodyweight", "mobility", "beginner", "stretch"],
  ["childs-pose-lat", "Child's Pose Lat Stretch", "mobility", "back", ["lats", "upper_back"], ["lower_back"], "bodyweight", "mobility", "beginner", "stretch"],
];

const INTERVAL_IDS = new Set(["run-thresh", "hill-sprints", "assault-bike-intervals", "ski-erg", "hiit-circuit"]);
const TIME_IDS = new Set(["skipping-rope", "sled-push", "sports-session", "front-plank", "side-plank", "hollow-body-hold", "farmers-carry", "suitcase-carry", "overhead-carry"]);
const REP_CARDIO_IDS = new Set(["box-jump", "burpee"]);

/** How a set is logged: reps x kg, reps only, a timed hold, time + distance, or work/rest intervals. */
export function trackingTypeFor(id: string, type: ExerciseType, equipment: EquipmentType): TrackingType {
  if (INTERVAL_IDS.has(id)) return "intervals";
  if (REP_CARDIO_IDS.has(id)) return "intervals";
  if (type === "cardio") return "cardio";
  if (TIME_IDS.has(id) || type === "mobility") return "time";
  if (id.startsWith("weighted-") || id === "lat-pulldown") return "strength";
  if (equipment === "bodyweight") return "bodyweight";
  return "strength";
}

export type CardioKind = "run" | "walk" | "cycle" | "row" | "swim" | "intervals" | "hiit" | "skipping" | "sports" | "other";

/** The cardio tracker activity an exercise opens in, or null for gym work. */
export function cardioKindFor(ex: Pick<Exercise, "id" | "pose" | "trackingType">): CardioKind | null {
  if (ex.trackingType !== "cardio" && ex.trackingType !== "intervals" && ex.id !== "skipping-rope" && ex.id !== "sports-session") return null;
  if (ex.id === "outdoor-walk") return "walk";
  if (ex.id === "swim") return "swim";
  if (ex.id === "skipping-rope") return "skipping";
  if (ex.id === "sports-session") return "sports";
  if (ex.id === "hiit-circuit") return "hiit";
  if (ex.trackingType === "intervals") return "intervals";
  if (ex.pose === "bike") return "cycle";
  if (ex.pose === "row_erg") return "row";
  return "run";
}

export const EXERCISES: Exercise[] = ROWS.map(
  ([id, name, movementPattern, muscleGroup, primaryMuscles, secondaryMuscles, equipment, type, difficulty, pose, cues, mistakes]) => ({
    id,
    name,
    movementPattern,
    muscleGroup,
    primaryMuscles,
    secondaryMuscles,
    equipment,
    type,
    difficulty,
    isLower: muscleGroup === "legs" || muscleGroup === "glutes" || movementPattern === "squat" || movementPattern === "hinge" || movementPattern === "lunge",
    pose,
    trackingType: trackingTypeFor(id, type, equipment),
    cues: cues ?? DEFAULT_CUES[movementPattern],
    mistakes: mistakes ?? DEFAULT_MISTAKES[movementPattern],
  }),
);

const BY_ID = new Map(EXERCISES.map((ex) => [ex.id, ex]));

export function exerciseById(id: string): Exercise | undefined {
  return BY_ID.get(id);
}

export function findExerciseByName(name: string): Exercise | undefined {
  const needle = name.trim().toLowerCase();
  return EXERCISES.find((ex) => ex.name.toLowerCase() === needle) ?? EXERCISES.find((ex) => ex.name.toLowerCase().includes(needle));
}

export function smartSwapAlternatives(
  exerciseId: string,
  ownedEquipment?: EquipmentType[],
  limit = 6,
): Exercise[] {
  const current = exerciseById(exerciseId);
  if (!current) return EXERCISES.slice(0, limit);
  const ownedSet = ownedEquipment && ownedEquipment.length > 0 ? new Set(ownedEquipment) : null;

  const scored = EXERCISES.filter((ex) => ex.id !== current.id)
    .map((ex) => {
      const samePattern = ex.movementPattern === current.movementPattern;
      const sharedPrimary = ex.primaryMuscles.filter((m) => current.primaryMuscles.includes(m)).length;
      const sameGroup = ex.muscleGroup === current.muscleGroup;
      const hasEquip = !ownedSet || ownedSet.has(ex.equipment);
      const score =
        (samePattern ? 40 : 0) +
        sharedPrimary * 25 +
        (sameGroup ? 10 : 0) +
        (hasEquip ? 30 : 0) +
        (ex.type === current.type ? 10 : 0);
      return { ex, score, samePattern, sharedPrimary, hasEquip };
    })
    .filter((item) => item.samePattern || item.sharedPrimary > 0)
    .sort((a, b) => b.score - a.score);

  if (ownedSet) {
    const ownedMatches = scored.filter((item) => item.hasEquip);
    if (ownedMatches.length >= 3) return ownedMatches.slice(0, limit).map((item) => item.ex);
  }
  return scored.slice(0, limit).map((item) => item.ex);
}

export function filterExercises(opts: {
  query?: string | undefined;
  muscleGroup?: MuscleGroup | "all" | undefined;
  equipment?: EquipmentType | "all" | undefined;
  movementPattern?: MovementPattern | "all" | undefined;
  difficulty?: Difficulty | "all" | undefined;
  type?: ExerciseType | "all" | undefined;
  ownedOnly?: boolean | undefined;
  ownedEquipment?: EquipmentType[] | undefined;
}): Exercise[] {
  const q = (opts.query ?? "").trim().toLowerCase();
  const ownedSet = opts.ownedOnly && opts.ownedEquipment && opts.ownedEquipment.length > 0 ? new Set(opts.ownedEquipment) : null;
  return EXERCISES.filter((ex) => {
    if (opts.muscleGroup && opts.muscleGroup !== "all" && ex.muscleGroup !== opts.muscleGroup) return false;
    if (opts.equipment && opts.equipment !== "all" && ex.equipment !== opts.equipment) return false;
    if (opts.movementPattern && opts.movementPattern !== "all" && ex.movementPattern !== opts.movementPattern) return false;
    if (opts.difficulty && opts.difficulty !== "all" && ex.difficulty !== opts.difficulty) return false;
    if (opts.type && opts.type !== "all" && ex.type !== opts.type) return false;
    if (ownedSet && !ownedSet.has(ex.equipment)) return false;
    if (!q) return true;
    return (
      ex.name.toLowerCase().includes(q) ||
      ex.equipment.toLowerCase().includes(q) ||
      ex.movementPattern.toLowerCase().includes(q) ||
      ex.primaryMuscles.some((m) => MUSCLE_LABELS[m].toLowerCase().includes(q))
    );
  });
}

export function countActiveSheetFilters(opts: {
  equipment?: EquipmentType | "all" | undefined;
  movementPattern?: MovementPattern | "all" | undefined;
  difficulty?: Difficulty | "all" | undefined;
  ownedOnly?: boolean | undefined;
}): number {
  let count = 0;
  if (opts.equipment && opts.equipment !== "all") count += 1;
  if (opts.movementPattern && opts.movementPattern !== "all") count += 1;
  if (opts.difficulty && opts.difficulty !== "all") count += 1;
  if (opts.ownedOnly) count += 1;
  return count;
}