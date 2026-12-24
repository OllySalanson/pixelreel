npm ci --silent & git fetch -q --depth 1 origin mend/batch-ten && git worktree add -q ../was FETCH_HEAD; git fetch -q --depth 1 origin fm/twice-is-once && git worktree add -q ../new FETCH_HEAD || true; wait
for v in was new; do [ -d ../$v ] || continue; ln -s "$PWD/node_modules" ../$v/node_modules
sed -i "s|    if (kind === 'month') {|    if (kind === 'ledger') { res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify([...it.invoices.values()].map((one) => ({ email: it.customers.get(one.customer)?.email, status: one.status, amount: one.amount_due })))); return; }\n&|" ../$v/scripts/stripe-stand-in.mjs; done
export PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=8 PIXELREEL_FLOW_PACE=0.1
P=8890; for v in was new; do [ -d ../$v ] || continue; (cd ../$v && git log -1 --format="$v is %h %s" && exec node scripts/flow-stand.mjs $P) > "$RUNNER_TEMP/$v.log" 2>&1 &
P=$((P+10)); done
P=8890; for v in was new; do [ -d ../$v ] || continue; timeout 150 bash -c "until curl -fsS -o /dev/null http://localhost:$P/plans 2> /dev/null; do sleep 1; done" || { tail -20 "$RUNNER_TEMP"/$v.log; exit 1; }; P=$((P+10)); done
timeout 420 node visits/twice-more.mjs "$VISIT_OUT" 8890 was "$RUNNER_TEMP/was.log" & A=$!
[ -d ../new ] && { timeout 420 node visits/twice-more.mjs "$VISIT_OUT" 8900 new "$RUNNER_TEMP/new.log" || echo "new stopped, $?"; }
wait $A || echo "was stopped, $?"
grep -m3 -n "example.org" "$RUNNER_TEMP/new.log" | cut -c1-200; grep -h " is " "$RUNNER_TEMP"/was.log "$RUNNER_TEMP"/new.log 2> /dev/null | head -4
kill $(jobs -p) 2> /dev/null || true
