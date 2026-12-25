# The debt's reel in the player, from live's own kept copy as this version hands it out (a try-out, never merged).
npm ci > /dev/null 2>&1; export PW_FROM=..; mkdir -p "$VISIT_OUT" reels/debt-try; cp scripts/walks/debt-reel.txt reels/debt-try/reel.json; node scripts/check.mjs debt-try 2>&1 | tail -4
(npm start > /tmp/start.log 2>&1 &); timeout 40 bash -c 'until curl -fsS -o /dev/null http://localhost:8000/; do sleep 1; done'
timeout 200 node scripts/walks/debt.mjs - "$VISIT_OUT/debt" > "$VISIT_OUT/debt.txt" 2>&1; echo "exit $?" >> "$VISIT_OUT/debt.txt"; cat "$VISIT_OUT/debt.txt"; node scripts/shrink.mjs "$VISIT_OUT" || true
