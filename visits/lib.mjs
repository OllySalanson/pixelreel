// A visitor without a browser, for the finds' scripts that need none.
import { execSync } from 'node:child_process';
const site = 'http://localhost:9400';
export const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });
/** The emails `to` was sent, as the site's log has them. */
export const mails = (to) => execSync('site log 1000000', { maxBuffer: 5e7 }).toString().split(/(?=door: (?:an|the sign-in) email to )/).filter((one) => one.includes(`email to ${to}:`));
export class V {
  jar = {};
  async f(path, { method = 'GET', body } = {}) {
    const res = await fetch(path.startsWith('http') ? path : site + path, { method, redirect: 'manual', headers: { origin: site, 'x-reel-place': 'GB', 'x-reel-zone': 'Europe/London', cookie: Object.entries(this.jar).map(([a, b]) => `${a}=${b}`).join('; '), ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    for (const line of res.headers.getSetCookie()) { const [name, ...value] = line.split(';')[0].split('='); this.jar[name] = value.join('='); }
    return { s: res.status, to: res.headers.get('location'), j: await res.json().catch(() => ({})) };
  }
  async google(email) { await this.f('/account/google?back=%2Fyou'); await this.f(`/account/google/back?back=%2Fyou&email=${encodeURIComponent(email)}&checked=on`); }
  async buy(id) {
    const { j } = await this.f('/account/plans'), plan = j.plans.find((one) => one.id === id);
    const { j: { go } } = await this.f('/account/plan/start', { method: 'POST', body: { plan: id, amount: plan.amount, currency: plan.currency } });
    await this.f((await fetch(`${go}?card=pays`, { redirect: 'manual' })).headers.get('location'));
  }
}
