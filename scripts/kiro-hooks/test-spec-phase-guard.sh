#!/usr/bin/env bash
# Regression checks for scripts/kiro-hooks/spec-phase-guard.sh.
# Run from the repository root: bash scripts/kiro-hooks/test-spec-phase-guard.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
HOOK=scripts/kiro-hooks/spec-phase-guard.sh
fail=0

# expect WANT NAME MODE ENV_VALUE EVENT
# ENV_VALUE is the KIRO_SPEC_PHASE value ("" means unset).
expect() {
  local want=$1 name=$2 mode=$3 phase=$4 data=$5
  local out rc
  set +e
  if [[ -z "$phase" ]]; then
    out=$(env -u KIRO_SPEC_PHASE bash "$HOOK" "$mode" <<< "$data" 2>&1)
  else
    out=$(env KIRO_SPEC_PHASE="$phase" bash "$HOOK" "$mode" <<< "$data" 2>&1)
  fi
  rc=$?
  set -e
  if [[ "$rc" -ne "$want" ]]; then
    printf 'FAIL %s: exit %s want %s out=%s\n' "$name" "$rc" "$want" "$out"
    fail=1
  elif [[ "$want" -eq 2 && "$out" != blocked:* ]]; then
    printf 'FAIL %s: blocked without a blocked: reason out=%s\n' "$name" "$out"
    fail=1
  else
    printf 'ok  %s\n' "$name"
  fi
}

# Inactive without the environment variable: everything passes.
expect 0 "inactive without KIRO_SPEC_PHASE (web write)" write "" '{"path":"web/src/routes/dashboard/+page.svelte","content":"x"}'
expect 0 "inactive without KIRO_SPEC_PHASE (git commit)" shell "" '{"command":"git commit -m wip"}'

# Active: writes limited to the spec, steering, KIRO_USAGE and kiro-log.
expect 0 "allow spec write" write 1 '{"path":".kiro/specs/dashboard-grimoire-v3/tasks.md","content":"x"}'
expect 2 "block web write" write 1 '{"path":"web/src/routes/dashboard/+page.svelte","content":"x"}'
expect 2 "block parent-directory escape" write 1 '{"path":".kiro/steering/../../web/x.ts","content":"x"}'

# Active: git history changes and deploy commands are blocked.
expect 2 "block git commit" shell 1 '{"command":"git commit -m wip"}'
expect 0 "allow git status" shell 1 '{"command":"git status"}'
expect 2 "block deploy command" shell 1 '{"command":"ansible-playbook site.yml"}'

if [[ "$fail" -ne 0 ]]; then
  echo "spec-phase-guard tests failed"
  exit 1
fi
echo "all spec-phase-guard tests passed"
