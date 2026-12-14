import { assets, locations } from './assets.js';
const policy="default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'";
const headers={'content-security-policy':policy,'x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin'};
const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{...headers,'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
const err=(error,status)=>json({error},status);
const norm=x=>typeof x==='string'?x.trim().normalize('NFC'):'';
const hash=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x))),v=>v.toString(16).padStart(2,'0')).join('');
const ipHash=async req=>await hash((req.headers.get('cf-connecting-ip')||'unknown')+'|'+new Date().toISOString().slice(0,10)); // used only in memory to coalesce bursts
const bursts=new Map();
async function parse(req){
 if(!req.headers.get('content-type')?.startsWith('application/json'))return null;
 const r=req.body?.getReader();if(!r)return null;
 const chunks=[];let n=0;
 for(;;){const {done,value}=await r.read();if(done)break;n+=value.length;if(n>8192){await r.cancel();return null;}chunks.push(value);}
 const bytes=new Uint8Array(n);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length;}
 try{const j=JSON.parse(new TextDecoder().decode(bytes));return j&&typeof j==='object'?j:null;}catch{return null;}
}
async function handle(request,env){
 const url=new URL(request.url),path=url.pathname;
 if(path==='/api/news'||path==='/api/gold'){
  if(request.method!=='GET')return err('Method not allowed.',405);
  return path==='/api/news'?await newsStories(env):await goldPrices(env);
 }
 if(path==='/api/community'){
  if(request.method!=='GET')return err('Method not allowed.',405);
  const [s,c,r,i]=await env.DB.batch([
   env.DB.prepare("SELECT COUNT(*) total, COUNT(DISTINCT country) countries, COUNT(DISTINCT CASE WHEN region != '' THEN country || ':' || region END) regions, COALESCE(SUM(CASE WHEN created >= ? THEN 1 ELSE 0 END),0) recent FROM ideas").bind(Math.floor(Date.now()/1000)-604800),
   env.DB.prepare('SELECT country,COUNT(*) count FROM ideas GROUP BY country ORDER BY count DESC,country LIMIT 10'),
   env.DB.prepare("SELECT country,region,COUNT(*) count FROM ideas WHERE region != '' GROUP BY country,region ORDER BY count DESC,country,region LIMIT 10"),
   env.DB.prepare('SELECT title,body,country,region,created FROM ideas ORDER BY created DESC,id DESC LIMIT 20')
  ]);
  return json({stats:s.results[0],countries:c.results,regions:r.results,ideas:i.results});
 }
 if(path==='/api/ideas'||path==='/api/ideas/remove'){
  if(request.method!=='POST')return err('Method not allowed.',405);
  if(request.headers.get('origin')!==url.origin)return err('Submit from the Community page.',403);
  const j=await parse(request);if(!j)return err('Invalid submission.',400);
  if(path.endsWith('/remove')){
   const code=norm(j.code),m=/^([a-f0-9-]{36})\.([a-f0-9]{64})$/.exec(code);if(!m)return err('Check the removal code and try again.',400);
   const del=await env.DB.prepare('DELETE FROM ideas WHERE id = ? AND removal_hash = ?').bind(m[1],await hash(m[2])).run();
   return del.meta.changes===1?json({removed:true}):err('No idea matches that removal code.',404);
  }
  if(j.website||j.consent!==true)return err('Please confirm that you want to publish.',400);
  const title=norm(j.title),body=norm(j.body),country=norm(j.country),region=norm(j.region);
  if(title.length<5||title.length>78||body.length<15||body.length>600)return err('Use 5–78 characters for the title and 15–600 for the idea.',400);
  if(!Object.hasOwn(locations,country)||(region&&!Object.hasOwn(locations[country][1],region)))return err('Choose a valid country and region.',400);
  if(/(?:https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[ ().-]*){10,})/i.test(title+' '+body))return err('Leave out links, emails, and phone numbers.',400);
  const now=Math.floor(Date.now()/1000),bucket=await ipHash(request);
  if(bursts.size>8000)bursts.clear();
  if((bursts.get(bucket)||0)>now-20)return err('Please wait 20 seconds before sharing another idea.',429);
  const fingerprint=await hash(JSON.stringify([title.toLowerCase(),body.toLowerCase(),country,region]));
  const id=crypto.randomUUID(),secret=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
  const saved=await env.DB.prepare('INSERT INTO ideas (id,title,body,country,region,created,removal_hash,fingerprint) SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM ideas WHERE fingerprint = ? AND created > ?) AND (SELECT COUNT(*) FROM ideas WHERE created > ?) < 60').bind(id,title,body,country,region,now,await hash(secret),fingerprint,fingerprint,now-86400,now-3600).run();
  if(!saved.meta.changes)return err('This idea was already shared, or the board is busy. Try again later.',429);
  bursts.set(bucket,now);return json({removalCode:id+'.'+secret},201);
 }
 if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405,headers});
 const cleanRoutes={'/index.html':'/','/writing.html':'/writing','/about.html':'/about','/community.html':'/community','/news.html':'/news','/exams.html':'/exams','/modern-hr-sap.html':'/modern-hr-sap'};
 if(Object.hasOwn(cleanRoutes,path)){url.pathname=cleanRoutes[path];return new Response(null,{status:301,headers:{...headers,location:url.href}});}
 const aliases={'/':'/index.html','/writing':'/writing.html','/about':'/about.html','/modern-hr-sap':'/modern-hr-sap.html','/community':'/community.html','/news':'/news.html','/exams':'/exams.html'};
 const key=Object.hasOwn(aliases,path)?aliases[path]:path;
 const a=Object.hasOwn(assets,key)?assets[key]:undefined;
 if(!a)return new Response('Page not found',{status:404,headers});
 return new Response(request.method==='HEAD'?null:a.binary?Uint8Array.from(atob(a.value),c=>c.charCodeAt(0)):a.value,{headers:{...headers,'content-type':a.type,'cache-control':key.endsWith('.html')?'no-cache':'public, max-age=300'}});
}
export default {async fetch(request,env){try{return await handle(request,env);}catch{return err('The service is temporarily unavailable. Please try again.',503);}}};
