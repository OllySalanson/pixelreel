// node traps.mjs <copy>...: tables as papers really have them, at every width from 28 to 80. A row's line must carry no sum of another row, unless live's does too.
const wrap = (t, w) => { const out = []; let l = ''; for (const x of t.split(' ')) { if (l && l.length + 1 + x.length > w) { out.push(l); l = x; } else l = l ? l + ' ' + x : x; } return [...out, l]; };
const P = 'We are writing to you about the money on your account and what we have decided about each of the things that you asked us to look at again when you rang us.';
const A = 'Please ring us if there is anything in this list that you do not know about, and have this letter with you when you ring.';
const T = ['Mill Lane', 'Bridge Street', 'Station Road', 'Quarry Hill'], D = ['9 November', '3 November', '4 November', '12 December'], M = ['£65.00', '£70.00', '£130.00', '£45.50'], W = ['Cancelled', 'Cancelled', 'To pay', 'Paid'], N = [2, 3, 4];
const K = {
  'a row on two lines, the sum below': (i) => [`Penalty charge for ${T[i]}`, `${D[i]} ${M[i]} ${W[i]}`],
  'a row on two lines, the word below': (i) => [`${T[i]} on ${D[i]} ${M[i]}`, W[i]],
  'a row on two lines, small letters below': (i) => [`${T[i]} on ${D[i]} ${M[i]}`, `(${W[i].toLowerCase()})`],
  'a row on two lines, broken at on': (i) => [`Parking without a permit in ${T[i]} on`, `${D[i]} ${M[i]} ${W[i]}`],
  'a long row broken at the width': (i, w) => wrap(`Penalty charge for parking in the residents bay at ${T[i]} without a permit on the morning of ${D[i]} ${M[i]} ${W[i]}`, w),
  'a row of words and a row of sums': (i) => i % 2 ? [`${T[i]} ${M[i]} ${W[i]}`] : [`${T[i]} on ${D[i]} ${W[i]} ${M[i]}`],
  'one row has no sum': (i) => i === 1 ? [`${T[i]} ${W[i]}`] : [`${T[i]} on ${D[i]} ${M[i]} ${W[i]}`],
  'the word first': (i) => [`${W[i]} ${M[i]} ${T[i]}, ${D[i]}`],
  'with a comma after each': (i) => [`${T[i]}, ${D[i]}, ${M[i]},`],
  'with a semicolon after each': (i) => [`${T[i]} on ${D[i]}: ${M[i]};`],
  'and between the last two': (i, w, n) => [`${T[i]} on ${D[i]} ${M[i]}${i === n - 2 ? ' and' : i === n - 1 ? '' : ','}`],
  'small letters all': (i) => [`${T[i].toLowerCase()} ${M[i]} ${W[i].toLowerCase()}`],
  'a pound and no pence': (i) => [`${T[i]} ${M[i].split('.')[0]}`],
  'the sum over its name': (i) => [M[i], `${T[i]} on ${D[i]}, ${W[i].toLowerCase()}`],
  'ends in for': (i) => [`${D[i]} ${M[i]} ${W[i]} for`, T[i]],
  'a bracket round it': (i) => [`(${i + 1}) ${T[i]} ${D[i]} ${M[i]} ${W[i]}`],
  'capitals': (i) => [`${T[i]} ${D[i]} ${M[i]} ${W[i]}`.toUpperCase()],
  'a dash before the sum': (i) => [`${T[i]} on ${D[i]} - ${M[i]} - ${W[i]}`],
  'was and is now': (i) => [`${T[i]} was ${M[i]} is now £${10 + i}.00`],
  'a date each, no sum for two': (i) => i ? [`${T[i]} on ${D[i]}`] : [`${T[i]} on ${D[i]} ${M[i]}`]
};
const HEADS = ['', 'The charges you asked us about are', 'What we have decided', 'Your charges:', 'Charges on your account from 1 October to 31 December'];
const cases = [];
for (const [kind, f] of Object.entries(K)) for (let w = 28; w <= 80; w += 4) for (const n of N) for (const [h, head] of HEADS.entries()) for (const gap of [0, 1]) for (const after of [0, 1]) {
  const rows = [...Array(n)].map((_, i) => f(i, w, n));
  const paper = ['Dear Ms Okoro', '', ...wrap(P, w), ...(gap ? [''] : []), ...(head ? [head] : []), ...rows.flat(), ...(after ? wrap(A, w) : ['', ...wrap(A, w)])].join('\n');
  for (let i = 0; i < n; i++) cases.push({ kind, w, n, head, gap, after, i, paper, say: `${T[i]}, ${M[i]}, ${W[i].toLowerCase()}.`, own: M[i].split('.')[0].slice(1), others: M.slice(0, n).filter((_, j) => j !== i).map((m) => m.split('.')[0].slice(1)) });
}
const got = {};
for (const v of process.argv.slice(2)) {
  const { quotesFor } = await import(`${v}/service/slips.mjs`), by = {}, eg = {};
  let bad = 0, worse = 0; got[v] = [];
  for (const [k, c] of cases.entries()) {
    const said = quotesFor([{ title: 'One', caption: c.say, say: c.say }], c.paper)[0]?.said ?? '', wrong = c.others.some((m) => new RegExp(`£${m}(?!\\d)`).test(said));
    got[v].push(wrong);
    if (wrong) { bad++; if (v !== process.argv[2] && !got[process.argv[2]][k]) { worse++; by[c.kind] = (by[c.kind] ?? 0) + 1; eg[c.kind] ??= [c, said]; } }
  }
  console.log(`${v.split('/').at(-1)}: ${bad} of ${cases.length} carry another row's sum; ${worse} where ${process.argv[2].split('/').at(-1)} does not`);
  for (const [k, n] of Object.entries(by)) { const [c, said] = eg[k]; console.log(`  ${n}  ${k} | ${c.w} wide, ${c.n} rows, "${c.head}", gap ${c.gap}, after ${c.after}, row ${c.i}: ${said.slice(0, 210)}`); }
}
