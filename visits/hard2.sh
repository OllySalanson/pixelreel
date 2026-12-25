# The black pen on the hardest letters there are, and on the letters of the tests
npm ci > /dev/null 2>&1
node visits/hard.mjs "$VISIT_OUT"
node scripts/reader/count.mjs test/fixtures/letters.json photos=6 | tail -n 14
node --test --test-reporter=spec test/whose.test.js test/pen.test.js test/letter-pdf.test.js 2>&1 | tail -n 60
