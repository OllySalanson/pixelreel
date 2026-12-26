# The press page's film, made again from its reel. Nothing here is merged.
set -x; sudo apt-get install -y -qq ffmpeg >/dev/null 2>&1; npm ci >/dev/null 2>&1; node scripts/film.mjs && cp site/art/what-is-pixel-reel.mp4 site/art/film-poster.jpg "$VISIT_OUT/"
