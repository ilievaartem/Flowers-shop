#!/usr/bin/env bash
# Runs the Maestro flows and turns failures into GitHub annotations, which are readable without the log.
set -uo pipefail
root=$PWD
mkdir -p maestro-results/screens
cd maestro-results/screens
maestro test --debug-output "$root/maestro-results/debug" "$root/.maestro" 2>&1 | tee "$root/maestro-results/maestro.log"
code=${PIPESTATUS[0]}
if [ "$code" -ne 0 ]; then
  # %0A is how an annotation spells a line break.
  summary=$(grep -E "Failed|FAILED|Assertion|not found|Error|Exception" "$root/maestro-results/maestro.log" | tail -25 | sed 's/%/%25/g' | awk '{printf "%s%%0A", $0}')
  echo "::error title=Maestro::${summary:-see maestro.log}"
fi
exit "$code"
