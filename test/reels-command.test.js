import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { daysOf, parseArgs, whereOver, whereText } from '../scripts/reels.mjs';
import { DiskStore } from '../service/store.mjs';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-reels-command-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

describe('npm run reels -- where', () => {
  it('reads its days, a week to today unless told', () => {
    assert.deepEqual(parseArgs(['where'], '2026-12-16'), { command: 'where', from: '2026-12-09', to: '2026-12-16', data: null });
    assert.deepEqual(parseArgs(['where', '--from', '2026-12-01', '--to', '2026-12-02', '--data', 'x'], '2026-12-16'), { command: 'where', from: '2026-12-01', to: '2026-12-02', data: 'x' });
    assert.match(parseArgs([], '2026-12-16').problem, /npm run reels -- where/);
    assert.match(parseArgs(['where', '--from', '1 Dec'], '2026-12-16').problem, /YYYY-MM-DD/);
    assert.match(parseArgs(['where', '--from', '2026-12-17'], '2026-12-16').problem, /after/);
    assert.deepEqual(daysOf('2026-12-30', '2027-01-01'), ['2026-12-30', '2026-12-31', '2027-01-01']);
  });

  it('counts the reels of those days by place and by way made, apart from those made before either was kept', async () => {
    const store = new DiskStore(join(tmp, 'store'));
    await store.put('daybook/2026-12-15/a.json', JSON.stringify({ id: 'a', how: 'website' }));
    await store.put('daybook/2026-12-16/b.json', JSON.stringify({ id: 'b', way: 'website', place: 'GB-SCT' }));
    await store.put('daybook/2026-12-16/c.json', JSON.stringify({ id: 'c', way: 'connector', place: 'unknown' }));
    await store.put('daybook/2026-12-17/d.json', JSON.stringify({ id: 'd', way: 'website', place: 'US' }));
    const counted = await whereOver(store, '2026-12-15', '2026-12-16');
    assert.equal(counted.reels, 3);
    const text = whereText(counted, '2026-12-15', '2026-12-16');
    assert.match(text, /^3 reels made 2026-12-15 to 2026-12-16\.\n1 of them was made before/);
    assert.match(text, /By place:\n {6}1 {2}Scotland \(GB-SCT\)\n {6}1 {2}not known\n/);
    assert.match(text, /By way made:\n {6}1 {2}connector\n {6}1 {2}website$/);
  });
});
