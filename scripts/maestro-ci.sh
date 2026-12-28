#!/usr/bin/env bash
# Runs the Maestro flows and turns failures into GitHub annotations, which are readable without the log.
set -uo pipefail
root=$PWD
results="$root/maestro-results"
mkdir -p "$results/screens"
cd "$results/screens"
maestro test --debug-output "$results/debug" "$root/.maestro" 2>&1 | tee "$results/maestro.log"
code=${PIPESTATUS[0]}
if [ "$code" -ne 0 ]; then node "$root/scripts/maestro-report.mjs" "$results/debug" "$results/maestro.log"; fi
exit "$code"
