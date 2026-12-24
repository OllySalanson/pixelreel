import { chromium, firefox, webkit } from 'playwright';
for (const [name, one] of Object.entries({ chromium, firefox, webkit })) { const b = await one.launch(); const p = await b.newPage(); await p.setContent('<h1>hello</h1>'); console.log(`LOOK ${name} ${b.version()} ${await p.textContent('h1')}`); await b.close(); }
