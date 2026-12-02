#!/usr/bin/env bash
# Build the web half of the hosted prototype into dist-prototype/: the
# dashboard in review mode (mock data, no sign-in) with the /prototype/web/
# base path.
#
# The docs site hosts the prototype at https://docs.air-iq.net/prototype/.
# Each release attaches this folder as prototype-web-vX.Y.Z.tar.gz, and the
# docs' `make prototype:sync` downloads it next to the app's mobile half and
# the switch page (docs/public/prototype/index.html).
#
# GitHub Pages has no rewrites, so every page the prototype links to gets its
# own copy of index.html: the fixed routes, plus each review monitor's pages.
set -euo pipefail

cd "$(dirname "$0")/.."
OUT="${OUT:-dist-prototype}"

echo "==> Building the web prototype into $OUT"
npx vite build --mode review --base=/prototype/web/ --outDir "$OUT" --emptyOutDir

echo "==> Adding a page for each route"
routes="app app/account map public sign-in sign-up playground version"
for id in $(grep -rhoE '[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}' src/review | sort -u); do
	routes="$routes app/devices/$id app/devices/$id/settings devices/$id public/devices/$id"
done
for route in $routes; do
	mkdir -p "$OUT/$route"
	cp "$OUT/index.html" "$OUT/$route/index.html"
done

# The switch page on the docs site loads web/tokens.css, so its colors match
# this build.
cp src/styles/tokens.css "$OUT/tokens.css"

echo "==> Web prototype ready in $OUT"
