#!/bin/sh
# Rebuilds the three landing pictures from real output: two pages of the sample comparison PDF and the app on a phone.
# Needs pdftoppm, ImageMagick and a global Playwright. Order: npm test (writes fixtures/pdf) -> npm run build -> this -> npm run build
set -e; cd "$(dirname "$0")/.."; T=$(mktemp -d)
pdftoppm -r 110 -f 1 -l 1 -png fixtures/pdf/sample-comparison.pdf "$T/a"; pdftoppm -r 110 -f 2 -l 2 -png fixtures/pdf/sample-comparison.pdf "$T/b"
convert "$T"/a*.png -colors 128 -strip fixtures/report-summary.png; convert "$T"/b*.png -quality 82 -strip fixtures/report-pair.jpg
node scripts/phone-shot.cjs "$T/p.png"; convert "$T/p.png" -quality 82 -strip fixtures/app-room.jpg; rm -r "$T"; ls -la fixtures/*.png fixtures/*.jpg
