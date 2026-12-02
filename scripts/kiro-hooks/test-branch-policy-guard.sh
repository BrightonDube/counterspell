#!/usr/bin/env bash
# Tests for branch-policy-guard.sh
set -u
cd "$(dirname "$0")/../.." || exit 1
fail=0
t() { # expect(0|2) description command
  local want=$1 desc=$2 cmd=$3 got
  printf '{"tool_name":"execute_bash","tool_input":{"command":%s}}' "$(printf '%s' "$cmd" | python3 -c 'import json,sys;print(json.dumps(sys.stdin.read()))')" | bash scripts/kiro-hooks/branch-policy-guard.sh >/dev/null 2>&1
  got=$?
  if [ "$got" = "$want" ]; then echo "ok  $desc"; else echo "FAIL $desc (want $want got $got)"; fail=1; fi
}
t 2 'block checkout -b' 'git checkout -b feature-x'
t 2 'block switch' 'git switch main'
t 2 'block switch -c' 'git switch -c new'
t 2 'block worktree add' 'git worktree add ../x'
t 2 'block branch create' 'git branch new-thing'
t 2 'block branch -m' 'git branch -m other'
t 2 'block checkout branch' 'git checkout main'
t 2 'block add -A' 'git add -A'
t 2 'block add .' 'git add .'
t 2 'block commit -am' 'git commit -am "x"'
t 2 'block vault-pass' 'cat ~/.config/counterspell/vault-pass'
t 2 'block ansible' 'ansible-playbook site.yml'
t 2 'block terraform' 'terraform apply'
t 2 'block force push' 'git push --force origin x'
t 2 'block merge delete-branch' 'gh pr merge 12 --merge --delete-branch'
t 0 'allow branch --show-current' 'git branch --show-current'
t 0 'allow checkout -- file' 'git checkout -- web/src/a.ts'
t 0 'allow add by path' 'git add web/src/lib/a.ts web/src/lib/a.test.ts'
t 0 'allow commit -m' 'git commit -m "dashboard-grimoire-v3 T01: type scale"'
t 0 'allow push branch' 'git push -u origin dashboard-grimoire-v3'
t 0 'allow npm test' 'npm --prefix web run test'
t 0 'allow gh pr merge' 'gh pr merge 12 --merge'
t 0 'allow git status' 'git status --short'
exit $fail
