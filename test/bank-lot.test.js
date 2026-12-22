import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { readPictures } from '../service/bank.mjs';
import { FAIR, readTray, readTried, take } from '../scripts/bank.mjs';
import { DRAW, DRAWER, JUDGE, JUDGE_EACH, JUDGES, labelOf, replyLines, runLot, staged, tidy } from '../scripts/bank-lot.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-bank-lot-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

// a small bee and a honey jar, as the bank's own tests draw them
const BEE = ['..ww....', '.wwwkk..', 'kykykyk.', 'kykykykk', '.kkkkk..', '..k.k...'];
const JAR = ['.kkkkkk.', '.krrrrk.', 'kkkkkkkk', 'kyyyyyyk', 'kyywyyyk', 'kyyyyyyk', 'kkkkkkkk'];
const ANT = ['..k..k..', '...kk...', '.kkkkkk.', 'kNNkkNNk', '.kkkkkk.', 'k.k..k.k'];

/** A bank with three names listed and the ant drawn. */
function bankDir(name) {
  const dir = join(tmp, name);
  mkdirSync(join(dir, 'names'), { recursive: true });
  mkdirSync(join(dir, 'pictures'), { recursive: true });
  writeFileSync(join(dir, 'names', 'animals.jsonl'), ['{"name":"bee","says":"a bee","words":["honeybee"]}', '{"name":"ant","says":"an ant","words":[]}', '{"name":"wasp","says":"a wasp","words":[]}', ''].join('\n'));
  writeFileSync(join(dir, 'names', 'food.jsonl'), '{"name":"honey-jar","says":"a jar of honey","words":[]}\n');
  writeFileSync(join(dir, 'pictures', 'animals.jsonl'), `${JSON.stringify({ name: 'ant', rows: ANT, by: 'a test', day: '2026-12-18', seen: 'an ant' })}\n`);
  return dir;
}
const write = (file, lines) => { writeFileSync(file, lines.map((line) => JSON.stringify(line)).join('\n') + '\n'); return file; };
const read = (file) => readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));

/**
 * A stand-in for Claude on the login: the drawer draws what `drawings` holds for a name (a
 * list: one drawing a call, in turn), and each judge says yes unless `no` says otherwise for
 * that judge, given the picture's number and the image it was shown; `slow` says how many ms a
 * call takes, by its tag. Every call is noted in `calls`.
 */
function standIn({ drawings = {}, no = {}, fail = null, slow = () => 0 } = {}) {
  const calls = [], turns = {};
  const ask = async (tag, params) => {
    calls.push({ tag, params });
    await new Promise((done) => setTimeout(done, slow(tag)));
    if (fail?.(tag, calls.length)) throw new Error('claude -p failed (1): the five-hour limit');
    const content = params.messages[0].content;
    let text;
    if (params.system === DRAW) {
      const asked = [...content[0].text.matchAll(/^- ([a-z-]+): /gm)].map((m) => m[1]);
      text = `Here they are:\n${asked.map((name) => { const turn = turns[name] = (turns[name] ?? 0) + 1, rows = drawings[name]?.[turn - 1]; return rows ? JSON.stringify({ name, rows }) : ''; }).join('\n')}\nDone.`;
    } else {
      const who = JUDGES.find(([, model]) => model === params.model)[0];
      const numbers = content.filter((block) => block.type === 'text').map((block) => Number(/Picture (\d+)/.exec(block.text)[1]));
      const images = content.filter((block) => block.type === 'image').map((block) => block.source.data);
      text = numbers.map((n, i) => JSON.stringify({ n, looks: `thing ${n}`, fair: no[who]?.(n, images[i]) ? 'no' : 'yes', why: 'a test' })).join('\n');
    }
    return { result: { result: text, total_cost_usd: 0.01 }, keySource: 'none', weekly: 0.12 };
  };
  return { ask, calls };
}

describe('a lot of the bank\'s pictures', () => {
  it('reads the JSON objects a reply holds, one a line, whatever is written round them', () => {
    assert.deepEqual(replyLines('Here:\n{"n":1,"fair":"yes"}\n- {"n": 2} as said\n{broken\nnothing'), [{ n: 1, fair: 'yes' }, { n: 2 }]);
  });

  it('makes a drawing\'s rows one length, with no empty edge', () => {
    assert.deepEqual(tidy({ name: 'x', rows: ['......', '.kkk', '.kyk..', '.kkk'], colours: {} }), { name: 'x', rows: ['kkk', 'kyk', 'kkk'] });
    assert.deepEqual(tidy({ name: 'bee', rows: BEE.map((row) => row.replace(/w/g, 'W')), colours: { W: '#dff3ff' } }).colours, { W: '#dff3ff' });
  });

  it('writes a name as a reel\'s label does, a letter of the alphabet as a capital', () => {
    assert.deepEqual(['honey-jar', 'letter-l', 'letter-opener', 'x-ray'].map(labelOf), ['Honey jar', 'Letter L', 'Letter opener', 'X ray']);
  });

  it('shows each judge the drawing as a reel does, on a stage with its name under it', () => {
    const image = staged({ name: 'honey-jar', rows: JAR });
    assert.equal(image.type, 'image');
    assert.equal(image.source.media_type, 'image/png');
    assert.equal(Buffer.from(image.source.data, 'base64').subarray(1, 4).toString(), 'PNG');
    assert.notEqual(image.source.data, staged({ name: 'honey-pot', rows: JAR }).source.data, 'the name is in the picture');
    assert.match(JUDGE, /label/);
    assert.match(DRAW, /## What to write/);
  });

  it('judges a tray: keeps what both judges pass, the first of a name\'s drawings that does, and leaves what either turns down', async () => {
    const dir = bankDir('judge'), out = join(tmp, 'judge-out');
    const tray = write(join(tmp, 'judge-tray.jsonl'), [
      { name: 'ant', rows: ANT },   // the bank has it: not asked about
      { name: 'bee', rows: BEE.map((row) => row.replace(/y/g, 'o')) },   // picture 1: opus says no
      { name: 'bee', rows: BEE.map((row) => row.replace(/w/g, 'W')), colours: { W: '#dff3ff' } },   // picture 2: both yes
      { name: 'honey-jar', rows: JAR },   // picture 3: sonnet says no
      { name: 'wasp', rows: ['kk'] }   // a fault: not asked about
    ]);
    const { ask, calls } = standIn({ no: { opus: (n) => n === 1, sonnet: (n) => n === 3 } });
    const got = await runLot({ mode: 'judge', file: tray, out, ask, dir, log: () => {} });
    assert.deepEqual([got.asked, got.passed, got.missed, got.failed], [2, ['bee'], ['honey-jar'], null]);
    assert.deepEqual(calls.map((call) => [call.tag, call.params.model, call.params.output_config.effort]), JUDGES.map(([who, model]) => [`judge-${who}-0`, model, 'medium']));
    assert.equal(calls[0].params.system, JUDGE);
    assert.deepEqual(read(join(out, 'pass.jsonl')), [{ name: 'bee', rows: BEE.map((row) => row.replace(/w/g, 'W')), colours: { W: '#dff3ff' } }]);
    assert.deepEqual(read(join(out, 'seen.jsonl')), [{ n: 1, seen: 'thing 2' }], 'what the first judge would call it without its name');
    assert.equal(readFileSync(join(out, 'pass.txt'), 'utf8'), 'bee');
    assert.deepEqual(read(join(out, 'miss.jsonl')).map((miss) => [miss.name, miss.says, miss.why]), [['honey-jar', 'a jar of honey', 'thing 3: a test']]);
    assert.ok(existsSync(join(out, 'sheet.png')));
    // and it goes into the bank as the lot says
    const seen = Object.fromEntries(read(join(out, 'seen.jsonl')).map((line) => [line.n, line.seen]));
    assert.deepEqual(take(readTray(join(out, 'pass.jsonl'), { dir }), { dir, seen, pass: ['bee'], fair: true, by: 'a test' }), { taken: ['bee'], left: [] });
    assert.equal(readPictures(dir).find((p) => p.name === 'bee').seen, `thing 2 (${FAIR})`);
    assert.deepEqual([...readTried(dir)], []);
  });

  it('asks the judges eleven drawings a call', async () => {
    const dir = bankDir('many'), names = Array.from({ length: JUDGE_EACH + 2 }, (_, i) => `thing-${String.fromCharCode(97 + i)}`);
    writeFileSync(join(dir, 'names', 'things.jsonl'), names.map((name) => JSON.stringify({ name, says: name, words: [] })).join('\n') + '\n');
    const { ask, calls } = standIn();
    const got = await runLot({ mode: 'judge', file: write(join(tmp, 'many.jsonl'), names.map((name) => ({ name, rows: JAR }))), out: join(tmp, 'many-out'), ask, dir, log: () => {} });
    assert.equal(got.passed.length, names.length);
    assert.deepEqual(calls.map((call) => call.tag).sort(), ['judge-opus-0', 'judge-opus-11', 'judge-sonnet-0', 'judge-sonnet-11']);
    assert.equal(calls.find((call) => call.tag === 'judge-sonnet-11').params.messages[0].content.filter((block) => block.type === 'image').length, 2);
  });

  it('draws the names the bank lacks, and draws a drawing the judges turned down once more, told why', async () => {
    const dir = bankDir('draw'), out = join(tmp, 'draw-out');
    const names = write(join(tmp, 'names.jsonl'), [{ name: 'ant', says: 'an ant', lot: 1 }, { name: 'bee', says: 'a bee', lot: 1 }, { name: 'honey-jar', says: 'a jar of honey', lot: 1 }, { name: 'wasp', says: 'a wasp', lot: 2 }]);
    const yellowJar = JAR, orangeJar = JAR.map((row) => row.replace(/y/g, 'o'));
    const { ask, calls } = standIn({ drawings: { bee: [BEE], 'honey-jar': [orangeJar, yellowJar] }, no: { opus: (n, image) => image === staged({ name: 'honey-jar', rows: orangeJar }).source.data } });
    const got = await runLot({ mode: 'draw', file: names, out, lot: 1, ask, dir, log: () => {} });
    assert.equal(got.asked, 2, 'the ant is drawn already, and the wasp is in another lot');
    assert.deepEqual([got.passed.sort(), got.missed], [['bee', 'honey-jar'], []]);
    const draws = calls.filter((call) => call.params.system === DRAW);
    assert.deepEqual(draws.map((call) => [call.tag, call.params.model, call.params.output_config.effort]), [['draw-0', DRAWER, 'high'], ['again-0', DRAWER, 'high']]);
    assert.match(draws[0].params.messages[0].content[0].text, /- bee: a bee\n- honey-jar: a jar of honey/);
    assert.match(draws[1].params.messages[0].content[0].text, /^Draw these:\n\n- honey-jar: a jar of honey \(a first drawing was turned down: thing \d: a test\. Draw it another way\)$/);
    assert.deepEqual(read(join(out, 'pass.jsonl')).find((d) => d.name === 'honey-jar').rows, yellowJar, 'the second drawing');
  });

  it('stops at a failed call, keeps what was answered, and carries on when run again, asking nothing twice', async () => {
    const dir = bankDir('stop'), out = join(tmp, 'stop-out'), tray = write(join(tmp, 'stop-tray.jsonl'), [{ name: 'bee', rows: BEE }, { name: 'honey-jar', rows: JAR }]);
    const first = standIn({ fail: (tag) => tag.includes('opus') });
    const stopped = await runLot({ mode: 'judge', file: tray, out, ask: first.ask, dir, log: () => {} });
    assert.match(stopped.failed, /five-hour limit/);
    assert.deepEqual(stopped.passed, [], 'nothing passes on one judge alone');
    const again = standIn();
    const carried = await runLot({ mode: 'judge', file: tray, out, ask: again.ask, dir, log: () => {} });
    assert.deepEqual([carried.failed, carried.passed], [null, ['bee', 'honey-jar']]);
    assert.deepEqual(again.calls.map((call) => call.tag), ['judge-opus-0'], 'the first judge\'s answer was kept');
  });

  it('asks the judges the same calls when run again, whichever drawing call answered first', async () => {
    const dir = bankDir('order'), out = join(tmp, 'order-out');
    const many = Array.from({ length: 13 }, (_, i) => `bee-${'abcdefghijklm'[i]}`);
    const names = write(join(tmp, 'order-names.jsonl'), many.map((name) => ({ name, says: 'a bee' })));
    const first = standIn({ drawings: Object.fromEntries(many.map((name) => [name, [BEE]])), slow: (tag) => (tag === 'draw-0' ? 30 : 0) });
    const got = await runLot({ mode: 'draw', file: names, out, ask: first.ask, dir, log: () => {} });
    assert.deepEqual([got.passed, first.calls.length], [many, 6], 'the first twelve answered last, and are still first');
    const again = standIn();
    const carried = await runLot({ mode: 'draw', file: names, out, ask: again.ask, dir, log: () => {} });
    assert.deepEqual([carried.passed, again.calls.length], [many, 0], 'every reply was kept, and found');
  });

  it('asks nothing and writes nothing in a dry run, but says what it would ask', async () => {
    const dir = bankDir('dry'), out = join(tmp, 'dry-out'), { ask, calls } = standIn();
    const got = await runLot({ mode: 'judge', file: write(join(tmp, 'dry-tray.jsonl'), [{ name: 'bee', rows: BEE }]), out, dry: true, ask, dir, log: () => {} });
    assert.deepEqual([got.asked, got.wouldAsk, calls.length, existsSync(out)], [1, ['judge-sonnet-0 (claude-sonnet-5-5)', 'judge-opus-0 (claude-opus-5-5)'], 0, false]);
  });
});
