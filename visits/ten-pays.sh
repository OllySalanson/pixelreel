npm ci --silent & git fetch -q --depth 1 origin mend/batch-ten && git worktree add -q ../new FETCH_HEAD; wait; ln -s "$PWD/node_modules" ../new/node_modules
sed -i "s|    if (kind === 'month') {|    if (kind === 'ledger') { res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([...it.invoices.values()].map((one) => ({ email: it.customers.get(one.customer)?.email, status: one.status, amount: one.amount_due })))); return; }\n&|" ../new/scripts/stripe-stand-in.mjs; grep -c ledger ../new/scripts/stripe-stand-in.mjs
export PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=1 PIXELREEL_FLOW_PACE=0.1
(cd ../new && git log -1 --format='walking %h %s' && exec node scripts/flow-stand.mjs 8890) > "$RUNNER_TEMP/new.log" 2>&1 &
timeout 150 bash -c 'until curl -fsS -o /dev/null http://localhost:8890/plans 2> /dev/null; do sleep 1; done' || { tail -20 "$RUNNER_TEMP"/new.log; exit 1; }
timeout 280 node visits/ten.mjs "$VISIT_OUT" 8890 pays || echo "the visit stopped, $?"
grep "walking" "$RUNNER_TEMP/new.log"
kill $(jobs -p) 2> /dev/null || true
