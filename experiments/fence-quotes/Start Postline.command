#!/bin/bash
# Double-click on a Mac. Builds Postline the first time, starts it on this computer and opens it in your browser.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then echo "Postline needs Node.js 22 or newer. Get it from https://nodejs.org, then double-click this again."; read -r -p "Press Return to close."; exit 1; fi
if [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then echo "Your Node.js is $(node -v). Postline needs version 22 or newer: https://nodejs.org"; read -r -p "Press Return to close."; exit 1; fi
[ -f dist/yard.html ] && [ -f dist/engine.mjs ] || { [ -d node_modules ] || npm ci || { read -r -p "The install failed. Press Return to close."; exit 1; }; npm run build:yard || { read -r -p "The build failed. Press Return to close."; exit 1; }; }
PORT="${PORT:-4180}"; (sleep 1; open "http://localhost:$PORT") &
PORT="$PORT" node server/server.mjs
