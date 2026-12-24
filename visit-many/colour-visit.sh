#!/usr/bin/env bash
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/.." && pwd); cd "$root"; [ -e node_modules/playwright ] || npm ci > /tmp/ci.log 2>&1 || tail -5 /tmp/ci.log
command -v ffmpeg > /dev/null || sudo timeout 240 sh -c 'apt-get update && apt-get install -y --no-install-recommends ffmpeg' > /tmp/apt.log 2>&1 || tail -3 /tmp/apt.log
{ for reel in cup-of-tea first-cup volcano; do [ -d "reels/$reel" ] || continue; for how in "" "--upright"; do
  timeout 200 node scripts/video.mjs "$reel" --out "/tmp/$reel$how.mp4" --fps 10 $how > /tmp/v.log 2>&1 || { echo "$reel $how FELL"; tail -3 /tmp/v.log; continue; }
  echo "$reel $how $(ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,color_range,color_space,color_transfer,color_primaries,duration -of csv=p=0 "/tmp/$reel$how.mp4") sound $(ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,duration -of csv=p=0 "/tmp/$reel$how.mp4") bytes $(stat -c %s "/tmp/$reel$how.mp4")"
done; done; } 2>&1 | tee "$VISIT_OUT/looks.txt"
ffmpeg -v error -y -ss 6 -i "/tmp/volcano.mp4" -frames:v 1 -vf scale=640:-1 "$VISIT_OUT/volcano.jpg"; exit 0
