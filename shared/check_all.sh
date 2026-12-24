#!/usr/bin/env bash
# Unit tests for every project in parallel, then browser checks two at a time. Exit code 1 if anything fails.
cd "$(dirname "$0")/.." || exit 1
OUT=${OUT:-$(mktemp -d)}; mkdir -p "$OUT"; ALL="backyard-studio fence-quotes inspection-reports map-prints product-video water-reports"
dir() { [ "$1" = content-studio ] && echo content-studio || echo "experiments/$1"; }
one() { local kind=$1 p=$2; (cd "$(dir "$p")" && { [ -d node_modules ] || npm ci --silent; } && if [ "$kind" = smoke ]; then npm run smoke; else npm test; fi) >"$OUT/$p.$kind.log" 2>&1 && echo "PASS $p $kind" || { echo "FAIL $p $kind (see $OUT/$p.$kind.log)"; return 1; }; }
export -f one dir; export OUT
printf '%s\n' $ALL content-studio | xargs -P 3 -I{} bash -c 'one unit {}'; a=$?
printf '%s\n' $ALL | xargs -P 2 -I{} bash -c 'one smoke {}'; b=$?
echo "logs: $OUT"; exit $((a || b))
