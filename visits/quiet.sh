# A reel where nothing can play its sound, and a key held down: 8791 as it is on main, 8792 as it is on this branch
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0
git fetch -q origin main
mkdir -p ../today && cp -r . ../today/ && (cd ../today && git checkout -q origin/main -- site service src)
(cd ../today && node scripts/flow-stand.mjs 8791 > $RUNNER_TEMP/t.log 2>&1 &)
(node scripts/flow-stand.mjs 8792 > $RUNNER_TEMP/s.log 2>&1 &)
for p in 8791 8792; do for i in $(seq 1 60); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
echo "no sound device:"; aplay -l 2>&1 | head -2; pactl info 2>&1 | head -2
node visits/quiet.mjs "$VISIT_OUT" none
# and now speakers, which are taken away half way
sudo apt-get install -y -qq pulseaudio > /dev/null 2>&1
mkdir -p ~/.config/pulse && echo "autospawn = no" > ~/.config/pulse/client.conf
pulseaudio --start --exit-idle-time=-1 && pactl load-module module-null-sink sink_name=speakers > /dev/null && pactl set-default-sink speakers && pactl info | grep "Default Sink"
node visits/quiet.mjs "$VISIT_OUT" taken
