---
inclusion: always
name: Branch policy
description: Implement only in the current branch; never create, switch or rename branches or worktrees.
---
# Branch policy (Brighton, 2 Dec 2026)

- Do not create, switch to, or rename any git branch or worktree. Implement this spec only in the current branch.
- **Exception (Brighton, 7 Dec 2026):** `catalogue-quality-overhaul` may use one new branch per repository, `fix/catalogue-quality-overhaul`, in the public repo and in `counterspell-packs-private`. The guard reads `scripts/kiro-hooks/branch-allow.txt`. Nothing else is allowed by it. Details are in `brighton-decisions.md`.
- The implementation branches were `dashboard-grimoire-v3`, `workspace-v3` and `chess-bot-v3`. As of 7 Dec 2026 `dashboard-grimoire-v3` is gone, and the two worktrees `counterspell-wt-workspace-v3` and `counterspell-wt-chess-bot-v3` are removed. The branches `workspace-v3` and `chess-bot-v3` remain.
- This overrides `.kiro/steering/spec-lifecycle.md` where it differs: do not delete the branch after merging, and never start a new branch for a spec.
- Commit one task at a time as `<spec> T<nn>: <summary>`, staging only that task's files by path. Never `git add -A`, `git add .` or `git commit -a`.
- Leave the uncommitted `infra/ansible/inventory/group_vars/counterspell/vault.yml` change alone. Never read or print `~/.config/counterspell/vault-pass`.
- Never run Ansible, Terraform or a deploy. Push and open or merge a pull request only when the run's prompt explicitly asks for it.
- Models: Claude Haiku only (Brighton, 2 Dec 2026, t290u). Never use or escalate to Opus, including for the final visual check and for retries. If a task fails twice, stop and report.
- **Exceptions for `catalogue-quality-overhaul` only (Brighton, 7 Dec 2026):** Sonnet is allowed (still never Opus), and there is a standing yes to push, open pull requests and merge them once CI is green and the review gates pass. See `brighton-decisions.md`.
