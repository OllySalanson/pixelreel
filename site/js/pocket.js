// lab: the phone on the app page
import { deviceOf } from './app.js';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const room = document.querySelector('.room .fone');
if (room) {
  const says = room.querySelector('.fone-says'), apps = [...room.querySelectorAll('.home-app')];
  const say = (app) => {
    says.querySelector('b').textContent = app.dataset.name; says.querySelector('span').textContent = app.dataset.line; says.classList.toggle('ours', Boolean(app.closest('.home-gap')));
    says.classList.remove('new'); void says.offsetWidth; says.classList.add('new');
    app.classList.remove('buzz'); void app.offsetWidth; app.classList.add('buzz');
  };
  const order = [3, 7, 1, 0, 6, 2, 10, 1, 5, 8, 4, 9].map((i) => apps[i]); let at = 0, last = 0;
  if (!still) setInterval(() => { if (Date.now() - last > 6000) { at++; say(order[at % order.length]); } }, 3400);
  room.addEventListener('click', (e) => { const app = e.target.closest('.home-app'); if (app) { last = Date.now(); say(app); } });
  const clock = room.querySelector('.fone-clock'); clock.textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  addEventListener('appinstalled', () => room.querySelector('.home-gap').classList.add('in'));
}
const drill = document.querySelector('.drill');
if (drill) {
  const which = (kind) => {
    for (const el of drill.querySelectorAll('[data-kind]')) el.hidden = el.dataset.kind !== kind;
    for (const b of drill.querySelectorAll('.which-fone button')) b.setAttribute('aria-pressed', String(b.value === kind));
    step(1);
  };
  const now = () => drill.querySelector('.fone:not([hidden])');
  const step = (n) => {
    const fone = now(); fone.dataset.step = n; fone.querySelector('.home-gap').classList.toggle('in', !fone.querySelector(`[data-at~="${n + 1}"]`)); for (const el of fone.querySelectorAll('[data-at]')) el.hidden = !el.dataset.at.split(' ').includes(String(n));
    drill.querySelectorAll('.does:not([hidden]) li').forEach((li, i) => { li.classList.toggle('now', i + 1 === n); li.classList.toggle('did', i + 1 < n); });
  };
  drill.addEventListener('click', (e) => {
    const kind = e.target.closest('.which-fone button'); if (kind) { which(kind.value); return; }
    const fone = e.target.closest('.fone'); if (!fone) return;
    if (e.target.closest('.right')) { step(Number(fone.dataset.step) + 1); return; }
    fone.classList.remove('no'); void fone.offsetWidth; fone.classList.add('no');
  });
  which(deviceOf(navigator) === 'android' ? 'android' : 'iphone');
}
