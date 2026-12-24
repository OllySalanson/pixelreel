npm ci --silent & git fetch -q --depth 1 origin mend/batch-eleven && git worktree add -q ../new FETCH_HEAD; wait; ln -s "$PWD/node_modules" ../new/node_modules
sed -i "s|    if (kind === 'month') {|    if (kind === 'ledger') { res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([...it.invoices.values()].map((one) => ({ email: it.customers.get(one.customer)?.email, status: one.status, amount: one.amount_due })))); return; }\n&|" ../new/scripts/stripe-stand-in.mjs
export PIXELREEL_FLOW_OWNER=owner@example.org PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=8 PIXELREEL_FLOW_PACE=0.1
(cd ../new && git log -1 --format="new is %h %s" && exec node scripts/flow-stand.mjs 8900) > "$RUNNER_TEMP/new.log" 2>&1 & export S=$!
timeout 150 bash -c "until curl -fsS -o /dev/null http://localhost:8900/plans 2> /dev/null; do kill -0 $S || exit 1; sleep 1; done" || { tail -20 "$RUNNER_TEMP"/new.log; exit 1; }
ONLY_WHAT="why they,delete,start again" MORE=1 timeout 420 node visits/slow-twice.mjs "$VISIT_OUT" 8900 was "$RUNNER_TEMP/new.log" || echo "new stopped, $?"
grep -h "new is" "$RUNNER_TEMP"/new.log; kill $(jobs -p) 2> /dev/null || true
