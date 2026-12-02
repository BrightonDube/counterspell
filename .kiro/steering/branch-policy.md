---
inclusion: always
name: Branch policy
description: Implement only in the current branch; never create, switch or rename branches or worktrees.
---
# Branch policy (Brighton, 2 Dec 2026)

- Do not create, switch to, or rename any git branch or worktree. Implement this spec only in the current branch.
- The three implementation branches are fixed: `dashboard-grimoire-v3` (main checkout), `workspace-v3` (worktree `counterspell-wt-workspace-v3`) and `chess-bot-v3` (worktree `counterspell-wt-chess-bot-v3`).
- This overrides `.kiro/steering/spec-lifecycle.md` where it differs: do not delete the branch after merging, and never start a new branch for a spec.
- Commit one task at a time as `<spec> T<nn>: <summary>`, staging only that task's files by path. Never `git add -A`, `git add .` or `git commit -a`.
- Leave the uncommitted `infra/ansible/inventory/group_vars/counterspell/vault.yml` change alone. Never read or print `~/.config/counterspell/vault-pass`.
- Never run Ansible, Terraform or a deploy. Push and open or merge a pull request only when the run's prompt explicitly asks for it.
- Models: Claude Haiku only (Brighton, 2 Dec 2026, t290u). Never use or escalate to Opus, including for the final visual check and for retries. If a task fails twice, stop and report.
