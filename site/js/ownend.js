// Your ending, a step of the account panel, for a member whose plan gives their reels an ending of their own (service/ending.mjs):
// their name, their web address and their logo, drawn as they are typed by what draws the video's own end (ending.js), so that
// what is seen here is what is sent. The logo is made small here, whatever kind of picture it came as, and only that is sent.
import { drawEnding, ENDING_MOST, ENDING_SAYS, frameLayout, lightOf, nameOf, PICTURE_FONT, webOf } from './ending.js';
import { placeHeaders } from './place.js';
import { unreached } from './mine.js';
import { reach } from './older.js';
import { createKit } from '../../src/kit.js';

/** What stands in the picture until something of theirs does, as it does on the prices. */
export const SAMPLE_END = { name: 'Your name', web: 'yourshop.com' };

export const OWN_END_SAYS = { saved: 'Saved. Your next reel ends like this.', none: 'Saved. Your next reel has no name at its end.', gone: 'Taken off. We keep nothing of it now.', lost: 'Sorry, that did not work. Try again in a minute.' };

/**
 * What the account's line and this step say to whoever has such a plan, and, `over`, to whoever had one: what they gave is kept still, to
 * see and to take off (Door.#ending in service/door.mjs), and is on none of the reels they make now.
 */
const SAYS = {
  now: { '-line-says': 'At the end of your reels.', '-key': 'Set it up', '-title': 'How your reels end', '-save': 'Save', '-small': 'For the reels you make from now on. Only use a name and a logo that are yours.' },
  over: { '-line-says': 'Not on your new reels now.', '-key': 'See it', '-title': 'How your reels ended', '-save': 'Take it off', '-small': 'We keep this in case you get that plan again. Take it off, and we keep none of it. Reels you made with it stay as they are.' }
};

/** What `read` makes of what is typed, or null while it will not do yet, as half an address does not. */
const soFar = (read, typed) => { try { return read(typed); } catch { return null; } };
/** What to say of it as it is typed: only that it is too long, as the rest may yet come right. */
const tooLong = (read, typed) => { try { read(typed); } catch (err) { if ([ENDING_SAYS.longName, ENDING_SAYS.longWeb].includes(err.message)) return err.message; } return ''; };

const pictureFrom = (src) => new Promise((ok, fail) => {
  const picture = new Image();
  picture.onload = () => ok(picture);
  picture.onerror = () => fail(new Error('no picture'));
  picture.src = src;
});

/** The picture file `file` as a logo is sent: { picture, light, logo }, a PNG as big as the video shows it at most, in base64. */
async function logoFrom(file) {
  const whole = await pictureFrom(await new Promise((ok, fail) => {
    const reader = new FileReader();   // as data, as the page's own rules let no other picture in
    reader.onload = () => ok(reader.result);
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(file);
  }));
  // drawn as big as it may be where it is a drawing in lines, whatever size it says it is: one of 24 by 24 was blurred in the video (25 Dec 2026)
  const size = Math.min(file.type === 'image/svg+xml' ? Infinity : 1, ENDING_MOST.width / whole.naturalWidth, ENDING_MOST.height / whole.naturalHeight);
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  canvas.width = Math.max(1, Math.round(whole.naturalWidth * size));
  canvas.height = Math.max(1, Math.round(whole.naturalHeight * size));
  g.imageSmoothingQuality = 'high';
  g.drawImage(whole, 0, 0, canvas.width, canvas.height);
  const light = lightOf(g.getImageData(0, 0, canvas.width, canvas.height).data), data = canvas.toDataURL('image/png');
  if (light === null || !whole.naturalWidth) throw new Error('nothing in it');
  return { picture: await pictureFrom(data), light, logo: data.slice(data.indexOf(',') + 1) };
}

/**
 * Wakes the step. `says` is the panel's line, for while it opens; its own is beside its Save, where the press was. `opened(is)` hides the
 * account behind it, or shows it again. Gives { show(is, ended), close() }: `show` puts the way to it on the account, or takes it off,
 * and `ended` is for somebody whose plan for it has. `out()` is the way in, where they are signed in no more: whether it is.
 */
export function startOwnEnd({ says, opened, out = async () => false }) {
  const $ = (id) => document.getElementById(`own-end${id}`);
  const step = $(''), key = $('-key'), form = $('-form'), name = $('-name'), web = $('-web'), look = $('-look'), off = $('-off'), pick = $('-pick'), file = $('-file'), own = $('-says');
  const layout = frameLayout(2), g = look.getContext('2d'), px = createKit(g);
  look.width = layout.width;
  look.height = layout.height;
  let picture = null, light = false, fresh, ours = false, over = false;   // `fresh` is a logo to send, null for none, or undefined for the one kept

  const paint = () => {
    const end = { name: soFar(nameOf, name.value), web: soFar(webOf, web.value), light, ours }, sample = !(end.name || end.web || picture);
    off.hidden = !picture;
    pick.textContent = picture ? 'Change the logo' : 'Choose a logo';
    drawEnding(g, px, layout, 2, sample ? { ...end, ...SAMPLE_END } : end, picture);
  };
  /** Says it as it is for them (SAYS), with nothing to type or choose where their plan has ended. */
  const say = (is) => {
    over = is;
    for (const [id, words] of Object.entries(SAYS[over ? 'over' : 'now'])) $(id).textContent = words;
    for (const one of form.querySelectorAll('[data-own-give]')) one.hidden = over;
  };
  const show = async (kept) => {
    ({ light, ours } = kept);
    say(Boolean(kept.over));
    look.hidden = $('-save').hidden = $('-small').hidden = over && !(kept.name || kept.web || kept.logo);   // taken off: nothing of it left to see
    name.value = kept.name ?? '';
    web.value = kept.web ?? '';
    picture = kept.logo ? await pictureFrom(`data:image/png;base64,${kept.logo}`) : null;
    fresh = undefined;
    paint();
  };
  const ask = async (body) => {
    const { ok, status, answer } = await reach('/account/end', { cache: 'no-store', headers: { ...placeHeaders(), ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}) });
    if (!ok) throw Object.assign(new Error('no'), { said: answer?.error || OWN_END_SAYS.lost, status });
    return answer ?? {};
  };
  /** Does `what` with every key of the step off, and says what went wrong if it did. */
  const doing = async (what) => {
    const keys = [...step.querySelectorAll('button'), key], line = step.hidden ? says : own;
    for (const one of keys) one.disabled = true;
    own.textContent = '';
    line.textContent = 'One moment.';
    try {
      line.textContent = (await what()) ?? '';
    } catch (err) {
      line.textContent = err.status === 401 && await out() ? '' : err.said ?? unreached(navigator.onLine);
    } finally {
      for (const one of keys) one.disabled = false;
    }
  };
  const close = () => {
    if (step.hidden) return;
    step.hidden = true;
    opened(false);
    says.textContent = own.textContent = '';
  };

  key.addEventListener('click', () => doing(async () => {
    const [kept] = await Promise.all([ask(), document.fonts?.load(`40px ${PICTURE_FONT}`).catch(() => {})]);
    step.hidden = false;
    await show(kept);
    opened(true);
  }).then(() => { if (!step.hidden) $('-title').focus(); }));
  for (const line of [name, web]) line.addEventListener('input', () => { own.textContent = tooLong(nameOf, name.value) || tooLong(webOf, web.value); paint(); });
  pick.addEventListener('click', () => file.click());
  off.addEventListener('click', () => { picture = fresh = null; light = false; paint(); pick.focus(); });
  file.addEventListener('change', () => {
    const [chosen] = file.files;
    file.value = '';   // so that the same one can be chosen again
    if (chosen) doing(() => logoFrom(chosen).then((one) => { ({ picture, light, logo: fresh } = one); paint(); }, () => ENDING_SAYS.logo));
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    doing(async () => {
      const kept = await ask(over ? { name: '', web: '', logo: null } : { name: name.value, web: web.value, ...(fresh === undefined ? {} : { logo: fresh }) });
      await show(kept);
      if (over) wayTo(false);
      return kept.name || kept.web || kept.logo ? OWN_END_SAYS.saved : over ? OWN_END_SAYS.gone : OWN_END_SAYS.none;
    }).then(() => { if ($('-save').hidden) $('-back').focus(); });
  });
  const wayTo = (is) => { $('-line').hidden = key.hidden = !is; };
  $('-back').addEventListener('click', () => {
    close();
    // to the key that opened it, or, with that gone, to the first there is on the account
    [key, ...['you-offer', 'till-plans', 'you-all', 'you-first'].map((id) => document.getElementById(id))].some((one) => { if (one && !one.hidden) one.focus(); return document.activeElement === one; });
  });
  return { show: (is, ended = false) => { wayTo(is); if (step.hidden) say(ended); }, close };
}
