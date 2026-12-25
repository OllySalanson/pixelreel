# The whole test set and the lint, on several branches joined (a try-out, never merged).
npm ci > /dev/null 2>&1
npm run lint > "$VISIT_OUT/lint.txt" 2>&1 && echo "ok    lint" || { echo "WRONG lint"; tail -20 "$VISIT_OUT/lint.txt"; bad=1; }
npm test > "$VISIT_OUT/tests.txt" 2>&1 && echo "ok    tests" || { echo "WRONG tests"; bad=1; }
grep -E "^(# |ℹ )(tests|pass|fail)|^not ok|✖" "$VISIT_OUT/tests.txt" | head -40
exit ${bad:-0}
