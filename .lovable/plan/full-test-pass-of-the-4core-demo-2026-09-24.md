# Full test pass of the 4Core demo

Goal: check every page and flow in a real browser at phone, tablet and desktop sizes, find anything broken, missing or badly laid out, and fix it in the same pass.

## What gets tested

**Pages** (each at 320, 375, 768, 1024 and 1440px wide)

- Onboarding (every step, including "Skip to demo")
- Today, Intake, Scan, Train, Rewards, Profile
- Claim screen (full-screen, no tab bar/sidebar)
- Unknown address (should show a proper "not found" page)

**Checks on each page**

- Nothing spills off the side of the screen, no overlapping or cut-off text
- Bottom tab bar under 900px (Scan raised purple square), black sidebar at 900px+
- The current tab is highlighted, every nav link goes where it should
- No errors in the browser console, no broken images
- Text is spaced correctly

**Flows**

- Finish onboarding, then reload: the demo remembers you
- Log a can on Intake: Today and caffeine totals update
- Scan a can: points go up, lead to claim screen, claim works, and Rewards updates
- Rewards ladder: locked/unlocked states match the points total
- Train: toggles and sessions save, and stay saved after reload
- Profile: Foundation total follows the can count, settings toggles persist, and reset/sign-out (if present) clears the demo
- Every sheet or pop-up opens, closes (button, background tap, Escape) and doesn't scroll the page behind it
- Buttons that do nothing yet: listed and either wired up or flagged

**Against the spec**

- Re-read the uploaded spec and tick off each requirement; anything missing gets built or listed

## Output

- Fix every bug found (layout, logic, missing states)
- Short report: what was fixed, and anything still open that needs your input (e.g. missing copy)

## Technical details

- Playwright script under /tmp/browser/qa with seeded and fresh localStorage, screenshots per page and width, and `scrollWidth > clientWidth` overflow checks and console/pageerror capture
- Check build-errors.log after fixes and re-run the script to confirm