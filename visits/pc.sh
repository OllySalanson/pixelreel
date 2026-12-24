# The black pen counted on pages nobody has read, four photographs of each (scripts/reader/count.mjs)
npm ci > /dev/null 2>&1
sudo apt-get install -y -qq fonts-crosextra-carlito fonts-dejavu-core fonts-liberation fonts-noto-core > /dev/null 2>&1
for s in ${SETS:-9 10 11}; do (node scripts/reader/count.mjs visits/pl-s$s.json photos=4 show=$VISIT_OUT/s$s > $RUNNER_TEMP/c$s.txt 2>&1) & done; wait
for s in ${SETS:-9 10 11}; do echo "== $s"; cat $RUNNER_TEMP/c$s.txt; done
if command -v mogrify > /dev/null; then mogrify -resize 600x "$VISIT_OUT"/s*/*.jpg; fi
