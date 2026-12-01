# 4Core Fuel Companion: working demo app

Turn the 15 stacked static screens into a real, clickable, responsive demo that follows the brief. The look stays exactly the same: fonts, colours, spacing, copy and artwork. The grey "screen · …" labels and purple dividers go.

## What you'll get
- One page per screen: /onboarding, /today, /intake, /scan, /train, /rewards, /profile. Claims open full-screen at /claim/:points and Close takes you back.
- New visitors start at onboarding. Once it's done, the app opens on Today.
- Under 900px: a bottom tab bar pinned to the bottom, with Scan raised as the purple square. It respects the iPhone safe areas.
- 900px and up: a 232px black left sidebar with the logo, the tabs, Profile and the lifetime points total. Content is centred with a max width of 1120px.
- Nothing scrolls sideways at 320px wide. Card grids reflow on their own.
- All demo data is saved in the browser, so a refresh keeps it. "Reset demo" in Profile starts it again.

## Behaviour (as in the brief)
- **Demo data:** Jake Morgan, 260 points, founders slots 212/300, Apple Health connected, one scan logged today at 07:10.
- **Products:** 9 cans (3 flavours × 3 stim levels). Only the high-stim cans can be picked. The other 6 show "coming soon" at 40% opacity.
- **Reward ladder:** 50, 300 (Founders Package, or "6-pack, your mix" once founders slots run out), 500, 700, 900 and every 200 after that. 1000 is the raffle entry. Also covers next-reward progress, "N scans to…", Claim buttons and the "Reward ready" banner. Claiming never takes points away.
- **Scan:** a 1.1s hexagon "checking code" animation, then the four rules in order: already redeemed, 16+ only, daily limit, +10. Also covers the log entry, today's caffeine, the Unlocked card, Scan another / Done, and offline mode showing "queued · checks when online".
- **Caffeine:** a purple, orange or pink bar at under 300, 300–399 and 400 and over, with a chip, a message and a marker at 300mg. It's the same on Today, Intake and the scan result.
- **Intake:** the 7-day chart (six fixed days plus today's live total) with the average. The protein, creatine and nitrosigine tiles come from the cans logged. "+ Log a can" opens a sheet: pick a can, choose full or half, add to today.
- **Claim flows:** a single can, the Founders Package (adds a founders slot and shows "slot N of 300") and the 6-pack stepper (Continue only works at exactly 6). Each ends on a "Claimed." screen with a reference number, and the reward then shows a green "claimed" chip.
- **Onboarding:** 4 steps with a progress bar. Covers the date-of-birth check (under 13 is blocked, 13–15 is under-16 mode), the terms gate, Connect showing "connected", and "Skip to demo".
- **Train:** a "No sessions yet" state when Apple Health is off. The second coach card changes with today's caffeine.
- **Profile:** working toggles, a 16+ / under-16 age card, the Foundation amount, and sheets for Download my data and Delete account (Keep it / Delete). Also has Replay onboarding, "Demo: offline" and Reset demo.
- **Motion:** fades and small slides only, lasting 220–360ms, with no bounce or zoom. Primary buttons are #5802AE, #7B2BFF on hover and #3A0177 when pressed. Disabled items are 40% opacity. Every tap target is at least 44px.

## Technical details
- The brief asks for React Router, but this project is built on TanStack Router, so it can't use React Router. Each screen gets its own TanStack route file instead: `onboarding.tsx`, `today.tsx`, `intake.tsx`, `scan.tsx`, `train.tsx`, `rewards.tsx`, `profile.tsx`, `claim.$points.tsx`. `index.tsx` sends you to /onboarding or /today depending on the saved state.
- The shared shell (tab bar or sidebar) goes in a layout component wrapped around `<Outlet />`. The claim route is left out of it so it shows full-screen.
- State lives in a Zustand store with the `persist` middleware (saved in localStorage), read only after the page loads to avoid a flash of wrong content. Derived logic goes in pure helpers: `caffeine`, `nextReward`, `claimable`, `scanRules`, `nutrients`.
- Each section of `4core-body.html` is ported by hand to JSX. The existing inline styles are copied exactly and the static values are swapped for state. The screen labels and dividers are dropped. The scoped `4core-styles.css` and the `/public/4core` artwork are reused. Responsive rules (auto-fit grids, the 900px breakpoint, safe-area padding, min widths) are added as scoped CSS.
- The old `dangerouslySetInnerHTML` page and its click handler are removed once the screens are ported.
- Every route gets its own head() title and description.
- Check at the end: click through every flow at 320, 390 and 1280px wide, looking for sideways scrolling and console errors.
