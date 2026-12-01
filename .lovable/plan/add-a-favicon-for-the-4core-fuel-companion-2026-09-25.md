# Add a favicon for the 4Core Fuel Companion

## Current state
- `src/routes/__root.tsx` links the default Lovable `public/favicon.ico`; the app shows the generic icon in browser tabs.
- Brand assets live in `public/4core/`. The wordmark (`a88af4cc-…png`) is white on transparent, ~4:1 wide — too wide to read at tab size. The distinctive symbol is the "4" arrow mark at its left end.
- The app's accent colour is brand purple `#5802ae` (buttons, highlights, Foundation card).

## Plan

1. **Build the favicon image**
   - Crop the white "4" arrow mark from the existing wordmark PNG (ImageMagick: trim/crop the left section, keep white-on-transparent).
   - Compose a 64×64 square `public/favicon.png`: brand purple `#5802ae` background, white "4" mark centered with padding (no stretching, proportions preserved).
2. **Point the app at it**
   - In `src/routes/__root.tsx` head links, replace `{ rel: "icon", href: "/favicon.ico" }` with `{ rel: "icon", type: "image/png", href: "/favicon.png" }`.
3. **Remove the stale default**
   - Delete `public/favicon.ico` once the new link is in place.

## Verification
- View `public/favicon.png` to confirm the mark is legible and centered.
- Confirm the build log is clean and the favicon resolves at `/favicon.png`.

Nothing else changes — no routes, copy, or styling.
