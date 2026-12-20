/* Nocturne Arcana V1.3 – Panthéon et variation de deck, sans puissance permanente. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArcMeta=api;})(globalThis,function(){
'use strict';
const base={guardian:'aube',adventure:'eclipse',mode:'normal',specialty:null};
const cardGroups=[['AST09','VEI09','OMB09'],['AST10','VEI10','OMB10']];
const defs={
 aube:{icon:'✷',name:'Aube retrouvée',description:'Remporter une aventure.',reward:'Sentinelle de Nacre, Archives, Expert et trois nouvelles cartes.',metric:(m,p)=>[p.wins,1]},
 veilleurs:{icon:'◈',name:'Serment des Veilleurs',description:'Terminer trois aventures, victoire ou défaite.',reward:'Tisseuse du Crépuscule.',metric:(m,p)=>[p.played,3]},
 brume:{icon:'◒',name:'Brume maîtrisée',description:'Vaincre cinq ennemis avec le tic de Corrosion.',reward:'Tisseuse du Crépuscule (si elle n’est pas encore débloquée) et insigne violet.',metric:(m,p)=>[p.corrosionKills,5]},
 cycle:{icon:'✺',name:'Lune à son zénith',description:'Déclencher huit Éclats dans une seule aventure.',reward:'Spécialisation alternative du Gardien de l’Aube.',metric:m=>[m.maxGlows,8]},
 garde:{icon:'⛨',name:'Garde intacte',description:'Gagner une aventure avec 30 PV ou plus.',reward:'Spécialisation alternative de la Sentinelle de Nacre.',metric:(m,p)=>[Math.max(m.bestHp,p.titles.includes('gardien')?30:0),30]},
 archives:{icon:'◇',name:'Mémoire des Archives',description:'Vaincre l’Archiviste du Seuil en Normal ou Expert.',reward:'Trois nouvelles cartes et la spécialisation de la Tisseuse.',metric:m=>[total(m,'archives'),1]},
 expert:{icon:'☾',name:'Au-delà de l’éclipse',description:'Remporter une aventure en mode Expert.',reward:'Insigne Expert et titre distinct.',metric:m=>[total(m,null,'expert'),1]},
 double:{icon:'✦',name:'Deux horizons',description:'Remporter les deux aventures, dans la difficulté de ton choix.',reward:'Insigne de constellation complet.',metric:m=>[Number(total(m,'eclipse')>0)+Number(total(m,'archives')>0),2]}
};
const keys=Object.keys(defs), replay=['eclipse:normal','eclipse:expert','archives:normal','archives:expert'];
const empty=()=>({version:1,claimed:[],seenRuns:[],records:{},maxGlows:0,bestHp:0,last:null,loadout:{guardian:'aube',adventure:'eclipse',mode:'normal',specialties:{}}});
const clone=x=>JSON.parse(JSON.stringify(x));
const bounded=(x,n)=>Number.isInteger(x)&&x>=0&&x<=n;
const known=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===ks.slice().sort().join('|');
const uniq=(v,m,f)=>Array.isArray(v)&&v.length<=m&&v.every(f)&&new Set(v).size===v.length;
const uid=x=>typeof x==='string'&&/^[a-zA-Z0-9._:-]{1,48}$/.test(x);
function valid(m){
 if(!known(m,['version','claimed','seenRuns','records','maxGlows','bestHp','last','loadout'])||m.version!==1||
 !uniq(m.claimed,keys.length,x=>keys.includes(x))||!uniq(m.seenRuns,64,uid)||!bounded(m.maxGlows,1000000000)||!bounded(m.bestHp,40))return false;
 if(!m.records||typeof m.records!=='object'||Array.isArray(m.records)||!Object.entries(m.records).every(([k,r])=>replay.includes(k)&&known(r,['played','wins','bestHp','bestMs'])&&bounded(r.played,1000000000)&&bounded(r.wins,r.played)&&bounded(r.bestHp,40)&&(r.bestMs===null||bounded(r.bestMs,8640000000000000))))return false;
 if(m.last!==null&&(!known(m.last,['id','titles','claims'])||!uid(m.last.id)||!uniq(m.last.titles,16,uid)||!uniq(m.last.claims,keys.length,k=>keys.includes(k))))return false;
 const l=m.loadout;
 return known(l,['guardian','adventure','mode','specialties'])&&['aube','nacre','crepuscule'].includes(l.guardian)&&['eclipse','archives'].includes(l.adventure)&&['normal','expert'].includes(l.mode)&&l.specialties&&typeof l.specialties==='object'&&!Array.isArray(l.specialties)&&Object.entries(l.specialties).every(([g,s])=>['aube','nacre','crepuscule'].includes(g)&&uid(s));
}
function load(m){return valid(m)?m:empty();}
function total(m,adventure=null,mode=null){return replay.filter(x=>(!adventure||x.startsWith(adventure+':'))&&(!mode||x.endsWith(':'+mode))).reduce((n,k)=>n+(m.records[k]?.wins||0),0);}
function progress(id,m,p){
 const d=defs[id];if(!d)return null;
 const [current,goal]=d.metric(m,p);
 return {current:Math.min(goal,current),goal,reached:current>=goal,claimed:m.claimed.includes(id)};
}
function available(m,p){return keys.filter(id=>{const s=progress(id,m,p);return s.reached&&!s.claimed;});}
function claim(m,p,id){
 const s=progress(id,m,p);if(!s?.reached||s.claimed)return null;
 return {...m,claimed:[...m.claimed,id]};
}
function clearances(m){
 const yes=id=>m.claimed.includes(id);
 return {guardians:['aube',...(yes('aube')?['nacre']:[]),...(yes('veilleurs')||yes('brume')?['crepuscule']:[])],
  adventures:['eclipse',...(yes('aube')?['archives']:[])],modes:['normal',...(yes('aube')?['expert']:[])],
  pool:[...(yes('aube')?cardGroups[0]:[]),...(yes('archives')?cardGroups[1]:[])],
  specialties:{aube:yes('cycle'),nacre:yes('garde'),crepuscule:yes('archives')}};
}
function config(m,guardians={}){
 const l=m.loadout,c=clearances(m),guardian=c.guardians.includes(l.guardian)?l.guardian:'aube';
 const specialty=l.specialties[guardian];
 return {...base,guardian,adventure:c.adventures.includes(l.adventure)?l.adventure:'eclipse',mode:c.modes.includes(l.mode)?l.mode:'normal',pool:c.pool,specialty:c.specialties[guardian]&&Object.hasOwn(guardians[guardian]?.specialties||{},specialty)?specialty:null};
}
function setLoadout(m,key,value,guardians={}){
 const c=clearances(m),l=clone(m.loadout);
 if(key==='guardian'&&c.guardians.includes(value))l.guardian=value;
 else if(key==='adventure'&&c.adventures.includes(value))l.adventure=value;
 else if(key==='mode'&&c.modes.includes(value))l.mode=value;
 else if(key==='specialty'){
  const g=l.guardian;
  if(value===null)delete l.specialties[g];
  else if(c.specialties[g]&&Object.hasOwn(guardians[g]?.specialties||{},value))l.specialties[g]=value;
  else return null;
 }else return null;
 return {...m,loadout:l};
}
function end(m,run,before,after){
 if(!run||!['won','lost'].includes(run.phase)||m.seenRuns.includes(run.id))return m;
 const out=clone(m), rk=(run.variant?.adventure||'eclipse')+':'+(run.variant?.mode||'normal'),won=run.phase==='won';
 const rec=out.records[rk]??={played:0,wins:0,bestHp:0,bestMs:null};
 rec.played++;if(won){rec.wins++;rec.bestHp=Math.max(rec.bestHp,run.hp);out.bestHp=Math.max(out.bestHp,run.hp);
   if(Number.isFinite(run.endedAt)&&Number.isFinite(run.startedAt)){const t=Math.max(0,run.endedAt-run.startedAt);rec.bestMs=rec.bestMs===null?t:Math.min(rec.bestMs,t);}}
 out.maxGlows=Math.max(out.maxGlows,run.stats.glows||0);
 out.seenRuns=[...out.seenRuns,run.id].slice(-64);
 const earlier=new Set(available(m,before));
 out.last={id:run.id,titles:after.titles.filter(t=>!before.titles.includes(t)),claims:available(out,after).filter(k=>!earlier.has(k))};
 return out;
}
return Object.freeze({defs,keys,cardGroups,empty,valid,load,total,progress,available,claim,clearances,config,setLoadout,end});
});
