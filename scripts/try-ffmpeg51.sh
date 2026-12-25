# A film made by Debian 12's own ffmpeg (5.1, the image's), in a container, and what it says of its colours and its first dots (a try-out, never merged).
npm ci > /dev/null 2>&1; mkdir -p "$VISIT_OUT" /tmp/film; N=$(dirname "$(dirname "$(readlink -f "$(command -v node)")")")
timeout 420 docker run --rm -v "$PWD:/site" -v "$N:/node:ro" -v /tmp/film:/film -w /site debian:bookworm-slim bash -c '
  (apt-get update && apt-get install -y --no-install-recommends ffmpeg fontconfig) > /tmp/apt.log 2>&1 || tail -3 /tmp/apt.log; export PATH=/node/bin:$PATH; ffmpeg -version | head -1; node -v
  for r in offside-rule; do time node scripts/video.mjs $r --out /film/$r.mp4 2>&1 | tail -4; done
  ffprobe -v error -select_streams v -show_entries stream=codec_name,profile,pix_fmt,width,height,color_space,color_primaries,color_transfer,color_range,nb_frames,duration -of default=nw=1 /film/offside-rule.mp4
  ffprobe -v error -select_streams a -show_entries stream=codec_name,duration -of default=nw=1 /film/offside-rule.mp4
  ffmpeg -v error -ss 20 -i /film/offside-rule.mp4 -frames:v 1 -vf scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24 -y /film/at20.png; ls -la /film; chmod -R a+rwX /film' > "$VISIT_OUT/ffmpeg51.txt" 2>&1; echo "exit $?" >> "$VISIT_OUT/ffmpeg51.txt"
cat "$VISIT_OUT/ffmpeg51.txt"; cp /tmp/film/at20.png "$VISIT_OUT/" 2>/dev/null; true
