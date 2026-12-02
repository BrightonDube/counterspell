#!/usr/bin/env bash
# Spec-phase guard. Active only when KIRO_SPEC_PHASE=1.
# Usage: spec-phase-guard.sh write|shell   (event JSON on stdin)
# write: blocks writes outside the spec, steering, KIRO_USAGE and kiro-log paths.
# shell: blocks git history changes and deploy commands.
set -euo pipefail

mode=${1:-write}
event=$(cat)

# Hooks may not inherit the caller's environment, so a marker file also activates the guard.
marker="${HOME:-/nonexistent}/.kiro/spec-phase.on"
if [[ "${KIRO_SPEC_PHASE:-}" != 1 && ! -f "$marker" ]]; then
  exit 0
fi
printf '%s %s\n' "$(date -u +%FT%TZ)" "$mode" >> "${HOME:-/tmp}/.kiro/spec-phase-guard.log" 2>/dev/null || true
spec="${KIRO_SPEC_NAME:-}"
if [[ -z "$spec" && -f "$marker" ]]; then
  spec=$(tr -cd 'A-Za-z0-9._-' < "$marker")
fi
spec=${spec:-dashboard-grimoire-v3}

say_block() {
  printf '%s\n' "$*"
  printf '%s\n' "$*" >&2
  exit 2
}

if [[ "$mode" == write ]]; then
  paths=''
  if command -v jq >/dev/null 2>&1; then
    paths=$(printf '%s' "$event" | jq -r '.. | objects | to_entries[]? | select(.key | test("^(path|filePath|target|uri)$"; "i")) | .value | strings' 2>/dev/null || true)
  fi
  if [[ -z "$paths" ]]; then
    # Without jq, fall back to the raw event text. Fail closed: a write with no
    # readable path is blocked.
    say_block 'blocked: spec phase allows writes only to spec, steering, KIRO_USAGE and kiro-log paths (no path found)'
  fi
  while IFS= read -r path; do
    [[ -z "$path" ]] && continue
    # Normalise a leading ./ and reject parent-directory escapes.
    p=${path#"$(pwd)/"}
    p=${p#./}
    case "$p" in
      *..*) say_block "blocked: spec phase refuses write path with '..': $path" ;;
    esac
    case "$p" in
      .kiro/specs/"$spec"/*|.kiro/steering/*|docs/KIRO_USAGE.md|docs/kiro-log/*) ;;
      *) say_block "blocked: spec phase allows writes only to .kiro/specs/$spec/, .kiro/steering/, docs/KIRO_USAGE.md and docs/kiro-log/ (got $path)" ;;
    esac
  done <<< "$paths"
  exit 0
fi

if [[ "$mode" == shell ]]; then
  if grep -Eq -- '(^|[^[:alnum:]_])git[[:space:]]+(commit|push|merge|rebase|reset|checkout|switch|stash)([[:space:]]|"|$)' <<< "$event"; then
    say_block 'blocked: spec phase forbids git commit, push, merge, rebase, reset, checkout, switch and stash'
  fi
  if grep -Eq -- '(^|[^[:alnum:]_])(ansible|ansible-playbook)([[:space:]]|"|$)|docker[[:space:]]+compose|scripts/deploy' <<< "$event"; then
    say_block 'blocked: spec phase forbids deploy commands (ansible, docker compose, scripts/deploy)'
  fi
  exit 0
fi

exit 0
