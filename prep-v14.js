/* Nocturne Arcana · préparation V1.4. Vue pure : aucune écriture, aucun écouteur. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArcPrep=api;})(globalThis,function(){
'use strict';
const h=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key=(s,fallback='')=>typeof s==='string'&&/^[a-z0-9-]+$/.test(s)?s:fallback;
const art=(id)=>'art/'+key(id,'guardian')+'.webp';
const artAttr=(id,varName='--prep-art')=>' style="'+varName+':url('+art(id)+')"';
const modes={
 normal:{name:'Normal',description:'Pour découvrir les rencontres et apprendre à profiter du Cycle lunaire.'},
 expert:{name:'Expert',description:'Des groupes d’ennemis plus exigeants sur les mêmes routes. Les records sont séparés du Normal.'}
};
const hints={
 guardian:{
  aube:{short:'Aube',role:'Polyvalence',mark:'sun'},
  nacre:{short:'Nacre',role:'Défense · Riposte',mark:'shield'},
  crepuscule:{short:'Crépuscule',role:'Corrosion',mark:'drop'}
 },
 adventure:{eclipse:{mark:'moon',boss:'Le Régent de l’Éclipse'},archives:{mark:'book',boss:'L’Archiviste du Seuil'}},
 mode:{normal:{mark:'moon'},expert:{mark:'star'}}
};
const gate='Remporte ta première aventure, puis réclame « Aube retrouvée » au Panthéon.';
const fallbackGates={nacre:gate,crepuscule:'Réclame « Serment des Veilleurs » après trois aventures, ou « Brume maîtrisée » après cinq éliminations par Corrosion.'};
const icons={
 sun:'<circle cx="12" cy="12" r="4.3"/><path d="M12 2.5v3m0 13v3m9.5-9.5h-3m-13 0h-3m16.2-6.7-2 2m-9.4 9.4-2 2m13.4 0-2-2M7.3 7.3l-2-2"/>',
 moon:'<path d="M19.9 15.4A8.3 8.3 0 0 1 8.6 4.1a8.6 8.6 0 1 0 11.3 11.3Z"/>',
 shield:'<path d="m12 3 7 3v5.5c0 3.7-3.1 7.6-7 9.5-3.9-1.9-7-5.8-7-9.5V6l7-3Zm0 4v9m-4.5-4.5h9"/>',
 drop:'<path d="M12 3c-1.6 3.7-6.5 8.1-6.5 11.8a6.5 6.5 0 0 0 13 0C18.5 11.1 13.6 6.7 12 3Z"/><path d="M9 15c.2 1.5 1.2 2.4 2.7 2.7"/>',
 book:'<path d="M12 6.5c-2.1-1.7-5-2.2-9-1.3v12c4-.9 6.9-.4 9 1.3 2.1-1.7 5-2.2 9-1.3v-12c-4-.9-6.9-.4-9 1.3Zm0 0v12"/>',
 star:'<path d="M12 2.8 14.7 9l6.5 3-6.5 3-2.7 6.2L9.3 15l-6.5-3 6.5-3 2.7-6.2Z"/>',
 lock:'<rect x="6.5" y="10.5" width="11" height="9.5" rx="1.5"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5m-3 3.9v2.1"/>',
 check:'<path d="m5 12 4.2 4.2L19 6.5"/>',
 right:'<path d="M5 12h14m-5-5 5 5-5 5"/>',
 info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5m0-8.5v.1"/>'
};
const svg=(kind)=>'<svg class="prep-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(icons[kind]||icons.star)+'</svg>';
const picture=(id)=>'<img src="'+art(id)+'" alt="" draggable="false">';
const btn=(label,action,arg='',classes='',extra='')=>'<button type="button" class="'+classes+'" data-act="'+action+'" data-arg="'+h(arg)+'"'+extra+'>'+label+'</button>';
const groupKey={guardian:'guardians',adventure:'adventures',mode:'modes'};
const allowed=(ctx,kind,id)=>(ctx.access?.[groupKey[kind]]||[]).includes(id);
const chosen=(ctx,kind,id)=>ctx.opt?.[kind]===id;
const own=(o,k)=>o&&Object.prototype.hasOwnProperty.call(o,k);
const catalog=(ctx,kind)=>kind==='mode'?modes:ctx[groupKey[kind]]||{};
const entries=(ctx,kind)=>Object.entries(catalog(ctx,kind)).filter(([k])=>!!key(k));
const entry=(ctx,kind,id)=>own(catalog(ctx,kind),id)?catalog(ctx,kind)[id]:null;
const securedCount=(v)=>Number.isInteger(v)&&v>=0?v:0;
const time=(v)=>Number.isFinite(v)&&v>=0?Math.floor(v/60000)+' min '+String(Math.floor(v/1000)%60).padStart(2,'0')+' s':'—';
const state=(isAllowed,isChosen)=>isChosen?'Choisi':isAllowed?'Disponible':'Verrouillé';
const status=(isAllowed,isChosen)=>'<span class="prep-state'+(isChosen?' is-current':'')+(!isAllowed?' is-locked':'')+'">'+svg(isChosen?'check':isAllowed?'star':'lock')+state(isAllowed,isChosen)+'</span>';
const choose=(ctx,kind,id,title,inner,cl='')=>{
 const yes=allowed(ctx,kind,id),current=chosen(ctx,kind,id);
 const preview=yes&&kind!=='mode'?' data-preview="prep:'+kind+':'+id+'"':'';
 return btn(inner,'prepset',kind+':'+id,'prep-choice '+cl+(current?' is-current':'')+(!yes?' is-locked':''),' aria-label="'+h(title+(yes?'':' · verrouillé'))+'" aria-pressed="'+current+'"'+(yes?'':' disabled')+preview);
};
const inspectButton=(kind,id,title,locked=false)=>btn(svg('info')+'<span>Fiche</span>','prepinspect',kind+':'+id,'prep-info quiet',' aria-label="Fiche : '+h(title)+'"'+(locked&&kind!=='mode'?' data-preview="prep:'+kind+':'+id+'"':''));
const lockText=(ctx,kind,id)=>kind==='guardian'?(ctx.guardianGates?.[id]||fallbackGates[id]||gate):gate;
function miniRecord(ctx,id,mode){
 const r=ctx.records?.[id+':'+mode], plays=securedCount(r?.played), wins=Math.min(plays,securedCount(r?.wins));
 return '<span class="prep-mrec'+(mode==='expert'?' prep-mrec-expert':'')+'"><i>'+h(modes[mode].name)+'</i><b>'+(plays?wins+'/'+plays:'—')+'</b><span class="sr">'+(plays?' victoires':'Aucune aventure jouée')+'</span></span>';
}
function record(ctx,id,mode){
 const r=ctx.records?.[id+':'+mode], plays=securedCount(r?.played), wins=Math.min(plays,securedCount(r?.wins));
 return '<div class="prep-record'+(mode==='expert'?' prep-mrec-expert':'')+'"><strong>'+svg(hints.mode[mode].mark)+h(modes[mode].name)+'</strong><div><b>'+wins+'/'+plays+'</b> victoire'+(wins===1?'':'s')+'</div><small>Meilleur temps : '+h(time(r?.bestMs))+'</small></div>';
}
const countDeck=(ctx)=>(Array.isArray(ctx.deck)?ctx.deck.length:0);
function stats(n){
 return '<dl class="prep-stats" aria-label="Caractéristiques de départ"><div><dt>PV</dt><dd>40</dd></div><div><dt>Éther / tour</dt><dd>3</dd></div>'+(n===null?'':'<div><dt>Cartes</dt><dd>'+securedCount(n)+'</dd></div>')+'</dl>';
}
function section(n,title,content){
 return '<section class="prep-section" aria-labelledby="prep-step-'+n+'"><h3 id="prep-step-'+n+'"><span>'+n+'</span>'+h(title)+'</h3>'+content+'</section>';
}
function guardianTile(ctx,id,g){
 const u=hints.guardian[id]||{}, yes=allowed(ctx,'guardian',id),cur=chosen(ctx,'guardian',id);
 return '<div class="prep-guardTile prep-'+id+'">'+choose(ctx,'guardian',id,g.name,
  '<span class="prep-portrait">'+picture(g.art||id)+'</span><span class="prep-guardCap"><strong>'+h(u.short||g.name)+'</strong>'+status(yes,cur)+'</span>','prep-guardpick')+inspectButton('guardian',id,g.name,!yes)+'</div>';
}
function adventureTile(ctx,id,a){
 const yes=allowed(ctx,'adventure',id),cur=chosen(ctx,'adventure',id);
 return '<div class="prep-advTile">'+
  '<div class="prep-ledger-art"'+artAttr(a.art||id)+'>'+
  choose(ctx,'adventure',id,a.name,
    '<span class="prep-advName">'+svg(hints.adventure[id]?.mark)+h(a.name)+'</span>'+status(yes,cur),'prep-advpick')+'</div>'+
  '<div class="prep-miniRecords" aria-label="Victoires et aventures jouées">'+miniRecord(ctx,id,'normal')+miniRecord(ctx,id,'expert')+'</div>'+
  inspectButton('adventure',id,a.name,!yes)+'</div>';
}
function modeTile(ctx,id,m){
 const yes=allowed(ctx,'mode',id),cur=chosen(ctx,'mode',id);
 return '<div class="prep-modeTile prep-'+id+'">'+choose(ctx,'mode',id,m.name,'<span class="prep-modeName">'+svg(hints.mode[id].mark)+h(m.name)+'</span>'+status(yes,cur),'prep-modepick')+inspectButton('mode',id,m.name)+'</div>';
}
function render(ctx={}){
 const opt=ctx.opt||{}, id=key(opt.guardian,'aube'),aId=key(opt.adventure,'eclipse'),
       g=entry(ctx,'guardian',id)||{}, a=entry(ctx,'adventure',aId)||{},
       role=hints.guardian[id],spec=g.specialties?.[opt.specialty],
       gTiles=entries(ctx,'guardian').map(([gId,info])=>guardianTile(ctx,gId,info)).join(''),
       aTiles=entries(ctx,'adventure').map(([advId,info])=>adventureTile(ctx,advId,info)).join(''),
       modeTiles=entries(ctx,'mode').map(([mId,info])=>modeTile(ctx,mId,info)).join('');
 const hero='<div class="prep-hero prep-'+id+'"'+artAttr(a.art||'eclipse')+'><div class="prep-heroPortrait">'+picture(g.art||id)+'</div><div class="prep-heroInfo"><div class="eyebrow">'+svg(role?.mark)+h(role?.role||'Gardien')+'</div><h3>'+h(g.name||'Gardien de l’Aube')+'</h3><div class="prep-spec">'+h(spec?.name||'Spécialisation standard')+'</div>'+stats(countDeck(ctx))+'</div></div>';
 const more='<details id="prep-code" class="prep-code"'+((ctx.advanced??!!ctx.seed)?' open':'')+'><summary><span>Options avancées</span><small>Code d’aventure</small></summary><div><label for="seed">Code d’aventure <span class="dim">(facultatif)</span></label><input id="seed" placeholder="Aléatoire" maxlength="24" autocomplete="off" spellcheck="false" aria-describedby="prep-code-help" value="'+h(String(ctx.seed??'').slice(0,24))+'"><p id="prep-code-help">Laisse vide pour tirer un nouveau parcours. Recopie un code pour retrouver le même tirage avec la même configuration.</p></div></details>';
 const ongoing=ctx.inRun?'<p class="prep-warning" role="note">Démarrer remplacera l’aventure en cours. Tes statistiques et titres sont gardés.</p>':'';
 return '<div class="arc-prep">'+hero+'<div class="prep-choices">'+
 section(1,'Choisis ton gardien','<div class="prep-guardGrid">'+gTiles+'</div>')+
 section(2,'Choisis ton aventure','<div class="prep-advGrid">'+aTiles+'</div>')+
 section(3,'Difficulté','<div class="prep-modeGrid">'+modeTiles+'</div>')+'</div>'+more+ongoing+
 '<div class="prep-launch"><div class="prep-summary"><b>'+h(a.name||'Seuil de l’Éclipse')+'</b><span>'+h(modes[opt.mode]?.name||modes.normal.name)+'</span></div><div class="prep-launchActions">'+
 btn('Atelier','atelier','','quiet prep-workshop')+btn('Départ'+svg('right'),'start','','primary prep-start')+'</div></div></div>';
}
function inspect(kind,id,ctx={}){
 if(!own(groupKey,kind)||!key(id))return null;
 const x=entry(ctx,kind,id);if(!x)return null;
 const yes=allowed(ctx,kind,id),cur=chosen(ctx,kind,id);
 const role=hints[kind]?.[id]||{};
 let visual,body;
 if(kind==='guardian'){
   const equipped=cur?ctx.opt?.specialty:null, n=cur?countDeck(ctx):(Array.isArray(x.deck)?x.deck.length:countDeck(ctx)||10);
   visual='<div class="prep-ficheHero prep-'+id+'"'+artAttr(entry(ctx,'adventure',ctx.opt?.adventure)?.art||'eclipse')+'><div class="prep-fichePortrait">'+picture(x.art||id)+'</div><div><div class="eyebrow">'+svg(role.mark)+h(role.role||'Gardien')+'</div>'+status(yes,cur)+stats(n)+'</div></div>';
   const counts=cur&&Array.isArray(ctx.deck)?ctx.deck.reduce((o,c)=>{const cat=ctx.cards?.[c?.id||c]?.category;if(['Astres','Veilleurs','Ombres'].includes(cat))o[cat]=(o[cat]||0)+1;return o;},{}):{};
   const family=Object.entries(counts).map(([z,n])=>'<span class="prep-cardCount"><b>'+n+'</b> '+h(z)+'</span>').join('');
   body='<p>'+h(x.description)+'</p>'+(family?'<div class="prep-family" aria-label="Familles du deck équipé">'+family+'</div>':'')+
    '<p class="dim">Chaque gardien commence avec 40 PV et 3 Éther par tour. Le choix change le deck, pas ses statistiques de départ.</p>'+
    '<h3>Spécialisations</h3>'+(ctx.access?.specialties?.[id]?'':'<p class="prep-lockReason">'+svg('lock')+h(ctx.specGates?.[id]||'À débloquer au Panthéon.')+'</p>')+
    '<div class="prep-specList">'+Object.entries(x.specialties||{}).map(([s,v])=>'<div><strong>'+h(v.name)+(equipped===s?' · équipée':'')+'</strong><small>'+h(v.description)+'</small></div>').join('')+'</div>';
 }else if(kind==='adventure'){
   visual='<div class="prep-ficheVista"'+artAttr(x.art||id)+'><span class="eyebrow">'+svg(role.mark)+'7 étapes</span>'+status(yes,cur)+'</div>';
   body='<p>'+h(x.description)+'</p>'+(role.boss?'<p class="dim">Dernière rencontre : '+h(role.boss)+'.</p>':'')+
    '<h3>Records de cette aventure</h3><div class="prep-recordGrid">'+record(ctx,id,'normal')+record(ctx,id,'expert')+'</div>';
 }else{
   visual='<div class="prep-ficheVista prep-modeVista prep-'+id+'"'+artAttr(entry(ctx,'adventure',ctx.opt?.adventure)?.art||'eclipse')+'><span class="eyebrow">'+svg(role.mark)+'Difficulté</span>'+status(yes,cur)+'</div>';
   body='<p>'+h(x.description)+'</p><p class="dim">Le choix s’applique à la prochaine partie seulement.</p>';
 }
 const explain=yes?'':'<p class="prep-lockReason">'+svg('lock')+h(lockText(ctx,kind,id))+'</p>';
 const cta=yes?(cur?'':btn('Choisir','prepset',kind+':'+id,'primary')):btn('Voir le Panthéon','pantheon','','primary');
 return {title:x.name,html:'<div class="arc-prep-fiche">'+visual+body+explain+'<div class="prep-ficheActions">'+btn('Retour à la préparation','prepreturn','','quiet')+cta+'</div></div>'};
}
return Object.freeze({render,inspect});
});
