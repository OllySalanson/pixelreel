. visits/stand.sh
node visits/walk1.mjs http://localhost:8790 "$VISIT_OUT" http://localhost:8890
cp "$RUNNER_TEMP/door.log" "$VISIT_OUT/" || true
