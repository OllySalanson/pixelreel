// Reads one PDF's words, in a thread of its own that pdf.mjs starts and can stop: a PDF is a stranger's file, and
// one made to be slow or to fill the memory must not be able to hold up the service. It is given the PDF's
// bytes, and answers { pages: [{ items, width, height, pictured, drawn }], filled } or { why }, once.
import { parentPort, workerData } from 'node:worker_threads';
import { LOCKED } from './pdf.mjs';
import { AnnotationType, getDocument, OPS, PasswordException, Util, VerbosityLevel } from 'pdfjs-dist/legacy/build/pdf.mjs';

/** The biggest picture in a PDF that is looked at, in pixels: a page with a bigger one is a scan, most likely, and the reading stops there. */
const PICTURE_PIXELS = 6_000_000;

/** What paints a picture, and what draws a line or a shape. */
const PAINTS = new Set([OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintImageMaskXObject, OPS.paintSolidColorImageMask]);
const PAINTS_MANY = new Set([OPS.paintImageXObjectRepeat, OPS.paintImageMaskXObjectRepeat, OPS.paintImageMaskXObjectGroup, OPS.paintInlineImageXObjectGroup]);

/** How much of a page its pictures cover (0 to 1, each counted whole), and how many shapes are drawn on it, from its drawing steps. */
function drawnOn({ fnArray, argsArray }, area) {
  let at = [1, 0, 0, 1, 0, 0], covered = 0, shapes = 0;
  const kept = [];
  fnArray.forEach((fn, i) => {
    const args = argsArray[i];
    if (fn === OPS.save) kept.push(at);
    else if (fn === OPS.restore) at = kept.pop() ?? at;
    else if (fn === OPS.transform) at = Util.transform(at, args);
    else if (fn === OPS.paintFormXObjectBegin) {
      kept.push(at);
      if (args?.[0]) at = Util.transform(at, args[0]);
    } else if (fn === OPS.paintFormXObjectEnd) at = kept.pop() ?? at;
    else if (PAINTS.has(fn)) covered += Math.abs(at[0] * at[3] - at[1] * at[2]);   // a picture is painted one unit square
    else if (PAINTS_MANY.has(fn)) covered += area;   // many at once: taken as a page of pictures
    else if (fn === OPS.constructPath) shapes++;
  });
  return { pictured: Math.min(1, covered / area), shapes };
}

async function read(bytes) {
  const loading = getDocument({
    data: bytes, verbosity: VerbosityLevel.ERRORS, stopAtErrors: true, maxImageSize: PICTURE_PIXELS,
    // nothing a PDF names is ever fetched, and nothing in it is ever run
    disableFontFace: true, useSystemFonts: false, useWorkerFetch: false, disableAutoFetch: true, disableStream: true, enableXfa: false
  });
  const pdf = await loading.promise, pages = [];
  let filled = false;
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n), view = page.getViewport({ scale: 1 });
    const { items } = await page.getTextContent();
    const marks = await page.getAnnotations();
    // what somebody has typed or ticked in a form, or written over the page, is not among its words
    filled ||= marks.some((mark) => (mark.annotationType === AnnotationType.WIDGET ? Boolean(mark.fieldValue) && mark.fieldValue !== 'Off' : [AnnotationType.FREETEXT, AnnotationType.INK, AnnotationType.STAMP].includes(mark.annotationType)));
    pages.push({
      width: view.width, height: view.height, ...drawnOn(await page.getOperatorList(), view.width * view.height),
      items: items.filter((item) => item.str?.trim()).map((item) => {
        const [a, b, , , x, y] = Util.transform(view.transform, item.transform);
        return { text: item.str, x, y, wide: item.width, high: Math.hypot(a, b) || item.height, level: Math.abs(b) < Math.abs(a) * 0.1 && a > 0 };
      })
    });
    page.cleanup();
  }
  return { pages, filled };
}

try {
  parentPort.postMessage(await read(new Uint8Array(workerData)));
} catch (err) {
  parentPort.postMessage({ why: err instanceof PasswordException ? LOCKED : 'it is broken, or has a picture too big to look at' });
}
