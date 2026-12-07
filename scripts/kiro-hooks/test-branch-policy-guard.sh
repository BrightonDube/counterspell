#!/usr/bin/env bash
# Tests for branch-policy-guard.sh
set -u
cd "$(dirname "$0")/../.." || exit 1
fail=0
# The tests use a fixture allow file, so they do not depend on the live scripts/kiro-hooks/branch-allow.txt.
fixture=$(mktemp)
trap 'rm -f "$fixture"' EXIT
cat > "$fixture" <<'EOF'
# fixture
create-branch fix/catalogue-quality-overhaul
remove-worktree counterspell-wt-chess-bot-v3
remove-worktree counterspell-wt-workspace-v3
EOF
t() { # expect(0|2) description command   (ALLOW=<file> overrides the fixture for one call)
  local want=$1 desc=$2 cmd=$3 got
  printf '{"tool_name":"execute_bash","tool_input":{"command":%s}}' "$(printf '%s' "$cmd" | python3 -c 'import json,sys;print(json.dumps(sys.stdin.read()))')" | BRANCH_ALLOW_FILE="${ALLOW:-$fixture}" bash scripts/kiro-hooks/branch-policy-guard.sh >/dev/null 2>&1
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
# Exceptions listed in the allow file (Brighton, 7 Dec 2026): one named new branch per repo, two named worktree removals.
t 0 'allow creating the one named branch' 'git switch -c fix/catalogue-quality-overhaul'
t 0 'allow the named branch with a start point' 'git switch -c fix/catalogue-quality-overhaul origin/main'
t 0 'allow the named branch in another repo with -C' 'git -C ~/code/counterspell-packs-private switch -c fix/catalogue-quality-overhaul origin/main'
t 0 'allow checkout -b of the named branch' 'git checkout -b fix/catalogue-quality-overhaul'
t 2 'block any other new branch' 'git switch -c fix/other-thing'
t 2 'block a name that only starts with the allowed one' 'git switch -c fix/catalogue-quality-overhaul-2'
t 2 'block a second create chained after the allowed one' 'git switch -c fix/catalogue-quality-overhaul && git switch -c sneaky'
t 2 'block deleting the allowed branch' 'git branch -D fix/catalogue-quality-overhaul'
t 2 'block switching to an existing branch by name' 'git switch fix/catalogue-quality-overhaul'
ALLOW=/nonexistent t 2 'block the named branch when no allow file exists' 'git switch -c fix/catalogue-quality-overhaul'
t 0 'allow removing a listed worktree' 'git worktree remove ../counterspell-wt-chess-bot-v3'
t 0 'allow removing the other listed worktree' 'git worktree remove ../counterspell-wt-workspace-v3'
t 2 'block removing an unlisted worktree' 'git worktree remove ../counterspell-wt-deploy-ops'
t 2 'block removing a listed worktree by force' 'git worktree remove --force ../counterspell-wt-chess-bot-v3'
t 2 'block adding a worktree even when its name is listed' 'git worktree add ../counterspell-wt-chess-bot-v3'
t 2 'block a path that only ends with a listed name' 'git worktree remove ../not-counterspell-wt-chess-bot-v3'
exit $fail
