---
inclusion: fileMatch
fileMatchPattern: [".kiro/specs/dashboard-grimoire-v3/**", "web/src/routes/dashboard/**", "web/src/routes/problems/**", "web/src/lib/dashboard/**", "web/static/art/scene/**"]
---
# Dashboard and Grimoire v3 (fixed decisions)

- Creepster is used only for the COUNTERSPELL wordmark (`--font-wordmark`). Page titles such as "Tonight's ritual" and "Grimoire" use Geist at heading weight 600. Numbers and code use JetBrains Mono.
- The Familiar idles with a gentle bob (about 5 s, at most 4 px). It reacts once (800-1200 ms) per real run verdict. No timer-driven mood changes.
- Place and animate the scene layers exactly as `web/static/art/scene/ANIMATION-NOTES.md` describes (z-order, % positions, keyframes). Only `transform` and `opacity` animate, plus one `filter` on the moon.
- Show only real data. Every panel needs a themed empty, loading (skeleton) and error (message plus retry) state. Never invent streaks, counts, verdicts or tags; extend an API additively if a field is missing.
- Lazy-load images with `loading="lazy"` and `decoding="async"`, and reserve their boxes with width/height or aspect-ratio so nothing shifts.
- No `.webm` or `.mp4` files on these pages. Motion is CSS or SVG. GSAP stays limited to the landing page and the Familiar.
- `prefers-reduced-motion: reduce` stops every loop and shows still art, the static Familiar pose and the status text.
- Deferred until after 5 Dec: draggable dividers, mobile tabbed workspace, persisted filters, and an animations toggle. The workspace page is out of scope.

#[[file:docs/design-refs/dashboard-grimoire-v3/BRIEF.md]]
#[[file:web/static/art/scene/ANIMATION-NOTES.md]]

## Branch policy

- Do not create, switch to, or rename any git branch or worktree. Implement this spec only in the current branch (`dashboard-grimoire-v3`). This overrides `spec-lifecycle.md` where it differs; see `branch-policy.md`.
