set -e
npm ci > /dev/null 2>&1
export PIXELREEL_FLOW_READY=0
rm -rf ../before; mkdir ../before; cp -r . ../before/; (cd ../before && patch -R -p1 < visits/lighter.patch > /dev/null && rm -f site/js/watching.js && grep -c "startWatching" site/js/main.js)
start() { (cd $1 && PIXELREEL_PLANS="small: Small, 100, £3, \$4; big: Big, 300, £8, \$10, own" PIXELREEL_FLOW_DOOR=1 PIXELREEL_FLOW_TILL=1 PIXELREEL_REELS_WITHOUT_ACCOUNT=1/month PIXELREEL_FLOW_PACE=0.3 node scripts/flow-stand.mjs $2 > $RUNNER_TEMP/s$2.log 2>&1 &); }
start ../before 8790; start . 8792
for p in 8790 8792; do for i in $(seq 1 90); do curl -fsS -o /dev/null http://localhost:$p/ 2>/dev/null && break; sleep 1; done; done
node visits/lighter.mjs "$VISIT_OUT"
