#!/usr/bin/env bash
# Writes ../venture-lab-videos.zip (or the path you give) with every finished film and its timed script.
# Unzip it in the top folder of a checkout and each file returns to its place.
set -e; cd "$(dirname "$0")/.."; Z=$(realpath -m "${1:-../venture-lab-videos.zip}"); T=$(mktemp -d)
find content-studio/renders experiments/product-video/renders -maxdepth 1 \( -name '*.mp4' -o -name '*.srt' \) | sort | zip -q -0 "$T/v.zip" -@
mv "$T/v.zip" "$Z"; rmdir "$T"; ls -lh "$Z"
