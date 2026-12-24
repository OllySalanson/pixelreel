# How long the pen's reader takes, as it was and as it is, and its tests
npm ci > /dev/null 2>&1
git show origin/fm/pixelreel-pages-making-pen~1:site/js/reader.js > $RUNNER_TEMP/was.mjs 2>/dev/null || true
node visits/pt.mjs $RUNNER_TEMP/was.mjs
timeout 600 node --test --test-reporter=spec test/whose.test.js test/pen.test.js test/letter-pdf.test.js test/pages.test.js test/feed.test.js test/notes.test.js 2>&1 | grep -v "^ *✔" | tail -n 80
