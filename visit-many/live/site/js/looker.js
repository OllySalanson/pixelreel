// Runs beside the page, on the visitor's own device (beside.js starts it): given a photo's pixels, it finds whose letter it is and says where (whose.js). It asks for the reader's
// numbers and for nothing else, and what it reads stays on the device.
import { letterReader } from './reader.js';
import { whoseLetter } from './whose.js';

self.addEventListener('message', async ({ data: photo }) => {
  try {
    const read = await letterReader();
    self.postMessage({ whose: read ? await whoseLetter(photo, read) : null });
  } catch { self.postMessage({ whose: null }); }
});
letterReader();
self.postMessage({ up: true });
