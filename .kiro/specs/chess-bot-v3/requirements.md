# Requirements Document

Spec: `chess-bot-v3` (Skull Sentinel plays with its hands).

## Introduction

In the break-room chess game (`/break/bot`), the Skull Sentinel should look like it is playing. At rest, the skull peers over the board's top rail with its pupils looking down and two skeletal hands gripping the rail. When the bot moves, one hand reaches out, picks up the bot's piece, carries it in a short arc, places it (taking off any captured piece first) and returns to the grip, while the eyes follow the piece. When the user moves, the hands stay on the rail and the eyes follow the destination. The daily puzzle (`/break/puzzle`) shows the same idle grip.

The existing board, piece sprite, palette, rules and engine stay as they are. The overlay is decorative and never takes board input.

**Authoritative inputs, in priority order:**
1. `docs/design-refs/chess-bot-v3/BRIEF.md` (wins on any conflict).
2. This document.
3. `docs/design-refs/chess-bot-v3/refs/motion-spec-v2.md` (timings, easing, square mapping, captures, castling, promotion, mobile sizes).
4. `docs/design-refs/chess-bot-v3/refs/concept-brief-v2.md` (architecture advice and test list).
5. The visual contract: `refs/storyboard.png`, `refs/idle-hero.png` and `refs/frames/story-1.png` to `story-6.png`.

`refs/concept-assets/hand-*.png` and `pawn-alpha.png` are concept sprites, not production assets. The specs `chess-bot-experience`, `themed-chess-experience` and `chess-profile-polish` are history only and are not edited.

**Schedule and process.** This spec may finish after 5 Dec 2026 and must not take effort from specs 1 (`dashboard-grimoire-v3`) and 2 before then. Work happens on branch `chess-bot-v3` in this worktree. Commit, push, merge and deploy happen only after Brighton says yes; this overrides the end-of-spec steps in `.kiro/steering/spec-lifecycle.md` for this spec. Never use `git add -A`.

### Current code (read on 2 Dec 2026; the design must start from this)

| Item | Where | What it does today |
|---|---|---|
| `SkullSentinel.svelte` | `web/src/lib/break/chess/` | Props `state` (`idle`, `watching`, `thinking`, `move`, `capture`, `check`, `victorious`, `defeated`, `draw`), `gaze` (number, clamped to [-1, 1]) and `large`. Renders one `<img>` raster (`skull-green-eyes.webp`, or `skull-blood-eyes.webp` when `victorious`) inside `.skull-track`, which applies `translateX(calc(var(--gaze) * 1.9rem))`. Idle and watching run the 12 s `skull-patrol` (±10 %). `aria-hidden="true"`, `pointer-events: none`. A `prefers-reduced-motion` block removes every animation and transition. No pupils, no hands. |
| `SkullSentinel.test.js` | same folder | Asserts the raster `src`, the victory swap, state classes, the clamped `--gaze`, the `large` class, `aria-hidden` and `alt=""`. It also asserts `container.querySelector('svg')` is `null`, which conflicts with SVG pupils (see Requirement 3.6). |
| Bot route | `web/src/routes/break/bot/+page.svelte` | `chess.js` 1.4.0 game plus `cm-chessboard` 8.15.8 via `mountThemedBoard`. The skull renders in `.skull-wrap` (9 rem, 7 rem under 420 px) above `.board-shell` only while `playing \|\| outcome`. A bot move runs `applyUci` → `reactToMove(move)` → `showLastMove(board, from, to)` → `board.setPosition(game.fen(), true)` (cm-chessboard's own 300 ms slide) → `refreshStatus()` → status "Your move.". `skullReaction` (`move` / `capture` / `check`) clears after 900 ms. `skullGaze` is derived from the displayed move's destination file in on-screen orientation. The result dialog renders a second, `large` sentinel with no board. |
| Bot fallback path | same file, `playRandomFallback()` | If the engine throws, a random legal move is played with `setPosition(fen, true)` and no `reactToMove` call. |
| User move path | same file, `enableMoveInput` callback | Validates through `chess.js` with `promotion: 'q'` always (there is no promotion picker), then `showLastMove`, `reactToMove`, `setPosition(fen, true)`, and `scheduleBotMove()` (50 ms timer). |
| History review | same file, `reviewMove()` / `returnToLive()` | Sets the board to a past position with `setPosition` and pauses input. `gameGeneration` is bumped on restart and unmount so stale engine replies are ignored. |
| Puzzle route | `web/src/routes/break/puzzle/+page.svelte` | Renders `<SkullSentinel />` with idle defaults only while `puzzleState.status === 'playing'`. Orientation is the solver's side. The opponent's replies come from `tryMove` in `web/src/lib/break/puzzle.js`. |
| Board helpers | `web/src/lib/break/chess/theme.js` | `CHESSBOARD_STYLE` (`borderType: 'frame'`, `showCoordinates: true`, `animationDuration: 300`, piece sprite `/break/pieces-steel-night.svg` with symbols `wp`, `wn`, `wb`, `wr`, `wq`, `wk`, `bp` … `bk`), `showLastMove`, `clearLastMove`, `setBoardOrientation` (serialised turns), `mountThemedBoard`. |
| Skull rasters | `web/static/art/creatures/skull-green-eyes.{webp,png,svg}`, `skull-blood-eyes.{webp,png,svg}` | Read-only for this spec. |
| Hand art | none | `web/static/art/chess/` does not exist. No production hand art exists. |
| Spec-1 motion module | not in this worktree | `web/src/lib/motion/` does not exist here yet. Spec 1 defines it as tasks T15 (`motion-core.ts`: `loopsRunning`, `reactionAllowed`) and T16 (`motion.svelte.ts`: `createMotion(element)` returning `running` and `reducedMotion`). |

### Data and events each UI element reads

| UI element | Reads | Source | Missing? |
|---|---|---|---|
| Skull raster | `state` prop | bot route `skullState` (`$derived`), puzzle route default `idle` | No |
| Pupils (horizontal) | destination file of the displayed move, in on-screen orientation | existing `skullGaze` | No |
| Pupils (vertical) | destination rank of the displayed move, in on-screen orientation | new derived value `gazeY` from the same `timeline.moves` entry | New derived value only; no API |
| Pupils during a bot carry | the carried piece's current point | the overlay's sequence clock | New, client-only |
| Hands at grip | board rect, frame rail, orientation | the mounted `cm-chessboard` element and `userColor` / `selectedColor` | New measurement, no API |
| Moving hand and carried piece | `from`, `to`, `piece`, `color`, `captured`, `promotion`, `flags` of the move `chess.js` returned | `applyUci()` result in `botMove()`; `playRandomFallback()` pick | No |
| Captured-piece pluck | captured piece type and its square (the landing square, or the passed pawn's square for en passant) | the same `chess.js` move (`captured`, flags `c` / `e`) | No |
| Rook in castling | rook from/to squares | derived from flags `k` / `q` and colour | No |
| Carried piece image | piece symbol | `/break/pieces-steel-night.svg` (the board's own sprite) | No (reuse) |
| Production hand poses | static image files | `web/static/art/chess/hands/` | **Missing: painted art (HUMAN task, Requirement 15)** |
| Motion gating | reduced motion, `document.hidden`, on-screen | spec-1 `createMotion` (T15/T16) or a local adapter with the same API | **Missing in this worktree** (Requirement 13) |

No server API, database table or network request is added or changed.

## Glossary

- **Skull_Sentinel**: the existing `SkullSentinel.svelte` component that renders the production skull raster, plus the pupils added by this spec.
- **Sentinel_Hands**: the new board-level overlay component that draws the two skeletal hands and any carried piece.
- **Board_Overlay**: the element that holds Sentinel_Hands. It is positioned over the mounted board, including the top frame rail.
- **Playable_Rect**: the bounding rectangle of the 8×8 squares, inside the frame, excluding the rail and coordinate labels.
- **Square_Size**: `Playable_Rect.width / 8`, in CSS pixels.
- **Top_Rail**: the frame strip directly above the top row of squares, closest to the skull.
- **Grip_Anchor**: one of two fixed points on the Top_Rail (left and right of the skull) where a hand rests.
- **Square_Point**: the CSS pixel centre of a square, computed by the mapping in `motion-spec-v2.md`, which depends on Board_Orientation.
- **Board_Orientation**: `white` when the user plays White (rank 8 at the top) or `black` when the user plays Black (rank 1 at the top).
- **Bot_Move**: a move the bot route applied to the live `chess.js` game for the bot side, from either the engine or the random fallback.
- **User_Move**: a move the user made through board input and `chess.js` accepted.
- **Carry_Sequence**: the timed phases for one Bot_Move: Eyes_Find, Reach, Grasp_Lift, Carry, Place, Return (plus the extra phases for captures and castling).
- **Place_Reveal**: the instant in the Place phase (about 80 % through it) when the official board position is shown and the carried piece is removed.
- **Moving_Hand**: the hand that carries the Bot_Move piece.
- **Off_Hand**: the other hand. It plucks a captured piece and otherwise stays on its Grip_Anchor.
- **Carried_Piece**: the temporary image of the moving piece drawn on the Board_Overlay during a Carry_Sequence.
- **Idle_Grip**: the rest pose: skull lowered over the rail with a downward pitch, pupils in the lower sockets, both hands on their Grip_Anchors.
- **Reduced_Motion**: the user agent reports `prefers-reduced-motion: reduce`.
- **Motion_Gate**: the spec-1 motion controller (`createMotion` from `web/src/lib/motion/motion.svelte.ts`, built on `loopsRunning` and `reactionAllowed` from `motion-core.ts`), or a local adapter with the same API.
- **Small_Board**: a board whose Square_Size is under 40 CSS pixels.
- **Hand_Asset_Set**: the production hand images listed in Requirement 15.
- **Placeholder_Flag**: a build-time or module constant that selects the concept hand sprites while the Hand_Asset_Set is missing.
- **Bot_Route**: `web/src/routes/break/bot/+page.svelte`.
- **Puzzle_Route**: `web/src/routes/break/puzzle/+page.svelte`.

## Requirements

### Requirement 1: Real game state only

**User Story:** As a player, I want the skull's hand to move exactly the piece the bot played, so that the animation never shows a move that did not happen.

#### Acceptance Criteria

1. WHEN the Bot_Route applies a Bot_Move, THE Sentinel_Hands SHALL animate that move using only the `from`, `to`, `piece`, `color`, `captured`, `promotion` and `flags` fields of the move object `chess.js` returned.
2. THE Sentinel_Hands SHALL start a Carry_Sequence only after `chess.js` has accepted the Bot_Move.
3. WHEN the Place_Reveal of a Carry_Sequence is reached, THE Bot_Route SHALL show the official position from `game.fen()` on the board.
4. WHEN the Bot_Route plays a move through `playRandomFallback()`, THE Sentinel_Hands SHALL animate that move with the same Carry_Sequence as an engine move.
5. IF `gameGeneration` changes during a Carry_Sequence (restart or unmount), THEN THE Sentinel_Hands SHALL cancel the sequence, remove the Carried_Piece and return both hands to Idle_Grip without a transition.
6. WHILE the Bot_Route is in history review (`reviewPly` is not null), THE Sentinel_Hands SHALL start no Carry_Sequence and SHALL keep Idle_Grip.
7. IF the user enters history review during a Carry_Sequence, THEN THE Sentinel_Hands SHALL end the sequence at once and the board SHALL show the review position.
8. THE Sentinel_Hands, Skull_Sentinel and Board_Overlay SHALL display no move, piece, score or text that is not derived from the live `chess.js` game or the displayed timeline entry.

### Requirement 2: Idle grip on both chess pages

**User Story:** As a player, I want the skull to peer over the board with its hands on the rail, so that it looks like an opponent waiting at the table.

#### Acceptance Criteria

1. WHILE the Skull_Sentinel is shown on the Bot_Route and no Carry_Sequence runs, THE Sentinel_Hands SHALL show Idle_Grip with both hands on their Grip_Anchors, matching `refs/idle-hero.png` and `refs/frames/story-1.png`.
2. WHILE the Skull_Sentinel is shown on the Puzzle_Route, THE Puzzle_Route SHALL show the same Idle_Grip as the Bot_Route.
3. THE Skull_Sentinel SHALL sit lowered so that the mandible is just above the Top_Rail, with a constant downward pitch of about `rotateX(-16deg)`.
4. THE Skull_Sentinel SHALL replace the 12 s ±10 % `skull-patrol` loop in `idle` and `watching` with a weight shift of at most `translateX(±3%)` and `rotateY(±4deg)` over 8 s to 10 s, ease-in-out.
5. WHILE a hand rests on a Grip_Anchor, THE Sentinel_Hands SHALL keep the fingertips on the Top_Rail, overlapping the top row of squares by at most 4 CSS pixels.
6. WHERE a resting hand twitches, THE Sentinel_Hands SHALL move one finger joint only, at most once every 3 s.
7. THE Grip_Anchors SHALL stay at the same on-screen positions for both Board_Orientations.
8. THE wrist smoke of each hand SHALL be drawn so that it tucks visually under the skull's jaw.

### Requirement 3: Pupils that look and track

**User Story:** As a player, I want the skull's eyes to look down at the board and follow the pieces, so that it feels like it is watching the game.

#### Acceptance Criteria

1. THE Skull_Sentinel SHALL render pupils as an SVG overlay masked to the two eye sockets of the raster, so that the overlay paints no bone pixels.
2. WHILE the Skull_Sentinel is in Idle_Grip, THE Skull_Sentinel SHALL rest the pupils in the lower third of each socket (vertical gaze 0.65 to 0.75 of socket height).
3. WHEN a User_Move is displayed, THE Skull_Sentinel SHALL move the pupils toward the destination file and rank in on-screen orientation, using the existing `skullGaze` for the horizontal value and a new `gazeY` derived from the destination rank.
4. WHILE a Carry_Sequence runs, THE Skull_Sentinel SHALL move the pupils toward the Carried_Piece's current point, leading the head by 180 ms to 250 ms.
5. WHEN a Carry_Sequence returns to Idle_Grip, THE Skull_Sentinel SHALL hold the pupils on the destination file for about 400 ms and then ease back to the idle look-down.
6. WHEN the pupils SVG is added, THE implementation SHALL change the existing `SkullSentinel.test.js` assertion that no `svg` exists into an assertion that the only `svg` is the pupil overlay and that the raster `img` is still present, with a `test-change:` marker naming a requirement ID from `docs/requirements.md`.
7. THE pupils SHALL use only the existing lime ectoplasm colours `#39ff14` and `#7CFC00` and the existing raster glow.

### Requirement 4: Board overlay and square mapping

**User Story:** As a player, I want the hands to line up with the real squares at any size and orientation, so that the hand visibly holds the right piece.

#### Acceptance Criteria

1. THE Board_Overlay SHALL cover the mounted board's box, including the Top_Rail, and SHALL sit above the pieces and the frame.
2. THE Board_Overlay SHALL compute every Square_Point with a pure function of the square name, the Playable_Rect and the Board_Orientation, using the mapping in `motion-spec-v2.md`.
3. WHERE Board_Orientation is `white`, THE square mapping SHALL return `a8` at the top-left square centre and `h1` at the bottom-right square centre.
4. WHERE Board_Orientation is `black`, THE square mapping SHALL return `h1` at the top-left square centre and `a8` at the bottom-right square centre.
5. THE Board_Overlay SHALL read the Playable_Rect from the mounted `cm-chessboard` element.
6. WHEN the board element resizes, the device orientation changes or the Board_Orientation changes, THE Board_Overlay SHALL recompute the Playable_Rect, Square_Size and Grip_Anchors before the next animation frame is drawn.
7. IF the Playable_Rect has zero width or the board is not mounted, THEN THE Board_Overlay SHALL render no hands and THE Skull_Sentinel SHALL still render.
8. THE Board_Overlay SHALL compute the hover point for a square as the Square_Point offset by `+0.25 × Square_Size` in x and `−0.05 × Square_Size` in y, mirrored to `−0.25 × Square_Size` in x when the hand would otherwise leave the Playable_Rect.

### Requirement 5: A quiet bot move carried by hand

**User Story:** As a player, I want the skull's hand to pick up, carry and place the bot's piece, so that the bot feels like a physical opponent.

#### Acceptance Criteria

1. WHEN a Bot_Move without a capture, castling or promotion is applied, THE Sentinel_Hands SHALL run the phases Eyes_Find (400–450 ms), Reach (320–400 ms), Grasp_Lift (280–350 ms), Carry (450–600 ms), Place (250–320 ms) and Return (350–450 ms), each within ±20 % of the stated range.
2. THE Carry_Sequence for a quiet Bot_Move SHALL last between 2.0 s and 2.5 s from the start of Eyes_Find to the end of Return.
3. THE phase at any time SHALL be computed by a pure function of the elapsed time and the move kind, so that the phase at a given time can be tested without a real clock.
4. WHEN Grasp_Lift starts, THE Bot_Route SHALL hide the moving piece on its origin square and THE Sentinel_Hands SHALL show the Carried_Piece at the origin Square_Point.
5. WHILE the Carry phase runs, THE Carried_Piece SHALL follow the straight line from origin to destination minus an arc height of `sin(π·t) × 0.18–0.28 × Square_Size`, with a peak lift of about `0.30 × Square_Size` off the square.
6. THE Moving_Hand SHALL be the right hand, except that the left hand SHALL move when the origin file is on the left half of the board in on-screen orientation and the right hand's hover point would leave the Playable_Rect.
7. WHILE a Carry_Sequence runs without a capture, THE Off_Hand SHALL stay on its Grip_Anchor.
8. WHEN the Place_Reveal is reached, THE Sentinel_Hands SHALL remove the Carried_Piece in the same frame as THE Bot_Route shows the piece on the destination square.
9. THE Bot_Route SHALL apply the official position for a Bot_Move without cm-chessboard's own slide animation, so that the hand's carry is the only visible motion of that piece.
10. THE Sentinel_Hands SHALL draw the Carried_Piece from the board's own sprite `/break/pieces-steel-night.svg`, at single-square size, so that the piece looks the same in the hand and on the board.
11. THE Bot_Route SHALL keep `showLastMove` and `skullReaction` as the source of the last-move frame and the head reaction, and SHALL add no second move pipeline.
12. WHEN the Return phase ends, THE Skull_Sentinel state SHALL fall back to `watching` while the game is still being played.

### Requirement 6: Captures and en passant

**User Story:** As a player, I want the skull to take my captured piece off the board before it sets its own piece down, so that a capture reads clearly.

#### Acceptance Criteria

1. WHEN a Bot_Move captures a piece, THE Off_Hand SHALL leave its Grip_Anchor, pluck the captured piece from its square and carry it off toward the nearest board side, fading it out over 250–350 ms.
2. WHEN a Bot_Move captures a piece, THE Bot_Route SHALL clear the captured piece's square before the Place_Reveal of the capturing piece.
3. WHEN a Bot_Move is an en passant capture (flag `e`), THE Off_Hand SHALL pluck the pawn from the square beside the landing square (same file as `to`, same rank as `from`).
4. WHEN a capture Carry_Sequence ends, THE Sentinel_Hands SHALL return both hands to their Grip_Anchors.
5. WHERE the first implementation uses a one-handed capture, THE Moving_Hand SHALL flick the captured piece aside first and then return for its own piece.
6. THE capture SHALL use no new colour and no new blood or orange effect; the existing `capture` head state MAY still play `skull-strike`.

### Requirement 7: Castling

**User Story:** As a player, I want castling shown as two clear steps, so that I can see both the king and the rook move.

#### Acceptance Criteria

1. WHEN a Bot_Move is a castle (flag `k` or `q`), THE Sentinel_Hands SHALL carry the king to its destination first and the rook to its destination second.
2. THE rook carry SHALL use a lower arc than the king carry.
3. THE castling Carry_Sequence SHALL last between 1.6 and 2.0 times the duration of a quiet Bot_Move.
4. THE Sentinel_Hands SHALL show at most one Carried_Piece in the air at any time during castling on every board size.
5. THE castling sequence SHALL derive the rook's squares from the colour and the flag (`h1`→`f1`, `a1`→`d1`, `h8`→`f8`, `a8`→`d8`).
6. WHEN the rook is placed, THE Bot_Route SHALL show the official castled position from `game.fen()`.

### Requirement 8: Promotion

**User Story:** As a player, I want the bot's promoted piece to appear in the hand as it is set down, so that I never see a pawn change shape under a closed hand.

#### Acceptance Criteria

1. WHEN a Bot_Move promotes, THE Sentinel_Hands SHALL carry the pawn to the last rank as in a quiet Bot_Move.
2. WHEN a promoting Bot_Move reaches the Place phase, THE Sentinel_Hands SHALL replace the Carried_Piece with the piece named by `move.promotion` using a 150–200 ms cross-fade before the Place_Reveal.
3. THE Bot_Route SHALL reveal the promoted piece, and not a pawn, on the destination square at the Place_Reveal.
4. WHEN a promoting Bot_Move also captures, THE Sentinel_Hands SHALL apply the capture rules of Requirement 6 together with this requirement.

### Requirement 9: User moves

**User Story:** As a player, I want my own dragged moves to work exactly as before while the skull watches, so that the animation never gets in my way.

#### Acceptance Criteria

1. WHEN a User_Move is accepted, THE Sentinel_Hands SHALL keep both hands on their Grip_Anchors.
2. WHEN a User_Move is accepted, THE Skull_Sentinel SHALL track the destination with the pupils and a small head turn, as in Requirement 3.3.
3. THE Bot_Route SHALL keep cm-chessboard's drag input, move validation, `promotion: 'q'` default and 300 ms user-move animation unchanged.
4. WHILE a Carry_Sequence runs, THE Bot_Route SHALL reject new board input from the user and SHALL show the status text "The bot is moving." until the Place_Reveal.
5. WHEN the Place_Reveal of a Bot_Move is reached and the game is still being played, THE Bot_Route SHALL show the status text "Your move." and accept board input again.

### Requirement 10: Thinking, check and end-of-game poses

**User Story:** As a player, I want the skull's existing reactions to keep working with the new hands, so that its personality stays the same.

#### Acceptance Criteria

1. WHILE the bot is thinking, THE Sentinel_Hands MAY lift one hand toward a file and hover shallowly, keeping the top rank readable, and SHALL pick up no piece until a Bot_Move is applied.
2. WHEN the Skull_Sentinel enters the `check` state, THE Skull_Sentinel SHALL play the existing `skull-startle` and THE Sentinel_Hands SHALL flinch 8–12 px back along the Top_Rail over 480 ms and resettle.
3. WHEN the Skull_Sentinel enters the `victorious` state, THE Skull_Sentinel SHALL show `skull-blood-eyes.webp` with the existing `skull-loom`, and THE Sentinel_Hands SHALL rest open at the sides of the Top_Rail.
4. WHEN the Skull_Sentinel enters the `defeated` state, THE Skull_Sentinel SHALL keep the existing slump, and THE Sentinel_Hands SHALL rest still on the rail, dropped by a few pixels.
5. WHEN the Skull_Sentinel enters the `draw` state, THE Skull_Sentinel SHALL keep the existing tilt, and THE Sentinel_Hands SHALL rest still on their Grip_Anchors.
6. THE existing `SkullSentinel.test.js` checks for the victory swap, the defeated and draw poses, the check state, the `large` variant, `aria-hidden` and the clamped `--gaze` SHALL keep passing.
7. THE result dialog's `large` Skull_Sentinel SHALL render without Sentinel_Hands, because the dialog has no board.

### Requirement 11: Reduced motion

**User Story:** As a motion-sensitive player, I want no hand travel or loops, so that the game is comfortable while it stays playable.

#### Acceptance Criteria

1. WHILE Reduced_Motion is active, THE Skull_Sentinel and THE Sentinel_Hands SHALL run no loop, nod, reach, carry arc, pupil drift or finger twitch.
2. WHILE Reduced_Motion is active, WHEN a Bot_Move is applied, THE Bot_Route SHALL show the piece on its destination square at once, with no interpolated position.
3. WHILE Reduced_Motion is active, WHEN a Bot_Move is applied, THE Sentinel_Hands SHALL show the Moving_Hand static at the destination square for one beat of about 400 ms and then show it back on its Grip_Anchor, with no transition between the two.
4. WHILE Reduced_Motion is active, WHEN a Bot_Move captures, THE Bot_Route SHALL remove the captured piece at once.
5. WHILE Reduced_Motion is active, THE Skull_Sentinel SHALL show the static Idle_Grip: downward look, pupils in the lower sockets and both hands on the rail.
6. THE reduced-motion decision SHALL be computed by a pure resolver that maps Reduced_Motion and the move kind to the list of visible steps, so that the fallback can be tested without a browser.
7. THE existing CSS `@media (prefers-reduced-motion: reduce)` rule SHALL also cover the Board_Overlay, so that the still pose holds before JavaScript runs.

### Requirement 12: Motion gating with the spec-1 module

**User Story:** As a player on a slow laptop, I want the skull to stop animating when I cannot see it, so that it costs nothing in the background.

#### Acceptance Criteria

1. THE Skull_Sentinel and THE Sentinel_Hands SHALL read reduced motion, `document.hidden` and on-screen state from the Motion_Gate, and SHALL add no second motion controller.
2. WHERE spec 1 tasks T15 (`web/src/lib/motion/motion-core.ts`) and T16 (`web/src/lib/motion/motion.svelte.ts`) are merged into `main`, THE implementation SHALL import `createMotion`, `loopsRunning` and `reactionAllowed` from those modules.
3. WHERE the spec-1 motion module is not yet in `main` when this spec is implemented, THE implementation SHALL add a local adapter `web/src/lib/break/chess/motion-adapter.svelte.js` that exports the same names and signatures and the same `IntersectionObserver` default (`onScreen = true` when undefined), with a code comment naming spec 1 T15/T16 as its replacement.
4. WHILE the Motion_Gate reports that loops are not running, THE Skull_Sentinel and THE Sentinel_Hands SHALL pause idle loops with `animation-play-state: paused` through `data-motion="off"`.
5. IF `document.hidden` becomes true during a Carry_Sequence, THEN THE Sentinel_Hands SHALL jump to the end of the sequence, so that the board shows the official position and both hands are on the rail when the tab is shown again.
6. THE Bot_Route SHALL treat a Carry_Sequence as a reaction: WHERE `reactionAllowed` is false, THE Bot_Route SHALL use the reduced-motion steps of Requirement 11.

### Requirement 13: Board sizes and mobile

**User Story:** As a player on a phone, I want the hands to stay small enough that pieces remain readable, so that the board is still easy to play on.

#### Acceptance Criteria

1. THE Sentinel_Hands SHALL scale each hand with the Square_Size: about 1.0 × Square_Size wide at rest on desktop and at most 0.9 × Square_Size wide while carrying.
2. WHERE the board is a Small_Board, THE Sentinel_Hands SHALL draw each hand at 0.85 of the desktop scale and SHALL lift the Carried_Piece by about `0.20 × Square_Size`.
3. WHERE the board is a Small_Board, THE Sentinel_Hands SHALL show at most one piece in the air at a time, including during captures and castling.
4. THE Board_Overlay SHALL stay `pointer-events: none` at every breakpoint.
5. THE Bot_Route and THE Puzzle_Route SHALL show no horizontal scroll at 390 px and 1440 px viewport widths with the Board_Overlay mounted.
6. THE Board_Overlay SHALL keep the Skull_Sentinel slot sizes already in use (9 rem default, 7 rem under 420 px, 13 rem `large`).

### Requirement 14: Decorative overlay and input safety

**User Story:** As a keyboard or screen-reader user, I want the hands to be invisible to assistive technology and never block the board, so that the game works the same for me.

#### Acceptance Criteria

1. THE Board_Overlay SHALL have `aria-hidden="true"` and `pointer-events: none`.
2. THE Board_Overlay SHALL contain no focusable element.
3. THE Board_Overlay images SHALL have `alt=""`, `draggable="false"` and intrinsic `width` and `height` attributes.
4. THE board container SHALL keep its `role="img"` and `aria-label="Chessboard"`, and the status `output` SHALL keep its `aria-live="polite"`.
5. THE Bot_Route SHALL keep cm-chessboard, `chess.js`, `bot-engine.js`, `stockfish-client.js`, `legal.js`, `game-result.js` and `puzzle.js` as the board and rules code, changing only the hook points needed to time the position update.

### Requirement 15: Hand and piece assets

**User Story:** As Brighton, I want a clear list of the art the hands need, so that I can paint production hands that match the skull.

#### Acceptance Criteria

1. THE Hand_Asset_Set SHALL contain these poses, each for the left and the right hand: `grip` (fingers hooked over the rail), `reach` (open, fingers spread), `pinch` (fingers closed around a piece crown, used for lift and carry) and `release` (fingers opening above a square).
2. THE Hand_Asset_Set SHALL be stored in `web/static/art/chess/hands/` with file names `hand-{left|right}-{grip|reach|pinch|release}.webp`, a PNG fallback with the same name and a 2x variant named `…@2x.webp` and `…@2x.png`.
3. THE Hand_Asset_Set images SHALL be transparent, sized so that the hand's width at 1x is 133 px (one desktop square at the reference size) and the 2x variant is 266 px wide, with a canvas height that includes the visible bony wrist and the wrist smoke.
4. THE Hand_Asset_Set SHALL show weathered ivory bone, fine cracks, a little moss, a soft lime rim light, the ends of the forearm bones and the carpal knuckles running into `#39ff14` / `#7CFC00` wrist smoke, and no full arm.
5. THE production art tasks SHALL be marked `HUMAN:` tasks for Brighton, listing each file name, pose, pixel size, format and destination folder.
6. WHERE the Placeholder_Flag is on, THE Sentinel_Hands SHALL use copies of the concept sprites from `docs/design-refs/chess-bot-v3/refs/concept-assets/`, scaled to the Requirement 13 sizes.
7. THE Sentinel_Hands SHALL draw the Carried_Piece from the existing board sprite, so that no flying-piece art is needed.
8. THE pupils, socket masks and any guides SHALL be SVG.
9. THE implementation SHALL leave `web/static/art/creatures/` unchanged and SHALL generate no replacement art.
10. THE production assets SHALL be added to `web/static/art/README.md` provenance and licence notes when they land.

### Requirement 16: Loading, empty and error states

**User Story:** As a player, I want the chess pages to work even when an image or the engine fails, so that a decorative problem never blocks the game.

#### Acceptance Criteria

1. WHILE the board has not mounted, THE Bot_Route and THE Puzzle_Route SHALL render no Sentinel_Hands, and the Skull_Sentinel SHALL appear only where it appears today (`playing || outcome` on the Bot_Route, `status === 'playing'` on the Puzzle_Route).
2. IF a hand image fails to load, THEN THE Sentinel_Hands SHALL hide that hand, and the board, skull and moves SHALL continue to work with the official position applied at the Place_Reveal time.
3. IF the board sprite fails to load for the Carried_Piece, THEN THE Bot_Route SHALL apply the Bot_Move as a snap to the destination without a Carried_Piece.
4. WHEN Stockfish is unavailable and the minimax fallback or `playRandomFallback()` plays, THE Sentinel_Hands SHALL animate that move like any other Bot_Move, and the existing `fallbackNote` text SHALL still show.
5. IF the Puzzle_Route's daily puzzle fails to load or is not imported, THEN THE Puzzle_Route SHALL show its existing error text and SHALL render no Skull_Sentinel or Sentinel_Hands.
6. WHEN a game ends during a Carry_Sequence, THE Bot_Route SHALL finish the Place_Reveal before the outcome dialog opens.
7. WHEN the user restarts the game, THE Sentinel_Hands SHALL show Idle_Grip with no Carried_Piece.
8. IF the Bot_Route is unmounted during a Carry_Sequence, THEN THE Sentinel_Hands SHALL cancel every timer and animation it started.

### Requirement 17: Look and motion technology

**User Story:** As Brighton, I want the new motion to fit the approved chess look and the project's motion rules, so that nothing drifts from Steel Night.

#### Acceptance Criteria

1. THE Skull_Sentinel and THE Sentinel_Hands SHALL use only existing palette tokens, the existing piece sprite colours and the lime ectoplasm colours `#39ff14` / `#7CFC00`.
2. THE Skull_Sentinel and THE Sentinel_Hands SHALL use no display font; Creepster stays on the landing wordmark only.
3. THE implementation SHALL use CSS transitions, SVG or the Web Animations API, and MAY use `svelte/motion`; THE implementation SHALL import no GSAP module in the chess files.
4. THE implementation SHALL add no `.mp4`, `.webm`, `.gif` or `<video>` element to the chess routes or `web/static/art/chess/`.
5. THE Skull_Sentinel and THE Sentinel_Hands SHALL animate only `transform` and `opacity`.
6. THE implementation SHALL keep the board, square colours, coordinates and last-move frame from `theme.js` and `web/src/app.css` unchanged.

### Requirement 18: Verification

**User Story:** As Brighton, I want test-backed evidence of each move kind, so that I can review the result before anything ships.

#### Acceptance Criteria

1. THE implementation SHALL include unit tests, written before the code, for the square mapping (`a1`, `e7`, `h8` with Board_Orientation `white`, and `e2` with Board_Orientation `black`), the phase-at-time function, the reduced-motion resolver, and the capture, en passant, castling and promotion sequencing, with hand-derived expected values.
2. THE implementation SHALL include component tests showing that the Board_Overlay is `aria-hidden` and `pointer-events: none`, that the destination square is shown only at or after the Place_Reveal, that a capture clears the correct square, and that under Reduced_Motion the piece is on the target with no travel class.
3. THE implementation SHALL keep the existing tests in `web/src/lib/break/chess/` and `web/src/routes/break/` passing, changing an assertion only with a `test-change:` marker.
4. THE implementation SHALL pass `cd web && npm run check && npm run build && npm run test` for each task.
5. THE final task SHALL record visual evidence in `.kiro/specs/chess-bot-v3/final-evidence.md` for idle grip, one quiet bot move, one capture, castling, promotion, a flipped board, a 390 px layout and Reduced_Motion, on both chess routes where they apply.
6. THE tasks SHALL be sized for a single small-model run each, naming the exact files and check commands.

### Requirement 19: Deferred and out of scope

**User Story:** As Brighton, I want the limits of this spec written down, so that nothing extra is built.

#### Acceptance Criteria

1. THE spec SHALL defer the carry animation for the Puzzle_Route's automatic opponent replies; the Puzzle_Route shows Idle_Grip and the existing cm-chessboard slide for those replies.
2. THE spec SHALL defer the promotion hover-and-wait for a user promotion picker, because the Bot_Route has no picker (`promotion: 'q'` is fixed for the user) and the hand never moves user pieces.
3. THE spec SHALL exclude animating the user's dragged pieces with a hand.
4. THE spec SHALL exclude any change to `cm-chessboard`, `chess.js`, the engines, the rules code, the server, the database or any API.
5. THE spec SHALL exclude new palette colours, new skull art, full arms, video files, sound and any change outside the break-room chess and puzzle mascot.
6. THE spec SHALL exclude commit, push, merge and deploy until Brighton says yes.

## Open questions for Brighton

Each question has a default the run will use unless Brighton overrules it.

1. **Reduced-motion hand.** Show the moving hand static at the destination square for about 400 ms, then back on the rail, or omit the hand entirely? *Default:* show it for one beat (Requirement 11.3); switch to "omit" if review shows it as a flash.
2. **User input during a bot carry.** Reject board input until the Place_Reveal (about 2 s), or allow it and finish the carry at once when the user starts dragging? *Default:* reject input and show "The bot is moving." (Requirement 9.4).
3. **First-pass capture.** Two-handed pluck from the start, or one-handed flick first? *Default:* two-handed (Requirement 6.1); one-handed only if the two-handed task blocks.
4. **Production hand art.** Brighton paints the eight poses (left/right × grip, reach, pinch, release) at 133 px wide (266 px at 2x) in `web/static/art/chess/hands/`. Are four poses enough, or does he want a separate `lift` pose? *Default:* four poses; `pinch` covers lift and carry.
5. **Placeholder sprites in production.** May the concept sprites ship behind the Placeholder_Flag if the painted art is not ready, or must the hands stay off? *Default:* hands stay off in production builds until the Hand_Asset_Set lands; placeholders are for development only.
6. **Spec-1 motion module.** If spec 1 T15/T16 are not in `main` when this starts, use the local adapter in Requirement 12.3? *Default:* yes, and replace it with the spec-1 import in a follow-up task once spec 1 merges.
7. **Thinking hover.** Let one hand hover toward a file while the engine thinks, or keep both hands on the rail? *Default:* both hands stay on the rail; the thinking hover is optional and added last (Requirement 10.1 says MAY).
8. **Result dialog skull.** Keep the `large` skull in the result dialog without hands? *Default:* yes (Requirement 10.7).
9. **Puzzle opponent replies.** Animate the puzzle's automatic opponent replies with the hand in a later pass? *Default:* deferred (Requirement 19.1).
10. **Carry speed.** The quiet move takes 2.0–2.5 s, which slows fast games. Add a user setting to shorten it? *Default:* no setting; the timings follow `motion-spec-v2.md`.
11. **`test-change` requirement ID.** The pupil SVG changes the "no svg" assertion. Which `docs/requirements.md` ID should the marker cite? *Default:* `BRK-2` (chess against a bot).
