#!/bin/bash
# Baut eine App und führt ihre Tests aus:  ./test.sh [app] [--shots] [--webkit] [--kern]     (Standard: k0_demo)
#   --kern     zusätzlich die Tests des Kerns: Hefte (tests/heft.test.js), Regal, Übersicht, Kursbaukasten, LearningView, Link/QR (gegen das Test-Regal), Rasterwelt, Blockeditor,
#              QR-Encoder gegen die Python-Bibliothek qrcode (falls installiert)
#   --webkit   Browser-Tests auch in WebKit (Safari-Engine), nicht nur in Chromium
# Umgebung: PW_PATH = Pfad zum playwright-Modul, CHROME_PATH = Chromium, WEBKIT_PATH = WebKit-Startskript (optional).
cd "$(dirname "$0")" || exit 1
app=k0_demo; flags=(); kern=0; webkit=()
for a in "$@"; do case "$a" in --kern) kern=1;; --webkit) flags+=("$a"); webkit=(--webkit);; --*) flags+=("$a");; *) app="$a";; esac; done
[ -f tests/env.local.sh ] && . tests/env.local.sh
export PW_PATH=${PW_PATH:-playwright}
set -eo pipefail      # sonst verschluckt „| tail -1“ den Fehlercode eines Tests
python3 build.py "$app" --scorm
python3 build.py --index
node tests/core.test.js | tail -1
node tests/store.test.js | tail -1
node tests/preset.test.js | tail -1
node tests/baukasten.test.js | tail -1
node tests/learningview.test.js | tail -1
python3 tests/standards_test.py | tail -1
node tests/interp.test.js | tail -1
node tests/grid.test.js | tail -1
node tests/blocks.test.js | tail -1
node tests/buehne.test.js | tail -1
node "apps/$app/tasks.test.js" | tail -1
python3 tests/check_dist.py
node "tests/e2e_$app.js" "${flags[@]}"
if [ "$kern" = 1 ]; then
  python3 -c 'import qrcode' 2>/dev/null && python3 tests/qr_vergleich.py | tail -1
  node tests/heft.test.js | tail -1
  for t in regal index baukasten learningview link grid blocks; do
    if [ "$t" = link ] || [ "$t" = grid ] || [ "$t" = blocks ]; then node "tests/e2e_$t.js" "${webkit[@]}" | tail -1; continue; fi      # starten WebKit selbst (e2e_lib)
    node "tests/e2e_$t.js" | tail -1
    if [ ${#webkit[@]} -gt 0 ]; then node "tests/e2e_$t.js" --webkit | tail -1; fi
  done
fi
