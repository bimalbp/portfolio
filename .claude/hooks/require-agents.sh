#!/usr/bin/env bash
# Stop hook: when Claude is about to finish a turn and code has changed since the
# last review, block once and remind it to run the four project agents (CLAUDE.md).
#
#   (no args)        hook mode: reads the Stop hook JSON on stdin
#   --mark-reviewed  record the current code state as reviewed (run after the agents pass)
#
# "Code" = everything the agents care about; docs and screenshot baselines are excluded
# so the agents' own edits (ARCHITECTURE.md, baselines) don't trigger another round.

set -euo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel)}"

STATE=.claude/.agents-reviewed
PATHS=(src tests scripts sst.config.ts next.config.ts playwright.config.ts package.json tsconfig.json)
EXCLUDE=(':(exclude)tests/visual/*-snapshots/*')

fingerprint() {
  {
    git diff HEAD -- "${PATHS[@]}" "${EXCLUDE[@]}" 2>/dev/null
    git ls-files --others --exclude-standard -- "${PATHS[@]}" "${EXCLUDE[@]}" 2>/dev/null |
      while IFS= read -r f; do printf '%s\n' "$f"; cat -- "$f" 2>/dev/null; done
  } | shasum | cut -d' ' -f1
}

has_changes() {
  ! git diff --quiet HEAD -- "${PATHS[@]}" "${EXCLUDE[@]}" 2>/dev/null ||
    [ -n "$(git ls-files --others --exclude-standard -- "${PATHS[@]}" "${EXCLUDE[@]}" 2>/dev/null)" ]
}

if [ "${1:-}" = "--mark-reviewed" ]; then
  fingerprint > "$STATE"
  echo "Recorded the current code state as reviewed."
  exit 0
fi

input=$(cat)
# Already continuing because of this hook: let Claude stop (never loop).
if [ "$(printf '%s' "$input" | jq -r '.stop_hook_active // false')" = "true" ]; then exit 0; fi

has_changes || exit 0
current=$(fingerprint)
[ -f "$STATE" ] && [ "$(cat "$STATE")" = "$current" ] && exit 0

jq -n --arg reason "Code changed since the last review. Per CLAUDE.md, before finishing: launch the code-reviewer, architecture-keeper, e2e-tester and visual-tester agents in parallel (one message), fix every real issue they report and re-run the relevant agents until clean, then run \`.claude/hooks/require-agents.sh --mark-reviewed\` and include each agent's result in your summary. If this turn changed no behaviour that needs review, say why and run --mark-reviewed instead." \
  '{decision: "block", reason: $reason}'
