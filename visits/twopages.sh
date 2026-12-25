# Page two of a letter, before and now
npm ci > /dev/null 2>&1
for as in before now; do
  if [ $as = before ]; then mkdir -p .was && git fetch -q --depth 1 origin fm/pixelreel-pages-making-pen5 && cp -r site .now-site && git checkout -q FETCH_HEAD -- site; else git checkout -q HEAD -- site; fi
  node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/s-$as.log 2>&1 & stand=$!
  for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:8792/ 2>/dev/null && break; sleep 1; done
  node visits/twopages.mjs "$VISIT_OUT" $as
  kill $stand; sleep 2
done
