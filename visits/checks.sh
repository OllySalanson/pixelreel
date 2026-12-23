# The checks a pull request runs, on this branch, before there is one
mkdir -p "$VISIT_OUT"
npm ci --no-audit --no-fund > "$VISIT_OUT/ci.txt" 2>&1
fails=0
npm run lint > "$VISIT_OUT/lint.txt" 2>&1 & lint=$!
npm test > "$VISIT_OUT/test.txt" 2>&1 || fails=1
wait $lint || { echo "lint failed"; fails=1; }
npm run check -- --recorded > "$VISIT_OUT/check.txt" 2>&1 || { echo "a reel failed"; fails=1; }
grep -E "^# (tests|pass|fail)|^ℹ (tests|pass|fail)" "$VISIT_OUT/test.txt" || true
echo "fails: $fails"
exit $fails
