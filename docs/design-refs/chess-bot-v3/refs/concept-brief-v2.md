# Concept brief — Skull Sentinel v2

Concept-stage brief (1 Dec 2026). The spec brief in ../BRIEF.md wins where they differ.

This is break-room animation only. No credit-card, no theme drift, no Submit on any other surface, no production deploy unless Brighton explicitly asks.

## Goal

Implement the v2 motion concept in the Counterspell web app so the Skull Sentinel feels like it is **playing**.

1. Keep the **production skull raster** (green-eyes / blood-eyes). Do not redraw the head.
2. Idle is the approved look: the skull **peers over the top edge of the board**, pupils looking down, two short skeletal hands **gripping the rail**.
3. When the **bot** moves, one hand reaches out, picks up the bot's piece, carries it, places it on the target (and takes captured pieces off), then returns to the grip. Eyes track the piece.
4. When the **user** moves, hands stay on the rail and the eyes track the destination.
5. Honour `prefers-reduced-motion`: no travel. The piece snaps; the hand may appear static at the square for one beat, then appear back on the rail.

Read `motion-spec-v2.md` in this folder for timings, easing, square-coordinate mapping, captures, castling, promotion, flipped boards, and mobile sizes. The storyboard, `idle-hero.png` and `frames/` are the visual contract.

## Repo and files

Repo root: the Counterspell tree. Likely touch:

- `web/src/lib/break/chess/SkullSentinel.svelte` — head, pupils, idle pose; drop the 12 s `±10%` patrol as the primary loop.
- `web/src/lib/break/chess/SkullSentinel.test.js` — extend.
- New: a board-overlay module, e.g. `web/src/lib/break/chess/SentinelHands.svelte` (name as you like), plus tests.
- `web/src/routes/break/bot/+page.svelte` — mount the overlay on the board, drive it from bot moves, suppress or delay `cm-chessboard`'s own piece snap for bot moves so the carry is the visible motion.
- `web/src/routes/break/puzzle/+page.svelte` — use the v2 idle (grip + look-down). Carry animation is not required on the puzzle page for the first pass.
- New hand art under `web/static/art/…` if you promote the concept hands to production assets. Style must match the skull (bone, moss, lime wrist smoke). The PNGs under `concept-assets/hand-*.png` are a starting point, not final sprites.
- Do **not** change the skull rasters in `web/static/art/creatures/`.

## Architecture (recommended)

The current sentinel is a `9rem` (`13rem` large) box above the board. A hand that must reach e5 cannot live only inside `.skull-track`.

- Keep `SkullSentinel` responsible for the head, pupils, and `--gaze`.
- Add a **board-level overlay**, sized to the playable 8×8 plus the top frame, `pointer-events: none`, `aria-hidden="true"`.
- Map algebraic squares to overlay pixels with the function in the motion spec (handles `flipped` when the user plays Black). Derive the board rect from the mounted `cm-chessboard` element, and recompute on resize / orientation change / colour swap.
- On a bot move `{ from, to, captured, promotion, flags }`:
  1. Hide or freeze the moving piece on the board (and the captured piece, if any) so it does not snap ahead of the hand.
  2. Play the reach → lift → carry → place → return sequence, with a flying sprite during the carry.
  3. Reveal the official board position as the piece is placed.
  4. Then return the hand.
- User-dragged moves keep the existing board input. The overlay must never steal hits.

Coordinate the overlay with the existing `reactToMove` / `showLastMove` / `skullReaction` path rather than inventing a second move pipeline. Existing `state` values can stay; add a short-lived carrying phase if you need one (`move` is the natural hook).

## Motion requirements (acceptance)

- Production skull raster unchanged.
- Pupils are a separate overlay, masked to the sockets, and visibly look **down** at the board in idle. Pupils lead the head by 180–250 ms. During a bot carry, they track the flying piece; after a user move, they track the destination (file + rank, in on-screen orientation).
- Two short skeletal hands, bone + lime-smoke, grip the top rail on both the bot page (in play) and the puzzle page (idle).
- Idle no longer uses the 12 s `±10%` patrol as its primary motion. A tiny weight-shift is allowed.
- A bot move is performed by a hand: pick up, arc, place, return, with the timings in the spec (±20% is fine). The other hand stays on the rail unless it is taking a captured piece.
- Captures: the captured piece is removed before the capturer lands (off-hand pluck preferred; one-handed flick is acceptable for a first pass). En passant takes the pawn beside the landing square.
- Castling: sequential, king first, then rook. Never both pieces in the air on mobile.
- Promotion: the hand places the chosen piece, not a pawn that later mutates under a closed fist. Bot auto-queen may swap as the piece is set down.
- Flipped board (user Black) uses the mapping in the spec. The mascot stays visually above the board. Grip points do not swap sides of the screen; square coordinates do.
- Decorative only: `aria-hidden`, `pointer-events: none`, no impact on piece hit-targets.
- `prefers-reduced-motion` yields a still downward-looking grip, a snapping piece, and no hand travel.
- Mobile: shallower lift and a slightly smaller hand when squares are under ~40 px. Resting fingertips stay on the frame.
- No theme drift, no new palette colours, no change to any surface outside the break-room chess / puzzle mascot.

## Tests (TDD)

Write tests first, then the implementation. Follow the repo's existing commit style (`<spec> T<nn>:`) if you are committing; do not commit or open a PR unless the run's instructions say so.

Cover at least:

- Square mapping for both orientations (a1, e7, h8, and a flipped e2).
- Bot move: origin is cleared and the destination is shown only after the place beat (or the public equivalent if you abstract time).
- Capture and en passant remove the correct piece.
- Castling updates king then rook in order.
- Promotion reveals the chosen piece, not a lingering pawn.
- `prefers-reduced-motion`: no travel class / no interpolated position; piece is on the target; hands are in the grip pose (or the static-at-square fallback, if that is the chosen reduced-motion behaviour).
- Overlay is `aria-hidden` and `pointer-events: none`.
- Existing skull states (`victorious` raster swap, defeated / draw static poses, check startle) still work.

If a motion-timeline is awkward in unit tests, extract a pure function (phase-at-time, square-to-point, reduced-motion resolver) and test that; keep a thin component test for wiring.

## Out of scope

- Do not run deploys, do not merge, do not touch backups or the dashboard redesign.
- Do not introduce Creepster or any other display font on this mascot.
- Do not replace `cm-chessboard` or change engine / rules code except to hook the animation.
- Do not animate the user's dragged pieces with the skull's hand.

## Review

Stop after a local, test-backed implementation and screenshots / a short screen recording of: idle grip, one quiet bot move, one capture, and the reduced-motion fallback. Brighton reviews before anything is published.
