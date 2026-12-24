# visit-release, and what it brings back made small, under 3 MB (a try-out, never merged).
r=0; node scripts/visit-release.mjs "$VISIT_URL" "$VISIT_OUT" || r=$?
npm ci > /dev/null 2>&1; node scripts/shrink.mjs "$VISIT_OUT" || true; exit $r
