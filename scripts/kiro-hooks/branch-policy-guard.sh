#!/usr/bin/env bash
# Branch policy guard (always on). Blocks branch/worktree creation or switching, bulk staging,
# vault-pass access, Ansible/Terraform, force pushes and branch deletion on merge.
# Usage: branch-policy-guard.sh   (PreToolUse shell event JSON on stdin)
set -uo pipefail
event=$(cat)
block() { printf '%s\n' "$*"; printf '%s\n' "$*" >&2; exit 2; }
g='(^|[^[:alnum:]_/-])git([[:space:]]+-C[[:space:]]+[^[:space:]]+)?[[:space:]]+'
grep -Eq -- "${g}(checkout[[:space:]]+(-b|-B|--orphan)|switch|worktree|branch[[:space:]]+(-m|-M|-c|-C|-d|-D|--move|--copy|--delete|[A-Za-z0-9_][^[:space:]\"]*))" <<< "$event" \
  && ! grep -Eq -- "${g}branch[[:space:]]+(--show-current|--list|-a|-v|-vv|-r|--contains|--merged)" <<< "$event" \
  && block 'blocked by branch policy: do not create, switch, rename or delete branches or worktrees; work only in the current branch'
grep -Eq -- "${g}checkout[[:space:]]+[^-[:space:]][^[:space:]\"]*([[:space:]\"]|$)" <<< "$event" \
  && ! grep -Eq -- "${g}checkout[[:space:]]+[^[:space:]\"]+[[:space:]]+--[[:space:]]" <<< "$event" \
  && block 'blocked by branch policy: `git checkout <branch>` is not allowed; use `git checkout -- <file>` or `git restore <file>` for files'
grep -Eq -- "${g}(add[[:space:]]+(-A|--all|\.([[:space:]\"]|$)|-u)|commit[[:space:]]+(-[a-zA-Z]*a[a-zA-Z]*|--all)([[:space:]\"]|$))" <<< "$event" \
  && block 'blocked by branch policy: stage files by path only (no git add -A / . / -u, no commit -a); vault.yml must stay uncommitted'
grep -Fq 'vault-pass' <<< "$event" && block 'blocked: the vault password file is off limits'
grep -Eq -- '(^|[^[:alnum:]_])(ansible|ansible-playbook|terraform)([[:space:]\"]|$)' <<< "$event" && block 'blocked: no Ansible or Terraform from Kiro'
grep -Eq -- "${g}push[^\"]*(--force|-f([[:space:]\"]|$)|--delete|:)" <<< "$event" && block 'blocked: no force push or remote branch deletion'
grep -Eq -- 'gh[[:space:]]+pr[[:space:]]+merge[^"]*(--delete-branch|-d([[:space:]"]|$))' <<< "$event" && block 'blocked: merge without deleting the branch'
exit 0
