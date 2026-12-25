# The pen's tests, and how long its reader takes
npm ci > /dev/null 2>&1
npx eslint site/js scripts/reader test service || true
node visits/pt.mjs
timeout 900 node --test --test-reporter=spec test/whose.test.js test/pen.test.js test/letter-pdf.test.js test/pages.test.js test/feed.test.js test/notes.test.js test/hygiene.test.js test/changes.test.js > $RUNNER_TEMP/t.txt 2>&1 || true
grep "^ℹ\|✖\|^test at" $RUNNER_TEMP/t.txt | cut -c1-220 | sort -u
grep -A14 "^✖" $RUNNER_TEMP/t.txt | grep -v "Function:" | cut -c1-300 | tail -n 150
