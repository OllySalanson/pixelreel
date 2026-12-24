// The front page, ten sizes of phone, three engines, somebody new.
import { run, walk } from './mended-kit.mjs';
await run(['webkit', 'chromium', 'firefox'].flatMap((b) => [[320, 568], [360, 640], [375, 667], [384, 700], [390, 664], [390, 760], [393, 740], [402, 780], [412, 780], [430, 830]].map((x) => walk(`${b.slice(0, 2)}-${x.join('-')}`, b, '/', x))));
