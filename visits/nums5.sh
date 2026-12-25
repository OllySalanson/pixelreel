# The hard photographs once more, on the rule as it is now
npm ci > /dev/null 2>&1
node visits/hard.mjs "$VISIT_OUT" > all64.txt; grep "photos" all64.txt; grep "flat" all64.txt
for f in visits/pl-s1.json visits/pl-s10.json; do node scripts/reader/count.mjs $f photos=1 numbers=say | grep "a number on"; done
