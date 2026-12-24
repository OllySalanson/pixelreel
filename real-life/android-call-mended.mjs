// The same phone call, with a mend put in first: once the phone gives the sound back, the picture goes on with it.
import { readFileSync, writeFileSync } from 'node:fs';
const swap = (file, a, b) => { const s = readFileSync(file, 'utf8'); if (s.split(a).length !== 2) throw new Error(`${file}: not found once: ${a.slice(0, 60)}`); writeFileSync(file, s.replace(a, () => b)); };
swap('src/narrator.js', "audio.onpause = () => { if (heard() && !audio.ended && audio.paused) onHalt(Math.round(audio.currentTime * 1000)); };", `audio.onplay = null;
    audio.onpause = () => {
      if (!heard() || audio.ended || !audio.paused) return;
      onHalt(Math.round(audio.currentTime * 1000));
      // the call over, the phone gives the sound back and the browser starts it by itself: the pictures go on with it
      audio.onplay = () => { audio.onplay = null; audio.pause(); onGoOn(); };
    };`);
swap('src/narrator.js', 'only = () => false,', 'only = () => false, onGoOn = () => {},');
swap('site/js/player.js', 'onHalt: (ms) => this.player?.pause(ms)', 'onGoOn: () => this.player?.play(), onHalt: (ms) => this.player?.pause(ms)');
swap('src/main.js', 'onHalt: (ms) => player.pause(ms)', 'onGoOn: () => player.play(), onHalt: (ms) => player.pause(ms)');
await import('./android-call.mjs');
