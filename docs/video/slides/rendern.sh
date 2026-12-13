#!/usr/bin/env bash
# Instagram-Slides (1080×1080) rendern: erst Bildschirmfotos, dann je Slide ein PNG in fertig/slides/.
#   slides/rendern.sh
# Das Konto auf der letzten Slide steht in docs/video/lokal.json ({"konto": "@…"}, nicht im Repository).
set -euo pipefail
HIER="$(cd "$(dirname "$0")" && pwd)"
VIDEOS="$(dirname "$HIER")"
ZIEL="$VIDEOS/fertig/slides"
mkdir -p "$ZIEL"
PROPS="{}"
[ -f "$VIDEOS/lokal.json" ] && PROPS="$(cat "$VIDEOS/lokal.json")"
uv run --project "$VIDEOS" python "$HIER/bilder.py"
cd "$VIDEOS/remotion"
node vorbereiten.mjs --nur-dateien
anzahl=$(npx remotion compositions src/index.ts 2>/dev/null | grep -o "^slide-[0-9]*" | sort -u | wc -l)
for i in $(seq 1 "$anzahl"); do
  npx remotion still src/index.ts "slide-$i" "$ZIEL/slide-$i.png" --props="$PROPS" --log=error
  echo "fertig: $ZIEL/slide-$i.png"
done
