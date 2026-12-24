// The owner's page (/owner, service/owner.mjs): their numbers (numbers.js), this phone or computer joined to what is told, or let go; what they are told of, and
// how; and their quiet hours. Each is kept as it is pressed. An alert is shown by the service worker (sw.js), so one comes
// with the page shut. On an iPhone they come only where Pixel Reel is on the home screen, so the page says how first.
import { deviceName, deviceOf } from './app.js';
import { unreached } from './mine.js';
import { startNumbers } from './numbers.js';

/** What the page says of the device in hand, called `it`. */
export const HERE_SAYS = {
  on: () => 'Alerts come here.',
  off: (it) => `No alerts come to this ${it} yet.`,
  blocked: (it) => `Alerts from Pixel Reel are blocked on this ${it}. Allow them in its settings, then open this page again.`,
  home: () => 'Put Pixel Reel on your home screen first. Open it from there, and come back to this page.',
  // Brave has them off for every site until its own setting is turned on, and says only that asking for them failed
  brave: () => 'Brave blocks alerts from every website at first. Open its Settings, then Privacy and security. Turn on Use Google services for push messaging, close Brave, open it again, and come back here.',
  cannot: () => 'This browser cannot show alerts. Chrome can.'
};
export const OUT_SAYS = 'You are signed out. Sign in, then open this page again.';
export const TRIED_SAYS = 'Sent. It comes in a moment.';
const LOST_SAYS = 'That did not work. Try again.';
/** A browser that never answers when asked for alerts, as Chrome did one time in four in a new copy of it (24 Dec 2026), and how long it is given: it takes 2 or 3 seconds. */
export const SLOW_SAYS = 'Your browser has not answered. Wait a minute, then try again.';
const ANSWER_MS = 20_000;

/** The site's key as a browser takes it: its bytes. */
const bytesOf = (key) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (ch) => ch.charCodeAt(0));

export function startOwner({ worker = navigator.serviceWorker, notes = globalThis.Notification, canPush = 'PushManager' in globalThis, brave = 'brave' in navigator, wait = ANSWER_MS } = {}) {
  const $ = (id) => document.getElementById(id), it = deviceName(navigator);
  const says = $('owner-says'), keys = { on: $('owner-on'), off: $('owner-off'), try: $('owner-try'), app: $('owner-app') };
  let now = null, here = null;   // what the service says, and this browser's own address for alerts (a PushSubscription)

  /** Asks the service, or tells it (`given`): { now } as it then is, and { said }, why not, where it could not. */
  const ask = async (what, given = null) => {
    try {
      const res = await fetch(`/owner/${what}`, given ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(given) } : {});
      if (res.status === 404) return { said: OUT_SAYS };
      const got = await res.json();
      return { now: got.kinds ? got : null, said: res.ok ? null : got.error ?? LOST_SAYS };
    } catch {
      return { said: unreached(navigator.onLine) };
    }
  };

  const joined = () => Boolean(here && now?.devices.includes(here.endpoint));
  const state = () => {
    if (!worker || !canPush || !notes) return deviceOf(navigator) === 'iphone' ? 'home' : 'cannot';
    if (notes.permission === 'denied') return 'blocked';
    return joined() ? 'on' : 'off';
  };

  const paint = () => {
    const how = state();
    $('owner-device').textContent = it;
    $('owner-here').textContent = HERE_SAYS[how](it);
    keys.on.hidden = how !== 'off';
    keys.off.hidden = keys.try.hidden = how !== 'on';
    keys.app.hidden = how !== 'home';
    for (const { id, when, email } of now.kinds) {
      for (const one of document.querySelectorAll(`input[name="when-${id}"]`)) one.checked = one.value === when;
      $(`email-${id}`).checked = email;
      $(`email-${id}`).disabled = when === 'off';
    }
    $('quiet-on').checked = now.quiet.on;
    $('quiet-from').value = String(now.quiet.from);
    $('quiet-to').value = String(now.quiet.to);
    $('quiet-hours').toggleAttribute('data-off', !now.quiet.on);
    for (const one of [$('quiet-from'), $('quiet-to')]) one.disabled = !now.quiet.on;
  };

  /** Keeps `given`, what was just changed, and says so in `line`; what could not be kept goes back as it was. */
  const keep = async (given, line) => {
    const { now: then, said } = await ask('alerts', given);
    if (then) now = then;
    paint();
    line.textContent = said ?? 'Saved.';
  };

  for (const row of document.querySelectorAll('[data-kind]')) {
    const { kind } = row.dataset, line = $('owner-kinds-says');
    for (const one of row.querySelectorAll('input[type="radio"]')) one.addEventListener('change', () => keep({ kinds: { [kind]: { when: one.value } } }, line));
    $(`email-${kind}`).addEventListener('change', (e) => keep({ kinds: { [kind]: { email: e.currentTarget.checked } } }, line));
  }
  $('quiet-on').addEventListener('change', (e) => keep({ quiet: { on: e.currentTarget.checked } }, $('owner-quiet-says')));
  for (const end of ['from', 'to']) $(`quiet-${end}`).addEventListener('change', (e) => keep({ quiet: { [end]: Number(e.currentTarget.value) } }, $('owner-quiet-says')));

  /** Does `work` for a press of `key`, the keys off until it is done, and says what it came to. */
  const press = async (key, work) => {
    for (const one of Object.values(keys)) one.disabled = true;
    says.textContent = 'One moment.';
    let said;
    try { said = await work(); } catch { said = LOST_SAYS; }
    for (const one of Object.values(keys)) one.disabled = false;
    paint();
    says.textContent = said ?? '';
    if (key.hidden) (Object.values(keys).find((one) => !one.hidden) ?? $('owner-here')).focus();   // the keyboard stays by what was pressed
  };
  /** Tells the service of this device, `one` (a PushSubscription). */
  const tell = async (what, one, more = {}) => {
    const { now: then, said } = await ask(what, { device: one.toJSON(), ...more });
    if (then) now = then;
    return said;
  };

  keys.on.addEventListener('click', () => press(keys.on, async () => {
    // asked for in the press itself, as an iPhone will have it
    if ((await notes.requestPermission()) !== 'granted') return notes.permission === 'denied' ? '' : 'Press Allow when it asks.';
    const { pushManager } = await worker.ready;
    await (await pushManager.getSubscription())?.unsubscribe();   // one the service has let go of is dead
    let timer;
    try {
      const late = new Promise((done) => { timer = setTimeout(done, wait, null); });
      here = await Promise.race([pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytesOf(now.key) }), late]);
      if (!here) return SLOW_SAYS;
    } catch (err) {
      return brave ? HERE_SAYS.brave() : `${LOST_SAYS} (${err.name})`;
    } finally {
      clearTimeout(timer);
    }
    return (await tell('device', here)) ?? 'Done. Press Try it to see one.';
  }));
  keys.off.addEventListener('click', () => press(keys.off, async () => {
    const said = await tell('device', here, { off: true });
    if (said) return said;
    await here.unsubscribe();
    here = null;
    return 'Turned off.';
  }));
  keys.try.addEventListener('click', () => press(keys.try, async () => (await tell('try', here)) ?? TRIED_SAYS));

  const look = async () => {
    const { now: then, said } = await ask('now');
    $('owner-lost').textContent = said ?? '';
    $('owner-all').hidden = !then;
    if (!then) return;
    now = then;
    paint();
    // whether this one is joined is known once the service worker is awake, which a first visit waits a moment for
    if (state() === 'off') here = await (await worker.ready).pushManager.getSubscription();
    paint();
  };
  addEventListener('online', () => { if (!now) look(); });
  return look();
}

if (globalThis.document?.getElementById('owner-all')) {
  startNumbers();
  startOwner();
}
