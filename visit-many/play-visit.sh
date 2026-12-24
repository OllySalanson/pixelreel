#!/usr/bin/env bash
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); cd "$root"; [ -e node_modules/playwright ] || npm ci > /tmp/ci.log 2>&1 || tail -5 /tmp/ci.log
WAS=$(cat "$here/was"); git fetch -q --depth=1 origin "$WAS" || echo "no fetch"; rm -rf /tmp/was; git worktree add -f /tmp/was "$WAS" > /dev/null 2>&1 || echo "no worktree"; ln -s "$root/node_modules" /tmp/was/node_modules
go() { ( cd "$1"; mkdir -p "/tmp/t$2"; TMPDIR=/tmp/t$2 PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_PACE=0.3 node scripts/flow-stand.mjs $2 > /tmp/$2.log 2>&1 & echo $! > /tmp/$2.pid; for _ in $(seq 1 200); do curl -sf -o /dev/null http://localhost:$2/ && break; sleep 0.5; done ); cp "$here/play.mjs" "$root/scripts/play.mjs"; timeout 200 node "$root/scripts/play.mjs" http://localhost:$2 "$VISIT_OUT" "$3"; kill $(cat /tmp/$2.pid); sleep 1; }
go "$root" 9500 eighteen; go /tmp/was 9600 seventeen; exit 0
