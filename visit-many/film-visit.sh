#!/usr/bin/env bash
# makes the press page's film again from its reel, and says how it differs from the last one
command -v ffmpeg || { sudo apt-get update -qq; sudo apt-get install -y -qq --no-install-recommends ffmpeg > /dev/null; }
npm ci --no-audit --no-fund > /dev/null
cp site/art/what-is-pixel-reel.mp4 /tmp/was.mp4; cp site/art/film-poster.jpg /tmp/was.jpg
npm run -s film
for f in /tmp/was.mp4 site/art/what-is-pixel-reel.mp4; do echo "$f $(stat -c %s "$f") $(ffprobe -v error -show_entries format=duration:format_tags=comment -of csv=p=0 "$f")"; ffprobe -v error -show_entries stream=codec_name,width,height -of csv=p=0 "$f"; ffmpeg -hide_banner -i "$f" -af ebur128 -f null - 2>&1 | grep "I:" | tail -1; done
ffmpeg -v error -i /tmp/was.mp4 -vf "fps=1/6,scale=320:-1,tile=5x2" -frames:v 1 "$VISIT_OUT/was.png"
ffmpeg -v error -i site/art/what-is-pixel-reel.mp4 -vf "fps=1/6,scale=320:-1,tile=5x2" -frames:v 1 "$VISIT_OUT/now.png"
cp site/art/what-is-pixel-reel.mp4 site/art/film-poster.jpg "$VISIT_OUT/"; cp /tmp/was.jpg "$VISIT_OUT/was-poster.jpg"
node --test test/press.test.js | tail -12
git status --short
