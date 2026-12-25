#!/usr/bin/env bash
# the whole suite as ci.yml runs it, and beside it the scripts that count what any frightened sentence is told, against the site as it is live
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); cd "$root"
(git fetch -q --depth 1 origin 9b85c9a2267aac70488e3ec9aec509003a622a1a 2>/dev/null || git fetch -q --depth 50 origin main) ; git worktree add -q /tmp/live 9b85c9a2 2>&1 | tail -1
npm ci > /tmp/ci.log 2>&1 || tail -5 /tmp/ci.log
{ node "$here/proof/break-it.mjs" "$root"; echo "== lost since live"; node "$here/proof/1233-what-999-loses.mjs" /tmp/live "$root"; echo "== dangers"; node "$here/proof/1259-dangers.mjs" "$root" "$here/proof/1259-ordinary.txt" "$here/proof/1259-danger.txt"; } > "$VISIT_OUT/proof.txt" 2>&1 &
git rev-parse -q --verify HEAD~1 > /dev/null || git fetch -q --deepen=1   # GitHub gives a visit its last commit only
rm -rf /tmp/clean && git worktree add -q /tmp/clean HEAD~1 && ln -s "$root/node_modules" /tmp/clean/node_modules
command -v ffmpeg > /dev/null || sudo timeout 200 sh -c 'apt-get update && apt-get install -y --no-install-recommends ffmpeg' > /tmp/ff.log 2>&1
cd /tmp/clean || { echo "THE SUITE NEVER RAN: no /tmp/clean" | tee "$VISIT_OUT/suite.txt"; exit 1; }
npm run lint > "$VISIT_OUT/lint.txt" 2>&1; echo "lint ended $?" > "$VISIT_OUT/suite.txt"
npm test > /tmp/suite.log 2>&1; echo "suite ended $?" >> "$VISIT_OUT/suite.txt"; grep -E '^# (tests|pass|fail|cancelled|skipped)' /tmp/suite.log >> "$VISIT_OUT/suite.txt"; grep -n '^ *not ok' /tmp/suite.log | head -30 >> "$VISIT_OUT/suite.txt"
npm run check -- --recorded > /tmp/check.log 2>&1; echo "reels check ended $?" >> "$VISIT_OUT/suite.txt"
wait; cat "$VISIT_OUT/suite.txt"; exit 0
