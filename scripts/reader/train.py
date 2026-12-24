# python scripts/reader/train.py <data folder> <seconds> <out.bin>: a small reader of one line of print, trained on the lines cut out of made-up pages
import sys, json, glob, time, random, struct
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
folder, seconds, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
torch.set_num_threads(4); random.seed(1); torch.manual_seed(1)
CHARS = " 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'.,:-/&£()@#%*;!?+\""
at = {c: i + 1 for i, c in enumerate(CHARS)}
lines = []
for path in sorted(glob.glob(folder + '/*.json')):
    meta = json.load(open(path)); raw = np.fromfile(path[:-5] + '.bin', dtype=np.uint8); i = 0
    for w, text in meta['lines']:
        n = w * 24; lines.append((raw[i:i + n].reshape(w, 24).T, [at[c] for c in text if c in at], text)); i += n
lines = [one for one in lines if one[1] and one[0].shape[1] >= 2 * (len(one[1]) + 2)]
random.shuffle(lines); test, lines = lines[:2500], lines[2500:]
print(len(lines), 'lines to learn from', flush=True)

class Conv(nn.Module):
    def __init__(s, i, o, k, st=(1, 1), dw=False, relu=True):
        super().__init__(); s.c = nn.Conv2d(i, o, k, st, (k[0] // 2, k[1] // 2), groups=i if dw else 1, bias=False); s.b = nn.BatchNorm2d(o); s.relu = relu; s.dw = dw
    def forward(s, x): x = s.b(s.c(x)); return F.relu(x) if s.relu else x
def sep(i, o, k=(3, 3), st=(1, 1)): return [Conv(i, i, k, st, True), Conv(i, o, (1, 1))]
N = 112
class Net(nn.Module):
    def __init__(s):
        super().__init__()
        s.a = nn.ModuleList([Conv(1, 20, (3, 3), (2, 2)), *sep(20, 40), *sep(40, 64, st=(2, 1)), *sep(64, 64), *sep(64, 80, st=(2, 1))])
        s.m = Conv(240, N, (1, 1)); s.r = nn.ModuleList([nn.ModuleList(sep(N, N, (1, 9))) for _ in range(4)]); s.o = nn.Conv2d(N, len(CHARS) + 1, 1); s.d = nn.Dropout(0.1)
    def forward(s, x):
        for l in s.a: x = l(x)
        x = s.m(x.reshape(x.shape[0], -1, 1, x.shape[3]))
        for r in s.r: x = x + r[1](r[0](x))
        return s.o(s.d(x))[:, :, 0]
net = Net(); print(sum(p.numel() for p in net.parameters()), 'numbers in it', flush=True)

def batch(some, learn):
    pics, w = [], []
    for img, _, _ in some:
        t = torch.from_numpy(img.astype(np.float32) / 255)
        if learn:
            if random.random() < 0.6:
                t = F.interpolate(t[None, None], size=(24, max(int(t.shape[1] * random.uniform(0.85, 1.2)), 2 * (len(_) + 2))), mode='bilinear', align_corners=False)[0, 0]
            if random.random() < 0.4: s = random.choice([-1, 1]); t = torch.roll(t, s, 0)
            if random.random() < 0.4: k = random.uniform(0.1, 0.45); p = F.pad(t[None, None], (1, 1, 1, 1), mode='replicate')[0, 0]; t = (1 - k) * t + k * (p[1:-1, :-2] + p[1:-1, 2:] + p[:-2, 1:-1] + p[2:, 1:-1]) / 4
            t = (t.clamp(0, 1) ** random.uniform(0.6, 1.6)) * random.uniform(0.75, 1.1) + torch.randn_like(t) * random.uniform(0, 0.09)
        pics.append(t); w.append(t.shape[1])
    W = max(w); x = torch.zeros(len(some), 1, 24, W + W % 2)
    for i, t in enumerate(pics): x[i, 0, :, :t.shape[1]] = t
    return x, torch.tensor([(n + 1) // 2 for n in w])
def read(logits, n):
    out = []
    for row, k in zip(logits.argmax(1), n):
        last, s = 0, ''
        for c in row[:k].tolist():
            if c and c != last: s += CHARS[c - 1]
            last = c
        out.append(s)
    return out
def wrong(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a):
        p, d[0] = d[0], i + 1
        for j, y in enumerate(b): p, d[j + 1] = d[j + 1], min(d[j + 1] + 1, d[j] + 1, p + (x != y))
    return d[-1]
def check(show=0):
    net.eval(); bad = n = right = 0; seen = []
    with torch.no_grad():
        for i in range(0, len(test), 64):
            some = test[i:i + 64]; x, w = batch(some, False)
            for got, (_, _, text) in zip(read(net(x), w), some):
                bad += wrong(got, text); n += len(text); right += got == text; seen.append((text, got))
    net.train(); print(f'letters wrong {100 * bad / n:.2f}%, lines all right {100 * right / len(test):.1f}%', flush=True)
    for t, g in [p for p in seen if p[0] != p[1]][:show]: print('   ', repr(t), '->', repr(g))
opt = torch.optim.AdamW(net.parameters(), lr=1e-3, weight_decay=1e-3); start = time.time(); step = 0; told = start
order = sorted(range(len(lines)), key=lambda i: lines[i][0].shape[1] + random.uniform(-15, 15)); groups = [order[i:i + 48] for i in range(0, len(order), 48)]
while time.time() - start < seconds:
    random.shuffle(groups)
    for g in groups:
        f = (time.time() - start) / seconds
        if f >= 1: break
        for p in opt.param_groups: p['lr'] = 3e-3 * (min(1, step / 300) if step < 300 else 1) * (0.5 + 0.5 * np.cos(np.pi * min(1, f))) + 1e-5
        some = [lines[i] for i in g]; x, w = batch(some, True); y = torch.cat([torch.tensor(o[1]) for o in some]); ly = torch.tensor([len(o[1]) for o in some])
        loss = F.ctc_loss(net(x).permute(2, 0, 1).log_softmax(2), y, w, ly, zero_infinity=True)
        opt.zero_grad(); loss.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 5); opt.step(); step += 1
        if time.time() - told > 120: told = time.time(); print(f'{int(told - start)} s, step {step}, loss {loss.item():.3f}', end=' ', flush=True); check()
print(step, 'steps'); check(40)

# what the page reads (site/js/reader.js): each layer's numbers as one byte, a size for each of what comes out of it, and what is added
net.eval(); ops, floats, bytes_ = [], [], []
def put(w, b, st, dw, relu):
    o = w.shape[0]; size = w.abs().reshape(o, -1).max(1).values.clamp(min=1e-8) / 127
    ops.append({'op': 'conv', 'out': o, 'in': o if dw else w.shape[1], 'k': list(w.shape[2:]), 's': list(st), 'dw': dw, 'relu': relu}); floats.extend([size, b]); bytes_.append((w / size.reshape(-1, 1, 1, 1)).round().clamp(-127, 127).to(torch.int8).reshape(-1))
def fold(l): m = l.b.weight / torch.sqrt(l.b.running_var + l.b.eps); put((l.c.weight * m.reshape(-1, 1, 1, 1)).detach(), (l.b.bias - l.b.running_mean * m).detach(), l.c.stride, l.dw, l.relu)
for l in net.a: fold(l)
ops.append({'op': 'flat'}); fold(net.m)
for r in net.r: ops.append({'op': 'keep'}); fold(r[0]); fold(r[1]); ops.append({'op': 'add'})
put(net.o.weight.detach(), net.o.bias.detach(), (1, 1), False, False)
head = json.dumps({'rows': 24, 'chars': CHARS, 'ops': ops}).encode(); head += b' ' * (-len(head) % 4)
open(out, 'wb').write(struct.pack('<I', len(head)) + head + torch.cat(floats).numpy().astype('<f4').tobytes() + torch.cat(bytes_).numpy().tobytes())
x, w = batch(test[:3], False); json.dump([{'text': t[2], 'width': t[0].shape[1], 'cells': t[0].T.reshape(-1).tolist(), 'got': g} for t, g in zip(test[:3], read(net(x), w))], open(out + '.check.json', 'w'))
