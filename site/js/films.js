// A hundred little reels, to be played by any page: one scene each of our own drawn answers, as pictures with no words on them, a pixel to a cell of the
// drawing. `npm run wall` makes them (scripts/wall.mjs; which they are is service/wall.mjs). What a page does with them is its own: `startFilms` fetches
// them and `paintFilm` draws one, at any moment of it, on any canvas. All but the fetching is sums and drawing, so that Node can test it.

/** One film: how many cells wide and high it is, and how much wider than high. */
export const FILM = { wide: 107, high: 61 }, SHAPE = FILM.wide / FILM.high;

/** They come in three packs (site/art/wall-<n>.films), each up to its `n`th, the first three (22 KB) with the most moments, as they are for showing big. */
export const PACKS = [3, 40, 100];

/** The films in a pack: [{ words, png }]. It is how long its list is (four bytes, the biggest first), the list ([[words, how long its picture is]]), and then the pictures. */
export function unpack(bytes) {
  const from = 4 + new DataView(bytes.buffer, bytes.byteOffset).getUint32(0);
  let at = from;
  return JSON.parse(new TextDecoder().decode(bytes.subarray(4, from))).map(([words, long]) => ({ words, png: bytes.subarray(at, at += long) }));
}

/**
 * The hundred films, empty until they come: { films, load }. Each is { words, strip, frames }: its question, its moments one under another in one
 * picture (null until it is here), and how many they are. `load(most)` fetches the packs the first `most` are in, one after another, and `came(first, last)`
 * is told as each is ready to be drawn. One that does not come is asked for again when it is next wanted, and `load` is over once each has come or has not.
 */
export function startFilms(came = () => {}) {
  const films = Array.from({ length: PACKS.at(-1) }, () => ({ words: '', frames: 1, strip: null })), asked = new Map();
  const pack = async (first, last) => {
    const res = await fetch(`/site/art/wall-${last}.films`);
    if (!res.ok) throw new Error(`${res.status}`);
    await Promise.all(unpack(new Uint8Array(await res.arrayBuffer())).map(async ({ words, png }, i) => {
      const strip = new Image();
      strip.src = `data:image/png;base64,${btoa(String.fromCharCode(...png))}`;
      await strip.decode();
      Object.assign(films[first + i], { words, strip, frames: strip.naturalHeight / FILM.high });
    }));
    came(first, last);
  };
  const load = async (most = films.length) => {
    for (const [k, last] of PACKS.entries()) {
      const first = PACKS[k - 1] ?? 0;
      if (first >= most) return;
      if (!asked.has(last)) asked.set(last, pack(first, last).catch(() => { asked.delete(last); }));
      await asked.get(last);
    }
  };
  return { films, load };
}

/** Which of its `frames` moments a film is at, `gone` ms since it began: once through in `runs`, held at its end for `holds`, and round again. With no `holds` it ends there. */
export function momentOf(gone, frames, { runs = 4200, holds = Infinity } = {}) {
  const at = holds === Infinity ? Math.min(gone, runs) : gone % (runs + holds);
  return Math.max(0, Math.min(frames - 1, Math.floor((at / runs) * frames)));
}

/**
 * Draws `film` at one `moment` of it on `g`, filling the place `x`, `y`, `w` by `h`: all of it where the place has a film's shape, else as much as fits,
 * from its middle. `sharp` is how many of the screen's dots there are to one of `g`'s pixels as it is drawn. Small, a cell is a dot and a bit, so it is drawn
 * bigger first on `scratch` (a canvas of 5 films by 5) and then down, so that no cell is wider than the next; `quick` leaves that out, for what flies past.
 */
export function paintFilm(g, film, { x, y, w, h }, moment, { sharp = 1, scratch = null, quick = false } = {}) {
  if (!film.strip || w <= 0 || h <= 0) return;
  const shape = w / h, wide = shape > SHAPE ? FILM.wide : FILM.high * shape, high = shape > SHAPE ? FILM.wide / shape : FILM.high;
  const left = (FILM.wide - wide) / 2, top = (FILM.high - high) / 2, scale = (w * sharp) / wide;
  if (quick || scale >= 3 || !scratch) {
    g.imageSmoothingEnabled = scale < 1; g.imageSmoothingQuality = quick ? 'low' : 'high';
    g.drawImage(film.strip, left, moment * FILM.high + top, wide, high, x, y, w, h);
    return;
  }
  const big = Math.min(5, Math.ceil(scale) + 1), s = scratch.getContext('2d');
  s.imageSmoothingEnabled = false; s.drawImage(film.strip, 0, moment * FILM.high, FILM.wide, FILM.high, 0, 0, FILM.wide * big, FILM.high * big);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(scratch, left * big, top * big, wide * big, high * big, x, y, w, h);
}
