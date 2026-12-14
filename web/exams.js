const $=id=>document.getElementById(id);
const elem=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
const link=(label,url)=>{const a=elem('a',label);a.href=url;return a;};
const select=$('study-country'),level=$('study-level'),result=$('country-result'),message=$('selector-status');
let guides={},countries={};
async function read(path){const r=await fetch(path);if(!r.ok)throw new Error('Data unavailable');return r.json();}
function addResources(out,links){
 const list=elem('ul');list.className='resource-list';
 for(const [label,url] of links){const li=elem('li');li.append(link(label,url));list.append(li);}
 out.append(elem('h3','Official requirements and updates'),list);
}
function render(){
 const country=select.value||'IN',name=guides[country]?.name||countries[country]?.[0]||'Selected country';
 const main=elem('div');main.className='country-summary';main.append(elem('h3',name));
 const guide=guides[country];
 if(!guide){
  main.append(elem('p','A detailed guide for this country is not available yet. Use the university directory to identify an institution, then check its admissions and news pages for course-specific criteria, exams and deadlines.'));
  addResources(main,[['World Higher Education Database: choose the country and search institutions','https://whed.net/']]);
 }else{
  main.append(elem('p',guide.route));
  const grid=elem('div');grid.className='exam-grid';
  for(const [id,label] of [['ug','Undergraduate'],['pg','Postgraduate']]){
   if(level.value!=='all'&&level.value!==id)continue;
   const a=elem('article');
   a.append(elem('h3',label),elem('p','Exams to check: '+guide[id].tests),elem('p','Admission criteria: '+guide[id].criteria));grid.append(a);
  }
  main.append(grid);addResources(main,guide.links);
 }
 result.replaceChildren(main);
}
function update(){
 const url=new URL(location.href);
 url.searchParams.set('country',select.value);
 if(level.value==='all')url.searchParams.delete('level');else url.searchParams.set('level',level.value);
 history.replaceState(null,'',url);render();
}
for(const x of [select,level])x.addEventListener('change',update);
Promise.all([read('/study-guides.json'),read('/regions.json').catch(()=>({}))]).then(([g,c])=>{
 guides=g;countries=c;
 const entries=Object.entries({...Object.fromEntries(Object.entries(c).map(([id,v])=>[id,v[0]])),...Object.fromEntries(Object.entries(g).map(([id,v])=>[id,v.name]))}).sort((a,b)=>a[1].localeCompare(b[1]));
 const featured=elem('optgroup');featured.label='Detailed country guides';
 const others=elem('optgroup');others.label='Other countries and territories';
 for(const [id,name] of entries)(Object.hasOwn(guides,id)?featured:others).append(new Option(name,id));
 select.replaceChildren(featured,others);
 const params=new URL(location.href).searchParams,id=params.get('country')?.toUpperCase(),choice=params.get('level');
 select.value=entries.some(([k])=>k===id)?id:'IN';level.value=['ug','pg'].includes(choice)?choice:'all';
 message.textContent=c.IN?'Select a country and study level. Share the page link to keep your selection.':'Only the detailed guides loaded. The worldwide directory link still works.';
 render();
}).catch(()=>{message.textContent='The guide did not load. Try the university directory instead.';result.replaceChildren(link('World Higher Education Database','https://whed.net/'));});
read('/api/news').then(r=>{
 const items=r.items.filter(v=>v.topics.includes('Education')).slice(0,6);
 const fmt=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeZone:'UTC'});
 $('edu-feed-status').textContent=items.length?'News dates are supplied by the publishers.':'No recent education headlines were returned.';
 $('edu-feed').replaceChildren(...items.map(v=>{const a=elem('article'),h=elem('h3'),m=elem('p',v.source+' · '+fmt.format(new Date(v.date)));m.className='meta';h.append(link(v.title,v.url));a.append(h,m);return a;}));
}).catch(()=>{$('edu-feed-status').textContent='The headline feed is temporarily unavailable. Official links in the country guides are still available.';});
