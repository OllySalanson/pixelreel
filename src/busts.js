// Real people we have drawn ourselves, by hand, each as something made of them long ago: a marble bust, a head on a coin. Anybody else real is a
// plain grey figure with their name (grave.js), as nobody is given a face by guesswork. One goes in here only from what was made of them in
// their own time or soon after, with where it is said beside it, and only after it was looked at big. Nobody living, and never the Prophet Muhammad.

/** Marble: light, middle and shade, and a wreath of gold leaves. */
const MARBLE = { M: '#f1ede2', N: '#cfc8b8', D: '#a39b8b', E: '#7d7568', G: '#ffcc4d', g: '#c98a12' };

/** By the last word of a name: who they are in full (`is`), so that Augustus Caesar is not Julius, and the drawing. */
const BUSTS = {
  // the laurel wreath he was let wear always (Suetonius, Julius 45), thin cheeks and a high brow, hair combed forward: the Tusculum portrait, and his coins of 44 BC
  caesar: {
    is: /^(?:julius |gaius julius )?caesar$/i,
    rows: [
      '.......kkkkkk.......',
      '.....kkNMMMNNkk.....',
      '....kNMMNMMNMNDk....',
      '...kgMMNMMNMMNDgk...',
      '..kGGgNMMNMMNDgGGk..',
      '..kgGGgGgNNgGgGGgk..',
      '...kgGgGGggGGgGgk...',
      '...kNMNMNMNMNMNDk...',
      '...kMMMMMMMMMMNDk...',
      '..kkMEEEMMMEEENDkk..',
      '.kMNMMMMMNMMMMNDMDk.',
      '.kMNMNENMNMNENNDNDk.',
      '..kkMNNNMNMNNNNDkk..',
      '...kMMMMMNDMMMNDk...',
      '...kNMMMNNDDMMNDk...',
      '...kNNMMMMMMMNDDk...',
      '....kNMMDEEDMNDk....',
      '....kNMMMNNMMDDk....',
      '.....kNMMMMNDDk.....',
      '......kNNDDDEk......',
      '......kMMNDDEk......',
      '....kkkMMNNDEkkk....',
      '..kkMMMNMMNDENNDkk..',
      '.kMMMNMMNMMNNDNDDDk.',
      'kMMNMMNMMNMMNNDNDDDk',
      'kMNMMNMMNMMNNDNDDDEk',
      'kkkkkkkkkkkkkkkkkkkk',
      '....kNMMMNNDDDEk....',
      '...kNMMMMNNDDDDEk...',
      '...kkkkkkkkkkkkkk...'
    ],
    colours: MARBLE
  }
};

/** The drawing of the real person a label names, { rows, colours }, or null where we have drawn none. */
export function bustOf(label) {
  const name = String(label ?? '').trim(), key = name.split(/\s+/).at(-1).toLowerCase(), bust = Object.hasOwn(BUSTS, key) ? BUSTS[key] : null;
  return bust && bust.is.test(name) ? { rows: bust.rows, colours: bust.colours } : null;
}
