// The examples page (service/examples.mjs): a film on the wall plays, with no sound, while it is pointed at or has the keyboard, and stands still
// again after. Pressed, its question goes to the box on the home page, which plays its reel (notes.js): no reel is made or played here.
import { calm } from './calm.js';
import { FILM, momentOf, paintFilm, startFilms } from './films.js';
import { tabStorage } from './stored.js';
import { keepWords, WALL_ASKED } from './unsent.js';

export function startWall(wall) {
  const { films, load } = startFilms(), canvas = Object.assign(document.createElement('canvas'), { width: FILM.wide * 4, height: FILM.high * 4, className: 'asked-plays' });
  const g = canvas.getContext('2d');
  let on = null, frame = 0;
  const stop = () => { cancelAnimationFrame(frame); canvas.remove(); on = null; };
  const play = (one) => {
    if (on === one || calm()) return;
    stop();
    on = one;
    load();
    let began = 0;
    const step = (now) => {
      const film = films.find(({ words }) => words === one.dataset.asked);
      if (film?.strip) {
        began ||= now;
        paintFilm(g, film, { x: 0, y: 0, w: canvas.width, h: canvas.height }, momentOf(now - began, film.frames, { holds: 1700 }));
        if (!canvas.isConnected) one.querySelector('img').after(canvas);
      }
      if (on === one) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };
  const oneOf = (e) => e.target.closest?.('.asked-one');
  wall.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') { const one = oneOf(e); if (one) play(one); else stop(); } });
  wall.addEventListener('pointerleave', stop);
  wall.addEventListener('focusin', (e) => { const one = oneOf(e); if (one?.matches(':focus-visible')) play(one); });
  wall.addEventListener('focusout', stop);
  wall.addEventListener('click', (e) => { const one = oneOf(e); if (one) keepWords(tabStorage(), WALL_ASKED, [one.dataset.asked]); });
}

const wall = globalThis.document?.querySelector('.asked-wall');
if (wall) startWall(wall);
