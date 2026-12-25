npm ci > /dev/null 2>&1
node visits/hard.mjs "$VISIT_OUT" > all64.txt; grep "photos" all64.txt
node visits/spans.mjs > spans.txt; grep "LETTERS\|BAD" spans.txt; grep -v "LETTERS\|BAD" spans.txt
