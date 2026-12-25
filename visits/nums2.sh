# What of theirs the pen leaves bare, on the same letters
npm ci > /dev/null 2>&1
node visits/hard.mjs "$VISIT_OUT" | tail -n 12
for f in visits/pl-s*.json; do node scripts/reader/count.mjs $f photos=1 numbers=say; done
