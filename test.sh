#!/bin/bash
# Baut eine App und führt alle Tests aus:  ./test.sh [app] [--shots] [--webkit]     (Standard: z0_demo)
# Umgebung: PW_PATH = Pfad zum playwright-Modul, CHROME_PATH = Chromium (optional).
cd "$(dirname "$0")" || exit 1
app=z0_demo; flags=()
for a in "$@"; do case "$a" in --*) flags+=("$a");; *) app="$a";; esac; done
[ -f tests/env.local.sh ] && . tests/env.local.sh
export PW_PATH=${PW_PATH:-playwright}
set -e
python3 build.py "$app" --scorm
node tests/core.test.js | tail -1
node tests/learningview.test.js | tail -1
node "apps/$app/tasks.test.js" | tail -1
python3 tests/check_dist.py
node "tests/e2e_$app.js" "${flags[@]}"
