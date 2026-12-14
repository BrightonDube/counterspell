# Skull Sentinel — motion concept v2

Status: design concept only. Nothing in this folder is shipped or checked into the app. A later Kiro task (Opus 5.5, one scoped job — see `kiro-brief.md`) can implement it. Do not treat these files as production sprites.

This revises the v1 motion concept (not included). V1 asked for downward-looking pupils and short cartoon hands that hovered, thought, and tapped. Brighton then approved a tighter idle look: the skull **peers over the top edge of the board**, with **bony hands gripping the rail**. The new requirement: when the bot moves, a hand must actually **pick up the piece, carry it, place it** (and take captured pieces off), then **return to the grip**. Eyes track the piece being moved, and the user's last move.

Keep the exact same skull raster, colours, and Halloween costume language. No new palette. Orange stays reserved for danger (check / blood-eyes victory). Lime and bone stay on-model. Do not redraw the skull.

## What is there today

Unchanged from v1. The mascot is **Skull Sentinel**, a cracked-bone skull with toxic-green sockets (blood-red when the bot wins). It is a raster, not a rigged SVG. There are no hands in production, and the head still patrols left and right.

| Path | Role |
| --- | --- |
| `web/src/lib/break/chess/SkullSentinel.svelte` | Component, states, and all animation CSS |
| `web/src/lib/break/chess/SkullSentinel.test.js` | Unit tests |
| `web/src/routes/break/bot/+page.svelte` | Chess bot. Renders the skull during a game or result. Drives `state` and `gaze`. Uses `cm-chessboard`. |
| `web/src/routes/break/puzzle/+page.svelte` | Daily puzzle. Renders `<SkullSentinel />` with idle defaults. |
| `web/static/art/creatures/skull-green-eyes.webp` | Default raster (also `.png` and a wrapper `.svg`) |
| `web/static/art/creatures/skull-blood-eyes.webp` | Victorious raster |

Existing `state` values: `idle`, `watching`, `thinking`, `move`, `capture`, `check`, `victorious`, `defeated`, `draw`.

Existing `gaze`: a number in `[-1, 1]` from the destination **file** of the last displayed move, in on-screen orientation. Applied as `translateX(calc(var(--gaze) * 1.9rem))` on `.skull-track` with a 640 ms `cubic-bezier(0.16, 1, 0.3, 1)` settle.

`prefers-reduced-motion: reduce` already kills every animation and transition on `.skull-sentinel` and descendants. The component is `aria-hidden` and `pointer-events: none`. Keep both.

The skull slot is `9rem` ( `13rem` when `large` ). That box cannot reach mid-board squares. V2 therefore needs a **board-level overlay** for the hands (see Layering).

## What changed from v1

| V1 | V2 (approved direction) |
| --- | --- |
| Idle hands hang beside the jaw, in the gap above the board | Idle hands **grip the top frame**. The skull sits lower, peering over the rail. Fingertips hook the inner lip; they may just kiss the near edge of the far rank, but must not cover pieces enough to make them unreadable. |
| `move` / `capture` were a nod plus a finger-tap toward the square | The bot's moving hand **picks up its piece, carries it along a short arc, places it, and returns**. A tap is no longer the move action. |
| Hands could live inside `.skull-track` | Hands that travel across squares must live on a board-aligned overlay. The skull stays where it is. |
| Reduced motion: still downward pose, hands at rest | Reduced motion: **no travel**. The piece snaps from origin to target; the hand may appear (static) at the square for one beat, then appear back on the rail. |

Thinking / watching / victory / defeat / draw from v1 still apply, with the idle pose now being the rail grip rather than a jaw-hang.

## Demo used in the concept art

The preview and storyboard show the bot (Black, user playing White, starting position) playing **…e5** (e7 → e5). This is a concept illustration, not a prescribed opening. The motion system must work for any legal bot move.

## Layering

Keep the raster `<img class="skull-img">` in `SkullSentinel`. Add:

1. **Pupils** — as in v1: a small overlay masked to the two sockets. Baked green glow stays as the iris body; a brighter ember + catchlight translates inside each socket. Suggested socket centres on the 512×512 asset: left `(135, 252)` r ~`23 × 26`; right `(306, 267)` r ~`25 × 30`. Mask to the glowing pixels so bone is never painted.

2. **A board overlay** for the hands and any carried-piece sprite. This overlay:
   - Is sized and positioned to the board element's box (the 8×8 plus the frame).
   - Uses the same square coordinate system as the board (see below).
   - Has `pointer-events: none` and `aria-hidden="true"`.
   - Does not intercept piece hit-targets or drag input.
   - Is rendered above the pieces while a hand is carrying, and above the frame at all times so the grip reads correctly.

The skull itself stays in its current slot above the board, lowered slightly so the mandible sits just above the rail. Wrist smoke should visually tuck under the jaw, so the hands feel attached to the skull even though they are painted on the overlay.

Hands stay short and cartoon: weathered beige-ivory bone, fine cracks, a little moss in the crevices, soft lime rim light, green ectoplasm (`#39ff14` / `#7CFC00`) at the wrist stump. No full arms. The concept art in this folder is a starting point, not a final production sprite.

## Square coordinate mapping

All hand travel is in **board CSS pixels**, not algebraic ranks.

Let `board` be the bounding rect of the **playable 8×8** (inside the frame, not including the teal rim or rank/file labels).

```
sq        = board.width / 8           // squares are square
fileIndex = sq[0].charCodeAt(0) - 97  // 'a' → 0 … 'h' → 7
rankIndex = Number(sq[1])             // 1…8
flipped   = user is playing Black     // board orientation, not "whose turn"

if (!flipped) {                       // White at the bottom of the screen
  col = fileIndex                     // a on the left
  row = 8 - rankIndex                 // rank 8 at the top, next to the skull
} else {                              // Black at the bottom; bot is White
  col = 7 - fileIndex                 // h on the left
  row = rankIndex - 1                 // rank 1 at the top, next to the skull
}

cx = board.left + (col + 0.5) * sq
cy = board.top  + (row + 0.5) * sq
```

The **grip anchors** are not squares. They sit on the top rail:

- Rail box: the teal frame above the top row of squares, about 0.35 × `sq` tall in the live 2× screenshot (47 px on a 133 px square).
- Left grip: mid-rail, left of the skull, about `1.6 × sq` left of the board's horizontal centre.
- Right grip: mid-rail, right of the skull, about `1.6 × sq` right of centre.
- Fingertip hook: roughly halfway down the rail, at the inner lip.

The mascot always sits visually **above** the board. When the board is flipped (user plays Black), the bot is White and its army starts on the visually-top ranks (rank 1–2 at the top of the screen). Grip points do not move; only the square mapping flips.

A hand target for a given phase:

| Phase | Anchor |
| --- | --- |
| `grip` | The left or right rail point above. |
| `hover` / approach | A point just to the **right** of the piece (or left, if that file is on the far left and the right hand would leave the board). Offset: about `+0.25 sq` in x, `−0.05 sq` in y from the square centre. This keeps the king / neighbouring pieces readable. |
| `grasp` / `hold` / `lift` / `carry` | The same offset, following the **piece centre**. The piece sprite is drawn slightly behind the fingers so they appear to wrap the crown. |
| `place` (released) | Just above the destination centre, fingers opening. |
| Mid-carry lift | Piece follows a short arc: linear interpolation of `(cx, cy)` from origin to target, minus an extra `0.18–0.28 × sq` of height at `sin(πt)`. Peak lift off the square is about `0.30 × sq`. |

Convert algebraic moves (`from`, `to` on the `chess.js` move object) through the mapping above. Do not hard-code e7/e5.

## Motion timings (bot move)

Total, excluding idle holds: about **2.0–2.5 s** from "eyes find the piece" to "hand back on the rail". The concept preview is 3.8 s including a short idle on either side.

Pupils always lead the head by 180–250 ms. Easing vocabulary:

- Snappy reach: `cubic-bezier(0.2, 0.9, 0.25, 1.15)` (already used by `skull-strike`).
- Settle / gaze: `cubic-bezier(0.16, 1, 0.3, 1)` (already used by `--gaze`).
- Carry travel: ease-in-out (smoothstep is fine).
- Lift: ease-out cubic. Place (set-down): a slightly ease-in landing.

| Phase | Duration | What happens |
| --- | --- | --- |
| Idle grip | loop | Head holds a downward pitch of about `rotateX(-16deg)`. Tiny weight-shift only: `translateX(±3%)`, `rotateY(±4deg)`, 8–10 s `ease-in-out`. Pupils rest in the lower third of the sockets (`gazeY ≈ 0.65–0.75`) and drift slowly along the far rank. Both hands hook the rail; a very small finger twitch (one joint, 3–4 s, delayed) is enough. **No** 12 s `±10%` patrol. |
| Eyes find the piece | 400–450 ms | Fired when the engine has chosen a move, just before the hand leaves the rail. Pupils ease to the origin file and down at the piece (`settle` easing, ~200 ms lead). Head makes a small turn / deeper nod. Hands stay gripping. |
| Reach | 320–400 ms | The moving hand (usually the right, or the hand on the same side as the origin file) leaves the rail and travels to the hover point. `snap` easing. The other hand stays on the rail. |
| Grasp + lift | 280–350 ms | Fingers close. The board piece is hidden and a carried sprite is born at the square centre, then rises `~0.30 × sq`, ease-out. |
| Carry | 450–600 ms | The hand carries the sprite in a short arc to the destination. Eyes track the piece (pupils lead). Ease-in-out. |
| Place | 250–320 ms | Sprite is set down. Fingers open. At ~80% of this beat the board piece is revealed on the target and the flying sprite is dropped. Soft oval contact shadow only — no new colours. |
| Return | 350–450 ms | Hand travels back to its rail grip, `settle` easing. Eyes linger on the destination file for ~400 ms, then ease back to idle look-down. `gaze` (the existing file signal) should already point at that file. |

After the return, `state` can fall back to `watching` as it does today.

The existing `skull-nod` (620 ms) may be kept as a small head accent **during** place, or dropped if it fights the carry. Do not use a finger-tap as the move itself.

## Captures

The moving hand still carries the capturer. The **other** hand leaves its grip, travels to the destination, and plucks the captured piece off the board while the capturer is mid-arc (or just before the capturer lands). The captured piece is carried off toward the nearest side of the board and fades, or is dropped just off the frame, in 250–350 ms. The destination is empty before the capturer is placed. Both hands then return to the rail.

- **En passant:** the off-hand plucks the pawn on the adjacent square, not the landing square.
- Do not invent a new "blood" or orange effect for a capture. The existing `capture` state may still flash `skull-strike` on the head.
- If a one-handed capture is easier on a first pass: the same hand first flicks the captured piece aside, then returns for its own piece. Two-handed is the intended look.

## Castling

Sequential, not a juggle.

1. Moving hand carries the **king** two files and places it (~one full move cycle, but the return is delayed).
2. The same hand, or the off-hand, then slides the **rook** to its square (a shorter, lower carry — the rook can stay closer to the board).
3. Both hands return to the rail.

Total about 1.6–2× a normal move. On mobile, always sequential; never both pieces in the air at once.

## Promotion

1. Hand carries the **pawn** to the last rank as a normal move.
2. If a promotion picker is showing, the hand **holds** the pawn hovering over the square until the choice is confirmed. Do not place a pawn and then morph it under a closed hand.
3. On confirmation, the sprite is replaced by the chosen piece (a 150–200 ms cross-fade, or a short "flip") and set down.
4. Hand returns to the rail.

If promotion is auto-queen (bot moves are), skip the hover-wait and swap to a queen as the piece is placed.

## The user's move, thinking, check, end of game

- **User move:** the hands stay on the rail. Pupils (and a small head turn) track the user's piece to its destination, using the existing `gaze` file plus a `gazeY` derived from the destination rank. No hand travel.
- **Thinking:** v1's saccades still apply. One hand may lift off the rail toward a candidate file and hover, then return — it must not pick a piece up until the engine has moved. Keep the hover shallow so rank 8 / rank 1 stays readable.
- **Check:** keep `skull-startle`. Hands flinch 8–12 px back along the rail, 480 ms, then resettle.
- **Victorious:** keep blood-red raster and `skull-loom`. Hands may slowly open at the sides of the rail, no new colour.
- **Defeated / draw:** keep the current slump / tilt. Hands go still on the rail (defeated: drop a little; draw: rest).

## `prefers-reduced-motion`

When the user prefers reduced motion:

- No loops, no nods, no reaching travel, no blink, no pupil drift, no carry arc.
- The **piece still changes square** (the game must remain playable): it disappears from the origin and appears on the target with no interpolated flight.
- The moving hand **appears** (static, no travel) at the destination square for one short beat, or is omitted entirely if that still looks like a flash. Then it is shown back on the rail. Pick one and test; appearing-at-the-square is the requested fallback.
- Captured pieces vanish instantly.
- `--gaze` may still jump to the destination file with no transition.
- Static pose otherwise: downward look, pupils in the lower sockets, both hands gripping the rail.

This is a tightening of the rule already in `SkullSentinel.svelte`, plus the no-travel fallback for the new carry.

## Mobile sizes

- Default sentinel: `9rem`. `large`: `13rem`. Hands scale with the sentinel / board, not with the viewport alone.
- On a board whose squares are **under ~40 px**, use a shallower lift (`~0.20 × sq`) and a slightly smaller hand (about 0.85 of the desktop scale).
- During a carry, the **piece silhouette** must stay the readable object; the hand should not be larger than ~0.9 of a square in width.
- At rest, fingertips belong on the frame. They may overlap the near edge of the far rank by at most a few pixels. If that cannot be guaranteed at 9 rem, keep the grip shallower — never cover a whole piece.
- The overlay remains `pointer-events: none` at every breakpoint.
- Test both orientations (user White and user Black) at a 390-wide layout and at the desktop board size.

## Puzzle page

The daily puzzle currently renders `<SkullSentinel />` with idle defaults. V2 idle (grip + look-down) should appear there too. The carry animation only runs when this mascot is the side that is moving, which on the puzzle page is not required for a first implementation. Do not leave the old hanging-hand pose on one page and the grip on the other.

## Concept art in `v2/`

| File | What it is |
| --- | --- |
| `storyboard.png` | Six-frame strip: idle grip, eyes find the piece, hand lifts, carries, places, returns. Demo move …e5 on the live starting board. |
| `preview.mp4` | 3.8 s looping preview (30 fps, 720 px wide) of the same move, rendered over the live board screenshot. |
| `preview.gif` | The same preview, 20 fps, 540 px wide, for quick review. |
| `idle-hero.png` | A still of the approved idle: peering over the rail, hands gripping the edge. |
| `frames/story-1.png` … `story-6.png` | The six uncaptioned key poses. |
| `build_v2.py` | The compositor that built the art from the live screenshot and the production skull. Not for the app. |
| `motion-spec-v2.md` | This file. |
| `kiro-brief.md` | Implementation brief for a later Opus 5.5 Kiro run. Do not run Kiro from this folder. |
