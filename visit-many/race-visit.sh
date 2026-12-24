#!/usr/bin/env bash
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); cd "$root"; [ -e node_modules/playwright ] || npm ci > /tmp/ci.log 2>&1 || tail -5 /tmp/ci.log
args=(); port=9500; pids=()
for one in $(cat "$here/race.txt"); do name=${one%%=*}; sha=${one##*=}
  git fetch -q --depth 1 origin "$sha" && git worktree add -q --detach "/tmp/$name" "$sha" && ln -s "$root/node_modules" "/tmp/$name/node_modules" || exit 1
  mkdir -p "/tmp/t-$name"; (cd "/tmp/$name" && TMPDIR=/tmp/t-$name PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_PACE=0.3 exec node scripts/flow-stand.mjs $port > "/tmp/$name.log" 2>&1) & pids+=($!)
  for _ in $(seq 1 200); do curl -sf -o /dev/null "http://localhost:$port/" && break; sleep 0.5; done; args+=("$name=http://localhost:$port"); port=$((port + 100))
done
cp "$here/race.mjs" scripts/race.mjs; timeout 480 node scripts/race.mjs "${args[@]}" 2>&1 | tail -30 | tee "$VISIT_OUT/looks.txt"; kill "${pids[@]}"; exit 0
