/* Nocturne Arcana · read-only combat presentation V1.2. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArcFeedback=api;})(globalThis,function(){
'use strict';
const sum=(list,field)=>list.reduce((v,e)=>v+(e[field]||0),0);
const names=(before,after,uid)=>after.enemies.find(e=>e.uid===uid)?.name||before.enemies.find(e=>e.uid===uid)?.name||'Ennemi';
const maybe=(out,tone,label)=>out.push({tone,label});
function report(before,after,cards){
 const ev=after.events||[], play=ev.find(e=>e.type==='card'), glow=ev.some(e=>e.type==='glow'), bits=[];
 const hurts=ev.filter(e=>e.type==='damage'), guard=ev.filter(e=>e.type==='guard'), fees=hurts.filter(e=>e.source==='decline'), hero=hurts.filter(e=>e.target==='player'&&e.source!=='decline');
 const foes=hurts.filter(e=>e.target!=='player');
 if(fees.length)maybe(bits,'cost','Gardien : −'+sum(fees,'amount')+' PV (Déclin)');
 if(hero.length){const lost=sum(hero,'amount'),blocked=sum(hero,'absorbed');
  maybe(bits,lost?'damage':'shield','Gardien : '+(lost?'−'+lost:'0')+' PV'+(blocked?' · '+blocked+' absorbés':''));
 }
 for(const uid of new Set(foes.map(e=>e.target))){
  const strikes=foes.filter(e=>e.target===uid), lost=sum(strikes,'amount'), blocked=sum(strikes,'absorbed');
  const cause=strikes.every(e=>e.source==='corrosion')?' · Corrosion':strikes.every(e=>e.source==='riposte')?' · Riposte':'';
  maybe(bits,lost?(cause.includes('Corrosion')?'hex':'damage'):'shield',names(before,after,uid)+' : '+(lost?'−'+lost:'0')+' PV'+(blocked?' · '+blocked+' absorbés':'')+cause);
 }
 for(const uid of new Set(guard.map(e=>e.target)))maybe(bits,'shield',(uid==='player'?'Gardien':names(before,after,uid))+' : +'+sum(guard.filter(e=>e.target===uid),'amount')+' Bouclier');
 if(play){
  const drawn=after.hand.filter(z=>!before.hand.some(x=>x.uid===z.uid)).length;
  if(drawn)maybe(bits,'ether','+'+drawn+' carte'+(drawn>1?'s':'')+' piochée'+(drawn>1?'s':''));
  if(after.discount>before.discount)maybe(bits,'ether','Prochaine carte payante : −1 Éther');
  if(after.riposte>before.riposte)maybe(bits,'shield','Riposte prête : '+after.riposte);
  if(after.keep>before.keep)maybe(bits,'shield',Math.round(after.keep*100)+' % du Bouclier gardé');
  for(const a of after.enemies.filter(e=>e.hp>0)){
   const old=before.enemies.find(e=>e.uid===a.uid);if(!old)continue;
   if(a.weak>old.weak)maybe(bits,'hex',a.name+' : Faiblesse '+a.weak+' (−'+a.weak+' par impact)');
   if(a.corrosion>old.corrosion)maybe(bits,'hex',a.name+' : Corrosion '+a.corrosion+' en fin de tour');
   if(play.card==='OMB06'&&a.shield<old.shield)maybe(bits,'shield',a.name+' : −'+(old.shield-a.shield)+' Bouclier');
  }
 }
 if(ev.some(e=>e.type==='summon'))maybe(bits,'hex','Un ennemi a été invoqué');
 for(const e of ev.filter(z=>z.type==='phase'))maybe(bits,'hex',names(before,after,e.target)+' change de phase');
 const restoration=sum(ev.filter(e=>e.type==='heal'&&e.target==='player'),'amount');
 if(restoration)maybe(bits,'shield','Gardien : +'+restoration+' PV');
 if(ev.some(e=>e.type==='ether-loss'))maybe(bits,'ether','Éclipse : −1 Éther au prochain tour');
 if(!bits.length)maybe(bits,'neutral',play?'Aucun autre effet ce tour.':'Aucun PV perdu ce tour.');
 let title=play?(cards[play.card]?.name||'Carte jouée'):'Résolution du tour';
 if(glow)title+=' · ✺ Éclat';
 return {title,bits,kind:play?'card':'turn',glow,won:after.status==='won',lost:after.status==='lost'};
}
function forecast(s,intentDamage=null){
 // Aperçu des seules attaques annoncées. Ignore les actions non offensives
 // ou conditionnelles ; jamais présenté comme résultat garanti.
 const damage=s.enemies.filter(e=>e.hp>0&&e.intent?.type==='attack').reduce((n,e)=>n+(intentDamage?intentDamage(e):Math.max(0,e.intent.damage-e.weak))*(e.intent.hits||1),0);
 return {damage,blocked:Math.min(damage,s.shield),exposed:Math.max(0,damage-s.shield)};
}
function lunar(played){
 return played<2?{label:'Nouvelle Lune',next:String(played+1),message:'Cartes 1 et 2 · aucun coût en PV'}:played===2?{label:'Pleine Lune',next:'3',message:'3e carte · effet Éclat'}:{label:'Déclin',next:'4+',message:'Dès la 4e carte · 1 PV par carte'};
}
return Object.freeze({report,forecast,lunar});
});
