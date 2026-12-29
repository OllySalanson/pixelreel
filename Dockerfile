# The Pixel Reel service in one image: Node for the connector, the player and the videos,
# Python with Pocket TTS for the voice (models included, and Hugging Face never asked at run time),
# and ffmpeg for sound and video. See docs/deploy.md.
#   docker build -t pixelreel .
#   docker run -p 8787:8787 -e PIXELREEL_URL=https://reels.example -v pixelreel-data:/data pixelreel
FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg python3 python3-venv fonts-dejavu-core ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV HF_HOME=/opt/huggingface

# the voice first: it changes least and takes longest (PyTorch for the CPU, Pocket TTS, the model), so a deploy
# builds everything down to "The site" only when it changes, and once a month (docs/deploy.md, "The image, in two")
# VOICE_LANGUAGES names the other languages the narrator reads: each is a model of about 220 MB.
# VOICE_NAMES names the other narrators' voices (small files). Both are switched on further down,
# with PIXELREEL_LANGUAGES and PIXELREEL_NARRATORS: keep the two in step (docs/deploy.md).
ARG VOICE_LANGUAGES="french german spanish italian portuguese dutch"
ARG VOICE_NAMES="anna vera stuart_bell charles paul"
# every Python package at the exact version scripts/voice-versions.txt names (docs/voices.md, "Its versions")
COPY scripts/setup-voices.sh scripts/voice-versions.txt scripts/
RUN VOICE_LANGUAGES="$VOICE_LANGUAGES" VOICE_NAMES="$VOICE_NAMES" sh scripts/setup-voices.sh && chmod -R a+rX /opt/huggingface

# My notes' microphone, for browsers that cannot write down what is said themselves (Brave,
# Firefox): faster-whisper and its base.en model, about 150 MB (scripts/hear.py, service/hear.mjs)
RUN .venv/bin/python -m pip install --quiet --constraint scripts/voice-versions.txt "faster-whisper>=1.1,<2" \
  && .venv/bin/python -c "from faster_whisper import WhisperModel; WhisperModel('base.en', device='cpu', compute_type='int8')" \
  && chmod -R a+rX /opt/huggingface

# --- The site, on top of the voices (scripts/image.mjs cuts here) ---
# vendor/ holds the packed copy of Message in a Bottle that package.json names (npm run bottle-update)
COPY package.json package-lock.json ./
COPY vendor vendor
RUN npm ci --omit=dev --no-audit --no-fund

COPY . .
# the scripts and styles as they are sent, so that whoever wakes the service does not wait for each to be squeezed (service/static.mjs)
RUN node scripts/squeeze.mjs
RUN mkdir -p /data && chown node:node /data

ENV NODE_ENV=production PORT=8787 PIXELREEL_DATA=/data PIXELREEL_TRUST_PROXY=1 THREADS=2
# Every model and voice is built in above, so at run time nothing is asked of Hugging Face: without these
# Pocket TTS asks it whether the model has changed each time the service wakes, and when it is rate limited
# the voice waits minutes to load (11 Dec 2026). A model that is not built in fails at once instead.
ENV HF_HUB_OFFLINE=1 TRANSFORMERS_OFFLINE=1 HF_HUB_DISABLE_TELEMETRY=1
# what the image can read, and in whose voice, is what it offers: the models and voices built in above
ENV PIXELREEL_LANGUAGES=french,german,spanish,italian,portuguese,dutch PIXELREEL_NARRATORS=anna,vera,stuart,charles,paul PIXELREEL_HEAR=1
# the things to try on the make page are kept ready, so a press plays at once: only where PIXELREEL_TRY=1 gives it a writer (service/saved.mjs)
ENV PIXELREEL_READY=1
USER node
EXPOSE 8787
VOLUME /data
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["node", "service/main.mjs"]
