# The whole test suite, lint and the check of every reel, on all the branches joined
set +e
which ffmpeg > /dev/null || { sudo apt-get update -qq > /dev/null 2>&1; timeout 240 sudo apt-get install -y -qq ffmpeg > /dev/null 2>&1; }
echo "SUITE ffmpeg: $(which ffmpeg)"
npm run -s lint > "$VISIT_OUT/lint.txt" 2>&1; echo "SUITE lint exit $?"
npm test -- --test-reporter=tap > "$VISIT_OUT/tests.txt" 2>&1; echo "SUITE tests exit $?"
grep -E "^# (tests|pass|fail|skipped)" "$VISIT_OUT/tests.txt" | sed 's/^/SUITE /'
grep -E "^ *not ok" "$VISIT_OUT/tests.txt" | head -40 | sed 's/^/SUITE /'
npm run -s check -- --recorded > "$VISIT_OUT/check.txt" 2>&1; echo "SUITE reels exit $?"
exit 0
