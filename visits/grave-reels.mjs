// Gives the practice site a grave film and a calm one, with the volcano's recordings under their words
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
const stage = (place, things) => ({ type: 'stage', place, things, moves: [{ do: 'pulse', on: things[0].id }] }), scene = (title, say, picture) => ({ title, caption: title, say, picture });
const REELS = {
  'walk-grave': { title: 'What was the Holocaust?', scenes: [
    scene('Laws took their rights', 'Laws took away their jobs and their homes.', stage('plain', [{ id: 'law', is: 'document', spot: 'left', label: 'Nazi laws' }, { id: 'home', is: 'house', spot: 'right', label: 'Jewish homes' }])),
    scene('Murder', 'The Nazis murdered six million Jews.', stage('plain', [{ id: 'track', is: 'calendar', spot: 'left', label: '1933 to 1945' }])),
    scene('Remembered', 'Each year, on 27 January, they are remembered.', stage('plain', [{ id: 'c', is: 'candle', spot: 'middle', label: '27 January' }]))] },
  'walk-calm': { title: 'Who was Henry VIII?', scenes: [
    scene('A king at seventeen', 'Henry VIII became king of England in 1509.', stage('castle', [{ id: 'h', is: 'king', spot: 'left', label: 'Henry VIII' }, { id: 'c', is: 'castle', spot: 'right', label: 'His palace' }])),
    scene('Six wives', 'He had six wives, and two of them were beheaded.', { type: 'list', heading: 'His wives', items: ['Catherine', 'Anne', 'Jane'] }),
    scene('His church', 'He made himself head of the Church of England.', stage('plain', [{ id: 'k', is: 'church', spot: 'left', label: 'His own church' }]))] }
};
const from = 'reels/volcano/audio', clips = JSON.parse(readFileSync(`${from}/manifest.json`, 'utf8'));
for (const [name, reel] of Object.entries(REELS)) {
  mkdirSync(`reels/${name}/audio`, { recursive: true });
  writeFileSync(`reels/${name}/reel.json`, JSON.stringify({ format: 'pixelreel/1', ...reel }));
  writeFileSync(`reels/${name}/audio/manifest.json`, JSON.stringify({ ...clips, clips: reel.scenes.map((one, i) => ({ ...clips.clips[i], text: one.say })) }));
  for (let i = 0; i < reel.scenes.length; i++) copyFileSync(`${from}/${clips.clips[i].file}`, `reels/${name}/audio/${clips.clips[i].file}`);
}
const stand = 'scripts/flow-stand.mjs', code = readFileSync(stand, 'utf8');
writeFileSync(stand, code.replace('const EXAMPLES = [\n', "const EXAMPLES = [\n  ['walk-grave', /holocaust/i], ['walk-calm', /henry/i],\n"));
