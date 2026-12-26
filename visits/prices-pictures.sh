#!/bin/bash
# The prices page in its two ways, at the sizes named, from the files on this branch
set -u
HERE=$PWD; W=$(cd .. && pwd)/W; mkdir -p "$W/t"; cp visits/p/p.html "$W/"; cp visits/p/shot.mjs "$W/t/"; ln -s "$HERE" "$W/px"
mkdir "$W/pb"; for d in * ; do [ "$d" = site ] || [ "$d" = service ] || ln -s "$HERE/$d" "$W/pb/$d"; done; cp -r site service "$W/pb/"
cp visits/p/pb/sofa.js "$W/pb/site/js/"; cp visits/p/pb/site.css "$W/pb/site/css/"; cp visits/p/pb/member.mjs "$W/pb/service/"
cd "$W"; O=$VISIT_OUT
run() { px=$1; shift; PX=$px timeout 100 node t/shot.mjs "$@" || echo "stopped: $*"; }
run px $O/C only=phone,small,laptop at=700,9000 & run pb $O/D only=phone,laptop at=700,9000 & wait
run px $O/c only=tablet,big,twice,mac at=700 & run px $O/cf only=phone font=opendyslexic size=22 at=700 & wait
exit 0
