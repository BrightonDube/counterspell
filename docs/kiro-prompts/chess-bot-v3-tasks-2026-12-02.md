Write `tasks.md` for the existing Kiro spec `chess-bot-v3` in `.kiro/specs/chess-bot-v3/`. `requirements.md` and `design.md` are written and approved: read both fully, plus #[[file:docs/design-refs/chess-bot-v3/BRIEF.md]]. Do not change `requirements.md`, `design.md` or `.config.kiro`, and do not implement anything.

Use the same tasks.md format and validator rules as `/mnt/c/Users/Brighton/Downloads/Personal Projects/Counterspell/.kiro/specs/dashboard-grimoire-v3/tasks.md` (read it as the template): `# Implementation Plan:` heading, Overview, numbered checkbox tasks `- [ ] N. **T01 ...**` with sub-bullets listing exact files, the failing test(s) first, the implementation, and the check command (real script names from `web/package.json`), `_Requirements: x.y_` references, a `## Task Dependency Graph` section, and Notes. Rules:
- Strict TDD; tasks small enough for claude-haiku-5.5 to finish one per session; the app builds and tests pass after every task.
- Start with a HUMAN ordering gate on the spec-1 (`dashboard-grimoire-v3`) shared modules it depends on, naming those spec-1 task IDs; never re-implement them.
- Include `HUMAN:` tasks for Brighton where needed (open questions, and every piece of new painted art with exact sizes, poses, file names and formats).
- End with the final Opus visual-verification task (desktop and 390 wide: idle grip, a quiet bot move, a capture, castling, promotion, the flipped board and reduced motion), writing `.kiro/specs/chess-bot-v3/final-evidence.md`.
- Mark nothing as done. Put deferred items in a short "Deferred" note, not as tasks.

Do not tick tasks; do not commit, branch-switch, push, merge or deploy (this overrides the end-of-spec steps in `.kiro/steering/spec-lifecycle.md`: no push or merge happens without Brighton's yes); never use `git add -A`; never read `~/.config/counterspell/vault-pass`. Write the file with the normal file-write tool. When done, reply with the number of tasks and a one-line summary of each.
