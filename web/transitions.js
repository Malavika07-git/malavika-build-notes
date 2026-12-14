const wait=document.getElementById('page-wait');
const marker=document.getElementById('page-wait-label');
const lessMotion=matchMedia('(prefers-reduced-motion: reduce)');
const pages={'/':'Home','/writing':'Writing','/about':'About','/community':'Community','/news':'News & Markets','/exams':'Exams & Colleges','/modern-hr-sap':'the article'};
const key=p=>p.replace(/\.html$/i,'').replace(/\/$/,'')||'/';
let navigating=false,timer=0;
function reset(){clearTimeout(timer);navigating=false;wait.hidden=true;document.getElementById('main')?.removeAttribute('aria-busy');}
window.addEventListener('pageshow',reset);
document.addEventListener('click',event=>{
 if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||lessMotion.matches)return;
 const a=event.target instanceof Element?event.target.closest('a[href]'):null;
 if(!a||a.hasAttribute('download')||(a.target&&a.target.toLowerCase()!=='_self'))return;
 const u=new URL(a.href),k=key(u.pathname);
 if(u.origin!==location.origin||!Object.hasOwn(pages,k)||k===key(location.pathname))return;
 event.preventDefault();
 if(navigating)return;
 navigating=true;marker.textContent='Opening '+pages[k]+'…';wait.hidden=false;
 document.getElementById('main')?.setAttribute('aria-busy','true');
 timer=setTimeout(()=>location.assign(u.href),160);
});
