<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep 4 Cores calculations in `src/lib/fc/cores.ts` and their SVG rendering in `src/components/fc/HexCores.tsx`; this keeps nutrition, training, hydration and recovery rules testable independently of the Today layout.
- Use the shared 600px, 840px and 1200px layout breakpoints in `src/designs/4core-styles.css`; they define phone tabs, side rail, dashboard grids and the full sidebar consistently across screens.
- Keep all XP, level, streak, quest, badge and league rules pure and event-driven in `src/lib/fc/game.ts`; store actions dispatch events into it so game rules can move server-side without changing UI components.
- Keep all social rules (privacy/block feed filtering, 16+ age gate, challenges, crew streak half-threshold, 1/day game-social push cap and hourly reaction batching) pure in `src/lib/fc/social.ts` alongside `game.ts`.
- Treat the Zustand store as a client cache for Lovable Cloud data; authenticated server functions own private reads, writes and privileged actions so every device sees the same rows and RLS remains the security boundary.
- Keep cardio timing, pace, GPS and interval rules pure in `src/lib/fc/cardio.ts`, share-card rules in `src/lib/fc/share.ts` and message safety rules in `src/lib/fc/moderation.ts`; they are tested without the UI.
- Chat messages are inserted only by the `sendChatMessage` server function after moderation; clients have no insert grant on messages.
- Keep issue validation and row mapping in a pure module; screenshot capture hides private text before rasterisation and uploads to owner-scoped private storage.
- Admin moderation context reads through the caller's policies so unreported private messages are never exposed to admins.
- Vitest runs both current tests and legacy Bun-style tests through a test-only alias, without importing application build plugins.
- Moderated delivery rechecks membership and enforces message limits atomically in a service-only database function; AI failures never deliver messages.
- Preserve legacy squad tables while exposing Groups through authenticated group functions and atomic database membership commands; this avoids risky table renames and enforces capacity and owner transfer.
- Group leader windows and awards are transactional database records with a unique group/window key, SQL scheduling and lazy recovery; pure mirrors in game.ts test UK-time ranking rules independently.
- Repeatable badges use award_count and immutable award history; public badge shares project only permitted first-name and award fields.
