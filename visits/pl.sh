# The black pen on letters nobody showed it: drawn, photographed and marked here
npm ci > /dev/null 2>&1
sudo apt-get install -y -qq fonts-crosextra-carlito fonts-dejavu-core fonts-liberation fonts-noto-core > /dev/null 2>&1
for s in 1 2 3 4; do node visits/pl-make.mjs visits/pl-s$s.json $RUNNER_TEMP/s$s ${SEEDS:-4} & done; wait
for s in 1 2 3 4; do echo "== $s"; node visits/pl-try.mjs $RUNNER_TEMP/s$s "$VISIT_OUT/s$s"; done
if command -v mogrify > /dev/null; then mogrify -resize 700x "$VISIT_OUT"/*.jpg; fi
mkdir -p "$VISIT_OUT/p"; for s in 1 2 3 4; do for f in $RUNNER_TEMP/s$s/*-1.jpg; do cp "$f" "$VISIT_OUT/p/s$s-$(basename $f)"; cp "${f%.jpg}.json" "$VISIT_OUT/p/s$s-$(basename ${f%.jpg}).json"; done; done
