# Every test, and lint, on this branch as it is.
set +e
sudo apt-get install -y -qq ffmpeg > /dev/null 2>&1; ffmpeg -version | head -1
npx eslint site/js service test scripts > "$VISIT_OUT/lint.txt" 2>&1; echo "lint $?"; tail -20 "$VISIT_OUT/lint.txt"
npm test > "$VISIT_OUT/tests.txt" 2>&1; echo "tests $?"
grep -A80 'failing tests' "$VISIT_OUT/tests.txt" | cut -c1-300 | head -120; grep '^# \|^ℹ' "$VISIT_OUT/tests.txt" | tail -8
exit 0
