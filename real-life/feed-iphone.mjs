// Feed me yours in Safari's engine and in Firefox, and with a photo that a phone took on its side and only says so (its EXIF turn), as every iPhone's upright photo is.
import { BILL, DARK, end, gives, LAPTOP, one, opens, photo, PHONE, PLAIN, tale, together } from './feed-kit.mjs';
import { IPHONE } from './kit.mjs';
// a photo stored on its side, with the turn that puts it upright (6: a quarter turn to the right), as an iPhone's own camera writes it
const turned = () => { const { buffer } = photo('#f7f3e6', { w: 1600, h: 1200, lines: [['stored on its side', 60, 600], ['UP IS LEFT', 60, 100]] }); const tiff = Buffer.from([0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0]), body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]), seg = Buffer.alloc(4); seg[0] = 0xff; seg[1] = 0xe1; seg.writeUInt16BE(body.length + 2, 2); return { name: 'IMG_0042.JPG', mimeType: 'image/jpeg', buffer: Buffer.concat([buffer.subarray(0, 2), seg, body, buffer.subarray(2)]) }; };
const held = (name, who, more) => tale(name, who, async (s) => { await opens(s); await s.step('Held up', () => gives(s.page, turned())); s.end('fine', 'look at the picture: do the words run down the page, as they should once it is turned?'); }, more);
await together(one('iphone', 'A letter, on an iPhone', PLAIN, false, { device: IPHONE, browser: 'webkit' }), one('iphone-child', 'A child, on an iPhone', DARK, true, { device: IPHONE, browser: 'webkit' }), one('firefox', 'A letter, in Firefox', PLAIN, false, { browser: 'firefox' }));
await together(held('turned', 'An iPhone photo, in Chrome', {}), held('turned-iphone', 'The same on the iPhone', { device: IPHONE, browser: 'webkit' }), held('turned-firefox', 'The same in Firefox', { browser: 'firefox' }));
await end();
