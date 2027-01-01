import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { DRAWN } from '../src/drawn.js';
import { createKit } from '../src/kit.js';
import { WEARS } from '../src/library.js';
import { PLACES } from '../src/stage.js';
import { ICON_GROUPS, ICONS, ICON_SIZE } from '../src/icons.js';
import { PALETTE } from '../src/palette.js';
import { drawPicture, HAIRS, highlight, ICON_NAMES, noSignal, PERSON_ICONS, personLook, PICTURES, pictureProblems, SKINS, titleFoot } from '../src/pictures.js';
import { coverage, fakeContext } from './fake-canvas.js';

const examples = {
  title: { type: 'title', text: 'PIXELREEL', sub: 'Narrated pixel-art videos from a list of scenes' },
  list: { type: 'list', heading: 'WHERE IT HELPS', items: ['Onboarding', 'Release notes', 'Pull requests'], numbered: true, every: 1, start: 0.2 },
  terminal: { type: 'terminal', title: 'bash', lines: ['$ npm run new my-reel', 'Made reels/my-reel/reel.js', '$ npm run voices my-reel'] },
  code: { type: 'code', title: 'reel.js', lines: ['export default {', "  title: 'Tea', // hot", '  scenes: []', '};'] },
  chat: { type: 'chat', title: 'Launch', messages: [{ from: 'Boss', text: 'Status?' }, { from: 'You', text: 'Made you a cartoon.' }, { from: 'Boss', text: 'Lovely.' }] },
  big: { type: 'big', text: '2 MIN', sub: 'to make your first reel' },
  image: { type: 'image', name: 'garden' },
  icons: { type: 'icons', heading: 'YOU NEED', items: [{ icon: 'letter', label: 'The letter' }, { icon: 'phone' }, { icon: 'cup', label: 'Tea' }] },
  flow: { type: 'flow', items: [{ icon: 'person', label: 'You ask' }, { icon: 'document', label: 'Scenes' }, { icon: 'heart', label: 'You watch' }], every: 1 },
  compare: { type: 'compare', heading: 'WHICH?', bad: { icon: 'document', label: 'A long letter' }, good: { icon: 'computer', label: 'A pixel reel' } },
  table: { type: 'table', heading: 'SUNDAY BUSES', columns: ['Stop', '1st bus', '2nd bus'], rows: [['High Street', '9:05', '9:35'], ['Library', '9:12', '9:42'], ['Station', '9:20', '9:50']] },
  stage: { type: 'stage', place: 'street', things: [{ id: 'home', is: 'house', spot: 'left', label: 'Your home' }, { id: 'bank', is: 'bank', spot: 'right' }, { id: 'reelie', is: 'reelie', spot: 'far-left' }], moves: [{ do: 'send', what: 'letter', from: 'bank', to: 'home', cue: 'a letter' }, { do: 'pile', on: 'bank', count: 3 }] },
  ways: { type: 'ways', ways: [{ go: 'bounce', label: 'At home' }, { go: 'zigzag', label: 'On the train', on: 'train' }], count: true },
  waves: { type: 'waves', heading: 'TWO NOTES', waves: [14, 16] },
  squeeze: { type: 'squeeze', label: 'Two lanes into one', hot: true },
  tosses: { type: 'tosses', tosses: ['uduuduudud'], from: 1, heading: 'HEADS AND TAILS' },
  sprite: { type: 'sprite', label: 'MY CAT', colours: { h: '#6b3e2e' }, rows: ['.h....h.', 'hhh..hhh', 'hkhhhhkh', 'hhhyyhhh', '.hhhhhh.'] },
  drawn: { type: 'drawn', title: 'Why does popcorn pop?', colours: ['#13203a', '#ffcc4d'], moments: [`A${DRAWN.cols * DRAWN.rows}`, '~400B20', ''], labels: [{ text: 'Steam', x: 50, y: 30, from: 0.4 }] }
};

describe('ready-made pictures', () => {
  it('has an example of every one, and each is valid', () => {
    assert.deepEqual(Object.keys(examples).sort(), Object.keys(PICTURES).sort());
    for (const p of Object.values(examples)) assert.deepEqual(pictureProblems(p, ['garden']), [], p.type);
  });

  it('draws every one at every moment without a hitch', () => {
    for (const p of Object.values(examples)) {
      const g = fakeContext(), px = createKit(g, {});
      for (const t of [0, 0.4, 1.3, 3, 8, 30]) px.picture(p, t);
      assert.ok(g.rects.length > 0, `${p.type} draws something`);
      assert.equal(g.depth, 0, `${p.type} restores what it changes`);
    }
  });

  it('shows the words it was given', () => {
    const g = fakeContext(), px = createKit(g, {});
    px.picture(examples.list, 30);
    for (const item of examples.list.items) assert.ok(g.texts.some((x) => x.str === item), item);
    px.picture(examples.chat, 30);
    assert.ok(g.texts.some((x) => x.str === 'Lovely.'));
  });

  it('ticks everything in a list but what it reports was not done, advice among it', () => {
    const green = PALETTE.g, ticks = (item) => { const g = fakeContext(); createKit(g, {}).picture({ type: 'list', items: [item] }, 30); return g.rects.filter((r) => r.c === green).length; };
    // most lists are things to do, or not to do: these are from real reels, but for the last few
    for (const item of ['Your name', 'What is wrong', 'Do not change medicines', "Don't litter", 'Never in a rush', 'No PIN or password', 'No nuts or glass', 'Nothing on your face', 'Nothing to pay', 'No pets without consent', 'Not the green one',
      'Copies, not originals', 'Packed lunch, no nuts', "Number isn't blocked", "Antibiotics won't", 'Symptoms not improving', 'Weight loss without trying', 'Not away or in hospital that week', 'Never share your PIN', "Don't click the link", 'Not in the dishwasher', 'Do not run', 'Tests run', 'It is done']) assert.ok(ticks(item) > 0, item);
    for (const item of ['Tests not run', 'Real services not tried', 'Report not sent.', 'Has not been checked', 'Nothing merged', 'Not live yet', 'Letter not yet answered']) assert.equal(ticks(item), 0, item);
  });

  it('brings each thing in at its own moment where it is given one, and lights the newest', () => {
    const words = ['Ant', 'Bee', 'Cow'], times = [0.5, 1, 6], icons = words.map((label) => ({ icon: 'tick', label }));
    const seen = (p, t) => { const g = fakeContext(); createKit(g, {}).picture(p, t); return words.filter((word) => g.texts.some((x) => x.str === word)); };
    const three = [{ type: 'list', items: words }, { type: 'icons', items: icons }, { type: 'flow', items: icons }, { type: 'table', rows: words.map((word) => [word, '1']) }];
    for (const p of three) {
      const timed = { ...p, times };
      assert.deepEqual(pictureProblems(timed), [], p.type);
      assert.deepEqual([0.4, 0.9, 5.9, 6.1].map((t) => seen(timed, t).length), [0, 1, 2, 3], p.type);
      assert.deepEqual(pictureProblems({ ...p, times: [1, 2] }), ['picture.times has 2 moments for 3 things: give one for each'], p.type);
      assert.match(pictureProblems({ ...p, times: [1, 3, 2] })[0], /^picture\.times must be a list of seconds, none before the one it follows/);
    }
    const two = { type: 'compare', bad: icons[0], good: icons[1], times: [0.5, 6] };
    assert.deepEqual([pictureProblems(two), seen(two, 5.9), seen(two, 6.1)], [[], ['Ant'], ['Ant', 'Bee']]);
    assert.equal(pictureProblems({ ...two, times }).length, 1);
    // gold while it is the newest, then no longer
    const gold = (t) => { const g = fakeContext(); createKit(g, {}).picture({ ...three[0], times }, t); return g.texts.filter((x) => x.c === PALETTE.y).map((x) => x.str); };
    assert.deepEqual([gold(0.7), gold(1.2), gold(6.2), gold(20)], [['Ant'], ['Bee'], ['Cow'], []]);
  });

  it('says exactly what is wrong with a picture', () => {
    assert.deepEqual(pictureProblems(null), ["picture must be an object such as { type: 'title', text: 'Hello' }"]);
    assert.match(pictureProblems({ type: 'movie' })[0], /^picture.type must be one of: title, list, terminal, code, chat, big, image, icons, flow, compare, table, ways, waves, squeeze, tosses, sprite, stage, drawn$/);
    assert.deepEqual(pictureProblems({ type: 'list', itmes: ['a'] }), [
      'picture: a list picture takes items, heading, numbered, every, start, times, not itmes',
      'picture.items is needed for a list picture'
    ]);
    assert.deepEqual(pictureProblems({ type: 'list', items: [], numbered: 'yes', every: -1 }), [
      'picture.items must be a list of text, for example ["One", "Two"]',
      'picture.numbered must be true or false',
      'picture.every must be a number of seconds'
    ]);
    assert.deepEqual(pictureProblems({ type: 'chat', messages: [{ from: 'A' }] }), ['picture.messages must be a list of { from: "Name", text: "Hello" }']);
    assert.deepEqual(pictureProblems({ type: 'image', name: 'nope' }, ['garden']), ["picture.name must name one of the reel's images (garden)"]);
    assert.deepEqual(pictureProblems({ type: 'image', name: 'nope' }), ["picture.name must name one of the reel's images, and this reel has none"]);
  });

  it('says which icons there are, and checks a sprite for letters it cannot draw', () => {
    const icons = `${ICON_NAMES.join(', ')}. A woman, man, girl, boy, baby can also take skin (light, medium, deep) and hair (black, brown, blonde, ginger, grey)`;
    assert.deepEqual(pictureProblems({ type: 'icons', items: [{ icon: 'house' }, { icon: 'castle' }] }), [
      `picture.items must be a list of 1 to 4 { icon, label }, such as [{ "icon": "house", "label": "Home" }], with icons: ${icons}`
    ]);
    assert.equal(pictureProblems({ type: 'flow', items: Array(5).fill({ icon: 'tick' }) }).length, 1, 'no more than four');
    assert.deepEqual(pictureProblems({ type: 'compare', bad: { icon: 'car', label: 'Drive' }, good: { icon: 'phone' } }), [
      `picture.good must be { icon, label }, such as { "icon": "phone", "label": "Ring us" }, with icons: ${icons}`
    ]);
    assert.deepEqual(pictureProblems({ type: 'sprite', rows: ['..yz..'] }), [
      'picture.rows[0] uses "z", which is not a palette letter: add it to colours, such as { "z": "#336699" }'
    ]);
    assert.deepEqual(pictureProblems({ type: 'sprite', rows: ['..yz..'], colours: { z: '#123' } }), []);
    assert.deepEqual(pictureProblems({ type: 'sprite', rows: ['y'], colours: { z: 'red' } }), ['picture.colours must be letters and the colours they stand for, such as { "h": "#6b3e2e" }']);
    assert.equal(pictureProblems({ type: 'sprite', rows: [] }).length, 1);
    assert.equal(pictureProblems({ type: 'sprite', rows: ['y'.repeat(65)] }).length, 1, 'rows of up to 64 letters');
  });

  it('writes on a drawn picture in dark letters where they stand on something pale, and in white anywhere else, the same as long as they are there', () => {
    const cells = DRAWN.cols * DRAWN.rows, at = { x: 50, y: 30 }, inkOf = (colours, moments, label, t = 0) => {
      const g = fakeContext(); drawPicture({ type: 'drawn', colours, moments, labels: [{ text: 'postcode', ...at, ...label }], seconds: 1 }, t, createKit(g));
      return g.texts.filter((x) => x.str === 'postcode').at(-1).c;
    };
    const night = '#13203a', cream = '#fffaf0', sky = '#7fa3c7', whole = [`A${cells}`];
    const white = inkOf([night], whole), dark = inkOf([cream], whole);
    assert.notEqual(dark, white);
    assert.equal(inkOf([sky], whole), white, 'white reads on a sky');
    // a card that slides in under a word: the word never turns from white to dark while it is read
    const late = [`A${cells}`, '', '', `B${cells}`];
    for (const t of [0, 1]) assert.equal(inkOf([night, cream], late, {}, t), white);
    assert.equal(inkOf([night, cream], late, { from: 0.9 }, 1), dark, 'one that comes with the card is dark');
  });

  it('draws each icon a picture names, and every label', () => {
    const g = fakeContext(), px = createKit(g, {});
    px.picture(examples.flow, 30);
    for (const label of ['You ask', 'Scenes', 'You watch']) assert.ok(g.texts.some((x) => x.str === label), label);
    px.picture(examples.compare, 30);
    for (const label of ['A long letter', 'A pixel reel']) assert.ok(g.texts.some((x) => x.str === label), label);
  });

  it('draws a thing of the reel\'s own in a row of icons, a flow or a compare, each in its own room, standing on one line and in one size of pixel', () => {
    const wellies = { rows: Array(10).fill('gggggggggggggggggggggggg') }, coat = { rows: Array(22).fill('yyyyyyyyyyyy') }, shades = { rows: ['kkkkkkkkkkkk', 'kkkkkkkkkkkk', 'kkkkkkkkkkkk', '.kkk....kkk.'] }, drawn = { wellies, coat, shades };
    const dotsOf = (p) => {
      const g = fakeContext(), dots = [], px = createKit(g, {}), sprite = px.sprite;
      px.sprite = (rows, x, y, scale, ...more) => { dots.push({ rows, x0: x, x1: x + Math.max(...rows.map((row) => row.length)) * scale, foot: y + rows.length * scale, top: y, scale }); return sprite(rows, x, y, scale, ...more); };
      drawPicture(p, 60, px, drawn);
      return dots;
    };
    for (const type of ['icons', 'flow']) for (const names of [['wellies', 'coat', 'letter', 'wellies'], ['coat', 'letter', 'wellies'], ['wellies', 'letter']]) {
      const p = { type, heading: 'BRING', items: names.map((icon) => ({ icon, label: 'Your thing' })) };
      assert.deepEqual(pictureProblems(p, [], drawn), []);
      const dots = dotsOf(p), slot = 320 / names.length;
      assert.equal(dots.length, names.length);
      assert.equal(new Set(dots.map(({ scale }) => scale)).size, 1, 'one size of pixel');
      dots.forEach((dot, i) => assert.ok(dot.x0 >= i * slot && dot.x1 <= (i + 1) * slot && dot.top >= 34 && dot.foot <= 150 && Math.abs(dot.foot - dots[0].foot) <= 4, JSON.stringify({ type, names, i, ...dot, rows: 0 })));
    }
    // joined by arrows, as big as their neighbours leave them room to be, and never specks: at one dot to a pixel, four of the widest the bank has were 30 pixels across
    const widest = { rows: Array(26).fill('b'.repeat(30)) }, small = { rows: Array(12).fill('b'.repeat(18)) };
    for (const [names, scale] of [[['letter', 'widest', 'letter', 'widest'], 2], [['widest', 'widest', 'widest', 'widest'], 2], [['small', 'letter', 'small', 'letter'], 3]]) {
      const g = fakeContext(), dots = [], px = createKit(g, {});
      px.sprite = (rows, x, y, sc) => dots.push({ x0: x, x1: x + rows[0].length * sc, sc });
      drawPicture({ type: 'flow', items: names.map((icon) => ({ icon, label: 'Next' })) }, 60, px, { widest, small });
      assert.deepEqual(dots.map(({ sc }) => sc), names.map(() => scale), names.join());
      dots.slice(1).forEach((dot, i) => assert.ok(dot.x0 - dots[i].x1 >= 14, `${names.join()}: ${dot.x0 - dots[i].x1} for an arrow`));
    }
    // what is nearly all black has a light edge on a card's dark blue
    const [light, ...rest] = dotsOf({ type: 'icons', items: [{ icon: 'shades', label: 'Sunglasses' }] });
    assert.ok(rest.length === 4 && /^w+$/.test(light.rows[0]) && rest.at(-1).rows === shades.rows);
    const compare = { type: 'compare', bad: { icon: 'coat', label: 'A coat' }, good: { icon: 'wellies', label: 'Wellies' } };
    assert.deepEqual(pictureProblems(compare, [], drawn), []);
    for (const dot of dotsOf(compare).filter(({ rows }) => [coat.rows, wellies.rows].includes(rows))) assert.ok(dot.top >= 22 && dot.foot <= 160 && dot.x1 - dot.x0 <= 128, JSON.stringify({ ...dot, rows: 0 }));
    // a name nobody draws, a place and a person are still said to be wrong
    for (const icon of ['wellingtons', 'nurse', 'constructor']) assert.match(pictureProblems({ type: 'icons', items: [{ icon }] }, [], drawn).join(), /must be a list of 1 to 4/, icon);
  });

  /** Every run of words `p` has at rest, as { str, x0, x1, y0, y1 }: where its letters begin and end on the picture, by the pretend canvas's measure. */
  const laid = (p) => {
    const g = fakeContext(), write = g.fillText;
    g.fillText = function (str, x, y) { write.call(this, str, x, y); const w = this.measureText(str).width, x0 = this.textAlign === 'center' ? x - w / 2 : this.textAlign === 'right' ? x - w : x; const { y: top } = this.texts.at(-1); Object.assign(this.texts.at(-1), { x0, x1: x0 + w, y0: top, y1: top + parseFloat(this.font) }); };
    createKit(g, {}).picture(p, 60);
    return g.texts;
  };
  /** What is shown of `words`, whichever lines it is on: each run of them put back together, once where its shadow is drawn first. */
  const shows = (texts, words) => texts.map((one) => one.str.trim()).filter((str, i, all) => str !== all[i - 1]).join(' ').replace(/\s+/g, ' ').includes(words.replace(/\s+/g, ' ').trim());

  it('puts words too long for their room, at the smallest they are drawn, onto more lines: nothing runs off the picture or over what is beside it', () => {
    // Claude, asked for a reel of an error or a command, gives the whole line: past 70 letters its end was off the picture, and the log's reason with it
    const command = '$ git push origin fix/refresh-token-expiry --force-with-lease --set-upstream', error = 'Error: connect ECONNREFUSED 127.0.0.1:5432 at TCPConnectWrap.afterConnect [as oncomplete]';
    const terminal = laid({ type: 'terminal', lines: ['$ npm test', command, error, 'Done'] });
    for (const words of [command.slice(2), error, 'Done']) assert.ok(shows(terminal, words), words);
    const long = '    const answer = await client.messages.create({ model, messages, max_tokens: 1024 });';
    const code = laid({ type: 'code', lines: ['async function ask() {', long, '}'] });
    assert.ok(shows(code.map((one) => ({ str: one.str })), 'answer') && code.some((one) => one.str === '1024'), 'the end of the line is there');
    const [first, last] = ['const', '1024'].map((word) => code.find((one) => one.str.trim() === word));
    assert.ok(last.y0 > first.y0 && code.filter((one) => one.y0 === last.y0 && one.str.trim() && !/^\d$/.test(one.str)).every((one) => one.x0 >= first.x0 - 0.01), 'under its own start, not back at the edge');
    const items = ['Bring your passport, two photographs and a letter from your employer or your university', 'Book online'];
    const list = laid({ type: 'list', items });
    for (const item of items) assert.ok(shows(list, item), item);
    for (const texts of [terminal, code, list]) for (const one of texts) assert.ok(one.x0 >= 0 && one.x1 <= 320 && one.y0 >= 0 && one.y1 <= 180, JSON.stringify(one));

    // four pictures in a row, and two cards: each label under its own, and over none beside it
    const labels = ['What happens if you do nothing', 'Ring the council', 'Ask for a payment plan in writing', 'Pay it'];
    const icons = laid({ type: 'icons', items: labels.map((label) => ({ icon: 'letter', label })) });
    labels.forEach((label, i) => {
      assert.ok(shows(icons, label), label);
      for (const one of icons.filter(({ str }) => label.includes(str))) assert.ok(one.x0 >= i * 80 && one.x1 <= (i + 1) * 80 && one.y1 <= 180, JSON.stringify(one));
    });
    // four short names go on two lines each before they are made smaller: at 10 they were specks on a phone, under a caption twice their size
    const four = laid({ type: 'icons', heading: 'On the form', items: ['Medical details', 'Dietary needs', 'Contact numbers', 'Return it soon'].map((label) => ({ icon: 'letter', label })) });
    for (const one of four.filter(({ str }) => str !== 'On the form')) assert.ok(parseFloat(one.font) >= 14, JSON.stringify(one));
    const sides = ['Leaving the letter in a drawer and hoping', 'Ringing them'];
    const compare = laid({ type: 'compare', bad: { icon: 'letter', label: sides[0] }, good: { icon: 'phone', label: sides[1] } });
    for (const side of sides) assert.ok(shows(compare, side), side);
    for (const one of compare) assert.ok((one.x1 <= 150 && one.x0 >= 22) || (one.x0 >= 170 && one.x1 <= 298), JSON.stringify(one));
    // and words that fit are where they always were
    assert.ok(laid({ type: 'icons', items: [{ icon: 'letter', label: 'The letter' }, { icon: 'phone', label: 'Ring up' }] }).some((one) => one.str === 'The letter' && one.font.startsWith('16px')));
  });

  it('shows a big word on a still paper card: nothing rushes about behind it', () => {
    const drawn = (p, t) => { const g = fakeContext(); createKit(g, {}).picture(p, t); return g; };
    const p = { type: 'big', text: '£83.50', sub: 'the total to pay' };
    const settled = drawn(p, 5);
    assert.equal(JSON.stringify(drawn(p, 9).rects), JSON.stringify(settled.rects), 'once the word has landed, the picture holds still');
    assert.equal(JSON.stringify(drawn(p, 9).texts), JSON.stringify(settled.texts));
    assert.ok(settled.texts.some((x) => x.str === '£83.50') && settled.texts.some((x) => x.str === 'the total to pay'));
    for (const g of [drawn(p, 0), drawn(p, 0.4), settled]) {
      for (const r of g.rects) {
        assert.ok(!['#1d1236', '#2c1b52', '#3a2470'].includes(r.c), 'none of the old purple');
        assert.ok(r.x >= 0 && r.x + r.w <= 320 && r.y >= 0 && r.y + r.h <= 180, `inside the picture: ${JSON.stringify(r)}`);
      }
      assert.ok(g.rects.some((r) => r.c === '#fdf6e3' && r.w >= 180 && r.h >= 60), 'the card is paper, there from the first moment');
    }
    assert.equal(drawn(p, 0.4).rects.filter((r) => r.c === '#ffcc4d').length, 0, 'the gold line is drawn once the word has landed');
    assert.equal(settled.rects.filter((r) => r.c === '#ffcc4d').length, 1);
    // a long line underneath wraps inside the card, and a word alone still gets one
    for (const one of [{ type: 'big', text: 'ONE THING AT A TIME', sub: 'fixed fee for being connected, whatever you use' }, { type: 'big', text: '6' }]) {
      for (const r of drawn(one, 30).rects) assert.ok(r.x >= 0 && r.x + r.w <= 320 && r.y >= 0 && r.y + r.h <= 180, JSON.stringify(r));
    }
  });

  it('fills a table in a row at a time, the headings there from the start', () => {
    const words = (t) => { const g = fakeContext(); createKit(g, {}).picture(examples.table, t); return g.texts.map((x) => x.str); };
    const cells = (rows) => ['SUNDAY BUSES', 'Stop', '1st bus', '2nd bus', ...rows.flat()];
    assert.deepEqual(words(0.2).sort(), cells([]).sort(), 'before any row arrives, only its headings');
    assert.deepEqual(words(0.6 + 1.4 + 0.1).sort(), cells(examples.table.rows.slice(0, 2)).sort(), 'the second row is there once its turn comes');
    assert.deepEqual(words(30).sort(), cells(examples.table.rows).sort(), 'and every cell by the end');
    const paced = (t) => { const g = fakeContext(); createKit(g, {}).picture({ ...examples.table, start: 2, every: 3 }, t); return g.texts.length; };
    assert.equal(paced(1.9), 4, 'start and every say when its rows arrive, as for a list');
    assert.equal(paced(5.1), 4 + 6);
    // the newest row is lit, and stops being once the next one comes
    const bare = { type: 'table', columns: examples.table.columns, rows: examples.table.rows };   // no heading, whose sign is gold too
    const lit = (t) => { const g = fakeContext(); createKit(g, {}).picture(bare, t); return g.rects.filter((r) => r.c === '#ffcc4d' && r.w > 100).length; };
    assert.equal(lit(0.7), 1);
    assert.equal(lit(30), 0, 'none is left lit at the end');
    // one with no headings, and one whose cells are as long as they may be, still fit the picture
    for (const p of [{ type: 'table', rows: [['Monday', 'Bins'], ['Friday', 'Garden waste']] },
      { type: 'table', columns: ['Appointment type', 'When to book', 'How long'], rows: [['Routine check up', 'Two weeks ahead', '10 minutes'], ['Something urgent', "Ring at 8 o'clock", '5 minutes']] }]) {
      assert.deepEqual(pictureProblems(p), []);
      const g = fakeContext();
      createKit(g, {}).picture(p, 30);
      for (const r of g.rects) assert.ok(r.x >= 0 && r.x + r.w <= 320 && r.y >= 0 && r.y + r.h <= 180, `inside the picture: ${JSON.stringify(r)}`);
    }
  });

  it('says what is wrong with a table: its shape, its size and cells too long to read', () => {
    const table = (extra) => pictureProblems({ type: 'table', rows: [['High Street', '9:05'], ['Station', '9:20']], ...extra });
    assert.deepEqual(table({}), []);
    assert.deepEqual(table({ rows: [['High Street', '9:05'], ['Station']] }), ['picture.rows must be 1 to 5 rows, each a list of 2 to 4 short cells of text, such as [["High Street", "9:05"], ["Station", "9:20"]]'], 'a row of one cell is not a table');
    assert.deepEqual(table({ rows: [['High Street', '9:05', '9:35'], ['Station', '9:20']] }), ['picture.rows must all have the same number of cells']);
    assert.deepEqual(table({ columns: ['Stop', 'First', 'Second'] }), ['picture.columns has 3 headings for rows of 2 cells: give one for each column']);
    assert.match(table({ rows: Array.from({ length: 6 }, () => ['Stop', '9:05']) })[0], /^picture\.rows must be 1 to 5 rows/);
    assert.match(table({ rows: [['A', 'B', 'C', 'D', 'E']] })[0], /^picture\.rows must be 1 to 5 rows/);
    assert.match(table({ rows: [['A cell that goes on for far too long', '9:05']] })[0], /^picture\.rows must be 1 to 5 rows/, 'a cell is 24 letters at most');
    assert.match(table({ rows: [['Twenty letters long..', 'Twenty letters long..', 'Twenty letters long..']] })[0], /^picture: this table is too wide to read: the longest cell of each column comes to 63 letters, and 56 fit\./);
    assert.deepEqual(table({ rows: [['High Street', 905]] }).length, 1, 'a cell is text, not a number');
  });

  it('highlights code without losing a character', () => {
    for (const line of ["export default { title: 'Tea', n: 42 }; // done", 'const s = "a \\" b";', '', '  # a comment']) {
      assert.equal(highlight(line).map(([s]) => s).join(''), line);
    }
    const colours = Object.fromEntries(highlight("const n = 'x'; // hi").map(([s, c]) => [s, c]));
    assert.notEqual(colours.const, colours.n, 'keywords stand out');
    assert.notEqual(colours["'x'"], colours.n, 'and strings');
    assert.notEqual(colours['// hi'], colours.n, 'and comments');
  });
});

describe('people', () => {
  const colours = (picture) => {
    const g = fakeContext();
    createKit(g, {}).picture(picture, 30);
    return new Set(g.rects.map((r) => r.c));
  };

  it('are a woman, a man, a girl and a boy, and anyone at all', () => {
    assert.deepEqual(PERSON_ICONS, ['woman', 'man', 'girl', 'boy', 'baby']);
    for (const name of [...PERSON_ICONS, 'person', 'people', 'children']) assert.ok(name in ICONS, name);
    assert.ok(ICON_GROUPS['People and home'].includes('woman'));
    // person is nobody in particular: a plain outline, with no face, skin or hair to make them anyone
    assert.ok(ICONS.person.every((row) => /^[kt.]+$/.test(row)), 'person is an outline');
  });

  it('come in more than one colour: a group is never one skin', () => {
    const skins = Object.keys(SKINS).length;
    assert.equal(skins, 3);
    for (const letter of ['s', 'S', 'd']) assert.ok(letter in PALETTE, `${letter} is a skin letter`);
    for (const group of ['people', 'children']) {
      const used = new Set([...ICONS[group].join('')].filter((ch) => ['s', 'S', 'd'].includes(ch)));
      assert.ok(used.size >= 2, `${group} has two skins in it`);
    }
  });

  it('look as the reel says, when it says', () => {
    const laura = { icon: 'woman', label: 'Laura', skin: 'deep', hair: 'ginger' };
    assert.deepEqual(pictureProblems({ type: 'icons', items: [laura, { icon: 'man', skin: 'light' }] }), []);
    assert.deepEqual(pictureProblems({ type: 'compare', bad: { icon: 'boy', label: 'Sam', hair: 'grey' }, good: { ...laura } }), []);
    assert.deepEqual(personLook(laura), { s: SKINS.deep, n: HAIRS.ginger });
    const seen = colours({ type: 'icons', items: [laura] });
    assert.ok(seen.has(SKINS.deep) && seen.has(HAIRS.ginger), 'drawn in her skin and hair');
    assert.ok(!seen.has(PALETTE.s), 'and not in the light skin');
    assert.ok(colours({ type: 'compare', bad: { icon: 'car', label: 'Drive' }, good: laura }).has(SKINS.deep), 'on a compare card too');
  });

  it('take a look only where there is one person to give it to, and only a look there is', () => {
    for (const item of [{ icon: 'house', skin: 'deep' }, { icon: 'people', hair: 'black' }, { icon: 'woman', skin: 'green' }, { icon: 'man', hair: 'pink' }, { icon: 'girl', height: 'tall' }]) {
      assert.equal(pictureProblems({ type: 'icons', items: [item] }).length, 1, JSON.stringify(item));
    }
  });

  it('given no look, get one of their own: every skin and many hair colours, the same for the same person in every scene', () => {
    const names = ['Laura', 'Sam', 'Priya', 'Tom', 'Ada', 'Kwame', 'Mei', 'Omar', 'Jo', 'Ravi', 'Ellen', 'Chen', 'Nia', 'Ben', 'Zara', 'Luis'];
    const looks = names.map((label) => personLook({ icon: 'woman', label }));
    assert.equal(new Set(looks.map((l) => l.s)).size, 3, 'all three skins');
    assert.ok(new Set(looks.map((l) => l.n)).size >= 3, 'several hair colours');
    assert.deepEqual(personLook({ icon: 'woman', label: 'Laura' }), personLook({ icon: 'girl', label: ' LAURA ' }, 3), 'the same person, the same look');
    const places = [0, 1, 2, 3].map((i) => personLook({ icon: 'man' }, i).s);
    assert.ok(new Set(places).size >= 2, 'unlabelled people side by side differ');
    assert.equal(personLook({ icon: 'house', label: 'Home' }), null);
  });
});

describe('the no signal card', () => {
  it('fills the whole picture, says NO SIGNAL and restores what it changes', () => {
    const g = fakeContext(), px = createKit(g, {});
    noSignal(0, px);
    assert.equal(coverage(g.rects, { x: 0, y: 0, w: 320, h: 180 }), 320 * 180);
    assert.ok(g.texts.some((x) => x.str === 'NO SIGNAL'));
    assert.equal(g.depth, 0);
  });

  it('crackles with static as time passes, and holds still at one moment', () => {
    const at = (t) => { const g = fakeContext(); noSignal(t, createKit(g, {})); return JSON.stringify(g.rects); };
    assert.equal(at(1.2), at(1.2));
    assert.notEqual(at(0), at(1.2));
  });
});

describe('the icons', () => {
  it('are all square, the same size, and drawn in palette letters', () => {
    for (const [name, rows] of Object.entries(ICONS)) {
      assert.equal(rows.length, ICON_SIZE, `${name} has ${ICON_SIZE} rows`);
      for (const row of rows) {
        assert.equal(row.length, ICON_SIZE, `${name}: "${row}" is ${ICON_SIZE} wide`);
        assert.ok([...row].every((ch) => ch === '.' || ch in PALETTE), `${name}: "${row}" uses only palette letters`);
      }
    }
    assert.deepEqual(ICON_NAMES, Object.keys(ICONS));
  });

  it('keep the first twenty where they were, with plenty more to choose from', () => {
    assert.deepEqual(ICON_NAMES.slice(0, 20), ['letter', 'document', 'phone', 'money', 'house', 'calendar', 'clock', 'person', 'people', 'heart',
      'tick', 'cross', 'warning', 'lock', 'computer', 'lightbulb', 'cup', 'car', 'question', 'star']);
    assert.ok(ICON_NAMES.length >= 60, `${ICON_NAMES.length} icons`);
    for (const name of ['water', 'fire', 'bolt', 'sun', 'book', 'key', 'bus', 'pill', 'card', 'baby']) assert.ok(name in ICONS, name);
    for (const name of ICON_NAMES) assert.match(name, /^[a-z]+$/, `${name} is one plain word`);
  });

  it('are each in one group, and no group names an icon that is not there', () => {
    const grouped = Object.values(ICON_GROUPS).flat();
    assert.deepEqual([...grouped].sort(), [...ICON_NAMES].sort());
    assert.equal(new Set(grouped).size, grouped.length, 'none is in two groups');
  });

  it('are not blank, and no two are the same picture', () => {
    const seen = new Map();
    for (const [name, rows] of Object.entries(ICONS)) {
      const art = rows.join('\n');
      assert.ok([...art].filter((ch) => ch !== '.' && ch !== '\n').length >= 20, `${name} has something in it`);
      assert.equal(seen.get(art), undefined, `${name} is the same as ${seen.get(art)}`);
      seen.set(art, name);
    }
  });

  it('show on the dark blue of a picture: none is drawn only in black', () => {
    for (const [name, rows] of Object.entries(ICONS)) {
      assert.ok([...rows.join('')].some((ch) => ch !== '.' && ch !== 'k'), `${name} has a colour besides its outline`);
    }
  });

  it('are all named in docs/scenes.md for a stage: every place and everything a person wears, and nothing else', () => {
    const text = readFileSync(new URL('../docs/scenes.md', import.meta.url), 'utf8').replace(/\n\s*/g, ' ');
    const named = (list) => [...(new RegExp(`${list}([^(]*)\\(`).exec(text)?.[1] ?? '').matchAll(/`([\w-]+)`/g)].map((m) => m[1]);
    assert.deepEqual(named('- `place`: '), Object.keys(PLACES));
    assert.deepEqual(named('`wears`, which says what they do: '), Object.keys(WEARS));
  });

  it('are all listed, by group, where people and agents read what there is', () => {
    for (const file of ['../docs/scenes.md', '../skill/pixel-reel/SKILL.md']) {
      const text = readFileSync(new URL(file, import.meta.url), 'utf8');
      for (const [group, names] of Object.entries(ICON_GROUPS)) {
        assert.ok(text.includes(`**${group}:** ${names.map((n) => `\`${n}\``).join(', ')}`), `${file} lists ${group}`);
      }
    }
  });
});

describe('where a title\'s words end', () => {
  // the site's player stands its big Play a step under them (site/js/player.js, site.css): at a fixed 60% of the picture it
  // stood 3 to 24 pixels under them as the player was smaller or bigger, and over a question on two lines (round 134, Priya)
  it('is the foot of the last line the title is drawn with, however long its words', () => {
    const long = 'Why do my wireless headphones keep cutting out every time I get on the train to work, and what can I do?';
    for (const p of [
      { type: 'title', text: 'TEA', sub: 'The proper way' },
      { type: 'title', text: 'TEA' },
      { type: 'title', text: 'A TITLE FAR TOO LONG FOR ITS ROOM', sub: 'Why is it blue?' },
      { type: 'title', text: 'HEADPHONES', sub: long.slice(0, 70) },
      { type: 'title', text: 'HEADPHONES', sub: long }
    ]) {
      const g = fakeContext(), px = createKit(g, {});
      PICTURES.title.draw(10, px, p);   // at rest: its title has dropped in and its second line is typed
      const words = g.texts.filter((t) => t.str.trim() && /^[A-Za-z?,. ]+$/.test(t.str));
      const foot = Math.max(...words.map((t) => t.y + parseFloat(t.font)));
      assert.equal(titleFoot(px, p), foot, `${p.text} / ${p.sub ?? '(no second line)'}`);
    }
  });

  it('comes lower as the second line takes more rows', () => {
    const px = createKit(fakeContext(), {});
    const one = titleFoot(px, { type: 'title', text: 'TEA', sub: 'The proper way' });
    const two = titleFoot(px, { type: 'title', text: 'TEA', sub: 'The proper way to make a cup of tea, as the people who grow it make it' });
    assert.equal(one, 102, 'most titles\' words end at row 102 of 180, the player\'s default (site.css)');
    assert.equal(two, one + 17);
  });
});
