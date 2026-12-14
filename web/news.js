const $=x=>document.getElementById(x);
const el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
const filterLinks=[...document.querySelectorAll('[data-filter]')];
const topics={education:'Education',finance:'Finance',supply:'Supply chain',trading:'Trading',gold:'Gold',government:'Government',tech:'Technology'};
const heading={latest:'Latest headlines',impact:'Potential high-impact updates',trading:'Trading & market notices',supply:'Supply-chain headlines',government:'Government updates',gold:'Gold headlines'};
const explain={
 latest:'Newest first, based on publisher dates.',
 impact:'Automatic flags for recent headlines about major policy or market events. This is a reading aid, not an editorial ranking.',
 education:'Education stories from publishers, with policy announcements where available.',
 finance:'Economic news, central bank releases, and financial developments.',
 supply:'Freight, sourcing, shipping, and logistics from industry reporting.',
 trading:'Exchange notices, market regulation, and relevant market headlines. Not trading signals.',
 government:'Official updates, including India’s Press Information Bureau and GOV.UK.',
 gold:'Headlines mentioning gold or bullion, when available. The price above comes from the named market-data source.'
};
let currentData=null,newsFailed=false;
const dateFormat=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeZone:'UTC'});
const timestamp=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'});
const priceFormat=new Intl.NumberFormat(undefined,{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2});
const dateLabel=v=>dateFormat.format(new Date(v));
function card(r){
 const a=el('article');a.className='news-card';
 const chips=el('p',r.topics.join(' · ')+(r.impact?' · Potential high impact':''));chips.className='badge'+(r.impact?' impact':'');
 const h=el('h3'),link=el('a',r.title);link.href=r.url;h.append(link);
 const date=el('p',r.source+' · '+dateLabel(r.date));date.className='meta';
 a.append(chips,h,date);return a;
}
function render(){
 const requested=location.hash.slice(1);
 const key=filterLinks.some(l=>l.dataset.filter===requested)?requested:'latest';
 for(const l of filterLinks){if(l.dataset.filter===key)l.setAttribute('aria-current','true');else l.removeAttribute('aria-current');}
 $('stream-heading').textContent=heading[key]||topics[key];
 $('news-explain').textContent=explain[key]||'Publisher headlines in this category, newest first.';
 $('supply-panel').hidden=key!=='supply';
 $('gold-panel').hidden=!(key==='latest'||key==='gold'||key==='finance'||key==='trading');
 if(!currentData){$('news-status').textContent=newsFailed?'The news feed is temporarily unavailable. Use the publisher links below.':'Loading headlines…';return;}
 const items=currentData.items.filter(r=>key==='latest'||(key==='impact'?r.impact:r.topics.includes(topics[key]))).slice(0,24);
 const inactive=currentData.sources.some(x=>x.state!=='updated');
 const recent=Math.max(0,...currentData.sources.map(r=>r.checked||0));
 $('news-status').textContent=items.length?items.length+' headlines'+(recent?' · Feed checked '+timestamp.format(new Date(recent*1000)):'')+(inactive?' · Some feeds may be delayed.':'.'):'No current headlines in this view. Try another topic or open a publisher below.';
 $('news-items').replaceChildren(...items.map(card));
}
for(const l of filterLinks)l.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();if(location.hash!==l.hash)history.pushState(null,'',l.hash);render();});
window.addEventListener('hashchange',render);window.addEventListener('popstate',render);
async function api(path){const r=await fetch(path);if(!r.ok)throw new Error('Unavailable');return r.json();}
function sources(data){
 $('news-sources').replaceChildren(...data.sources.map(v=>{const li=el('li'),a=el('a',v.name+' · '+v.topic);a.href=v.url;li.append(a,document.createTextNode(v.state==='unavailable'?' (feed unavailable)':v.state==='cached'?' (cached feed)':''));return li;}));
}
const svg=(name,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
function goldChart(closes){
 if(closes.length<2)return;
 const prices=closes.map(v=>v.price),min=Math.min(...prices),max=Math.max(...prices);
 const points=prices.map((n,i)=>[12+i*276/(prices.length-1),88-(n-min)/(max-min||1)*74]);
 const chart=svg('svg',{viewBox:'0 0 300 100',role:'img','aria-label':'Gold daily closes, '+dateLabel(closes[0].date)+' to '+dateLabel(closes.at(-1).date)+'. First close '+priceFormat.format(prices[0])+', last close '+priceFormat.format(prices.at(-1))+'.'});
 chart.append(svg('polyline',{points:points.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#147560','stroke-width':'3','stroke-linecap':'round','stroke-linejoin':'round'}));
 for(const [x,y] of points)chart.append(svg('circle',{cx:x,cy:y,r:'2.7',fill:'#147560'}));
 const label=el('p',closes.length+' daily closes · '+dateLabel(closes[0].date)+' to '+dateLabel(closes.at(-1).date));label.className='meta';$('gold-chart').replaceChildren(chart,label);
}
function gold(data){
 const q=data.quote;
 if(!q){$('gold-time').textContent='No current spot quote available from the provider.';if(data.closes?.length)goldChart(data.closes);return;}
 $('quote').textContent=priceFormat.format(q.price);
 $('gold-time').textContent=(data.stale?'Stale quote · ':'Quote as of ')+timestamp.format(new Date(q.asOf))+' · USD/oz';
 const prior=data.closes.at(-1);
 if(prior){
  const change=q.price-prior.price,absPct=Math.abs(change/prior.price*100).toFixed(2),direction=change>=.005?'up':change<=-.005?'down':'flat';
  $('gold-change').dataset.direction=direction;
  $('gold-change').textContent=(direction==='flat'?'Flat':(direction==='up'?'Up ':'Down ')+priceFormat.format(Math.abs(change))+' ('+absPct+'%)')+' vs '+dateLabel(prior.date)+' close';
 }else $('gold-change').textContent='Previous close comparison unavailable.';
 goldChart(data.closes);
}
render();
api('/api/news').then(r=>{currentData=r;sources(r);render();}).catch(()=>{newsFailed=true;render();});
api('/api/gold').then(gold).catch(()=>{$('gold-time').textContent='Gold data is temporarily unavailable. Open the source for the latest quote.';});
