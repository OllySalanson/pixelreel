# the test files named in visits/tests-list.txt, on this machine: only what failed is said, and how many
set +e
npm ci > /dev/null 2>&1
fails=0
for f in $(cat visits/tests-list.txt); do
  timeout 900 node --test --test-reporter=tap "$f" > $RUNNER_TEMP/out.tap 2>&1
  code=$?
  echo "== $f exit $code: $(grep -c '^ *ok ' $RUNNER_TEMP/out.tap) ok, $(grep -c '^ *not ok ' $RUNNER_TEMP/out.tap) not ok"
  [ $code = 0 ] || { fails=1; grep -A 40 '^ *not ok ' $RUNNER_TEMP/out.tap | grep -v "duration_ms\|type:\|^ *---\|^ *\.\.\.\|at async\|node:internal" | cut -c1-330 | head -90; }
done
npx eslint site/js service test && echo "lint is clean"
echo "all done, fails=$fails"
