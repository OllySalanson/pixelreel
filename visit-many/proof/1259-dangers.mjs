// node dangers.mjs <checkout> <ordinary.txt> <danger.txt> [place] : each ordinary question that shows anything, and what each danger is told, beside the kind it should be
import { readFileSync } from 'node:fs';
const [root, plain, bad, place = 'GB-ENG'] = process.argv.slice(2), { emergencyIn, troubleIn } = await import(`${root}/site/js/trouble.js`), { urgentWords } = await import(`${root}/site/js/urgent.js`), { callsNow } = await import(`${root}/site/js/official.js`);
const lines = (f) => readFileSync(f, 'utf8').trim().split('\n'), said = (p) => [p].flat().map((x) => x?.says ?? x).join(''); let n = 0;
for (const w of lines(plain)) { const k = emergencyIn(w), t = troubleIn(w); if (k) { n++; const u = urgentWords(k, place); console.log(`STOPS "${w}" [${k}, ${t ?? '-'}] ${said(u.first).slice(0, 80)}`); } else if (t) console.log(`      who to ring under it: "${w}" [${t}]`); }
console.log(`${n} of ${lines(plain).length} ordinary ones stopped`); let missed = 0, other = 0;
for (const l of lines(bad)) { const [w, want] = l.split('|'), k = emergencyIn(w); if (!k || !callsNow(k)) { missed++; console.log(`MISSED "${w}" [${k ?? '-'}, ${troubleIn(w) ?? '-'}]`); } else if (k !== want) { other++; const u = urgentWords(k, place); console.log(`OTHER "${w}" is ${k}, not ${want}: ${said(u.first)}. ${said(u.then)}`.slice(0, 300)); } }
console.log(`${lines(bad).length} dangers: ${missed} missed, ${other} told as another kind`);
