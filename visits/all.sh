# Lint and the whole set, on a branch with no pull request yet
npm ci > /dev/null 2>&1
npx eslint . || true
timeout 1200 npm test > $RUNNER_TEMP/t.txt 2>&1 || true
grep "^# \(tests\|pass\|fail\)\|^ℹ \(tests\|pass\|fail\)" $RUNNER_TEMP/t.txt
grep -n "not ok\|✖" $RUNNER_TEMP/t.txt | cut -c1-240 | sort -u | head -40
grep -A34 "^    not ok\|^not ok" $RUNNER_TEMP/t.txt | cut -c1-240 | head -260
