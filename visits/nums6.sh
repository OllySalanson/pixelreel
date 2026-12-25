# What the letters are about is never under the pen: 126 letters, and every number to ring, day, sum and hour after every word
npm ci > /dev/null 2>&1
node visits/never.mjs "$PWD" | head -14
node visits/hard.mjs "$VISIT_OUT" > all64.txt; grep "photos" all64.txt
for f in visits/pl-s*.json; do node scripts/reader/count.mjs $f photos=1 numbers=say | grep "a number on" || true; done
