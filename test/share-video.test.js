// Share video, under a made reel (site/js/video.js): the reel's MP4 to a phone's own way of sending things, or
// downloaded on a computer, waiting for the service to make it if it has not yet.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { madeVideo, sharesFiles, videoName, videoWords } from '../site/js/video.js';

globalThis.location ??= new URL('https://pixelreel.pro/r/abc');

describe('Share video', () => {
  it('names the file after the reel, as a person would type it', () => {
    assert.equal(videoName('Why do cats purr?'), 'Why do cats purr.mp4');
    assert.equal(videoName('Your gas bill: what it says'), 'Your gas bill what it says.mp4');
    assert.equal(videoName('Le thé, à l\'anglaise'), 'Le thé à l\'anglaise.mp4', 'its own letters kept');
    assert.equal(videoName('../../etc/passwd'), 'etc passwd.mp4', 'never a folder');
    assert.equal(videoName('?!'), 'Pixel Reel.mp4');
    assert.equal(videoName('a'.repeat(200)).length, 64, 'not past 60 letters and .mp4');
  });

  it('shares on a phone that can send files, and downloads everywhere else', () => {
    const can = { canShare: ({ files }) => files[0].type === 'video/mp4' };
    assert.equal(sharesFiles({ nav: can, coarse: () => true }), true);
    assert.equal(sharesFiles({ nav: can, coarse: () => false }), false, 'a computer downloads it, though Windows could share it');
    assert.equal(sharesFiles({ nav: {}, coarse: () => true }), false, 'a phone that cannot share files');
    assert.equal(sharesFiles({ nav: { canShare: () => { throw new TypeError('no'); } }, coarse: () => true }), false);
  });

  it('says how the video is getting on, never past 99% until it is made', () => {
    assert.equal(videoWords('queued'), 'Making the video. One moment.');
    assert.equal(videoWords('making', 0.4), 'Making the video: 40% done.');
    assert.equal(videoWords('making', 1), 'Making the video: 99% done.');
    assert.equal(videoWords('saved'), 'Done. It is in your downloads.');
    assert.equal(videoWords('failed'), 'The video could not be made. Try again in a while.');
    assert.equal(videoWords('none'), '');
  });

  it('takes a made video at once, from this address', async () => {
    const asked = [];
    const get = async (url, options = {}) => { asked.push([options.method ?? 'GET', url]); return Response.json({ state: 'ready', video: 'https://elsewhere.example/r/abc/video.mp4' }); };
    assert.equal(await madeVideo('abc', { get }), '/r/abc/video.mp4');
    assert.deepEqual(asked, [['GET', '/r/abc/play.json']]);
  });

  it('asks for a video not made yet, once, and waits for it, saying how far it has got', async () => {
    const answers = [
      { state: 'ready', videoState: 'none' },
      { videoState: 'queued' },   // the POST
      { state: 'ready', videoState: 'making', videoPart: 0.3 },
      { state: 'ready', videoState: 'making', videoPart: 0.8 },
      { state: 'ready', video: '/r/abc/video.mp4' }
    ];
    const asked = [], told = [];
    const get = async (url, options = {}) => { asked.push(options.method ?? 'GET'); return Response.json(answers.shift()); };
    assert.equal(await madeVideo('abc', { get, onState: (...said) => told.push(said), wait: async () => {} }), '/r/abc/video.mp4');
    assert.deepEqual(asked, ['GET', 'POST', 'GET', 'GET', 'GET']);
    assert.deepEqual(told, [['queued', 0], ['making', 0.3], ['making', 0.8]]);
  });

  it('asks for one that is only waiting its turn, once, so that it goes before those nobody has asked for', async () => {
    const answers = [{ state: 'ready', videoState: 'queued' }, { videoState: 'queued' }, { state: 'ready', videoState: 'queued' }, { state: 'ready', video: '/r/abc/video.mp4' }];
    const asked = [];
    const get = async (url, options = {}) => { asked.push(options.method ?? 'GET'); return Response.json(answers.shift()); };
    assert.equal(await madeVideo('abc', { get, wait: async () => {} }), '/r/abc/video.mp4');
    assert.deepEqual(asked, ['GET', 'POST', 'GET', 'GET']);
  });

  it('asks once more for a video that failed, and says so if it fails again', async () => {
    const answers = [{ state: 'ready', videoState: 'failed' }, { videoState: 'queued' }, { state: 'ready', videoState: 'failed' }];
    const asked = [];
    const get = async (url, options = {}) => { asked.push(options.method ?? 'GET'); return Response.json(answers.shift()); };
    await assert.rejects(madeVideo('abc', { get, wait: async () => {} }), /^Error: The video could not be made\. Try again in a while\.$/);
    assert.deepEqual(asked, ['GET', 'POST', 'GET']);
  });

  it('passes on why the service would not make one, and says when the reel has gone', async () => {
    const refusing = [{ state: 'ready', videoState: 'none' }, { error: 'No more videos for now. Try again in an hour.' }];
    const get = async () => (refusing.length === 1 ? Response.json(refusing.shift(), { status: 429 }) : Response.json(refusing.shift()));
    await assert.rejects(madeVideo('abc', { get, wait: async () => {} }), /No more videos for now\. Try again in an hour\./);
    await assert.rejects(madeVideo('abc', { get: async () => Response.json({ state: 'gone' }, { status: 404 }) }), /This reel has gone\./);
  });
});
