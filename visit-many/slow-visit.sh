#!/usr/bin/env bash
# a reel's page while it is waited for, with the change and without it
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); cd "$root"
npm ci > /tmp/ci.log 2>&1 || { tail -5 /tmp/ci.log; exit 1; }
was=$(cat "$here/without.txt"); git fetch -q --depth 1 origin "$was"; git worktree add -q /tmp/was "$was"; ln -s "$root/node_modules" /tmp/was/node_modules
pids=""; stand() { mkdir -p "/tmp/t$2"; (cd "$1" && TMPDIR="/tmp/t$2" PIXELREEL_FLOW_READY=0 PIXELREEL_FLOW_PACE=$3 exec node scripts/flow-stand.mjs "$2") > "/tmp/$2.log" 2>&1 & pids="$pids $!"; }
stand "$root" 9500 1; stand "$root" 9600 10; stand /tmp/was 9700 1; stand /tmp/was 9800 10
for p in 9500 9600 9700 9800; do for _ in $(seq 1 200); do curl -sf -o /dev/null "http://localhost:$p/" && break; sleep 0.5; done; done
grep -c askAgainIn site/js/watch.js /tmp/was/site/js/watch.js > "$VISIT_OUT/which.txt" || true
cp "$here/slow-walk.mjs" scripts/slow-walk.mjs; timeout 1200 node scripts/slow-walk.mjs http://localhost:9500 http://localhost:9600 http://localhost:9700 http://localhost:9800 "$VISIT_OUT" > "$VISIT_OUT/walk.txt" 2>&1 || echo "ended $?" >> "$VISIT_OUT/walk.txt"
for p in 9500 9600 9700 9800; do tail -n 30 "/tmp/$p.log" > "$VISIT_OUT/$p.log"; done; kill $pids 2>/dev/null || true; exit 0
