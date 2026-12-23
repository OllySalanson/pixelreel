// What a request carries, read up to a most.

/**
 * Reads a request body up to `max` bytes, as bytes. Null if it is bigger: the line stays open, so that the caller can be told
 * why, and the rest is let go by unkept. Left unread, it stood in the way of whatever came next down that line, which got no
 * answer: a proxy sends many people's requests down each (23 Dec 2026).
 */
export async function readBytes(req, max) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > max) break;
    chunks.push(chunk);
  }
  if (size <= max) return Buffer.concat(chunks);
  req.resume();   // only once the reading above has stopped: before, it does nothing
  return null;
}

/** Reads a request body up to `max` bytes, as text. Null if it is bigger. */
export const readBody = async (req, max) => (await readBytes(req, max))?.toString('utf8') ?? null;
