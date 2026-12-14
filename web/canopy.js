const mq=matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)');
for(const stage of document.querySelectorAll('.hero-stage')){
 const mesh=stage.querySelector('.hero-mesh');if(!mesh)continue;
 let frame=0,x=0,y=0;
 const render=()=>{frame=0;mesh.style.setProperty('--canopy-x',x+'px');mesh.style.setProperty('--canopy-y',y+'px');};
 stage.addEventListener('pointermove',e=>{if(!mq.matches||e.pointerType==='touch')return;const b=stage.getBoundingClientRect();x=(e.clientX-b.left-b.width/2)/b.width*60;y=(e.clientY-b.top-b.height/2)/b.height*44;if(!frame)frame=requestAnimationFrame(render);});
 stage.addEventListener('pointerleave',()=>{x=y=0;if(!frame)frame=requestAnimationFrame(render);});
 mq.addEventListener('change',()=>{if(!mq.matches){x=y=0;render();}});
}
