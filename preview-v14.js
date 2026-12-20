(() => {
'use strict';
const install=({describe,open})=>{
 const selector='[data-preview]';
 const pop=document.createElement('aside');
 pop.className='hover-preview';pop.hidden=true;pop.inert=true;pop.setAttribute('aria-hidden','true');document.body.append(pop);
 let press=null,hover=null,hoverTimer=0,suppressed=null;
 const hide=()=>{clearTimeout(hoverTimer);hover=null;pop.hidden=true;pop.innerHTML='';};
 const stop=()=>{clearTimeout(press?.timer);press=null;};
 const block=(ev)=>{suppressed={id:ev.pointerId,until:performance.now()+800};};
 document.addEventListener('pointerover',ev=>{
  if(ev.pointerType!=='mouse'||ev.buttons)return;
  const el=ev.target.closest(selector);
  if(!el||el===hover||!el.isConnected)return;
  hide();hover=el;
  hoverTimer=setTimeout(()=>{
   if(!el.isConnected||!el.matches(':hover')||el.closest('[inert]'))return;
   const info=describe(el.dataset.preview);if(!info)return;
   pop.innerHTML='<header><span>✦ Aperçu</span><strong>'+info.title+'</strong></header>'+info.body;
   pop.querySelector('.prep-ficheActions')?.remove();
   pop.hidden=false;
   const rect=el.getBoundingClientRect(),width=pop.offsetWidth,height=pop.offsetHeight;
   const x=Math.min(Math.max(8,rect.left+(rect.width-width)/2),innerWidth-width-8);
   const y=rect.top>=height+12?rect.top-height-8:rect.bottom+height+12<=innerHeight?rect.bottom+8:Math.max(8,(innerHeight-height)/2);
   pop.style.left=x+'px';pop.style.top=y+'px';
  },270);
 });
 document.addEventListener('pointerout',ev=>{if(hover&&!hover.contains(ev.relatedTarget))hide();});
 document.addEventListener('pointerdown',ev=>{
  hide(); stop(); suppressed=null;
  if(!ev.isPrimary||ev.button!==0||!['touch','pen'].includes(ev.pointerType))return;
  const anchor=ev.target.closest(selector), sheet=ev.target.closest('[data-swipe-card]');
  if(!anchor&&!sheet)return;
  press={id:ev.pointerId,x:ev.clientX,y:ev.clientY,anchor,sheet,moved:false,fired:false,timer:null};
  if(anchor){const ref=press;ref.timer=setTimeout(()=>{
   if(press!==ref||!anchor.isConnected||anchor.closest('[inert]'))return;
   ref.fired=true;block(ev);open(anchor.dataset.preview);
  },470);}
 },true);
 document.addEventListener('pointermove',ev=>{
  if(!press||press.id!==ev.pointerId)return;
  if(Math.abs(ev.clientX-press.x)>10||Math.abs(ev.clientY-press.y)>10){press.moved=true;clearTimeout(press.timer);}
 },{passive:true,capture:true});
 document.addEventListener('pointerup',ev=>{
  if(!press||press.id!==ev.pointerId)return;
  const p=press;stop();
  if(p.fired||p.moved)block(ev);
  if(!p.fired&&p.sheet){
   const dx=ev.clientX-p.x,dy=ev.clientY-p.y;
   if(Math.abs(dx)>=42&&Math.abs(dx)>Math.abs(dy)*1.5){
    const link=p.sheet.dataset[dx<0?'next':'prev'];if(link)open(link);
   }
  }
 },true);
 document.addEventListener('pointercancel',ev=>{if(press?.id===ev.pointerId){if(press.fired||press.moved)block(ev);stop();}},true);
 document.addEventListener('click',ev=>{
  hide();
  if(suppressed&&performance.now()<suppressed.until&&ev.detail!==0&&(!ev.pointerId||ev.pointerId===suppressed.id)){
   ev.preventDefault();ev.stopImmediatePropagation();
  }
  suppressed=null;
 },true);
 document.addEventListener('contextmenu',ev=>{if(ev.target.closest(selector)||press?.fired)ev.preventDefault();});
 document.addEventListener('scroll',hide,true);
 window.addEventListener('resize',()=>{hide();stop();});
 return {hide};
};
window.ArcPreview={install};
})();
