# Implementation tasks

Tracking: #160. Unchecked means not complete.

- [x] T1 Read applicable repository steering, existing break-room specs, vendored Impeccable and TDD guidance; locate requested Matt Pocock and SVG 3D design skills or explicitly disclose unavailable skills.
- [x] T2 Write failing engine and worker tests for pinned Stockfish initialization, six distinct bounded profiles, legal moves, timeouts, fallback, stale replies and cleanup; implement and refactor. Use Stockfish's documented `UCI_Elo` target values only, explicitly labelled as engine targets rather than independently verified human ratings.
- [x] T3 Test and implement validated local preferences, inline accessible level and side selectors, start/restart lifecycle and worker cleanup.
- [x] T4 Test and implement compact SAN history, review and return-to-live, friendly bot/puzzle status and accessible position description.
- [x] T5 Apply Impeccable guidance to responsive layout; preserve board geometry and desktop size; stack history if insufficient space.
- [x] T6 Create original realistic Halloween SVG skull with downward gaze and state-driven reactions, using Steel Night tokens; remove bouncing raster behavior. Test reduced motion and non-obstruction.
- [x] T7 Test and implement terminal outcome feedback, bounded win confetti, centered red-eyed defeat skull and draw reason; ensure single score submission and accessible dismissal.
- [x] T8 Run regression, lint, type checks, build and browser tests at multiple sizes. Document actual results and outstanding limitations.
- [x] T9 Commit/push branch, open PR referencing #160, wait for required CI, merge only after verified checks pass, verify deployment and live behavior. (PR #161 → squash merge `27ccceb5`; publish-images + deploy green; verified live at https://counterspel.online/break/bot — Stockfish WASM served with immutable caching, engine played `1...d5` in a real browser.)
