---
inclusion: fileMatch
fileMatchPattern: [".kiro/specs/chess-bot-v3/**", "web/src/lib/break/chess/**", "web/src/routes/break/**", "web/static/art/chess/**"]
---
# Chess bot v3 rules (Skull Sentinel plays with its hands)

- The skull's hands physically move the bot's pieces: reach, grip, lift, carry in an arc, place (removing captured pieces), then return to the grip. User moves keep the hands on the rail and the eyes track the destination.
- Hands are bigger than the concept sprites: about one board square wide on desktop, with a visible bony wrist that runs into the lime wrist smoke. No full arms. Style matches the production skull (weathered ivory bone, fine cracks, moss, lime rim light, `#39ff14` / `#7CFC00`).
- Production hand and flying-piece art is an asset task. Where new painted art is needed, it is a `HUMAN:` task for Brighton with exact sizes, poses, file names, formats (transparent WebP with PNG fallback, 2x for retina) and the destination folder. Concept sprites may be placeholders behind a flag until the art lands.
- Production skull rasters in `web/static/art/creatures/` stay unchanged. Use no new palette colours and no display font on the mascot (Creepster stays on the logo only).
- The overlay is decorative: `aria-hidden="true"` and `pointer-events: none`. It never takes board input, and `cm-chessboard`, the engine and the rules code are not replaced.
- No video files. Use CSS, SVG or WAAPI motion, and only a lightweight Svelte-friendly helper where needed. Clean geometric shapes (pupils, masks, guides) are SVG. GSAP stays limited to the landing page and the Familiar.
- `prefers-reduced-motion`: no hand travel. The piece snaps into place and the skull keeps a downward-looking grip. Reuse the spec-1 motion module (reduced motion, tab hidden, off-screen gating) and do not write a new one. If chess ships first, use a small local adapter with the same API and replace it later.
- Mobile: below about 40 px per square, use a smaller hand and a shallower lift, castle in sequence, and never show two pieces in the air. The real game state drives the animation, and the official position is revealed as the piece lands.
- This spec may finish after 5 Dec 2026. It must not take effort from specs 1 and 2 before then. No commit, push, merge or deploy happens without Brighton's yes, which overrides `spec-lifecycle.md` for this spec. Never use `git add -A`.

Source of truth:
#[[file:docs/design-refs/chess-bot-v3/BRIEF.md]]
#[[file:docs/design-refs/chess-bot-v3/refs/motion-spec-v2.md]]

## Branch policy

- Do not create, switch to, or rename any git branch or worktree. Implement this spec only in the current branch (`chess-bot-v3`). This overrides `spec-lifecycle.md` where it differs; see `branch-policy.md`.
