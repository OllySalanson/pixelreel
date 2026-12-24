# The box's microphone in real Firefox and real Chrome (as Brave), on a screen, with a real second tab: 8793 as on main, 8803 as on this branch
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0 PIXELREEL_FLOW_HEAR=1
git fetch -q origin main
mkdir -p ../today && cp -r . ../today/ && (cd ../today && git checkout -q origin/main -- site service src scripts)
cp visits/pretend.js site/js/pretend.js; cp visits/pretend.js ../today/site/js/pretend.js
(cd ../today && node scripts/flow-stand.mjs 8793 > $RUNNER_TEMP/c.log 2>&1 &)
(node scripts/flow-stand.mjs 8803 > $RUNNER_TEMP/d.log 2>&1 &)
for p in 8793 8803; do for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
export PATH="$PATH:${GECKOWEBDRIVER:-}:${CHROMEWEBDRIVER:-}"
export ONLY=firefox
(pulseaudio --start --exit-idle-time=-1 || (sudo apt-get install -y -qq pulseaudio > /dev/null 2>&1; pulseaudio --start --exit-idle-time=-1)) 2>&1 | tail -1; pactl load-module module-null-sink 2>&1 | tail -1
xvfb-run -a -s "-screen 0 1400x1000x24" bash -c 'geckodriver --port 4444 > /dev/null 2>&1 & chromedriver --port=4445 > /dev/null 2>&1 & sleep 3; node visits/mic.mjs "$VISIT_OUT"'
