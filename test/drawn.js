// How a stage whose moves are those there were on 22 Dec 2026 is drawn, each picture in a few
// letters: test/deeds.test.js holds it to test/fixtures/stage-drawn.json as it moves, and to
// test/fixtures/stage-still.json as a player that holds its pictures still draws it, so that a
// reel written before a new move plays exactly as it did. Meant to draw an old move another way?
// Remake them, and say so in the pull request: node test/drawn.js > test/fixtures/stage-drawn.json
// and node test/drawn.js still > test/fixtures/stage-still.json
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createKit } from '../src/kit.js';
import { drawPicture } from '../src/pictures.js';
import { fakeContext } from './fake-canvas.js';

/** Pictures a reel brings of its own, as the bank's come: a wide one and a small one, with colours of their own. */
const DRAWN = {
  river: { rows: Array.from({ length: 9 }, (_, j) => (j % 8 ? 'k'.padEnd(23, 'zb') + 'k' : 'k'.repeat(24))), colours: { z: '#2f6fa8' } },
  bee: { rows: ['..ww..', '.kyyk.', 'kykyyk', '.kyyk.'] }
};

/** Three ways to stand two things: apart, close and turned round, and up in the air with a person below. */
const STOOD = {
  apart: [{ id: 'a', is: 'kettle', spot: 'left', label: 'Kettle' }, { id: 'b', is: 'house', spot: 'right', label: 'Your home' }],
  close: [{ id: 'a', is: 'woman', spot: 'left', flip: true, wears: 'suit', label: 'You' }, { id: 'b', is: 'bee', spot: 'middle', size: 'big' }, { id: 'c', is: 'reelie', spot: 'far-right' }],
  high: [{ id: 'a', is: 'plane', spot: 'middle', up: true, label: 'Your flight' }, { id: 'b', is: 'river', spot: 'far-right', label: 'The river' }, { id: 'c', is: 'person', spot: 'far-left' }]
};

/** Every move there was, as a stage has it. */
const MOVED = {
  arrive: { who: 'a' }, send: { what: 'letter', from: 'a', to: 'b' }, flow: { from: 'a', to: 'b' }, wave: { from: 'b', to: 'a' }, block: { from: 'a', to: 'b' },
  pile: { on: 'b', count: 4 }, meter: { on: 'a', to: 0.6 }, count: { on: 'a', to: 81, before: '£' }, mark: { on: 'b', with: 'tick' }, pulse: { on: 'a' },
  say: { who: 'a', text: 'Hello there' }, walk: { who: 'a', to: 'far-left' }, leave: { who: 'a' }, fall: { what: 'rain' }, rise: { on: 'a' }, grow: { who: 'a' },
  shrink: { who: 'a' }, burst: { on: 'a' }, launch: { who: 'a' }, burn: { on: 'a' }, break: { who: 'a' }, shake: { who: 'a', again: true },
  crash: { who: 'a', to: 'b' }, glow: { on: 'a' }, spin: { who: 'a' }, beat: { who: 'a' }, cheer: {}
};

/** Stages with more than one move, so one is drawn over another: the letter that bounces back, the thing that arrives and is marked, the one that goes. */
const TOGETHER = {
  bounced: { place: 'street', things: STOOD.apart, moves: [{ do: 'block', from: 'a', to: 'b' }, { do: 'send', what: 'bee', from: 'a', to: 'b', again: true }, { do: 'mark', on: 'b', with: 'cross' }] },
  came: { place: 'night', things: STOOD.high, moves: [{ do: 'arrive', who: 'b' }, { do: 'fall', what: 'leaf', on: 'a' }, { do: 'rise', on: 'c', what: 'bee' }, { do: 'say', who: 'c', text: 'Look at that' }, { do: 'burst', on: 'a', what: 'star' }] },
  went: { place: 'home', things: STOOD.close, moves: [{ do: 'cheer' }, { do: 'crash', who: 'a', to: 'b' }, { do: 'shake', who: 'b' }, { do: 'walk', who: 'a', to: 'far-left' }, { do: 'shrink', who: 'b' }, { do: 'leave', who: 'c' }] }
};

/** Each stage's name, and what drawing it at a dozen moments asks of the canvas, in 16 letters; `still`, as a player that holds its pictures draws it. */
export function stagesDrawn({ still = false } = {}) {
  const stages = { ...TOGETHER };
  for (const [stood, things] of Object.entries(STOOD)) for (const [move, more] of Object.entries(MOVED)) stages[`${move}, ${stood}`] = { place: 'plain', things, moves: [{ do: move, ...more, at: 0.8 }] };
  return Object.fromEntries(Object.entries(stages).map(([name, stage]) => {
    const g = fakeContext(), px = Object.assign(createKit(g), { still });
    for (let t = 0; t < 9; t += 0.73) drawPicture({ type: 'stage', ...stage }, t, px, DRAWN);
    return [name, createHash('sha256').update(JSON.stringify([g.rects, g.texts, g.transforms])).digest('hex').slice(0, 16)];
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(stagesDrawn({ still: process.argv[2] === 'still' }), null, 1));
