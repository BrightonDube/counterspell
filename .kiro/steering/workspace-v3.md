---
inclusion: fileMatch
fileMatchPattern: [".kiro/specs/workspace-v3/**", "web/src/routes/problems/[slug]/**", "web/src/lib/workspace/**", "web/src/lib/editor/**", "web/src/lib/runs/**", "web/src/lib/familiar/**"]
---
# Workspace v3 fixed decisions

- Fonts: Creepster appears on the COUNTERSPELL logo only. Geist (600) is used for headings and UI, JetBrains Mono for code and numbers, and the spec-1 type scale applies (statement body 15/24).
- Monaco is lazy-loaded behind a themed skeleton that matches the editor's final shape. The statement stays readable before Monaco arrives. A load failure shows a themed error with retry and never loses the user's code.
- Every async component (problem, editor, run results, hints, submissions, Familiar, Ghost Engine) has a loading placeholder, an empty state and an error state.
- The run pipeline and per-test rows come only from real run events (SSE and persisted `run_events`). Never simulate progress, counts, timings or complexity. Cover idle, queued, running, accepted, wrong answer, runtime error, compile error, timeout (with retry), network failure (editor contents kept) and Ghost Engine searching or found.
- The Familiar has a gentle idle loop (about 5 s, at most 4 px) and one 800-1200 ms reaction per real run result, driven by the real verdict or mood. It uses no timers and the spec-1 reaction module and marker store.
- Reuse the spec-1 shared modules by name (motion, scene, type scale, skeleton, focus classes, icons, contrast tokens). If something is missing, add an extension task here. Never create a parallel copy. Spec-1 shared-module tasks must be merged into `main` before dependent tasks start.
- Reduced motion and the motion budget: the spec-1 motion module gates loops on reduced motion, hidden tabs and off-screen state. No video files. GSAP stays limited to the landing page and the Familiar. The IDE stays calm, and decorative loops live only in the Familiar rail and art band.
- Accessibility: WCAG AA contrast, a 2 px candle amber focus ring, keyboard access to tabs, run and submit, and results. Live regions announce run state changes, never animation frames.
- Deferred until after 5 Dec: draggable dividers, the full mobile tabbed workspace, persisted filters and the animations toggle.
- No commit, push, merge or deploy without Brighton's explicit yes. This overrides the end-of-spec steps in `.kiro/steering/spec-lifecycle.md`.

Source:
#[[file:docs/design-refs/workspace-v3/BRIEF.md]]
#[[file:web/static/art/scene/ANIMATION-NOTES.md]]

## Branch policy

- Do not create, switch to, or rename any git branch or worktree. Implement this spec only in the current branch (`workspace-v3`). This overrides `spec-lifecycle.md` where it differs; see `branch-policy.md`.
