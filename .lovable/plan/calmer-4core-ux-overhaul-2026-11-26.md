# Calmer 4Core UX overhaul

## Shared experience
- Create a compact shared header with screen title, points badge, notification bell and profile avatar.
- Replace the mobile Scan tab with a central + button and quick-action sheet for all six requested actions. Keep the existing scan routes and desktop navigation intact.
- Add shared segmented controls, secondary buttons, empty states and Sonner confirmations. Update shared typography, chips, tags, spacing and tap targets.

## Main screens
- Rebuild Today as Your Day: one prioritised Next up card, three linked progress rings, a two-line coach briefing and one compact offer.
- Split Fuel into Today, Meals, Nutrients and Trends, retaining all logging, charts and caffeine guidance with a sticky Log food action.
- Split Training into Plan, History and Progress. Move readiness and fuelling detail into workout, and connected apps into Profile.
- Add Points, Offers and Foundation segments to Rewards while keeping the standalone Offers route working.
- Make Coach chat-first with a collapsible briefing and horizontal prompt chips.
- Turn Profile into grouped rows opening dedicated in-screen subviews for account, targets, apps, notifications, data and demo controls.

## Onboarding and polish
- Reduce onboarding to sign in, goal plus date of birth, consent and completion. Keep sensible defaults, full Jake demo seeding and age gates. Surface target personalisation on Today and in Profile until saved.
- Apply readable Inter body copy, restrained OCR-A usage, one display hero per screen, accessible contrast and responsive spacing throughout related sheets and workout flows.

## Verification
- Exercise onboarding and demo entry, every + action, all segments, workout start/finish, coach chat, reward claim and offers, profile subviews, notifications and demo controls at 390x844 and 1280x900.
- Check overflow, console errors and build output. Audit remaining text below 13px and report any unavoidable exceptions.

Assumption: Profile subviews will be lightweight in-screen views rather than new public URLs; the existing standalone Offers page remains available for deep links.
