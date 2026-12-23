#!/bin/bash
# the hunt over all the ready reels, one at a time in one process; the scenes are drawn, no browser and nothing asked of the live site
node --expose-gc --max-old-space-size=1500 visits/scan-there.mjs . "$VISIT_OUT/s.json" 0 117
