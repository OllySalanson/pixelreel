# the named test files of a branch, on GitHub's machine: visits/tests.env says which
. visits/tests.env; set +e   # a file that fails says so
npm ci --silent & git fetch -q --depth 1 origin "$BRANCH" && git worktree add -q ../now FETCH_HEAD; wait; ln -s "$PWD/node_modules" ../now/node_modules; cd ../now; git log -1 --format="on %h %s"
for F in $FILES; do (node --test --test-concurrency=1 "$F" > "$RUNNER_TEMP/$(basename "$F").out" 2>&1; echo "$F: exit $?"; grep -E -A22 "^ *not ok" "$RUNNER_TEMP/$(basename "$F").out" | head -60; grep -E "✖|(pass|fail) [0-9]" "$RUNNER_TEMP/$(basename "$F").out" | head -70 | cut -c1-280) & done; wait
echo "$(ls "$RUNNER_TEMP"/*.test.js.out | wc -l) files of $(echo $FILES | wc -w)"; [ -n "$LINT" ] && node_modules/.bin/eslint $LINT && echo "lint ok"; mkdir -p "$VISIT_OUT"; echo done > "$VISIT_OUT/done.txt"
