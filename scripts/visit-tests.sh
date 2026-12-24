# The tests that read the prices page, run on GitHub's machine. Taken out before the pull request.
set +e
npx eslint site/js service test scripts > "$VISIT_OUT/lint.txt" 2>&1; echo "lint $?"; tail -20 "$VISIT_OUT/lint.txt"
node --test --test-concurrency=4 test/{ticket,sofa,films,till,member,door,site,letters,bar,www,ways,lost,leaving,ending,given,try,deploy,numbers}.test.js > "$VISIT_OUT/tests.txt" 2>&1; echo "tests $?"
grep -A80 'failing tests' "$VISIT_OUT/tests.txt" | cut -c1-300 | head -120; grep '^# \|^ℹ' "$VISIT_OUT/tests.txt" | tail -8
exit 0
