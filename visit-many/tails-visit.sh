#!/usr/bin/env bash
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); cd "$root"; [ -e node_modules/playwright ] || npm ci > /tmp/ci.log 2>&1 || tail -5 /tmp/ci.log
port=9500; pids=(); sites=()
for sha in $(cat "$here/tails.txt"); do git fetch -q --depth 1 origin "$sha" && git worktree add -q --detach "/tmp/w$port" "$sha" && ln -s "$root/node_modules" "/tmp/w$port/node_modules" || exit 1
  mkdir -p "/tmp/t$port"; (cd "/tmp/w$port" && TMPDIR=/tmp/t$port PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_PACE=0.3 exec node scripts/flow-stand.mjs $port > "/tmp/$port.log" 2>&1) & pids+=($!)
  for _ in $(seq 1 200); do curl -sf -o /dev/null "http://localhost:$port/" && break; sleep 0.5; done; sites+=("http://localhost:$port"); port=$((port + 100)); done
cp "$here/tails.mjs" scripts/tails.mjs; timeout 400 node scripts/tails.mjs "$VISIT_OUT" "${sites[@]}" 2>&1 | tail -60 | tee "$VISIT_OUT/looks.txt"; kill "${pids[@]}"; exit 0
