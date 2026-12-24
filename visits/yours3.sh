# Your reels three ways, each a stand of its own: 8791 today's, 8792 the shelf and its months, 8793 one sheet by months
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0
git fetch -q origin main; base=origin/main
for v in today sheet; do mkdir -p ../$v; cp -r . ../$v/; done
(cd ../today && git checkout -q $base -- site service scripts src)
(cd ../sheet && sed -i 's/SHELF = 13, SHELF_ALL = 25/SHELF = 0, SHELF_ALL = 0/; s/tin.open = opened.has(month);/tin.open = true;/; s/month === monthOf(reels\[SHELF - 1\])/false/; s/!sought \&\& item === all\[0\]/false/' site/js/mine.js && cat visits/sheet.css >> site/css/site.css)
(cd ../today && node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/t.log 2>&1 &)
(node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/s.log 2>&1 &)
(cd ../sheet && node scripts/flow-stand.mjs 8793 > $RUNNER_TEMP/b.log 2>&1 &)
for p in 8791 8792 8793; do for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
node visits/yours3.mjs "$VISIT_OUT"
