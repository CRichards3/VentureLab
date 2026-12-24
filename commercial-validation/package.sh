#!/usr/bin/env bash
# Writes "Postline.zip" and "Hachure.zip". Keeps the repo's folder names so links inside the documents work.
# usage: bash commercial-validation/package.sh <output folder>
# Build both products first (npm ci && npm run build), and run "npm run collection" in experiments/map-prints for the full-size artwork.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); OUT=$(realpath -m "${1:?output folder}"); PICS="$ROOT/commercial-validation/hachure/etsy-images"
FQ=experiments/fence-quotes; MP=experiments/map-prints; CV=commercial-validation
for f in "$FQ/dist/yard.html" "$FQ/dist/index.html" "$MP/dist/index.html" "$MP/dist-shop/shop.html" "$MP/collection/print-files"; do [ -e "$ROOT/$f" ] || { echo "Missing $f. Build first."; exit 1; }; done
mkdir -p "$OUT"; rm -f "$OUT/Postline.zip" "$OUT/Hachure.zip"; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
SKIP=(-x '*/node_modules/*' '*/.cache/*' '*/__pycache__/*' '*/.DS_Store' '*/.env*' '*.tsbuildinfo' "$FQ/data/*")

mkdir -p "$T/p/Postline" "$T/h/Hachure"
cat > "$T/p/Postline/START HERE.txt" <<'X'
POSTLINE: a fence planner for supply yards

SEE IT NOW, nothing to install
  Open  experiments/fence-quotes/dist/yard.html  in a browser.
  Requests and prices stay in that browser.

RUN IT PROPERLY, with a shared yard desk
  1. Install Node 22 or newer from nodejs.org (once).
  2. In  experiments/fence-quotes  double-click  Start Postline.command
     If macOS blocks it: right-click it, then Open.
  The planner opens at http://localhost:4180

READ
  STARTUP_VALIDATION_MORNING_BRIEFING.md          what we found and what to do
  commercial-validation/postline/sales/README.md  emails, slides, prices, prospects
  commercial-validation/postline/                 research and rivals
  experiments/fence-quotes/CALCULATIONS.md        how the counting works
  experiments/fence-quotes/screenshots/           pictures of every screen

The three yards are invented. Nothing is emailed. No yard has been contacted.
X
cat > "$T/h/Hachure/START HERE.txt" <<'X'
HACHURE: prints of one real place

SEE IT NOW, nothing to install
  Open  experiments/map-prints/dist-shop/shop.html  for the practice shop.
  Open  experiments/map-prints/dist/index.html      for the studio, with the built-in places.

MAKE ANY PLACE
  1. Install Node 22 or newer from nodejs.org (once).
  2. In  experiments/map-prints  double-click  Start Hachure.command
     If macOS blocks it: right-click it, then Open.
  New places need the internet, because the map is fetched when you ask.

LOOK AT
  artwork/       31 finished pieces: print-ready PDF and 300 dpi PNG
  etsy-images/   ten pictures for each of the 12 listings

READ
  STARTUP_VALIDATION_MORNING_BRIEFING.md                 what we found and what to do
  commercial-validation/hachure/sales/ETSY_LISTINGS.md   the 12 listings
  commercial-validation/hachure/sales/                   plan, first five customers, shop help
  commercial-validation/hachure/LICENSING.md             what you may sell
  commercial-validation/hachure/                         research, rivals, costs, brand

Names in the art are invented and the rooms are computer drawings.
The shop takes no payments. Nothing has been listed or sold.
Keep the small credit line on every print. Do not sell the SVG files yet.
X
(cd "$ROOT" && zip -qr "$T/p.zip" OPEN_QUESTIONS.md STARTUP_VALIDATION_MORNING_BRIEFING.md "$FQ" "$CV/postline" "$CV/COMPARISON.md" "$CV/RESEARCH_RULES.md" "${SKIP[@]}")
(cd "$ROOT" && zip -qr "$T/h.zip" OPEN_QUESTIONS.md STARTUP_VALIDATION_MORNING_BRIEFING.md "$MP" "$CV/hachure" "$CV/COMPARISON.md" "$CV/RESEARCH_RULES.md" "${SKIP[@]}" "$MP/collection/print-files/*" "$CV/hachure/etsy-images/*")
(cd "$T/p/Postline" && unzip -q "$T/p.zip"); (cd "$T/h/Hachure" && unzip -q "$T/h.zip")
# the briefing shows pictures of both products, so each download carries the few it needs
cd "$ROOT"; for f in $(grep -o '(experiments/[^)]*\.\(png\|jpg\))' STARTUP_VALIDATION_MORNING_BRIEFING.md | tr -d '()'); do for d in "$T/p/Postline" "$T/h/Hachure"; do mkdir -p "$d/$(dirname "$f")"; cp -n "$f" "$d/$f" 2>/dev/null || true; done; done
cp -r "$ROOT/$MP/collection/print-files" "$T/h/Hachure/artwork"; cp -r "$PICS" "$T/h/Hachure/etsy-images"
(cd "$T/p" && zip -qr "$OUT/Postline.zip" Postline); (cd "$T/h" && zip -qr -n .png:.jpg:.webp:.pdf "$OUT/Hachure.zip" Hachure)
ls -lh "$OUT"/*.zip
