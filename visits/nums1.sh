# The numbers on 110 letters written by eleven others, and the 64 hard photographs
npm ci > /dev/null 2>&1
node scripts/reader/count.mjs test/fixtures/letters.json photos=6 | tail -n 6
node visits/hard.mjs "$VISIT_OUT" | tail -n 90
for f in visits/pl-s*.json; do node scripts/reader/count.mjs $f photos=1 numbers=say; done
