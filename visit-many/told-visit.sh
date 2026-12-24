#!/usr/bin/env bash
# every thing in every place: how much of it is told from what is behind it
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); cd "$root"; [ -e node_modules/@napi-rs/canvas ] || npm ci > /tmp/ci.log 2>&1 || tail -5 /tmp/ci.log
(while sleep 20; do free -m | sed -n 2p; done) &
python3 "$here/hook.py" "$root/src/stage.js"; timeout 1700 node "$here/told.mjs" "$root" "$VISIT_OUT" || echo "it stopped, $?"; head -12 "$VISIT_OUT/told.txt"; ls -la "$VISIT_OUT"; exit 0
