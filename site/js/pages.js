// The pages of a PDF that goes in the box, drawn as pictures on the visitor's own device, so that the black pen can go over the name and address on it as it does on a photo
// (pen.js). Nothing is sent for it. What draws them is Mozilla's PDF.js, served by the site itself (READERS in service/static.mjs) and asked for only as a PDF goes in: it is half a
// megabyte, so a letter is waited for only so long, and then goes in as a PDF always did.
import { PHOTOS_MOST, PICTURE_SIDE } from './given.js';
import { redrawn } from './maker.js';

/** Where the site serves it, with its version, the very one installed (test/letter-pdf.test.js): a browser keeps it for good. */
export const READER = '/site/pdf/6.5.438/';

/** The longest anybody waits for a PDF to be drawn, in ms. */
export const DRAWN_MS = 9000;

const reader = async () => {
  const pdf = await import(`${READER}pdf.min.mjs`);
  pdf.GlobalWorkerOptions.workerSrc = `${READER}pdf.worker.min.mjs`;
  return pdf;
};

/** Each page of the PDF `file` as a JPEG, or null where it is more than a letter's length (PHOTOS_MOST), is locked, or could not be drawn in time. */
export async function pagesOf(file, { open = reader, most = DRAWN_MS } = {}) {
  let loading = null, late = false, timer;
  const drawn = async () => {
    const { getDocument, VerbosityLevel } = await open(), data = new Uint8Array(await file.arrayBuffer());
    if (late) return null;
    // nothing in it is run, and nothing it names is fetched
    loading = getDocument({ data, verbosity: VerbosityLevel?.ERRORS ?? 0, enableXfa: false, useWorkerFetch: false, disableAutoFetch: true, disableStream: true });
    const pdf = await loading.promise, pages = [];
    if (pdf.numPages > PHOTOS_MOST) return null;
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n), whole = page.getViewport({ scale: 1 }), viewport = page.getViewport({ scale: PICTURE_SIDE / Math.max(whole.width, whole.height) });
      const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(viewport.width), height: Math.round(viewport.height) });
      await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport, background: '#ffffff' }).promise;
      const jpeg = await redrawn(canvas.width, canvas.height, (g) => g.drawImage(canvas, 0, 0));
      if (!jpeg) return null;
      canvas.width = canvas.height = 0;   // a phone has only so much room for them
      pages.push(jpeg);
    }
    return pages;
  };
  try {
    return await Promise.race([drawn(), new Promise((done) => { timer = setTimeout(() => done(null), most); })]);
  } catch { return null; } finally {
    late = true;
    clearTimeout(timer);
    loading?.destroy().catch(() => {});
  }
}
