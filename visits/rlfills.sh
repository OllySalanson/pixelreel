# The film on a real Android phone, turned on its side and upright again, four times
npm ci > /dev/null 2>&1
mkdir -p real-life && for f in android-fills8 kit stand-now; do cp visits/rl-$f.mjs real-life/$f.mjs; done
(cd /tmp && true); TAG_IT=1453 timeout 1500 node real-life/android-fills8.mjs none "$VISIT_OUT" || true
