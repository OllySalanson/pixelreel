// Put it on my website, under a made reel (/r/<id>): one press copies a few lines for another website's page that play the
// reel there, in a frame (the service's /r/<id>/embed, which embed.js wakes), and opens a panel saying so, with the lines
// to see and copy again (#website). Asked for by a visitor who had made a reel and wanted it on her own site (flow round,
// 16 Dec 2026, Aisha). The top half touches no page, so Node can test it, and the service reads it too (embedCode).
import { count, reelName } from './count.js';
import { lineUnderHead } from './menu.js';
import { copyText } from './send.js';

/** How wide the frame is at most, in pixels: a column of most websites' pages, and a reel's picture is clear at it. */
export const EMBED_WIDTH = 720;

/**
 * How tall the frame is, for its width: as tall as the player in it, at the usual letters, as near as one line of CSS can
 * say. All that is under a reel's picture (the bar, its name and words, the buttons and the line that leads to Pixel Reel)
 * takes more of a narrow frame than of a wide one, as its words take more lines and its buttons go two by two. Measured
 * under a reel with a name of 26 letters (embed.html, 16 Dec 2026): 383 pixels at 260 across, 355 at 280, 299 from 300 to
 * 340, 268 from 360 to 450, 223 from 500 to 600 and 251 at 650 and 720. So the frame is as tall as the picture (9 / 16 of
 * its width) and 251 pixels, or 380 pixels less a quarter of its width, or under 300 across 640 pixels less 55% of it,
 * whichever is most: within 32 pixels of all of it from 300 across, and 32 to 38 short under that, where the name took
 * two lines. A frame that is taller has the room under the reel's words (site.css); one that is shorter (that narrow, or
 * a reel with a longer name) has its picture made as much smaller as it needs (fitScreen, player.js), and never cuts
 * anything off.
 */
export const EMBED_HEIGHT = 'max(56.25cqw + 251px, 31.25cqw + 380px, 640px - 55cqw)';

/**
 * How wide it is in a box that is as wide as what is in it, inside a column that centres that box: where its height is worked out from its width a browser takes
 * it to be empty, and it was nothing. Never a least width, which stuck out of a thin column at the side of a page.
 */
const LEAST = 260;

/** And its height in a browser that cannot work it out from its width (one older than 2023): a reel at its widest. */
const FIXED_HEIGHT = Math.round((EMBED_WIDTH * 9) / 16) + 251;

const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The lines another website's page needs to play the reel `id` called `title`, from the service at `origin`: a frame as
 * wide as its column, up to EMBED_WIDTH, and as tall as the player at that width, with the sound and a full screen
 * allowed, and a phone's screen kept on while it plays, which a frame may not ask for itself. In a column that goes by what is in
 * it (one that centres what it holds), it has a width all the same: with none it was nothing at all, over a gap 640 pixels tall. One line, in plain HTML with its looks in it, as a website's own editor takes it: no script, which many will
 * not take, and nothing from anywhere but the service. `at` is the reel's own address, for one that is not a made reel's
 * (the press page gives away the lines of /watch/pixel-reel).
 */
export function embedCode(origin, id, title, at = `/r/${encodeURIComponent(id)}`) {
  const src = `${origin}${at}/embed`;
  return `<div style="box-sizing:border-box;width:100%;max-width:${EMBED_WIDTH}px;container-type:inline-size;contain-intrinsic-width:${LEAST}px">` +
    `<iframe src="${escapeAttr(src)}" title="${escapeAttr(`${title}, a pixel reel`)}" width="${EMBED_WIDTH}" height="${FIXED_HEIGHT}" ` +
    `style="display:block;width:100%;height:${EMBED_HEIGHT};border:0" allow="autoplay; fullscreen; screen-wake-lock" loading="lazy"></iframe></div>`;
}

/** What the panel says, once the press has tried to copy the lines (`how`): its name, and under it what to do with them. */
export const websiteWords = (how) => (how === 'copied'
  ? { title: 'Code copied', says: 'Paste it into your web page, where the reel should go.' }
  : { title: 'Put it on your website', says: 'That did not copy. Copy this, and paste it into your web page.' });

/**
 * Wakes <button data-website> under a made reel (`holder`, #watch): watch.js shows it with Send it, once there is something
 * to play. A press copies the lines at once and opens the panel; Copy again copies them again.
 */
export function startWebsite(holder) {
  const panel = document.getElementById('website'), button = holder.querySelector('button[data-website]');
  if (!panel || !button) return;
  const id = holder.dataset.watch, heading = document.getElementById('website-title'), says = document.getElementById('website-says');
  const box = document.getElementById('website-code'), again = document.getElementById('website-copy'), done = document.getElementById('website-done');
  const code = () => embedCode(location.origin, id, button.dataset.website || document.getElementById('watch-title')?.textContent || 'A pixel reel');
  const copy = async () => {
    const how = (await copyText(code())) ? 'copied' : 'failed';
    if (how === 'copied') count('reel_shared', { method: 'website', reel: reelName(id) });
    return how;
  };
  button.addEventListener('click', async () => {
    const how = await copy(), words = websiteWords(how);
    heading.textContent = words.title;
    says.textContent = words.says;
    box.value = code();
    done.textContent = '';
    panel.showModal();
    if (how === 'failed') box.select();
  });
  again.addEventListener('click', async () => {
    done.textContent = '';
    const how = await copy();
    // said again a moment later, so a screen reader hears it a second time
    setTimeout(() => { done.textContent = how === 'copied' ? 'Copied again.' : 'That did not copy.'; }, 50);
    if (how === 'failed') box.select();
  });
  box.addEventListener('focus', () => box.select());
  lineUnderHead(panel);
  panel.addEventListener('click', (e) => {
    if (e.target === panel || e.target.closest?.('[data-close]')) panel.close();
  });
}
