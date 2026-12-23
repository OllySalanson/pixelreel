# The friends' visit, and the end of a video as it is made today
node scripts/visit-sent-b.mjs "$VISIT_URL" "$VISIT_OUT" || true
sudo apt-get install -y -qq ffmpeg > /dev/null 2>&1 || true
node scripts/video.mjs volcano --out "$VISIT_OUT/volcano.mp4" 2>&1 | tail -3 || true
ls -la "$VISIT_OUT"
