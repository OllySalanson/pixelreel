#!/usr/bin/env bash
# the site stood up afresh for each script, three at a time; this shard's share of them
shard=${1:-1}; of=${2:-1}; here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); chmod -R a+rx "$here"
(cd "$root" && npm ci > /dev/null 2>&1); sudo mkdir -p /srv; sudo ln -sfn "$root" /srv/pixelreel; sudo mkdir -p /srv/tools /srv/notes; sudo cp -r "$here/tools/." /srv/tools/; sudo ln -sfn "$(cd "$root/.." && pwd)/node_modules" /srv/tools/node_modules; sudo chmod -R a+rwX /srv/tools /srv/notes; chmod -R a+rX "$root" "$(dirname "$root")" || true
(cd "$here/rooms" && ls */findings/*.mjs | sed -E 's#/findings/#-#; s#\.mjs$##' | awk -v s="$shard" -v o="$of" 'NR % o == s - 1') > /tmp/list; wc -l < /tmp/list
for l in 0 1 2; do awk -v l=$l 'NR % 3 == l' /tmp/list > /tmp/list$l; cp /tmp/list$l "$VISIT_OUT/"; sudo unshare -m bash "$here/lane.sh" "$here" $l $((9300 + l*10)) "$VISIT_OUT/list$l" "$VISIT_OUT" "$PATH" & done; wait
cat "$VISIT_OUT"/answers-*.txt | awk '{print $2}' | sort | uniq -c
