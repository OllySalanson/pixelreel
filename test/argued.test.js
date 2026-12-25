import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatGuide } from '../service/mcp.mjs';

describe('what people argue over', () => {
  const guide = formatGuide(), start = guide.indexOf('What people argue over'), told = guide.slice(start, start + 4200);

  it('is told fairly to both sides, by whoever writes a reel', () => {
    assert.ok(start > 0);
    for (const rule of [/the reason it would give first itself/, /as much room, as many reasons/, /so have the other's, each with who counted it/, /what befell each people in it, never one people's alone/, /people for both, never people for one and a sign or a building for the other/, /a tick, a cross or a warning sign/, /No title says who wins it/]) assert.match(told, rule);
  });

  it('is never an argument where a thing is settled', () => {
    assert.match(told, /Say what is settled plainly, with no other side to it \(the Holocaust, a warming climate/);
  });

  it('is no part of what the cards were told, which go back exactly as they were', () => {
    assert.ok(!formatGuide([], [], { pictures: 'cards' }).includes('What people argue over'));
  });
});
