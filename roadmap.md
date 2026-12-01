# Usability and clarity pass roadmap

- [x] A. Restrict 4 mark to allowed spots only; plain Saira header title, custom streak & points icons, plain "+" Log button, "X/4" inside 4 Cores.
- [x] B1-B7. Root-cause and fix all 7 Today data/visual bugs (date-fresh seeded demo & shared targets, Performance vs Next up sync, Recovery closed vs visual fill, hex track seam, litre formatting, tabbar bottom clearance, bell dot & notification dedup) + add unit tests.
- [x] C. Create custom 24px outline icon set (`src/components/fc/icons.tsx`) and apply across 4 Cores legend, QuickActionSheet, Fuel, Train, Workout logger, Recovery, Squad, Rewards, notifications and toasts.
- [x] D. Add jargon glossary (`src/lib/fc/glossary.ts`), InfoButton/InfoSheet (`src/components/fc/Help.tsx`), Profile > Help searchable glossary + "How 4Core works" guide, and dismissible first-run tips on Today, Fuel, Train and Squad.
- [x] E. Navigation and ease of use: back buttons & titles on sub-screens, swipe-down & close button on sheets, plain labels, per-tab scroll & sub-screen persistence, 375px header fit.
- [x] Verify: run unit tests (`tests/*.test.mjs`), check build-errors.log, and run Playwright audit at 375x667, 390x844, 673x841 and 1180x820 in light and dark.
- [x] A-update: Restore single 22px white 4 mark before header title; keep all other A rules intact.
- [x] F1. Build reusable data-driven `ExerciseFigure` (looping start/end SVG poses, reduced-motion static, purple muscles) + front/back muscle map `ExerciseHowToSheet`.
- [x] F2. Build 150-exercise library (`src/lib/fc/exercises.ts`) + `ExerciseLibrarySheet` & `/library` route reachable from Train and workout logger + "Equipment I have" saved in Profile.
- [x] F3-F6. Upgrade `workout.$dayId.tsx`: How-to graphics on preview & active cards, overflow menu (Swap with smart alternatives & Just today / Swap in my plan, Add set, Reorder up/down + drag, Add note, Delete with 5s Undo toast), swipe-left delete on sets with 5s Undo toast, Add exercise, jargon InfoButtons (RPE, 1RM, supersets, tempo, volume, deload), single column max 560px + side panels at 600px+.
- [x] F-verify: Add unit tests for exercise library, smart swap & plan swap, run all tests, check build, and run Playwright audit at 375x667, 390x844, 673x841 and 1180x820 in light & dark.