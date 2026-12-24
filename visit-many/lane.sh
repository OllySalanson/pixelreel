#!/usr/bin/env bash
# lane.sh <lane> <port> <list> : in a corner of its own, each script on a freshly started site
here=$1; lane=$2; port=$3; list=$4; out=$5; mount --make-rprivate /; mkdir -p "/lane$lane/tmp" "/lane$lane/notes"; chmod -R 777 "/lane$lane"
mount --bind "/lane$lane/tmp" /tmp; mount --bind "/lane$lane/notes" /srv/notes
exec sudo -u runner env HOME=/home/runner PATH="/srv/tools:$6" PORT_HERE="$port" bash -c '
  while read -r k; do r=${k%-*}; n=${k##*-}; rm -rf /srv/notes/*; cp -r '"$here"'/rooms/$r/. /srv/notes/; mkdir -p /srv/notes/shots; f=/srv/notes/findings/$n.mjs
    set_=$(sed -n "1s#^// *site: *##p" $f); set_=${set_#site start }
    if ! site start $set_ > /tmp/start.txt 2>&1; then echo "$k site-would-not-open"; continue; fi
    said=$(look $f 2>&1); c=$?; site stop; echo "$k $c $(printf "%s" "$said" | grep -E "STILL THERE|GONE" | tail -1 | cut -c1-300)"; { echo "== $k $c"; printf "%s\n" "$said" | tail -c 2500; } >> '"$out"'/said-'"$lane"'.txt
  done < '"$list"' > '"$out"'/answers-'"$lane"'.txt'
