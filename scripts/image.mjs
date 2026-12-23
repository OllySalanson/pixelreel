// The image a deploy serves, built in two (docs/deploy.md, "The image, in two"): the voices (Python, PyTorch, the models:
// 2.3 GB as stored, the same from one deploy to the next) and the site on top of them. The Dockerfile makes both, and is
// still the whole image by itself (docker build ., and npm run deploy -- --whole): it is cut in two here at SITE, so
// nothing is written twice. The voices are built only when what they are made from changes, and once a month, so that
// Debian's security fixes reach ffmpeg; every other deploy finds them made and builds the site alone.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The line of the Dockerfile the site starts at: above it is what only the voices need. */
export const SITE = '# --- The site, on top of the voices (scripts/image.mjs cuts here) ---';
/** Where the images are kept: Cloud Run's own place for them, which keeps the latest two of each. */
export const IMAGES = 'europe-west1-docker.pkg.dev/pixelreel-515501/cloud-run-source-deploy';
export const VOICES_IMAGE = `${IMAGES}/pixelreel-voices`, SITE_IMAGE = `${IMAGES}/pixelreel`;
/** Google's builder, as `gcloud run deploy --source` uses. */
const DOCKER = 'gcr.io/cloud-builders/docker';

/** The Dockerfile's two halves: { voices, site }. Throws where it is not cut in two, once. */
export function halves(dockerfile) {
  const parts = dockerfile.split(`${SITE}\n`);
  if (parts.length !== 2) throw new Error(`the Dockerfile has the line "${SITE}" ${parts.length - 1} times, not once`);
  return { voices: parts[0], site: parts[1] };
}

/** The files a half of a Dockerfile copies in from the checkout (COPY a b where/). */
export const copied = (half) => half.split('\n').filter((line) => /^COPY\s/.test(line)).flatMap((line) => line.trim().split(/\s+/).slice(1, -1));

/** The tag the voices have in the month of `now`: another whenever their half of the Dockerfile, or a file it copies (`read`), changes. */
export function voicesTag(voices, read, now = Date.now()) {
  const hash = createHash('sha256').update(voices);
  for (const file of copied(voices)) hash.update(`\0${file}\0`).update(read(file));
  return `${new Date(now).toISOString().slice(0, 7)}-${hash.digest('hex').slice(0, 12)}`;
}

/**
 * What a build needs, from the checkout in `root`: { voicesImage, files, config(made) }. `files` are the two Dockerfiles, by
 * name, to go beside the checkout's own files; `config` is Google Cloud Build's, given whether the voices are made already,
 * and makes the site's image `tag`.
 */
export function plan(root, { tag, now = Date.now() }) {
  const { voices, site } = halves(readFileSync(join(root, 'Dockerfile'), 'utf8'));
  const voicesImage = `${VOICES_IMAGE}:${voicesTag(voices, (file) => readFileSync(join(root, file)), now)}`, siteImage = `${SITE_IMAGE}:${tag}`;
  const docker = (id, ...args) => ({ id, name: DOCKER, args });
  return {
    voicesImage,
    files: { 'Dockerfile.voices': voices, 'Dockerfile.site': `FROM ${voicesImage}\n${site}` },
    config: (made) => ({
      steps: [
        // the voices go up before the site is built, so they are kept even where the site then fails
        ...(made ? [] : [docker('voices', 'build', '-f', 'Dockerfile.voices', '-t', voicesImage, '.'), docker('keep-voices', 'push', voicesImage)]),
        docker('site', 'build', '-f', 'Dockerfile.site', '-t', siteImage, '.')
      ],
      images: [siteImage],
      options: { logging: 'CLOUD_LOGGING_ONLY' },
      timeout: '1800s'
    })
  };
}

/** The address of the image a finished build made, by what is in it (name@sha256:...), or null: `build` is as gcloud gives it. */
export function builtImage(build) {
  const digest = build?.status === 'SUCCESS' ? build.results?.images?.find((image) => image.name.startsWith(`${SITE_IMAGE}:`))?.digest : null;
  return digest ? `${SITE_IMAGE}@${digest}` : null;
}
