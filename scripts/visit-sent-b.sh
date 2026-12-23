# The friends' visit, and the end of a video as it is made today
node scripts/visit-sent-b.mjs "$VISIT_URL" "$VISIT_OUT" || true
ls -la "$VISIT_OUT"
