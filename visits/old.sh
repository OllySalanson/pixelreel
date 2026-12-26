# The first screen on an iPhone that stops at iOS 15, in a box of that time
box=1.22.2-focal; mkdir -p /tmp/old; cp visits/old-look.mjs /tmp/old/look.mjs; chmod -R 777 /tmp/old "$VISIT_OUT"
docker pull --quiet "mcr.microsoft.com/playwright:v$box" > /dev/null
docker run --rm --ipc=host --network host -v /tmp/old:/work -v "$VISIT_OUT:/out" -w /work "mcr.microsoft.com/playwright:v$box" sh -c "npm init -y > /dev/null && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm i --no-audit --no-fund playwright@${box%-*} > /dev/null 2>&1; node look.mjs $VISIT_URL /out"
