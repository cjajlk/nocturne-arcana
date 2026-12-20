/* Nocturne Arcana • deterministic combat rules (V1, local only). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArcEngine=api;})(globalThis,function(){
'use strict';
const cards={};
function define(id,name,cost,target,base,glow,upgrade,exec){
  cards[id]=Object.freeze({id,name,cost,target,category:{AST:'Astres',VEI:'Veilleurs',OMB:'Ombres'}[id.slice(0,3)],base,glow,upgrade,exec});
}
const d=define;
d('AST01','Éclat Solaire',1,true,'6 dégâts.','10 dégâts.','8 dégâts ; Éclat : 12.',(a,g,u)=>a.hit((g?10:6)+u*2));
d('AST02','Pluie d’Étoiles',2,true,'Deux impacts de 4.','Deux impacts de 6.','Deux impacts de 5 ; Éclat : deux impacts de 7.',(a,g,u)=>a.repeat(2,()=>a.hit((g?6:4)+u)));
d('AST03','Alignement',0,false,'Pioche 1.','Pioche 2.','Pioche 2 ; Éclat : pioche 3.',(a,g,u)=>a.draw(1+g+u));
d('AST04','Rayon d’Aube',2,true,'13 dégâts.','18 dégâts.','16 dégâts ; Éclat : 20.',(a,g,u)=>a.hit(g?(u?20:18):u?16:13));
d('AST05','Comète',1,false,'4 dégâts à tous.','7 dégâts à tous.','5 à tous ; Éclat : 8.',(a,g,u)=>a.allHit((g?7:4)+u));
d('AST06','Sillage',1,true,'4 dégâts, puis pioche 1.','Pioche 2 au lieu de 1.','6 dégâts. La pioche reste inchangée.',(a,g,u)=>{a.hit(4+u*2);a.draw(1+g);});
d('AST07','Conjonction',0,false,'−1 au prochain coût positif du tour.','Pioche aussi 1.','Pioche aussi 1 ; Éclat : pioche 2.',(a,g,u)=>{a.discount();a.draw(g+u);});
d('AST08','Lame Astrale',1,true,'5 dégâts ; +3 si la cible est affaiblie.','+3 dégâts supplémentaires.','7 dégâts de base.',(a,g,u)=>a.hit(5+u*2+g*3+(a.enemy.weak?3:0)));
d('AST09','Fil de Comète',1,true,'Retire 2 Bouclier, puis inflige 4 dégâts.','Retire 4 Bouclier au lieu de 2.','5 dégâts. Le retrait de Bouclier est inchangé.',(a,g,u)=>{a.strip(g?4:2);a.hit(4+u);});
d('AST10','Périgée',1,true,'4 dégâts. En deuxième position, pioche 1.','7 dégâts ; pas de pioche.','5 dégâts ; Éclat : 8. La pioche reste inchangée.',(a,g,u)=>{a.hit((g?7:4)+u);if(a.position===2)a.draw(1);});
d('VEI01','Rempart de Basalte',1,false,'+6 Bouclier.','+10 Bouclier.','+8 Bouclier ; Éclat : +12.',(a,g,u)=>a.block((g?10:6)+u*2));
d('VEI02','Balise du Phare',1,false,'+4 Bouclier ; Riposte 5.','Riposte 8 au lieu de 5.','+6 Bouclier ; Riposte inchangée.',(a,g,u)=>{a.block(4+u*2);a.riposte(g?8:5);});
d('VEI03','Bastion Nocturne',2,false,'+12 Bouclier ; conserve la moitié au prochain tour.','+16 Bouclier ; conserve la moitié.','+15 Bouclier ; Éclat : +19.',(a,g,u)=>{a.block((g?16:12)+3*u);a.keep(.5);});
d('VEI04','Miroir de Lune',1,true,'+5 Bouclier et 3 dégâts ciblés.','6 dégâts ciblés au lieu de 3.','+7 Bouclier ; dégâts inchangés.',(a,g,u)=>{a.block(5+u*2);a.hit(g?6:3);});
d('VEI05','Serment du Guet',0,false,'+2 Bouclier.','+5 Bouclier.','+3 Bouclier ; Éclat : +6.',(a,g,u)=>a.block((g?5:2)+u));
d('VEI06','Bouclier de Verre',1,false,'+8 Bouclier.','+11 Bouclier.','+10 Bouclier ; Éclat : +13.',(a,g,u)=>a.block((g?11:8)+u*2));
d('VEI07','Contre-Lumière',2,true,'Dégâts égaux à ton Bouclier, maximum 18.','Plafond 24.','Plafond 22 ; Éclat : 28.',(a,g,u)=>a.hit(Math.min(a.shield,(g?24:18)+4*u)));
d('VEI08','Veille Sacrée',1,false,'+4 Bouclier ; pioche 1.','+7 Bouclier au lieu de 4.','+6 Bouclier ; Éclat : +9.',(a,g,u)=>{a.block((g?7:4)+u*2);a.draw(1);});
d('VEI09','Égide de Craie',1,false,'+4 Bouclier. À 15 PV ou moins : +4 de plus.','+7 Bouclier, ou +11 à 15 PV ou moins.','+6 Bouclier (ou +10) ; Éclat : +9 (ou +13).',(a,g,u)=>a.block((g?7:4)+2*u+(a.hp<=15?4:0)));
d('VEI10','Cartouche de Garde',2,false,'+8 Bouclier ; pioche 1.','+11 Bouclier ; conserve un quart du Bouclier restant au tour suivant.','+10 Bouclier ; Éclat : +13. Conservation et pioche inchangées.',(a,g,u)=>{a.block((g?11:8)+2*u);a.draw(1);if(g)a.keep(.25);});
d('OMB01','Brume Corrosive',1,true,'Applique 4 Corrosion.','Applique 6 Corrosion.','Applique 5 ; Éclat : 7.',(a,g,u)=>a.corrode((g?6:4)+u));
d('OMB02','Voile de Lumi',1,true,'Applique Faiblesse 3.','Applique Faiblesse 5.','Faiblesse 4 ; Éclat : 5.',(a,g,u)=>a.weaken(g?5:3+u));
d('OMB03','Explosion Astrale',2,true,'Inflige deux fois la Corrosion actuelle.','Inflige trois fois la Corrosion actuelle.','Ajoute 3 dégâts directs sans retirer la Corrosion.',(a,g,u)=>a.hit((2+g)*a.enemy.corrosion+u*3));
d('OMB04','Poussière d’Ombre',1,false,'Applique 2 Corrosion à tous.','Applique 3 à tous.','Applique 3 à tous ; Éclat : 4.',(a,g,u)=>a.allCorrode(2+g+u));
d('OMB05','Sceau Fragile',0,true,'Applique 1 Corrosion.','Applique 3 Corrosion.','Applique 2 ; Éclat : 4.',(a,g,u)=>a.corrode((g?3:1)+u));
d('OMB06','Silence du Voile',1,true,'Retire 4 Bouclier ennemi.','Retire 8 Bouclier ennemi.','Retire 6 ; Éclat : 10.',(a,g,u)=>a.strip((g?8:4)+u*2));
d('OMB07','Nuit Persistante',2,true,'Applique 6 Corrosion et Faiblesse 2.','Applique 8 Corrosion et Faiblesse 2.','Applique 7 Corrosion ; Éclat : 9.',(a,g,u)=>{a.corrode((g?8:6)+u);a.weaken(2);});
d('OMB08','Étreinte du Crépuscule',1,true,'5 dégâts et 1 Corrosion.','3 Corrosion au lieu de 1.','7 dégâts ; Corrosion inchangée.',(a,g,u)=>{a.hit(5+u*2);a.corrode(g?3:1);});
d('OMB09','Encre de Brume',1,true,'2 Corrosion. Si la cible est protégée : 4 Corrosion et retire 2 Bouclier.','3 Corrosion. Si protégée : 6 Corrosion et retire 3 Bouclier.','+1 Corrosion dans tous les cas.',(a,g,u)=>{const protectedTarget=a.enemy.shield>0;const n=g?3:2;a.corrode(n+u+(protectedTarget?n:0));if(protectedTarget)a.strip(n);});
d('OMB10','Marque du Seuil',1,true,'1 Corrosion, Faiblesse 1 (3 si la cible avait déjà 3 Corrosion).','2 Corrosion, Faiblesse 2 (4 si la cible avait déjà 3 Corrosion).','+1 Corrosion. La Faiblesse est inchangée.',(a,g,u)=>{a.weaken(1+g+(a.enemy.corrosion>=3?2:0));a.corrode(1+g+u);});
Object.freeze(cards);

const act=(type,label,fields)=>Object.freeze({type,label,...fields});
const hit=(damage,label='Frappe',hits=1)=>act('attack',label,{damage,hits});
const guard=(shield)=>act('guard','Bouclier',{shield});
const armored=(damage,bonusIfShielded,label,prepareShield=0)=>act('attack',label,{damage,hits:1,bonusIfShielded,prepareShield,condition:'+'+bonusIfShielded+' si son Bouclier tient'});
const corrodible=(damage,reductionIfCorroded,label,hits=1)=>act('attack',label,{damage,hits,reductionIfCorroded,condition:'−'+reductionIfCorroded+' par impact si encore corrodé après le tic'});
const drain=(shield,label='Éclipse')=>act('ether',label,{shield,etherLoss:1,condition:'si son Bouclier tient'});
const enemies={
 murmure:{name:'Murmure nocturne',hp:16,pattern:[hit(6,'Griffe'),hit(8,'Griffe')]},
 sentinelle:{name:'Sentinelle de brume',hp:23,pattern:[guard(6),hit(9)]},
 spectre:{name:'Spectre d’Éther',hp:20,pattern:[act('ether','Éclipse',{shield:4,etherLoss:1,condition:'si son Bouclier tient'}),hit(7)]},
 tisseur:{name:'Tisseur des ombres',hp:24,pattern:[act('summon','Invoque un Murmure',{damage:6,condition:'sinon frappe si trois ennemis sont déjà présents'}),hit(8)]},
 chasseur:{name:'Chasseur lunaire',hp:28,pattern:[hit(4,'Double griffe',2),hit(11)]},
 colosse:{name:'Colosse crépusculaire',hp:48,pattern:[hit(12),guard(10),hit(15,'Charge')]},
 regent:{name:'Régent de l’Éclipse',hp:81,pattern:[hit(9),guard(9),hit(13)],phase2:[hit(14),hit(6,'Double frappe',2),guard(8)],phaseLabel:'Éclipse · Invoque une Ombre',phaseSpawn:'ombre'},
 ombre:{name:'Ombre',hp:6,pattern:[hit(6,'Griffe')]},
 lithophage:{name:'Lithophage',hp:26,pattern:[armored(5,4,'Morsure blindée',5),hit(7,'Fend la roche')]},
 vigie:{name:'Vigie de l’Encre',hp:25,pattern:[corrodible(9,3,'Projection d’encre'),guard(7),hit(4,'Double jet',2)]},
 archiviste:{name:'Archiviste du Seuil',hp:74,pattern:[guard(7),armored(8,5,'Coup de reliure'),drain(5,'Sceau du silence')],phase2:[corrodible(6,2,'Griffes du seuil',2),guard(8),armored(10,5,'Jugement des marges')],phaseLabel:'Ouverture des archives · Invoque une Vigie',phaseSpawn:'vigie',phaseSpawnHp:10}
};
for(const def of Object.values(enemies)){Object.freeze(def.pattern);if(def.phase2)Object.freeze(def.phase2);Object.freeze(def);}
Object.freeze(enemies);

function copy(x){return JSON.parse(JSON.stringify(x));}
function seedInt(value){
 if(Number.isFinite(value))return (value>>>0)||0x9e3779b9;
 const t=String(value??1);let x=2166136261;
 for(let i=0;i<t.length;i++){x=Math.imul(x^t.charCodeAt(i),16777619)>>>0;}
 return x||0x9e3779b9;
}
function rand(s){let x=s.rng>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296;}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rand(s)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function startingDeck(){
 const ids=['AST01','AST01','AST01','AST01','VEI01','VEI01','VEI01','VEI01','AST03','OMB02'];
 return ids.map((id,i)=>({id,uid:'c'+(i+1),upgraded:false}));
}
function enemyEntry(s,input){
 const descriptor=typeof input==='string'?{id:input}:input;
 if(!descriptor||!Object.hasOwn(enemies,descriptor.id))throw Error('Ennemi inconnu.');
 const def=enemies[descriptor.id], hp=descriptor.hp??def.hp;
 if(!Number.isInteger(hp)||hp<1||hp>10_000)throw Error('PV ennemis invalides.');
 const e={uid:'e'+(++s.enemySeq),id:descriptor.id,name:def.name,hp,maxHp:hp,shield:0,weak:0,corrosion:0,step:0,phase:1,pendingPhase:false,intent:null};
 return e;
}
function living(s){return s.enemies.filter(e=>e.hp>0);}
function event(s,type,fields={}){s.events.push({type,...fields});}
function status(s){const next=s.hp<=0?'lost':living(s).length===0?'won':'playing';if(s.status!==next){s.status=next;event(s,next);}}
function announce(s,e){
 const base=enemies[e.id];
 if(e.pendingPhase){e.intent={type:'phase',label:base.phaseLabel,condition:'si une place est libre'};return;}
 const pattern=e.phase===2?base.phase2:base.pattern;
 const intent=e.intent={...pattern[e.step%pattern.length]};
 if(intent.type==='ether')e.shield=intent.shield;
 if(intent.type==='attack'&&intent.prepareShield)e.shield=Math.max(e.shield,intent.prepareShield);
 if(intent.type==='summon'&&living(s).length>=3)e.intent={...intent,label:'Invocation bloquée · Frappe'};
}
function draw(s,n){
 for(let i=0;i<n&&s.hand.length<8;i++){
   if(!s.draw.length&&s.discard.length)s.draw=shuffle(s,s.discard.splice(0));
   if(!s.draw.length)break;
   s.hand.push(s.draw.pop());
 }
}
function begin(s){
 s.turn++; s.played=0;s.discount=0;s.riposte=0;s.riposteUsed=false;
 s.shield=Math.floor(s.shield*s.keep);s.keep=0;
 s.maxEther=Math.max(1,Math.min(5,3-s.etherPenalty));s.ether=s.maxEther;s.etherPenalty=0;
 if(s.turn===1&&s.relics.includes('sceau'))s.shield+=3;
 for(const e of living(s)){e.weak=0;announce(s,e);}
 draw(s,5);
 if(s.turn===1&&s.relics.includes('compas')&&!s.hand.some(c=>cards[c.id].cost===0)){
   const before=s.hand.length;draw(s,1);if(s.hand.length>before)event(s,'relic',{id:'compas'});
 }
}
function startCombat(deck, foes, options={}){
 if(!Array.isArray(deck)||deck.length<6||deck.length>18)throw Error('Le deck doit contenir 6 à 18 cartes.');
 if(!Array.isArray(foes)||foes.length<1||foes.length>3)throw Error('Il faut entre un et trois ennemis.');
 const ids=new Set();
 const normal=deck.map((entry,i)=>{
   const z=typeof entry==='string'?{id:entry}:entry;
   if(!z||!Object.hasOwn(cards,z.id))throw Error('Carte inconnue.');
   const uid=z.uid??'c'+(i+1);
   if(typeof uid!=='string'||!uid||ids.has(uid))throw Error('Identifiant de carte invalide ou dupliqué.');
   ids.add(uid);return{id:z.id,uid,upgraded:z.upgraded===true};
 });
 const hp=options.hp??40;
 if(!Number.isInteger(hp)||hp<1||hp>40)throw Error('PV initiaux invalides.');
 const relics=Array.from(new Set(options.relics??[]));
 if(relics.length>2||relics.some(r=>!['lentille','sceau','eclat','compas','encrier'].includes(r)))throw Error('Relique inconnue ou limite dépassée.');
 const s={hp,maxHp:40,shield:0,ether:0,maxEther:3,etherPenalty:0,played:0,turn:0,hand:[],draw:normal,discard:[],enemies:[],enemySeq:0,status:'playing',events:[],relics,lensUsed:false,healUsed:false,discount:0,riposte:0,riposteUsed:false,keep:0,rng:seedInt(options.seed),stats:{glows:0,corrosionKills:0,hpLost:0}};
 s.enemies=foes.map(f=>enemyEntry(s,f));shuffle(s,s.draw);begin(s);return s;
}
function preview(s,uid){
 const c=s.hand.find(x=>x.uid===uid);
 if(!c)throw Error('Cette carte n’est pas dans la main.');
 const card=cards[c.id]; const glow=s.played===2; const hpCost=s.played>=3?1:0;
 const cost=Math.max(0,card.cost-s.discount);
 let reason='';
 if(s.status!=='playing')reason='Le combat est terminé.';
 else if(s.played>=12)reason='Limite de 12 cartes atteinte.';
 else if(s.hp<=hpCost)reason='Le Déclin exige 1 PV.';
 else if(s.ether<cost)reason='Pas assez d’Éther.';
 return {cost,hpCost,glow,available:!reason,reason};
}
function damageEnemy(s,e,value,source='card',unblockable=false){
 if(!e||e.hp<=0)return 0;
 let n=Math.max(0,Math.floor(value)),block=0;
 if(!unblockable){block=Math.min(e.shield,n);e.shield-=block;n-=block;}
 const hpDamage=Math.min(e.hp,n);e.hp-=hpDamage;
 event(s,'damage',{target:e.uid,amount:hpDamage,absorbed:block,source});
 if(e.hp===0){event(s,'enemy-defeated',{target:e.uid,source});if(source==='corrosion')s.stats.corrosionKills++;}
 return hpDamage;
}
function phase(s){
 for(const e of living(s)){
   if(enemies[e.id].phase2&&e.phase===1&&!e.pendingPhase&&e.hp*2<=e.maxHp){
     e.pendingPhase=true;announce(s,e);event(s,'phase',{target:e.uid});
   }
 }
}
function play(state,uid,targetIndex){
 const p=preview(state,uid); if(!p.available)throw Error(p.reason);
 const source=state.hand.find(x=>x.uid===uid), def=cards[source.id];
 if(def.target&&(!Number.isInteger(targetIndex)||!state.enemies[targetIndex]||state.enemies[targetIndex].hp<=0))throw Error('Choisis une cible vivante.');
 const s=copy(state);s.events=[];
 const card=s.hand.splice(s.hand.findIndex(x=>x.uid===uid),1)[0], enemy=s.enemies[targetIndex];
 s.ether-=p.cost;
 if(def.cost>0)s.discount=0;
 s.hp-=p.hpCost;s.stats.hpLost+=p.hpCost;
 s.played++;
 if(p.hpCost)event(s,'damage',{target:'player',amount:p.hpCost,absorbed:0,source:'decline'});
 if(p.glow){s.stats.glows++;event(s,'glow',{card:card.id});}
 event(s,'card',{card:card.id,uid,target:enemy?.uid??null});
 const firstLensGlow=p.glow&&s.relics.includes('lentille')&&!s.lensUsed;
 let lens=firstLensGlow&&def.target;
 if(firstLensGlow)s.lensUsed=true;
 const helpers={
   enemy,get shield(){return s.shield;},get hp(){return s.hp;},get position(){return s.played;},
   hit:n=>{const bonus=lens?2:0;if(lens){lens=false;event(s,'relic',{id:'lentille'});}damageEnemy(s,enemy,n+bonus);},
   repeat:(n,fn)=>{for(let i=0;i<n&&enemy?.hp>0;i++)fn();},
   allHit:n=>{for(const e of living(s))damageEnemy(s,e,n);},
   draw:n=>draw(s,n),
   block:n=>{s.shield+=n;event(s,'guard',{target:'player',amount:n});},
   discount:()=>{s.discount=Math.max(1,s.discount);},
   riposte:n=>{s.riposte=Math.max(s.riposte,n);},
   keep:n=>{s.keep=Math.max(s.keep,n);},
   weaken:n=>{if(enemy.hp>0)enemy.weak=Math.min(5,enemy.weak+n);},
   corrode:n=>{if(enemy.hp>0){
     const extra=p.glow&&enemy.shield>0&&s.relics.includes('encrier')?1:0;
     const old=enemy.corrosion;enemy.corrosion=Math.min(12,old+n+extra);
     if(extra&&enemy.corrosion-old>n)event(s,'relic',{id:'encrier'});
     event(s,'corrosion',{target:enemy.uid,amount:extra?enemy.corrosion-old:n});
   }},
   allCorrode:n=>{for(const e of living(s)){e.corrosion=Math.min(12,e.corrosion+n);event(s,'corrosion',{target:e.uid,amount:n});}},
   strip:n=>{enemy.shield=Math.max(0,enemy.shield-n);}
 };
 def.exec(helpers,Number(p.glow),Number(card.upgraded===true));
 s.discard.push(card);phase(s);status(s);return s;
}
function playerHit(s,e,value){
 const n=Math.max(0,Math.floor(value)-e.weak), blocked=Math.min(s.shield,n);s.shield-=blocked;
 const damage=Math.min(s.hp,n-blocked);s.hp-=damage;s.stats.hpLost+=damage;
 event(s,'damage',{target:'player',amount:damage,absorbed:blocked,source:e.uid});
 if(damage&&s.hp>0&&!s.riposteUsed&&s.riposte){
   s.riposteUsed=true;damageEnemy(s,e,s.riposte,'riposte');
 }
 status(s);
}
function attackPower(it,shielded,corroded){
 return Math.max(0,(it.damage??0)+(shielded?(it.bonusIfShielded??0):0)-(corroded?(it.reductionIfCorroded??0):0));
}
function intentDamage(enemy){
 const it=enemy?.intent;
 if(!it)return 0;
 // Corrosion tics just before the enemy acts. A lone stack disappears before the condition.
 return Math.max(0,attackPower(it,enemy.shield>0,enemy.corrosion>1)-enemy.weak);
}
function summon(s,id,hp){
 if(living(s).length>=3)return false;
 const e=enemyEntry(s,hp?{id,hp}:id);
 // Keep living indices stable during the enemy phase. Compact the next player turn.
 s.enemies.push(e);event(s,'summon',{target:e.uid,id});return true;
}
function endTurn(state){
 if(state.status!=='playing')throw Error('Le combat est terminé.');
 const s=copy(state);s.events=[];s.discard.push(...s.hand.splice(0));
 for(const e of living(s)){
   if(!e.corrosion)continue;
   damageEnemy(s,e,e.corrosion,'corrosion',true);e.corrosion--;phase(s);
 }
 status(s);if(s.status!=='playing')return s;
 const turnEnemies=living(s);
 for(const e of turnEnemies){
   if(e.hp<=0)continue;
   const it=e.intent, preserved=e.shield>0;e.shield=0;
   switch(it.type){
     case 'attack':for(let i=0;i<it.hits&&s.status==='playing'&&e.hp>0;i++)playerHit(s,e,attackPower(it,preserved,e.corrosion>0));break;
     case 'guard':e.shield=it.shield;event(s,'guard',{target:e.uid,amount:it.shield});break;
     case 'ether':if(preserved){s.etherPenalty=Math.max(1,s.etherPenalty);event(s,'ether-loss',{amount:1});}break;
     case 'summon':if(!summon(s,'murmure',6))playerHit(s,e,it.damage);break;
     case 'phase':{const def=enemies[e.id];e.pendingPhase=false;e.phase=2;e.step=-1;if(def.phaseSpawn)summon(s,def.phaseSpawn,def.phaseSpawnHp);break;}
     default:throw Error('Intention inconnue.');
   }
   e.step++;status(s);if(s.status!=='playing')return s;
 }
 if(s.hp<15&&s.hp>0&&s.relics.includes('eclat')&&!s.healUsed){
   s.healUsed=true;s.hp=Math.min(s.maxHp,s.hp+3);event(s,'heal',{target:'player',amount:3,source:'eclat'});
 }
 s.enemies=s.enemies.filter(e=>e.hp>0);begin(s);return s;
}
return Object.freeze({cards,enemies,startingDeck,startCombat,play,endTurn,preview,seedInt,intentDamage});
});
