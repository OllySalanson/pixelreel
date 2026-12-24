# The finds about paying, each on a site freshly started, on main (WHICH=old) or on this branch (never merged: a visit).
npm ci --silent; export HERE=$PWD
which=$(basename "$0" .sh | sed 's/paying-//'); tree=$PWD
if [ "$which" = old ]; then git fetch -q --depth 1 origin main && git worktree add -q ../old FETCH_HEAD && ln -s "$PWD/node_modules" ../old/node_modules && tree=$PWD/../old; fi
echo "==== $which: $(git -C "$tree" log -1 --format='%h %s' | cut -c1-90)"
sudo mkdir -p /srv/tools /srv/notes/work && sudo chown -R "$USER" /srv && cp visits/open.mjs /srv/tools/ && cp visits/lib.mjs /srv/notes/work/ && ln -s "$tree" /srv/pixelreel
export STAND_LOG="$RUNNER_TEMP/stand.log" CLOCK_FILE="$RUNNER_TEMP/clock" SHOTS="$VISIT_OUT"
printf '#!/bin/bash\ntail -n "$2" "%s"\n' "$STAND_LOG" | sudo tee /usr/local/bin/site > /dev/null && sudo chmod +x /usr/local/bin/site
export PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_FLOW_READY=1
for find in b1-25 b1-16 b1-22 a2-06 a2-13 a2-12-next-day a2-07 a3-21; do
  : > "$CLOCK_FILE"; pace=0.1; stop=20
  [ $find = a3-21 ] && pace=1
  [ $find = a2-13 ] && stop=0.05
  (cd "$tree" && PIXELREEL_FLOW_PACE=$pace PIXELREEL_STOP=$stop exec node --import "$HERE/visits/clock.mjs" scripts/flow-stand.mjs 9400) > "$STAND_LOG" 2>&1 & stand=$!
  timeout 120 bash -c 'until curl -fsS -o /dev/null http://localhost:9400/plans; do sleep 0.5; done' 2> /dev/null || { tail -20 "$STAND_LOG"; }
  echo "-- $find"; timeout 150 node visits/finds/$find.mjs 2>&1 | cut -c1-900 | tail -8 || true
  kill $stand 2> /dev/null || true; wait $stand 2> /dev/null || true
done
