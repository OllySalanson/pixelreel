// The film on the press page. Before it is played it is its own picture with one Play key: a browser's own keys lay over its last third,
// words and all, and made it look washed out. Pressed, it plays and has those keys, for the sound, the place in it and the full screen.
export function startFilm(root = document.querySelector('[data-film]')) {
  const film = root?.querySelector('video'), key = root?.querySelector('button');
  if (!film || !key) return;
  film.controls = false;
  key.hidden = false;
  key.addEventListener('click', () => {
    film.controls = true;
    key.hidden = true;
    film.focus();   // so the keyboard is on it: the key it was on has gone
    Promise.resolve(film.play()).catch(() => { /* its own keys are there to try again */ });
  });
}

if (globalThis.document?.querySelector('[data-film]')) startFilm();
