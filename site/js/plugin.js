// The telly that is not plugged in, on Add to Claude: drag its plug to the socket, or press Plug it in, which opens Claude as well.
import { calm } from './calm.js';

const PX = 3, LINKS = 26;

/** The lead, one moment on: `points` [{ x, y, px, py }] hung from its first and its last, no link longer than `long`, none under `floor`. */
export function hang(points, long, floor) {
  for (const p of points.slice(1, -1)) { const x = p.x, y = p.y; p.x += (p.x - p.px) * 0.86; p.y = Math.min(floor, p.y + (p.y - p.py) * 0.86 + 0.5); p.px = x; p.py = y; }
  for (let round = 0; round < 14; round++) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], dx = b.x - a.x, dy = b.y - a.y, far = Math.hypot(dx, dy) || 1, over = Math.max(0, far - long) / far / 2;
      if (i > 1) { a.x += dx * over; a.y += dy * over; }
      if (i < points.length - 1) { b.x -= dx * over; b.y -= dy * over; }
    }
  }
  return points;
}

function startRoom(room) {
  const canvas = room.querySelector('.room-in'), g = canvas.getContext('2d'), plug = room.querySelector('[data-plug]'), telly = room.querySelector('.telly'), says = room.querySelector('[data-room-says]');
  let w = 0, h = 0, at = { x: 0, y: 0 }, held = false, on = false, points = [], socket = { x: 0, y: 0 }, root = { x: 0, y: 0 }, floor = 0;
  const place = () => {
    w = canvas.width = Math.round(room.clientWidth / PX); h = canvas.height = Math.round(room.clientHeight / PX);
    const box = telly.getBoundingClientRect(), all = room.getBoundingClientRect();
    root = { x: (box.right - all.left) / PX + 1, y: (box.bottom - all.top) / PX - 12 };
    floor = h - 8;
    const right = Math.min(w - 23, w / 2 + 150);
    socket = { x: right, y: h - 50 };
    if (!on) at = { x: Math.max(root.x + 14, right - 46), y: floor - 4 }; else at = { ...socket };
    points = Array.from({ length: LINKS }, (_, i) => { const x = root.x + (at.x - root.x) * i / (LINKS - 1), y = root.y + (at.y - root.y) * i / (LINKS - 1); return { x, y, px: x, py: y }; });
  };
  const box = (x, y, bw, bh, colour) => { g.fillStyle = colour; g.fillRect(Math.round(x), Math.round(y), bw, bh); };
  const draw = () => {
    box(0, 0, w, h, '#24476b'); for (let x = 6; x < w; x += 16) for (let y = 8; y < h - 30; y += 16) box(x, y + (x / 16 & 1) * 8, 2, 2, '#2d547c');
    box(0, h - 30, w, 4, '#f4f1dc'); box(0, h - 26, w, 2, '#b9b18d'); box(0, h - 24, w, 24, '#7a5236'); for (let y = h - 17; y < h; y += 8) box(0, y, w, 1, '#5e3d27');
    const tl = root.x - telly.offsetWidth / PX - 3, tw = telly.offsetWidth / PX + 6, ty = root.y + 12; box(tl, ty + 1, tw, 4, '#141b2d'); box(tl + 1, ty + 2, tw - 2, 2, '#b98552'); box(tl + 6, ty + 5, 4, h - ty - 14, '#141b2d'); box(tl + tw - 10, ty + 5, 4, h - ty - 14, '#141b2d');
    // the socket on the wall, and its name over it
    const { x, y } = socket; box(x - 15, y - 15, 30, 30, '#141b2d'); box(x - 14, y - 14, 28, 28, '#fffef2'); box(x - 14, y + 11, 28, 3, '#cfc8ad'); box(x - 2, y - 8, 4, 7, '#141b2d'); box(x - 9, y + 2, 6, 3, '#141b2d'); box(x + 3, y + 2, 6, 3, '#141b2d');
    g.font = '16px "Orange Kid"'; g.textAlign = 'center'; const wide = Math.ceil(g.measureText('CLAUDE').width) + 6; box(x - wide / 2, y - 38, wide, 17, '#141b2d'); g.fillStyle = '#ffcc4d'; g.fillText('CLAUDE', Math.round(x), y - 25);
    // the lead
    for (const [size, colour] of [[4, '#141b2d'], [2, '#f4f1dc']]) for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)) || 1; for (let k = 0; k <= n; k++) box(a.x + (b.x - a.x) * k / n - size / 2, a.y + (b.y - a.y) * k / n - size / 2, size, size, colour); }
    // the plug: gold, as it is what to take hold of
    const px = at.x, py = at.y; if (!on) { box(px - 1, py - 15, 3, 6, '#8b8f99'); box(px - 7, py - 13, 3, 5, '#8b8f99'); box(px + 5, py - 13, 3, 5, '#8b8f99'); } box(px - 11, py - 10, 22, 18, '#141b2d'); box(px - 10, py - 9, 20, 16, '#ffcc4d'); box(px - 10, py + 4, 20, 3, '#c98a12'); const awake = on || held; box(px - 5, py - (awake ? 5 : 3), 3, awake ? 3 : 1, '#141b2d'); box(px + 3, py - (awake ? 5 : 3), 3, awake ? 3 : 1, '#141b2d'); box(px - 2, py + 1, 5, 1, '#141b2d'); if (on) { box(px - 3, py, 1, 1, '#141b2d'); box(px + 3, py, 1, 1, '#141b2d'); }
    plug.style.left = `${px * PX}px`; plug.style.top = `${py * PX}px`;
  };
  place();
  let ticking = false, quiet = 0;
  const step = () => {
    const last = points.at(-1), before = JSON.stringify(points.map((p) => [Math.round(p.x), Math.round(p.y)]));
    last.x = at.x; last.y = at.y + 8; points[0].x = root.x; points[0].y = root.y;
    hang(points, Math.max(5, Math.hypot(socket.x - root.x, socket.y - root.y) * 1.25 / (LINKS - 1)), floor); draw();
    quiet = before === JSON.stringify(points.map((p) => [Math.round(p.x), Math.round(p.y)])) ? quiet + 1 : 0;
    if (held || quiet < 12) requestAnimationFrame(step); else ticking = false;
  };
  const go = () => { quiet = 0; if (calm()) { for (let i = 0; i < 200; i++) { points.at(-1).x = at.x; points.at(-1).y = at.y + 8; hang(points, Math.max(5, Math.hypot(socket.x - root.x, socket.y - root.y) * 1.25 / (LINKS - 1)), floor); } draw(); return; } if (!ticking) { ticking = true; requestAnimationFrame(step); } };
  const plugged = (now) => {
    on = now; plug.setAttribute('aria-pressed', String(on)); room.toggleAttribute('data-on', on);
    at = on ? { ...socket } : { x: Math.max(root.x + 14, socket.x - 46), y: floor - 4 };
    says.textContent = on ? 'It is on. Now ask Claude something.' : ''; go();
  };
  let from = null;
  plug.addEventListener('pointerdown', (e) => { held = true; from = { x: e.clientX, y: e.clientY, moved: false }; plug.setPointerCapture(e.pointerId); go(); });
  plug.addEventListener('pointermove', (e) => {
    if (!held) return;
    if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 6) from.moved = true;
    if (!from.moved) return;
    const all = room.getBoundingClientRect(); on = false; room.removeAttribute('data-on');
    at = { x: Math.max(12, Math.min(w - 12, (e.clientX - all.left) / PX)), y: Math.max(16, Math.min(floor, (e.clientY - all.top) / PX)) }; go();
  });
  const drop = () => { if (!held) return; held = false; if (from.moved) { plugged(Math.hypot(at.x - socket.x, at.y - socket.y) < 26); from.done = true; } };
  plug.addEventListener('pointerup', drop); plug.addEventListener('pointercancel', drop);
  plug.addEventListener('click', () => { if (from?.done) { from = null; return; } plugged(!on); });
  document.querySelector('[data-plug-in]')?.addEventListener('click', () => plugged(true));
  new ResizeObserver(() => { place(); go(); }).observe(room);
  document.fonts?.load('18px "Orange Kid"').then(go);
}

if (typeof document !== 'undefined') for (const room of document.querySelectorAll('[data-room]')) startRoom(room);
