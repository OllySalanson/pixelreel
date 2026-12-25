# My walks of the site's own stand, each a stand and a browser of its own (a try-out, never merged): WALKS names them.
npm ci > /dev/null 2>&1
export PW_FROM=..
export ANY_VOICE; node scripts/walks/voice.mjs || exit 1
bad=0
walk() { timeout 420 node "scripts/walks/$1.mjs" - "$VISIT_OUT/$1" > "$VISIT_OUT/$1.txt" 2>&1; echo "exit $?" >> "$VISIT_OUT/$1.txt"; }
mkdir -p "$VISIT_OUT"
set -- $WALKS
while [ $# -gt 0 ]; do walk "$1" & [ -n "${2:-}" ] && { sleep 25; walk "$2" & }; wait; shift; [ $# -gt 0 ] && shift; done
for f in "$VISIT_OUT"/*.txt; do echo "== $f"; grep -vE "^KIT" "$f" | cut -c1-420; done

# pictures come back only of a walk that says something is wrong, or where KEEP names it
for f in "$VISIT_OUT"/*.txt; do n=$(basename "$f" .txt); case " ${KEEP:-} " in *" $n "*) continue;; esac; grep -qE "WRONG|STOPPED" "$f" || find "$VISIT_OUT/$n" -type f -delete 2>/dev/null || true; done
node scripts/shrink.mjs "$VISIT_OUT" || true
