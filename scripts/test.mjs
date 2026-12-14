import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../dist/server/index.js';
const db=new DatabaseSync(':memory:');for(const f of fs.readdirSync('drizzle').sort())db.exec(fs.readFileSync('drizzle/'+f,'utf8'));
const DB={prepare(sql){const stmt=db.prepare(sql),make=(params=[])=>({bind:(...vals)=>make(vals),all:()=>({results:stmt.all(...params)}),first:()=>stmt.get(...params),run:()=>({meta:stmt.run(...params)})});return make();},batch:(items)=>items.map(x=>x.all())};
const root='https://example.com';
const get=path=>worker.fetch(new Request(root+path),{DB});
const post=(path,body,origin=root)=>worker.fetch(new Request(root+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)}),{DB});
for(const path of ['/','/writing','/about','/modern-hr-sap','/community','/news','/exams','/study-guides.json','/canopy.svg','/regions.json']) assert.equal((await get(path)).status,200,path);
assert.equal((await (await get('/api/community')).json()).stats.total,0);
const idea={title:'Local test note',body:'This confirms that geographic counts respond to a real row.',country:'IN',region:'KL',consent:true};
assert.equal((await post('/api/ideas',idea,'https://elsewhere.test')).status,403);
assert.equal((await post('/api/ideas',{...idea,region:'ZZ'})).status,400);
assert.equal((await post('/api/ideas',{...idea,consent:false})).status,400);
const result=await post('/api/ideas',idea);assert.equal(result.status,201);
const {removalCode}=await result.json();
const tally=await (await get('/api/community')).json();
assert.equal(tally.stats.total,1);assert.equal(tally.stats.recent,1);
assert.equal(tally.regions[0].region,'KL');assert.equal(tally.countries[0].country,'IN');assert.equal(tally.ideas[0].title,idea.title);assert(!JSON.stringify(tally).includes(removalCode));
assert.equal((await post('/api/ideas',idea)).status,429);
assert.equal((await post('/api/ideas/remove',{code:removalCode})).status,200);
assert.equal((await (await get('/api/community')).json()).stats.total,0);
console.log('Public routes, consent, region validation, publishing, aggregate counts, duplicate rejection and removal passed.');
const now=new Date(),before=new Date(+now-86400000),before2=new Date(+now-2*86400000);
const original=globalThis.fetch;
globalThis.fetch=async u=>{
 const url=new URL(u);
 if(url.hostname==='xaus.com')return Response.json(url.pathname.includes('spot')?{xau:{currency:'USD',price:100},price_as_of:now.toISOString()}:{currency:'USD',interval:'daily',unit:'troy_oz',points:[{d:before2.toISOString().slice(0,10),c:90},{d:before.toISOString().slice(0,10),c:105}]});
 if(url.hostname==='feeds.bbci.co.uk')return new Response('<rss><channel><item><title><![CDATA[Interest rates update &amp; outlook]]></title><link>https://www.bbc.com/news/business-120</link><pubDate>'+now.toUTCString()+'</pubDate></item><item><title>Should not be listed</title><link>javascript:alert(1)</link><pubDate>'+now.toUTCString()+'</pubDate></item></channel></rss>');
 if(url.hostname==='www.gov.uk')return new Response('<feed><entry><title>Government news update</title><link href="https://www.gov.uk/government/news/update"/><published>'+now.toISOString()+'</published></entry></feed>');
 if(url.hostname==='www.pib.gov.in'){const d=now.toISOString().slice(0,10).split('-');const m=now.toLocaleDateString('en',{month:'long',timeZone:'UTC'});return new Response('<span id="ContentPlaceHolder1_lblDate">All Ministry for '+d[2]+'-'+m+'-'+d[0]+'</span><a title="Title" href=\'/PressReleseDetailm.aspx?PRID=123\'>Government policy announcement</a>');}
 return new Response('Unavailable',{status:503});
};
const n=await (await get('/api/news')).json();
assert.equal(n.items.length,3);assert(n.items.some(x=>x.impact&&x.title.includes('&')));assert(n.items.some(x=>x.dateOnly&&x.url.includes('PRID=123')));assert(n.sources.some(x=>x.state==='unavailable'));
const g=await (await get('/api/gold')).json();
assert.equal(g.quote.price,100);assert.equal(g.closes.at(-1).price,105);assert.equal(g.stale,false);
globalThis.fetch=original;
console.log('RSS, Atom, India government parsing, source links, impact flags and gold comparison passed.');

const guide=await (await get('/study-guides.json')).json();
assert.equal(Object.keys(guide).length,12);
for(const entry of Object.values(guide)){assert(entry.ug.criteria&&entry.pg.criteria&&entry.ug.tests&&entry.pg.tests);assert(entry.links.every(pair=>pair[1].startsWith('https://')));}
assert((await (await get('/about')).text()).includes('Malavika M Pillai, a B.Tech'));
console.log('Exam page, country guides and updated author biography passed.');

const themed = new Set();
for(const u of ['/','/writing','/about','/community','/news','/exams','/modern-hr-sap']) {
 const html=await (await get(u)).text();
 const theme=html.match(/data-theme="([^"]+)"/)?.[1];
 assert(theme&&!themed.has(theme),u);themed.add(theme);
 assert(html.includes('id="page-wait" hidden')&&html.includes('/transitions.js'),u);
}
assert.equal((await get('/themes.css')).status,200);
console.log('Seven distinct themes and loading-symbol markup passed.');
const sitemap=await get('/sitemap.xml');assert.equal(sitemap.status,200);assert((sitemap.headers.get('content-type')||'').startsWith('application/xml'));
const xml=await sitemap.text(),pub='https://malavika-build-notes.statelytoast16.chatgpt.site';
const listed=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]);
assert.equal(listed.length,7);for(const u of listed){const page=await(await get(new URL(u).pathname)).text();assert(page.includes('<link rel="canonical" href="'+u+'">'));assert(page.includes('property="og:image"'));}
assert((await(await get('/robots.txt')).text()).includes('Sitemap: '+pub+'/sitemap.xml'));
assert.equal((await get('/writing.html')).headers.get('location'),'https://example.com/writing');
console.log('Sitemap, robots, canonical URLs, social metadata, redirects, and crawl-submission proof passed.');
