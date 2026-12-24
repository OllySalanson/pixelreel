# The site in Firefox 115, the last for Windows 7: 8791 as it is on main, 8792 as it is on this branch
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0
git fetch -q origin main
mkdir -p ../today && cp -r . ../today/ && (cd ../today && git checkout -q origin/main -- site service src scripts)
(cd ../today && node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/a.log 2>&1 &)
(node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/b.log 2>&1 &)
for p in 8791 8792; do for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
sudo apt-get install -y -qq libdbus-glib-1-2 > /dev/null 2>&1
curl -fsSL -o /tmp/fox.tar.bz2 https://ftp.mozilla.org/pub/firefox/releases/115.9.0esr/linux-x86_64/en-US/firefox-115.9.0esr.tar.bz2 && tar -xjf /tmp/fox.tar.bz2 -C /tmp && /tmp/firefox/firefox --version
driver=$(ls ${GECKOWEBDRIVER:-/none}/geckodriver 2>/dev/null || which geckodriver); $driver --version | head -1
$driver --port 4455 > $RUNNER_TEMP/g.log 2>&1 &
sleep 2
FOX=/tmp/firefox/firefox node visits/old.mjs "$VISIT_OUT"
