#!/bin/bash
# Double-click this in Finder. The first time, it installs and builds, which takes a minute or two.
cd "$(dirname "$0")" || exit 1
stop() { echo; echo "$1"; echo; read -r -p "Press Return to close this window. "; exit 1; }
for p in /opt/homebrew/bin /usr/local/bin "$HOME/.volta/bin"; do [ -x "$p/node" ] && export PATH="$p:$PATH" && break; done
command -v node >/dev/null || stop "Hachure needs Node.js 22 or newer. Install it from https://nodejs.org and double-click this file again."
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ] || stop "Your Node.js is $(node -v). Hachure needs version 22 or newer, from https://nodejs.org."
if [ ! -d node_modules ]; then echo "Installing, first time only."; npm ci || stop "The install did not finish. Check your internet connection and try again."; fi
if [ ! -f dist/index.html ] || [ ! -f dist/node/engine.mjs ]; then echo "Building, first time only."; npm run build || stop "The build did not finish. The lines above say why."; fi
node scripts/serve.mjs --open || stop "Hachure stopped."
