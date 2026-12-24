#!/usr/bin/env bash
# the tests of a reel that failed at once, on the page as it was and as it is mended
root=$(cd "$(dirname "$0")/.." && pwd); cd "$root"; npm ci > /tmp/ci.log 2>&1 || tail -5 /tmp/ci.log
run() { node --test --test-reporter=tap test/failed-moment.test.js > /tmp/t.log 2>&1; echo "== $1: ended $?"; grep -E '^(not )?ok|^# (tests|pass|fail)' /tmp/t.log; }
{ run "as it was"; cp visit-many/proof/watch-mended.js site/js/watch.js; run "mended"; } | tee "$VISIT_OUT/proof.txt"; exit 0
