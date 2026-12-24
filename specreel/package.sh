#!/bin/bash
# bash package.sh <folder with finished films> <output folder> : the ZIPs to hand over. Films are not kept in git, so keep these.
set -e; cd "$(dirname "$0")"; M=$(realpath "$1"); mkdir -p "$2"; O=$(realpath "$2"); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
z() { (cd "$T" && rm -f "$O/$1.zip" && zip -qr ${3:--9} "$O/$1.zip" "$2"); }
mkdir -p "$T/specreel-ads/before-and-after" "$T/specreel-ads-other-shapes" "$T/specreel-ads/stills"; cp "$M"/*-9x16.mp4 "$T/specreel-ads/"; for f in "$M"/*.mp4; do case $f in *-9x16.mp4|*.tmp.mp4) ;; *) cp "$f" "$T/specreel-ads-other-shapes/";; esac; done
cp "$M"/*-9x16-still-*.jpg "$T/specreel-ads/stills/"; NODE_PATH=$(npm root -g) node portfolio/before-after.cjs "$M" "$T/specreel-ads/before-and-after" >/dev/null; cp portfolio/CREDITS.md "$T/specreel-ads/"; cp portfolio/CREDITS.md "$T/specreel-ads-other-shapes/"
z specreel-ads specreel-ads -1; z specreel-ads-other-shapes specreel-ads-other-shapes -1
cp -r site/www "$T/specreel-website"; z specreel-website specreel-website
mkdir -p "$T/specreel-app"; git ls-files studio portfolio | while read -r f; do mkdir -p "$T/specreel-app/$(dirname "$f")"; cp "$f" "$T/specreel-app/$f"; done; z specreel-app-source specreel-app
mkdir -p "$T/specreel-sales"; cp sales/*.md business/PRICING.md business/model.xlsx "$T/specreel-sales/"; z specreel-sales-materials specreel-sales
mkdir -p "$T/specreel-prospects"; cp sales/prospects.xlsx sales/prospects.csv "$T/specreel-prospects/"; z specreel-prospects specreel-prospects
mkdir -p "$T/specreel-brand"; cp brand/*.svg brand/*.png brand/README.md "$T/specreel-brand/"; cp site/www/fonts/* "$T/specreel-brand/"; z specreel-brand specreel-brand
mkdir -p "$T/specreel-documentation"; cp ../SPECREEL_MORNING_BRIEFING.md README.md PROGRESS.md docs/*.md research/* portfolio/CREDITS.md "$T/specreel-documentation/"; cp studio/README.md "$T/specreel-documentation/APP_GUIDE.md"; z specreel-documentation specreel-documentation
ls -la "$O"
