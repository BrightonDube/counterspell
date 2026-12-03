# Brief: spec `chess-bot-v3` (Skull Sentinel plays with its hands)

Owner: Brighton Dube. Written 2 Dec 2026. Brighton accepts that this spec may finish **after** 5 Dec 2026 00:00 SAST;
it must not take effort from specs 1 and 2 before then. Kiro writes `requirements.md`, `design.md` and `tasks.md`
in `.kiro/specs/chess-bot-v3/`. Where this brief conflicts with a reference, **this brief wins**.

## Goal
In the break-room chess (`/break/bot`, idle on `/break/puzzle`), the Skull Sentinel feels like it is playing:
idle is the approved look (skull peering over the board's top rail, pupils looking down, two skeletal hands
gripping the rail), and **the skull's hand physically moves the bot's pieces**: reach, pick up, carry in an arc,
place (removing captured pieces), return to the grip; the eyes track the piece. User moves: hands stay on the rail,
eyes track the destination. Keep the approved chess look (existing board, pieces and palette).

## References (this folder)
- `refs/storyboard.png`, `refs/idle-hero.png`, `refs/frames/story-1..6.png`: the visual contract (approved v2 concept).
- `refs/motion-spec-v2.md`: timings, easing, square-to-pixel mapping (incl. flipped board), captures, en passant,
  castling, promotion, thinking, victory/defeat/draw, mobile sizes.
- `refs/concept-brief-v2.md`: architecture advice (board-level overlay, hide/freeze the moving piece, coordinate
  with the existing `reactToMove` / `showLastMove` / `skullReaction` path) and the test list. Use it.
- `refs/concept-assets/hand-*.png`, `pawn-alpha.png`: concept sprites, **not** production assets.
- History only, do not edit: `.kiro/specs/chess-bot-experience/`, `.kiro/specs/themed-chess-experience/`,
  `.kiro/specs/chess-profile-polish/`.

## Fixed decisions
1. **Bigger hands with a visible bony wrist (Brighton's fix).** The concept hands are too small to read as holding a
   piece. Production hands are about one board square wide at desktop size (fingers can visibly close around a
   piece), with a visible bony wrist (the ends of the forearm bones and carpal knuckles) running into the lime wrist
   smoke, instead of a short stump. Style matches the production skull: weathered ivory bone, fine cracks, a little
   moss, soft lime rim light, `#39ff14` / `#7CFC00` ectoplasm. No full arms.
2. **Production-size assets are needed:** hand poses at least for grip (left/right), open reach, pinch/carry, and
   release, plus any flying-piece sprites the carry needs (or reuse the board's own piece SVGs if that matches the
   approved look). List them as **asset tasks**; where new painted art is required, make it a `HUMAN:` task for
   Brighton with exact sizes, poses, file names, formats (transparent WebP + PNG fallback, 2x for retina) and
   destination folder (`web/static/art/chess/hands/` or similar). Clean geometric shapes (pupils, masks, guides) are
   SVG. Development may use the concept sprites as placeholders behind a flag until the art lands.
3. The production skull rasters in `web/static/art/creatures/` are not changed. No new palette colours, no display
   fonts on the mascot (Creepster stays on the logo only).
4. **No video files.** CSS/SVG/WAAPI motion; only a lightweight Svelte-friendly animation helper if really needed
   (prefer Svelte's built-in `svelte/motion` / `svelte/animate` or WAAPI; GSAP stays limited to landing and Familiar).
5. The overlay is decorative: `aria-hidden`, `pointer-events: none`, never steals board input; user drags are
   unchanged; `cm-chessboard` and the engine/rules code are not replaced.
6. `prefers-reduced-motion`: no hand travel, the piece snaps, still downward-looking grip. Reuse the spec-1 motion
   module (reduced motion, tab hidden, off-screen gating) rather than a new one; read spec 1 (read-only) at
   `/mnt/c/Users/Brighton/Downloads/Personal Projects/Counterspell/.kiro/specs/dashboard-grimoire-v3/`.
   If chess must ship before spec 1's motion module lands, say how (small local adapter with the same API, replaced later).
7. Mobile: smaller hand and shallower lift when squares are under about 40 px; castling sequential; never two pieces
   in the air on mobile. Flipped board (user plays Black) uses the spec's mapping.
8. Real game state only: the hand animates the move the engine actually made; the official board position is
   revealed as the piece is placed.

## Engineering and process
- Strict TDD with pure functions (square-to-point, phase-at-time, reduced-motion resolver, capture/castling/
  promotion sequencing) plus thin component tests; existing skull states (victorious swap, defeated/draw, check
  startle) keep working. Tasks sized for **claude-haiku-5.5**, exact files and check commands per task; final Opus
  visual check (idle grip, one quiet bot move, one capture, castling, promotion, flipped board, mobile, reduced
  motion) written to `.kiro/specs/chess-bot-v3/final-evidence.md`.
- Branch `chess-bot-v3` (worktree). **Commit, push, merge and deploy happen only after Brighton says yes**; this
  overrides the end-of-spec steps in `.kiro/steering/spec-lifecycle.md` until he approves. Never `git add -A`.
  Never read `~/.config/counterspell/vault-pass`.
