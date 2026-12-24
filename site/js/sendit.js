// Send it, under a made reel and at its end (/r/<id>): the one button for passing the reel on. On a phone it opens the
// phone's own way of sending things, with the reel itself as a video once the page has it, so it plays inside WhatsApp
// or a message, and its link with it. On a computer, which has no such way, it copies the link at once and opens a panel
// saying so (#send), with the other ways on: WhatsApp, Email, Download video, a code for a phone's camera, Print the
// pictures, and Put it on my website. A phone opens the panel too, where its own way cannot be had. The top half touches no page, so Node can test it.
import { createKit, H, W } from '../../src/kit.js';
import { count, reelName } from './count.js';
import { lineUnderHead, lineUpRows } from './menu.js';
import { unreached } from './mine.js';
import { asker, whileItComes } from './older.js';
import { copyText, countSent, phoneShare, sendWords } from './send.js';
import { linkFor, nameFor, paintShow } from './present.js';
import { askForVideo, filmHere, madeVideo, onThisPage, sharesFiles, videoName, videoWords } from './video.js';

const AGAIN_MS = 15000;   // how long before asking again for a video that was not made yet
const TRIES = 40;         // and how many times to ask, at most: ten minutes of the page in view

/** The words a reel called `title` goes with, to somebody called `name` where it has one. */
export const wordsTo = (title, name = '') => (name ? `${name}, this is for you. ${sendWords(title)}` : sendWords(title));

/** The panel's other ways on, for a reel called `title` at `url`: a message in WhatsApp, and an email, each with the reel's words and its link, for somebody called `name` where it has one. */
export function sendLinks(title, url, name = '') {
  const words = wordsTo(title, name);
  return {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${words} ${url}`)}`,
    email: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${words}\n\n${url}`)}`
  };
}

/** What the panel says, once Send it has tried to copy the link (`how`, as sendReel says): its name, and under it what was not done. The link itself is under that. */
export const panelWords = (how) => (how === 'copied' ? { title: 'Link copied', says: '' } : { title: 'Send it', says: 'That did not copy. The link is:' });

/** The link shown in the panel, in two parts, the address and the reel's own name, so where it cannot be one line it breaks between them. */
export function linkParts(url) {
  const name = url.lastIndexOf('/') + 1;
  return name > 0 && name < url.length ? [url.slice(0, name), url.slice(name)] : [url];
}

/**
 * Passes a reel on with a phone's own way of sending things (`share`): the video `file`, with the reel's words and link,
 * where the page has it, or else the link. Resolves to 'video' or 'shared' (the phone has taken over), 'stopped' (they
 * changed their mind) or 'failed'.
 */
export async function shareReel(title, url, { share, file = null, name = '' }) {
  try {
    await share(file ? { files: [file], title, text: `${sendWords(title)} ${url}` } : { title, text: wordsTo(title, name), url });
    return file ? 'video' : 'shared';
  } catch (err) {
    return err?.name === 'AbortError' ? 'stopped' : 'failed';
  }
}

/**
 * Wakes every <button data-send-it> on a made reel's page (`holder`, #watch): watch.js shows them once there is something
 * to send, and names the reel in their data-send. `leaveFull` takes the reel out of full screen, for the panel to be seen. `cast` is who is in it, for their name in
 * lights (present.js), and `plays` whether it is a reel that may be sent so: { offer } asks it again.
 */
export function startSendIt(holder, { leaveFull = () => {}, cast = () => [], plays = () => false } = {}) {
  const panel = document.getElementById('send'), buttons = holder.querySelectorAll('button[data-send-it]');
  if (!panel || !buttons.length) return;
  const id = holder.dataset.watch, heading = document.getElementById('send-title'), says = document.getElementById('send-says');
  const link = document.getElementById('send-link');
  const rows = panel.querySelector('.send-list'), video = panel.querySelector('[data-send-by="video"]'), printer = panel.querySelector('[data-send-by="print"]');
  // Put it on my website, as its own button under the reel does it (startWebsite, website.js), wherever there is one
  const site = panel.querySelector('[data-send-by="website"]'), onSite = holder.querySelector('button[data-website]');
  const title = () => ('care' in holder.dataset ? '' : buttons[0].dataset.send) || 'Pixel Reel';   // not what somebody's own trouble is, in a message anybody may see come in
  const fileName = () => videoName('ours' in holder.dataset ? title() : '');   // a file is seen by anybody who has the phone or the computer: only the site's own are named
  const url = () => location.origin + location.pathname;   // the reel's own address, never the key after it
  const counted = (method) => count('reel_shared', { method, reel: reelName(id) });
  const share = phoneShare();
  // their name in lights: typed, it is drawn as they will see it, and in every way on from the panel. A page opened before there was one has no line for it (`lights` is null)
  const lights = panel.querySelector('#send-lights'), theirs = panel.querySelector('#send-name'), stage = lights?.querySelector('canvas'), g = stage?.getContext('2d'), px = g && createKit(g);
  const name = () => (lights && plays() ? nameFor(theirs.value) : ''), theirLink = () => linkFor(url(), name());
  const drawLights = () => {
    g.setTransform(stage.width / W, 0, 0, stage.height / H, 0, 0);
    g.clearRect(0, 0, W, H);
    paintShow(px, { name: name() || '...', cast: cast(), still: true });
  };
  let ready = holder.dataset.state === 'ready', file = null, busy = false, waits = null;   // waits: which of its films is in line to be made, with nobody known to want it

  // The video, had before Send it is pressed: a phone opens its way of sending things only straight after a press, too
  // soon to fetch a file then. Only on a phone that can send one, and once its visitor is watching: has pressed something
  // on the page, or the reel has begun to play (a made reel plays by itself, with no press on its page). It is asked for
  // as soon as the reel is ready, again every AGAIN_MS while the page is in view until it is had (it is made after the
  // voice), and once more as the reel ends, where Send it is.
  // On a phone it is the upright one that is had. A reel made at a computer has none until somebody asks, so one asks for it as the reel begins, for it
  // to be there at the end; where it is not there by then, the wide one goes until it is.
  if (share && sharesFiles()) {
    const kind = filmHere(), inquire = asker();
    let watching = false, asking = false, tries = 0, asked = -Infinity, again = 0, line = 0, whole = false, wanted = false;   // whole: the film it has is the one for this device; line: how many times whoever made it has changed a line of it here
    const fetchVideo = async (now = false) => {
      if (!watching || !ready || whole || asking || tries >= TRIES || (!now && Date.now() - asked < AGAIN_MS)) return;
      clearTimeout(again);
      asking = true;
      asked = Date.now();
      tries += 1;
      const as = line;
      try {
        const play = await inquire(`/r/${id}/play.json`, { cache: 'no-store' });
        const own = play[kind], state = play[`${kind}State`], film = own ?? (now && !file ? play.video : null);
        if (film) {
          const res = await whileItComes()(onThisPage(film));   // one that never came was the last asked for, and the link went alone
          if (res.ok && as === line) {
            file = new File([await res.blob()], fileName(), { type: 'video/mp4' });
            whole = film === own;
          }
        }
        waits = state === 'queued' ? kind : null;
        if (!own && state === 'none' && !wanted) {
          wanted = true;
          await askForVideo(id, { kind, ahead: true });
        }
      } catch {
        // no internet for now: asked again, and the link goes until then
      } finally {
        asking = false;
      }
      if (!whole && tries < TRIES) again = setTimeout(() => { if (!document.hidden) fetchVideo(); }, AGAIN_MS);
    };
    const watch = () => { watching = true; fetchVideo(); };
    addEventListener('pointerdown', watch, { passive: true });
    holder.addEventListener('reelplay', watch);
    holder.addEventListener('reelready', () => { ready = true; fetchVideo(); });
    holder.addEventListener('reelend', () => { watching = true; fetchVideo(true); });
    // a line of it changed (line.js): the video had says the old one, so it is dropped, and the new one asked for as it is made
    holder.addEventListener('reelline', () => { line += 1; file = null; whole = wanted = false; tries = 0; clearTimeout(again); again = setTimeout(() => fetchVideo(true), AGAIN_MS); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) fetchVideo(); });   // asked for again when back
  } else {
    holder.addEventListener('reelready', () => { ready = true; });
  }

  const say = (how) => {
    const words = how === 'named' ? { title: name() ? `For ${name()}` : 'Send it', says: '' } : panelWords(how), links = sendLinks(title(), theirLink(), name());
    heading.textContent = words.title;
    says.textContent = words.says;
    if (link) link.replaceChildren(...linkParts(theirLink()).map((part) => Object.assign(document.createElement('span'), { textContent: part })));
    panel.querySelector('[data-send-by="whatsapp"]').href = links.whatsapp;
    panel.querySelector('[data-send-by="email"]').href = links.email;
    // a curtain and a name in lights is no way to be sent a reel about anybody's own trouble, nor one nobody has said is an ordinary question
    if (lights) lights.hidden = !plays();
    if (lights?.hidden === false) drawLights();
  };
  const open = (how) => {
    leaveFull();
    say(how);
    video.hidden = !ready;   // made once its voice is
    printer.hidden = document.getElementById('sheet')?.hidden ?? true;   // the pictures, once the page has drawn them (sheet.js)
    if (site) site.hidden = !onSite || onSite.hidden;   // shown with Send it (watch.js), so here with it
    panel.showModal();
    lineUpRows(rows);
  };
  for (const button of buttons) {
    button.addEventListener('click', async () => {
      if (share) {
        // the link goes this time: its video is made sooner, for whoever opens that link, and for the next press
        if (waits && !file) { askForVideo(id, { kind: waits }).catch(() => {}); waits = null; }
        const how = await shareReel(title(), url(), { share, file });
        if (how === 'video') counted('video');
        else countSent(how, location.pathname);
        if (how !== 'failed') return;
      }
      const how = (await copyText(url())) ? 'copied' : 'failed';
      countSent(how, location.pathname);
      open(how);
    });
  }

  theirs?.addEventListener('input', () => say('named'));
  lights?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (share && (await shareReel(title(), theirLink(), { share, name: name() })) !== 'failed') { counted('lights'); return; }
    say((await copyText(theirLink())) ? 'copied' : 'failed');
    counted('lights');
  });
  if (share && lights) lights.querySelector('button').textContent = 'Send it';
  const byName = holder.querySelector('button[data-lights]');
  /** Offers Put a name on it on a phone, in the place of Put it on my website, which is in the panel (site.css), while the reel may play: asked again whenever more is known of it. */
  const offer = () => {
    if (!byName || !share || !lights) return;
    byName.hidden = !plays();
    if (byName.hidden) delete holder.dataset.lights; else holder.dataset.lights = 'on';
  };
  byName?.addEventListener('click', () => { open('named'); theirs.focus(); });
  offer();

  // the panel: Close, a press on the dimmed page beside it, or a way on taken closes it; Download video says how it goes
  lineUnderHead(panel);
  addEventListener('resize', () => { if (panel.open) lineUpRows(rows); });
  panel.addEventListener('click', (e) => {
    const by = e.target.closest?.('[data-send-by]')?.dataset.sendBy;
    if (by === 'whatsapp' || by === 'email') counted(by);
    if (e.target === panel || e.target.closest?.('[data-close], a')) panel.close();
  });
  printer.addEventListener('click', () => {
    panel.close();
    counted('print');
    print();
  });
  // its own panel in this one's place: the code copied at the same press, and counted there
  site?.addEventListener('click', () => {
    panel.close();
    onSite?.click();
  });
  video.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    video.setAttribute('aria-busy', 'true');
    try {
      const made = await madeVideo(id, { onState: (state, part) => { says.textContent = videoWords(state, part); } });
      const link = Object.assign(document.createElement('a'), { href: made, download: fileName() });
      document.body.append(link);
      link.click();
      link.remove();
      says.textContent = videoWords('saved');
      counted('video_saved');
    } catch (err) {
      says.textContent = err instanceof TypeError ? unreached(navigator.onLine) : err.message;
    } finally {
      busy = false;
      video.removeAttribute('aria-busy');
    }
  });
  return { offer };
}
