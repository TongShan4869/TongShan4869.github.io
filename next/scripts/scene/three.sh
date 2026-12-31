#!/bin/sh
# Packs the parts of three.js the scene uses into one file: sh scripts/scene/three.sh (from the folder next, needs the network once)
set -e
here=$(cd "$(dirname "$0")" && pwd); out=$here/../../public/scene/lib/three.module.min.js; tmp=${TMPDIR:-/tmp}/scene-three
mkdir -p "$tmp" && cp "$here/three.js" "$tmp/entry.js" && cd "$tmp" && [ -f package.json ] || npm init -y > /dev/null
npm install --silent three@0.188.0 esbuild@0.28.2
npx esbuild entry.js --bundle --minify --format=esm --legal-comments=inline --outfile="$out"
