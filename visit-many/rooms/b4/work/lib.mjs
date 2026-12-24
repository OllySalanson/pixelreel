import { readFileSync } from 'node:fs';
export const site = process.env.SITE ?? `http://localhost:${process.env.PORT_HERE}`;
export const stripe = site.replace(/:(\d+)$/, (_, p) => `:${Number(p) + 2}`);
export class V { constructor(place='GB'){this.c={};this.place=place}
 async f(path,{method='GET',body,headers={}}={}){const r=await fetch(path.startsWith('http')?path:site+path,{method,redirect:'manual',headers:{cookie:Object.entries(this.c).map(([a,b])=>`${a}=${b}`).join('; '),origin:site,'x-reel-place':this.place,'x-reel-zone':'Europe/London',...(body?{'content-type':'application/json'}:{}),...headers},body:body?JSON.stringify(body):undefined});
  for(const s of r.headers.getSetCookie()){const[,n,v]=/^([^=]+)=([^;]*)/.exec(s);if(/Max-Age=0/.test(s))delete this.c[n];else this.c[n]=v}
  const t=await r.text();let j;try{j=JSON.parse(t)}catch{j=t.slice(0,200)}return{s:r.status,j,loc:r.headers.get('location')}}
 async google(email){const r=await this.f(`/account/google/back?email=${encodeURIComponent(email)}&checked=on&back=/`);return r}
 acc(){return this.f('/account').then(r=>r.j)} plans(){return this.f('/account/plans').then(r=>r.j)}
 async buy(plan){const p=(await this.plans()).plans.find(x=>x.id===plan);const r=await this.f('/account/plan/start',{method:'POST',body:{plan,amount:p?.amount,currency:p?.currency}});if(r.j.go){const g=await this.f(r.j.go+'?card=pays');const b=await this.f(g.loc);return b.loc}return r}
 make(q){return this.f('/try',{method:'POST',body:{notes:[q]},headers:{'x-reel-check':'XXXX.DUMMY.TOKEN.XXXX'}})}
}
export const month=()=>fetch(stripe+'/month');
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export const mails=(to)=>readFileSync('/tmp/site.log','utf8').split(/\n(?=\d\d:\d\d:\d\d )/).filter(x=>/email to/.test(x)&&x.includes(to));
