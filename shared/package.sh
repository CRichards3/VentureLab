#!/usr/bin/env bash
# Writes ../venture-lab.zip (or the path you give) without dependencies, build caches, git history or secrets.
set -e; cd "$(dirname "$0")/../.."; Z=$(realpath -m "${1:-venture-lab.zip}"); rm -f "$Z"
zip -qr "$Z" venture-lab -x '*/node_modules/*' '*/dist/*' 'venture-lab/.git/*' '*/.env*' '*.whl' '*/__pycache__/*' '*.zip' '*/.vite/*' '*/.DS_Store' 'venture-lab/content-studio/renders/stills/*'
ls -lh "$Z"
