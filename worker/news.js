const sourceList=[
 {id:'bbc-world',name:'BBC News',topic:'World',url:'https://feeds.bbci.co.uk/news/world/rss.xml',home:'https://www.bbc.com/news/world',hosts:['bbc.com','bbc.co.uk']},
 {id:'bbc-edu',name:'BBC News',topic:'Education',url:'https://feeds.bbci.co.uk/news/education/rss.xml',home:'https://www.bbc.com/news/education',hosts:['bbc.com','bbc.co.uk']},
 {id:'bbc-finance',name:'BBC News',topic:'Finance',url:'https://feeds.bbci.co.uk/news/business/rss.xml',home:'https://www.bbc.com/news/business',hosts:['bbc.com','bbc.co.uk']},
 {id:'bbc-tech',name:'BBC News',topic:'Technology',url:'https://feeds.bbci.co.uk/news/technology/rss.xml',home:'https://www.bbc.com/news/technology',hosts:['bbc.com','bbc.co.uk']},
 {id:'supply',name:'Supply Chain Dive',topic:'Supply chain',url:'https://www.supplychaindive.com/feeds/news/',home:'https://www.supplychaindive.com/news/',hosts:['supplychaindive.com']},
 {id:'fed',name:'Federal Reserve',topic:'Finance',url:'https://www.federalreserve.gov/feeds/press_all.xml',home:'https://www.federalreserve.gov/newsevents/pressreleases.htm',hosts:['federalreserve.gov']},
 {id:'bse',name:'BSE India',topic:'Trading',url:'https://www.bseindia.com/data/xml/notices.xml',home:'https://www.bseindia.com/markets/MarketInfo/NoticesCirculars.aspx',hosts:['bseindia.com'],max:8},
 {id:'sec',name:'U.S. Securities and Exchange Commission',topic:'Trading',url:'https://www.sec.gov/news/pressreleases.rss',home:'https://www.sec.gov/newsroom/press-releases',hosts:['sec.gov'],max:8},
 {id:'ecb',name:'European Central Bank',topic:'Finance',url:'https://www.ecb.europa.eu/rss/press.html',home:'https://www.ecb.europa.eu/press/html/index.en.html',hosts:['ecb.europa.eu']},
 {id:'pib',name:'Press Information Bureau · India',topic:'Government',url:'https://www.pib.gov.in/AllReleasem.aspx?lang=1&reg=1',home:'https://www.pib.gov.in/AllReleasem.aspx?lang=1&reg=1',hosts:['pib.gov.in'],kind:'pib',max:15},
 {id:'ukgov',name:'GOV.UK',topic:'Government',url:'https://www.gov.uk/search/news-and-communications.atom',home:'https://www.gov.uk/search/news-and-communications',hosts:['gov.uk'],max:10}
];
const newsImpact=/\b(rate (?:decision|cut|hike)|interest rates?|monetary policy|policy decision|inflation|consumer price index|gdp|tariffs?|export (?:controls|restrictions|ban)|port (?:closure|strike)|shipping disruption|trade (?:deal|agreement|restrictions)|budget|sanctions?|major outage|supply shortages?|fomc statement|new legislation)\b/i;
const marketWords=/\b(stock markets?|stocks|shares|market sell.off|index futures|bond yields?|wall street|currency markets?|trading|nifty|sensex)\b/i;
const metalWords=/\b(gold prices?|bullion|precious metals?|xau)\b/i;
const rawText=(v='')=>v.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1');
const newsText=(v='')=>rawText(v).replace(/<[^>]*>/g,' ').replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp|ndash|mdash|rsquo|lsquo|rdquo|ldquo);/gi,(_,k)=>{
 if(k.startsWith('#')){let n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1));return n>=32&&n<=0x10ffff&&(n<0xd800||n>0xdfff)?String.fromCodePoint(n):'';}
 return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“'})[k.toLowerCase()]||'';
 }).replace(/\s+/g,' ').trim();
const tag=(body,key)=>body.match(new RegExp('<'+key+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+key+'>','i'))?.[1]||'';
function allowedNewsURL(s,conf){
 try{const u=new URL(newsText(s),conf.url);if(u.protocol!=='https:'&&u.protocol!=='http:')return null;if(!conf.hosts.some(h=>u.hostname===h||u.hostname.endsWith('.'+h)))return null;u.protocol='https:';u.hash='';for(const k of [...u.searchParams.keys()])if(k.startsWith('utm_')||k==='at_medium'||k==='at_campaign')u.searchParams.delete(k);return u.href;}catch{return null;}
}
function newsItem(title,url,date,conf,dateOnly=false){
 const ms=typeof date==='number'?date:Date.parse(date);
 title=newsText(title).slice(0,300);url=allowedNewsURL(url,conf);
 if(!url||!title||!Number.isFinite(ms)||ms>Date.now()+86400000)return null;
 const topics=new Set([conf.topic]);if(marketWords.test(title))topics.add('Trading');if(metalWords.test(title))topics.add('Gold');
 if(conf.id==='pib'&&/\b(education|schools?|students?|university|universities|academic)\b/i.test(title))topics.add('Education');
 return {title,url,date:new Date(ms).toISOString(),dateOnly,source:conf.name,topics:[...topics],impact:ms>=Date.now()-14*86400000&&newsImpact.test(title)};
}
function parseFeed(body,conf){
 const rows=[...body.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)].slice(0,45);
 return rows.map(([,type,entry])=>{
  const href=type==='entry'?entry.match(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*>/i)?.[1]:tag(entry,'link');
  const published=tag(entry,'pubDate')||tag(entry,'published')||tag(entry,'updated')||tag(entry,'dc:date');
  return href&&newsItem(tag(entry,'title'),href,newsText(published),conf);
 }).filter(Boolean).slice(0,conf.max??14);
}
function parsePIB(body,conf){
 const banner=body.match(/id=["'][^"']*lblDate["'][^>]*>([^<]+)</i)?.[1]||'';
 const date=banner.match(/\b(\d{1,2})[- ]([a-z]+)[- ](\d{4})\b/i);
 const ms=date?Date.parse(date[2]+' '+date[1]+', '+date[3]+' 00:00:00 UTC'):NaN;
 if(!Number.isFinite(ms))return [];
 const rows=[...body.matchAll(/<a\b[^>]*href=["']([^"']*(?:PRID=|PRID%3D)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)];
 return rows.map(([,href,title])=>newsItem(title,href,ms,conf,true)).filter(Boolean).slice(0,15);
}
async function boundedNewsFetch(url){
 const response=await fetch(url,{signal:AbortSignal.timeout(5000),headers:{Accept:'application/rss+xml, application/atom+xml, application/json, text/html, */*'}});
 if(!response.ok||!response.body)throw new Error('Feed unavailable');
 const reader=response.body.getReader(),decoder=new TextDecoder();let n=0,body='';
 for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>1250000){await reader.cancel();throw new Error('Feed too large');}body+=decoder.decode(value,{stream:true});}
 return body+decoder.decode();
}
const pendingNews=new Map();
async function newsCache(env,key,ttl,load){
 if(pendingNews.has(key))return pendingNews.get(key);
 const work=(async()=>{
  const old=await env.DB.prepare('SELECT payload,checked FROM newsroom_cache WHERE cache_key=?').bind(key).first();
  const now=Math.floor(Date.now()/1000);
  if(old&&now-old.checked<ttl)return {items:JSON.parse(old.payload),checked:old.checked,stale:false};
  try{
   const items=await load();
   await env.DB.prepare('INSERT INTO newsroom_cache (cache_key,payload,checked) VALUES (?,?,?) ON CONFLICT(cache_key) DO UPDATE SET payload=excluded.payload, checked=excluded.checked').bind(key,JSON.stringify(items),now).run();
   return {items,checked:now,stale:false};
  }catch{return old&&now-old.checked<7*86400?{items:JSON.parse(old.payload),checked:old.checked,stale:true}:{items:null,checked:null,stale:true};}
 })();
 pendingNews.set(key,work);try{return await work;}finally{pendingNews.delete(key);}
}
async function newsStories(env){
 const settled=await Promise.all(sourceList.map(async conf=>{
  const result=await newsCache(env,'feed:'+conf.id,1200,async()=>{
   const body=await boundedNewsFetch(conf.url);
   const items=conf.kind==='pib'?parsePIB(body,conf):parseFeed(body,conf);
   if(!items.length)throw new Error('No headlines returned');return items;
  });
  return {conf,result};
 }));
 const dedupe=new Map();
 for(const {result} of settled)for(const item of result.items||[]){
  if(dedupe.has(item.url)){
   const prev=dedupe.get(item.url);prev.topics=[...new Set([...prev.topics,...item.topics])];prev.impact||=item.impact;continue;
  }
  const ms=Date.parse(item.date);
  if(ms>Date.now()-120*86400000)dedupe.set(item.url,{...item,impact:item.impact&&ms>Date.now()-14*86400000});
 }
 const items=[...dedupe.values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
 return json({items,sources:settled.map(({conf,result})=>({name:conf.name,url:conf.home,topic:conf.topic,checked:result.checked,state:result.items?(result.stale?'cached':'updated'):'unavailable'}))});
}
async function goldPrices(env){
 const [spot,history]=await Promise.all([
  newsCache(env,'xaus:spot',300,async()=>{
   const j=JSON.parse(await boundedNewsFetch('https://xaus.com/api/v1/spot'));const price=Number(j.spot_usd_oz||j.xau?.price);
   const t=Date.parse(j.price_as_of||j.updated_at);
   if(!Number.isFinite(price)||price<=0||!Number.isFinite(t)||t>Date.now()+300000||(j.xau?.currency&&j.xau.currency!=='USD'))throw new Error('No usable gold quote');
   return {price,asOf:new Date(t).toISOString(),providerStale:j.stale===true};
  }),
  newsCache(env,'xaus:closes',3600,async()=>{
   const j=JSON.parse(await boundedNewsFetch('https://xaus.com/api/v1/history'));
   if(j.currency!=='USD'||j.interval!=='daily'||j.unit!=='troy_oz'||!Array.isArray(j.points))throw new Error('No usable gold closes');
   const rows=j.points.filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.d)&&Number.isFinite(x.c)&&x.c>0).sort((a,b)=>a.d.localeCompare(b.d)).slice(-20);
   if(!rows.length)throw new Error('No gold closes');return rows.map(({d,c})=>({date:d,price:c}));
  })
 ]);
 const quote=spot.items,closes=(history.items||[]).filter(p=>p.date<(quote?.asOf||new Date().toISOString()).slice(0,10)).slice(-7);
 return json({quote,closes,stale:!!quote&&(quote.providerStale||spot.stale||Date.now()-Date.parse(quote.asOf)>45*60000),historyStale:history.stale});
}
