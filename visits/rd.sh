# A small reader of print, made here from made-up letters
npm ci > /dev/null 2>&1
MAKE_S=900; TRAIN_S=2700
sudo apt-get install -y -qq fonts-crosextra-carlito fonts-crosextra-caladea fonts-dejavu-core fonts-liberation fonts-noto-core fonts-roboto fonts-open-sans fonts-lato fonts-freefont-ttf fonts-urw-base35 fonts-inter fonts-cabin fonts-ubuntu > /dev/null 2>&1 || sudo apt-get install -y -qq fonts-crosextra-carlito fonts-crosextra-caladea fonts-dejavu-core fonts-liberation fonts-noto-core fonts-roboto fonts-open-sans fonts-lato fonts-freefont-ttf fonts-urw-base35 > /dev/null 2>&1
D=$RUNNER_TEMP/lines
(pip install --quiet torch numpy --index-url https://download.pytorch.org/whl/cpu --extra-index-url https://pypi.org/simple > /dev/null 2>&1; echo torch ready) &
for w in 1 2 3 4; do (for turn in $(seq 0 9); do FROM=$((turn * 10000)) timeout 150 node --expose-gc visits/rd-lines.mjs $w $((MAKE_S / 10)) $D; done) & done
for s in 1 2 3 4; do timeout 600 node visits/pl-make.mjs visits/pl-s$s.json $RUNNER_TEMP/s$s 1 > /dev/null & done
wait
date; ls $D | wc -l; free -m | head -2
python visits/rd-train.py $D ${TRAIN_S:-600} "$RUNNER_TEMP/reader.bin"
mkdir -p "$VISIT_OUT"; cp "$RUNNER_TEMP/reader.bin" "$RUNNER_TEMP/reader.bin.check.json" "$VISIT_OUT/"; ls -la "$VISIT_OUT"
node visits/rd-read.mjs "$RUNNER_TEMP/reader.bin" $RUNNER_TEMP/s1 $RUNNER_TEMP/s2 $RUNNER_TEMP/s3 $RUNNER_TEMP/s4
