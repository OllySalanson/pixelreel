// A letter the black pen has been over (site/js/pen.js) goes to whoever writes the reel with thick black bars on it: they are told what those are, or the film would tell somebody that their own
// name is blacked out.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createWriter } from '../service/writer.mjs';

describe('what is under the black', () => {
  it('is told to whoever writes a reel of a photo, given by itself or with a note, and in no other', async () => {
    const asked = [], stream = (request) => { asked.push(JSON.stringify(request.messages[0].content)); throw new Error('enough'); };
    const write = createWriter({ client: { messages: { stream }, beta: { messages: { stream } } } }), photo = { kind: 'picture', type: 'image/jpeg', data: '/9j/4AAQ' };
    for (const source of [photo, { kind: 'notes', notes: ['what do i do'], file: photo }, { kind: 'text', text: 'Your bill is £96.14.' }, { kind: 'notes', notes: ['why is the sky blue'] }]) await write(source).catch(() => {});
    assert.deepEqual(asked.map((words) => words.includes('Never speak of the black')), [true, true, false, false]);
  });
});
