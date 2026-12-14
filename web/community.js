const $=id=>document.getElementById(id);
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n;};
async function api(url,options){const r=await fetch(url,options);const j=await r.json();if(!r.ok)throw Error(j.error||'Something went wrong. Please try again.');return j;}
const post=(url,data)=>api(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
const country=$('country'),region=$('region'),status=$('form-status'),send=$('send-idea');
let names={};
const opts=(select,entries,first)=>{select.replaceChildren(new Option(first,''));for(const [value,text] of entries.sort((a,b)=>a[1].localeCompare(b[1])))select.add(new Option(text,value));};
api('/regions.json').then(x=>{names=x;opts(country,Object.entries(x).map(([k,[v]])=>[k,v]),'Select a country');send.disabled=false;}).catch(()=>{status.textContent='Location options could not load. Reload to try again.';});
country.addEventListener('change',()=>opts(region,Object.entries(names[country.value]?.[1]||{}),'Not specified'));
const loc=(c,r)=>[r&&names[c]?.[1]?.[r],names[c]?.[0]||c].filter(Boolean).join(', ');
function rank(target,rows,label,total){
 const items=rows.map(r=>{const li=el('li'),line=el('div');line.className='bar-label';line.append(el('span',label(r)),el('strong',r.count));const p=el('progress');p.max=Math.max(1,total);p.value=r.count;p.setAttribute('aria-label',label(r)+': '+r.count+' ideas');li.append(line,p);return li;});
 target.replaceChildren(...items.length?items:[el('li','No locations yet.')]);
}
async function refresh(){
 try{
  const [r,all]=await Promise.all([api('/api/community'),Object.keys(names).length?Promise.resolve(names):api('/regions.json')]);
  names=all;
  $('total').textContent=r.stats.total;$('recent').textContent=r.stats.recent;$('country-count').textContent=r.stats.countries;$('region-count').textContent=r.stats.regions;
  $('stats-status').textContent=r.stats.total?'Showing the top 10 locations in each list.':'No ideas yet. Share the first one!';
  rank($('countries'),r.countries,v=>loc(v.country),r.stats.total);
  rank($('regions'),r.regions,v=>loc(v.country,v.region),r.stats.total);
  const ideas=r.ideas.map(i=>{const a=el('article'),h=el('h3',i.title),m=el('p',loc(i.country,i.region)+' · '+new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(i.created*1000))),b=el('p',i.body);m.className='meta';b.className='idea-text';a.append(h,m,b);return a;});
  $('latest').replaceChildren(...ideas.length?ideas:[el('p','No public ideas have been shared yet.')]);
 }catch{$('stats-status').textContent='Participation data could not be loaded.';$('latest').replaceChildren(el('p','Ideas could not be loaded. Reload to try again.'));}
}
$('idea-form').addEventListener('submit',async e=>{
 e.preventDefault();send.disabled=true;status.textContent='Publishing your idea…';
 try {const f=new FormData(e.currentTarget),r=await post('/api/ideas',{title:f.get('title'),body:f.get('body'),country:f.get('country'),region:f.get('region'),website:f.get('website'),consent:f.get('consent')==='on'});
 $('idea-form').reset();opts(region,[],'Not specified');status.replaceChildren('Published. Save this private code if you want to remove your idea later: ',el('strong',r.removalCode));status.classList.add('receipt');await refresh();
 }catch(err){status.textContent=err.message;}finally{send.disabled=false;}
});
$('remove-form').addEventListener('submit',async e=>{
 e.preventDefault();const out=$('remove-status'),b=$('remove-form').querySelector('button');b.disabled=true;
 try{await post('/api/ideas/remove',{code:$('removal').value.trim()});out.textContent='Your idea was removed.';$('remove-form').reset();await refresh();}catch(err){out.textContent=err.message;}finally{b.disabled=false;}
});
refresh();
