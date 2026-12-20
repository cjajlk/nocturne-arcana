(() => {
'use strict';
const E=window.ArcEngine,R=window.ArcRun,F=window.ArcFeedback,M=window.ArcMeta, app=document.querySelector('#app'),overlay=document.querySelector('#overlay'),live=document.querySelector('#announce');
const $=(s,x=document)=>x.querySelector(s), h=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const art=(id)=>'art/'+id+'.webp', icon={combat:'⚔',elite:'✦',boss:'◉',sanctuary:'⛨',event:'◇'}, img=(id,alt='',attrs='')=>'<img draggable="false" src="'+art(id)+'" alt="'+h(alt)+'" '+attrs+'>';
const key=(r)=>r?.phase||'none', duration=(ms)=>ms===null?'—':Math.floor(ms/60000)+' min '+String(Math.floor(ms/1000)%60).padStart(2,'0')+' s';
const scenePath=(id)=>'--scene:url('+art(id)+');--scene-wide:url('+art(id==='archives'?id:id+'-wide')+')';
let training=null, adventureLog=null, lastReport=null, adventureReport=null;
const TUTORIAL_KEY='nocturne-arcana-tuto-v1';
let save,storage,corrupt=false,view='splash',selected=null,category='Toutes',lastFocus=null,modalClose=null,log=[],lastTitles=[],sound=null,musicTimer=0,toneIndex=0;
try { storage=window.localStorage; save=R.load(storage); } catch { corrupt=true; save=R.blankSave(); }
const run=()=>save.run, profile=()=>save.profile, meta=()=>M.load(save.meta), combat=()=>training?.state??run()?.combat, inRun=()=>run()&&!['won','lost'].includes(key(run()));
const opts=()=>profile().options, say=(x)=>{live.textContent='';requestAnimationFrame(()=>live.textContent=x);};
function button(label,act,arg='',cl='',extra=''){return '<button type="button" class="'+cl+'" data-act="'+act+'" data-arg="'+h(arg)+'" '+extra+'>'+label+'</button>';}
const head=(title,label='',back='home')=>'<header class="topbar"><div><div class="eyebrow">'+label+'</div><h1>'+title+'</h1></div>'+button('Retour',back,'','quiet')+'</header>';
const panel=(html,extra='')=>'<section class="panel '+extra+'">'+html+'</section>';
function display(mode){if(mode!=='training')training=null;selected=null;view=mode;closeModal(false);draw();}
function tutorSeen(){try{return storage?.getItem(TUTORIAL_KEY)==='1';}catch{return false;}}
function finishTutor(){try{storage?.setItem(TUTORIAL_KEY,'1');}catch{}}
const lessons=[
 ['VEI01','1 · Se protéger','Le Murmure prépare une attaque de 8. Touche Rempart de Basalte, puis confirme avec « Jouer » : tu gagnes 6 Bouclier.'],
 ['AST03','2 · Préparer la Pleine Lune','Joue Alignement. Il ne coûte rien, mais il compte comme ta deuxième carte et te fait piocher.'],
 ['AST01','3 · Frapper le Murmure','Touche Éclat Solaire, vise le Murmure et confirme. En Pleine Lune tu lui infliges 10 dégâts au lieu de 6, sans perdre de PV.'],
 ['OMB02','4 · Essayer le Déclin','Le Voile de Lumi réduit la prochaine attaque. Comme c’est ta quatrième carte, ton Gardien paiera 1 PV. Touche la carte, vise le Murmure et confirme le coût.'],
 [null,'5 · Laisser agir l’ennemi','Ton Gardien est à 39 PV à cause du Déclin. Termine le tour : le Murmure frappe, mais le Bouclier absorbe tous ses dégâts.']
];
function startTraining(back='home',first=false){
 const state=E.startCombat(E.startingDeck(),['murmure'],{hp:40,seed:79}), all=[...state.hand,...state.draw];
 const hands=['VEI01','AST03','AST01','OMB02','AST01'].map(id=>all.splice(all.findIndex(x=>x.id===id),1)[0]);
 state.hand=hands;state.draw=all;
 const foe=state.enemies[0];foe.step=1;foe.intent={...E.enemies.murmure.pattern[1]};
 adventureLog=log;adventureReport=lastReport;log=[];lastReport=null;training={state,step:0,back,first,skipDecline:false};display('training');
}
function exitTraining(next=false){
 const {back,first}=training;
 finishTutor();log=adventureLog||[];lastReport=adventureReport;adventureReport=null;adventureLog=null;display(back);
 if(first&&next)initial();
}
function tutorAdvance(state){
 const e=state.events||[], before=training.state;lastReport=F.report(before,state,E.cards);training.state=state;training.step++;
 selected=null;closeModal(false);draw();vfx(e);say(lastReport.title+' : '+lastReport.bits.map(x=>x.label).join('. '));
 if(training.step===lessons.length){
  dialog('Tu as compris le Cycle','<p><strong>Le Murmure a perdu 10 PV.</strong> '+(training.skipDecline?'Tu as évité le Déclin en terminant ton tour. Le Murmure a frappé à 8 : ton Bouclier en a absorbé 6, puis ton Gardien a perdu 2 PV.':'Ton Gardien n’a payé qu’1 PV pour la quatrième carte. Le Murmure a frappé à 5 après le Voile : ton Bouclier a tout absorbé.')+'</p><p>La 3e carte déclenche Éclat. À partir de la 4e carte, compare le PV qu’elle coûte au bénéfice qu’elle apporte.</p><div class="row">'+button(training.first?'Démarrer une aventure':training.back==='run'?'Retour à ma partie':'Retour au menu','trainleave','next','primary')+'</div>');
 }
}
function aid(){
 dialog('Aide au combat','<p><strong>Carte ciblée :</strong> touche la carte, vise l’ennemi, puis confirme. Pour le Bouclier, sélectionne la carte puis confirme avec « Jouer ».</p><p><strong>Aperçu :</strong> maintiens une carte, un portrait ou une relique. Tu peux faire glisser la main horizontalement. Un aperçu ne coûte rien.</p><p><strong>Fin du tour :</strong> les ennemis exécutent les intentions affichées. Ton Bouclier absorbe d’abord les dégâts.</p><p><strong>Cycle lunaire :</strong> la troisième carte déclenche Éclat. À partir de la quatrième, chaque carte retire 1 PV à ton Gardien, même s’il est protégé.</p><div class="row">'+button('Tutoriel guidé','trainenter','run','primary')+button('Historique','combatlog','','quiet')+'</div>');
}
function confirmPlay(uid,target){
 const b=combat(),z=b?.hand.find(x=>x.uid===uid);
 if(!z||selected!==uid)return;
 const p=E.preview(b,uid),c=E.cards[z.id],foe=target>=0?b.enemies[target]:null;
 if(!p.available)throw Error(p.reason);
 if(c.target&&!foe?.hp||!c.target&&target!==-1)return;
 const outcome=foe?aimaid(b,z,target):'';
 dialog(p.hpCost?'Déclin : ton Gardien perd 1 PV':'Confirmer la carte','<p><strong>'+h(c.name)+(foe?' → '+h(foe.name):'')+'</strong></p>'+
 (outcome?'<p>'+h(outcome)+'</p>':'')+'<p>Coût : <strong>'+p.cost+' Éther'+(p.hpCost?' et 1 PV':'')+'</strong>.</p>'+
 (p.hpCost?'<p>Ce PV est un coût de la carte, même derrière ton Bouclier. Ce n’est pas une attaque ennemie.</p>':'')+
 '<div class="row">'+button('Annuler','close','','quiet')+button(p.hpCost?'Jouer · −1 PV':'Jouer la carte','commitplay',uid+'|'+target,'primary')+'</div>');
}
function commit(next){try{save=R.commit(storage,next);return true;}catch(err){dialog('Sauvegarde non écrite','<p>La progression n’a pas avancé. '+h(err.message)+'</p><p>Vérifie que le stockage local est autorisé et qu’il reste de la place.</p>');return false;}}
function setRun(next){let p=profile(),m=meta();lastTitles=[];if(['won','lost'].includes(next.phase)){const now=R.finishProfile(p,next);lastTitles=now.titles.filter(x=>!p.titles.includes(x));m=M.end(m,next,p,now);p=now;}if(!commit({...save,run:next,profile:p,meta:m}))return false;
 selected=null;view='run';closeModal(false);draw();return true;}
function selectedCard(){return combat()?.hand.find(c=>c.uid===selected);}
function profileStat(label,value){return '<div><b>'+h(value)+'</b>'+h(label)+'</div>'}
function cardClass(c){return c.category.toLowerCase()}
const short={
 AST01:'Dégâts',AST02:'Double impact',AST03:'Pioche',AST04:'Dégâts',AST05:'Zone',AST06:'Dégâts · Pioche',AST07:'Réduction',AST08:'Dégâts',VEI01:'Bouclier',VEI02:'Riposte',VEI03:'Conservation',VEI04:'Défense · Dégâts',VEI05:'Bouclier',VEI06:'Bouclier',VEI07:'Contre-Lumière',VEI08:'Défense · Pioche',OMB01:'Corrosion',OMB02:'Faiblesse',OMB03:'Corrosion ×',OMB04:'Corrosion · Zone',OMB05:'Corrosion',OMB06:'Brise-garde',OMB07:'Corrosion',OMB08:'Dégâts · Corrosion'};
function card(id,mode='inspect',entry=null,b=null){
 const c=E.cards[id], locked=mode==='unlockcard', p=b&&entry&&E.preview(b,entry.uid), guided=mode==='selectcard'&&training, hint=guided&&entry?.uid===training.state.hand.find(x=>x.id===lessons[training.step]?.[0])?.uid, a=entry?.upgraded?' +':'', label=c.name+a+' · '+(p?.cost??c.cost)+' Éther'+(p?.hpCost?' et 1 PV':'')+(p&&!p.available?' · '+p.reason:'');
 const classes=['card',cardClass(c),locked?'gallery-locked':'',entry?.uid===selected?'selected':'',p?.glow?'fullmoon':'',p&&!p.available?'locked':'',entry?.upgraded?'upgraded':'',hint?'lesson-card':''].join(' ');
 return button('<span class="card-hd"><span class="card-cost">'+(p?.cost??c.cost)+'</span><span class="card-name">'+h(c.name)+h(a)+'</span></span>'+img(c.id,'','class="card-img"')+'<span class="card-ft">'+(p?.hpCost?'−1 PV · ':'')+h(locked?'◇ À débloquer':b?cardSummary(c,!!p?.glow,!!entry?.upgraded):short[id]||c.category)+'</span>',mode,entry?.uid??id,classes,(guided&&!hint?'disabled ':'')+(b?'aria-pressed="'+String(entry?.uid===selected)+'" ':'')+'aria-label="'+h(label)+'" '+previewAttr(b?'hand:'+entry.uid:'card:'+id));
}
function previewAttr(ref){return 'data-preview="'+h(ref)+'"';}
function cardDetails(c,instance=null){return '<div class="card-detail">'+img(c.id,'Illustration de '+c.name)+'<div><span class="chip">'+h(c.category)+' · '+c.cost+' Éther</span><p><strong>Effet de base :</strong> '+h(c.base)+'</p><p><strong>Éclat, 3e carte :</strong> '+h(c.glow)+'</p><p><strong>Améliorée :</strong> '+h(c.upgrade)+'</p>'+(instance?.upgraded?'<p>✓ Cet exemplaire est amélioré.</p>':'')+(c.target?'<small>Cible : un ennemi vivant.</small>':'<small>Pas de cible à sélectionner.</small>')+'</div></div>'}
function hero(splash){return '<section class="hero" style="--cover:url('+art('cover')+')"><div><div class="eyebrow brand"><svg viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="16.5"/><path d="M25 8a13 13 0 1 0 9 20A13 13 0 0 1 25 8Z"/><path d="M30 7v9m-4.5-4.5h9"/></svg><span>CJAJLK Games</span></div><h1>Nocturne<br>Arcana</h1></div><div class="hero-actions"><p class="tagline">Quand les astres s’éteignent,<br>chaque carte compte.</p>'+(splash?button('Entrer','home','','primary'):(inRun()?button('Reprendre','resume','','primary')+button('Nouvelle aventure','new','', 'quiet'):button('Jouer','new','','primary')+(['won','lost'].includes(key(run()))?button('Dernier bilan','resume','','quiet'):''))+'<div class="menu-second v13">'+button('Atelier','atelier','', 'main-atelier')+button('Panthéon'+(M.available(meta(),profile()).length?' · ✦':''),'pantheon','', 'main-pantheon')+button('Journal','journal')+button('⚙','settings','','','aria-label="Options"')+'</div>'+button('Tutoriel guidé','trainenter','home','quiet'))+'<p class="version">V1.0 · SAUVEGARDE LOCALE</p></div></section>'}
function journal(){let p=profile();return '<div class="frame stack">'+head('Journal','Constellation des Veilleurs')+panel('<div class="stats-grid">'+profileStat('Aventures',p.played)+profileStat('Victoires',p.wins)+profileStat('Meilleure victoire',duration(p.bestMs))+profileStat('Combat le plus loin',p.farthest+'/7')+profileStat('Cartes rencontrées',[...new Set([...p.discovered,...(run()?.discovered||[])])].length+'/'+Object.keys(E.cards).length)+'</div>')+panel('<h2>Défis et titres</h2>'+Object.entries(R.titles).map(([id,t])=>'<p><strong>'+(p.titles.includes(id)?'✦ ':'◇ ')+h(t.name)+'</strong><br><small>'+h(t.description)+'</small></p>').join(''))+panel('<h2>Lexique des ennemis</h2>'+Object.entries(E.enemies).filter(([id])=>id!=='ombre').map(([id,e])=>'<div class="journal-entry"><p><strong>'+h(e.name)+'</strong> · '+e.hp+' PV<br><small>'+e.pattern.map(a=>h(a.label)).join(' → ')+'</small></p>'+button('Fiche','enemyinfo',id,'quiet',previewAttr('enemydef:'+id)+' aria-label="Fiche : '+h(e.name)+'"')+'</div>').join(''))+panel('<h2>Règles rapides</h2><p>3 Éther par tour. La troisième carte déclenche son Éclat. À partir de la quatrième, chaque carte coûte 1 PV de plus. Le Bouclier disparaît au tour suivant, sauf effet contraire. Les dégâts de Corrosion s’appliquent avant les intentions ennemies.</p>')+'</div>'}
function collection(){
 const open=M.clearances(meta()).pool, all=Object.values(E.cards), locked=c=>M.cardGroups.flat().includes(c.id)&&!open.includes(c.id);
 return '<div class="frame stack">'+head('Collection',(all.length-all.filter(locked).length)+' / '+all.length+' arcanes disponibles','atelier')+
 '<div class="row" aria-label="Familles" role="group">'+['Toutes','Astres','Veilleurs','Ombres'].map(c=>button(h(c),'filter',c,c===category?'primary':'quiet','aria-pressed="'+(c===category)+'"')).join('')+'</div><div class="collection">'+all.filter(c=>category==='Toutes'||c.category===category).map(c=>card(c.id,locked(c)?'unlockcard':'inspect')).join('')+'</div></div>';
}
function config(){return M.config(meta(),R.guardians);}
function gimage(id){return id==='aube'?'guardian':id;}
const knownNames={aube:'Gardien de l’Aube',nacre:'Sentinelle de Nacre',crepuscule:'Tisseuse du Crépuscule'};
function arcName(g){return R.guardians?.[g]?.name||knownNames[g]||knownNames.aube;}
const guardianGates={nacre:'Réclame Aube retrouvée au Panthéon après ta première victoire.',crepuscule:'Réclame Serment des Veilleurs ou Brume maîtrisée au Panthéon.'};
const specGates={aube:'Lune à son zénith · 8 Éclats dans une aventure.',nacre:'Garde intacte · gagne une aventure avec 30 PV.',crepuscule:'Mémoire des Archives · remporte les Archives.'};
function configSet(k,v){
 const m=M.setLoadout(meta(),k,v,R.guardians);
 if(!m)return false;
 return commit({...save,meta:m});
}
function atelier(){
 const opt=config(),unlocked=M.clearances(meta()), g=R.guardians[opt.guardian], deck=R.startingDeckFor(opt), grouped=new Map();
 for(const z of deck){const group=grouped.get(z.id)||{id:z.id,num:0};group.num++;grouped.set(z.id,group);}
 const specs=Object.entries(g.specialties);
 const rep=run()?.phase, sacred=rep==='sanctuary'||rep==='event'&&run()?.node?.event==='autel', canForge=sacred&&run().deck.some(c=>!c.upgraded)&&(rep!=='event'||run().hp>4);
 const drawer='<div class="workshop-subhead"><div><p class="eyebrow">Jouer autrement</p><h2>Deck de départ</h2></div><span class="chip">'+deck.length+' cartes · 40 PV</span></div>';
 return '<div class="frame stack workshop">'+head('Atelier des Arcanes','Forge & collection')+
 '<div class="guardian-banner">'+img(gimage(opt.guardian),arcName(opt.guardian))+'<div><div class="eyebrow">Gardien équipé</div><h2>'+h(arcName(opt.guardian))+'</h2><p>'+h(g.description)+'</p>'+'<div class="row">'+button('Ouvrir la collection','collection','','primary')+button('Voir le gardien','guardianinfo',opt.guardian,'quiet',previewAttr('guardian:'+opt.guardian))+'</div></div></div>'+
 panel('<h2>Gardiens</h2><div class="guardian-list">'+Object.keys(R.guardians).map(id=>button('<b>'+h(arcName(id))+'</b><small>'+(unlocked.guardians.includes(id)?(id===opt.guardian?'Équipé':'Disponible'):'◇ Verrouillé')+'</small>',unlocked.guardians.includes(id)?'setguardian':'guardlock',id,id===opt.guardian?'active':'','aria-pressed="'+(id===opt.guardian)+'"')).join('')+'</div>')+
 panel('<div class="workshop-subhead"><div><div class="eyebrow">Un échange, pas un bonus</div><h2>Spécialisations</h2></div></div><p>Une spécialisation remplace une carte de départ et ne change jamais les PV ni l’Éther.</p><div class="stack">'+button('Standard · deck d’origine','setspecialty','',opt.specialty===null?'primary':'quiet','aria-pressed="'+(opt.specialty===null)+'"')+specs.map(([id,z])=>button('<strong>'+h(z.name)+'</strong><br><small>'+h(z.description)+'</small>',unlocked.specialties[opt.guardian]?'setspecialty':'speclock',id,opt.specialty===id?'primary':'quiet','aria-pressed="'+(opt.specialty===id)+'"')).join('')+(!unlocked.specialties[opt.guardian]?'<small>◇ '+h(specGates[opt.guardian])+'</small>':'')+'</div>')+
 panel(drawer+'<div class="collection mini-deck">'+[...grouped.values()].map(({id,num})=>'<div class="deck-slot">'+card(id)+'<strong aria-label="'+num+' exemplaire(s)">×'+num+'</strong></div>').join('')+'</div><p><small>Touche une carte pour comparer l’état normal et son amélioration. Seule une halte de l’aventure active peut appliquer une amélioration.</small></p>')+
 panel('<h2>Forge de l’aventure</h2><p>'+(sacred?'Une halte est en cours. Tu peux améliorer une carte de ton deck actif en respectant le coût et le choix unique de la halte.':'Pendant une aventure, rejoins un sanctuaire et choisis « Améliorer ». L’amélioration ne s’applique qu’au deck de cette expédition.')+'</p>'+(sacred?button('Améliorer à la halte','atelierupgrade','','primary',canForge?'':'disabled'):inRun()?button('Voir mon deck actuel','deck','','quiet'):''))+'</div>';
}
function pantheon(){
 const m=meta(),p=profile(),available=M.available(m,p);
 return '<div class="frame stack pantheon">'+head('Panthéon','Titres, succès et défis')+
 '<section class="pantheon-banner"><div class="eyebrow">Mémoire des Veilleurs</div><h2>'+m.claimed.length+' / '+M.keys.length+' récompenses réclamées</h2><p>'+(available.length?available.length+' récompense(s) à récupérer.':'Les récompenses débloquent des choix, jamais un bonus permanent.')+'</p></section>'+
 '<div class="pantheon-tiles">'+M.keys.map(id=>{const d=M.defs[id],v=M.progress(id,m,p);return '<article class="honor '+(v.claimed?'honor-owned':v.reached?'honor-ready':'')+'"><div class="honor-icon" aria-hidden="true">'+d.icon+'</div><div><h3>'+h(d.name)+'</h3><p>'+h(d.description)+'</p><div class="honor-progress"><progress value="'+v.current+'" max="'+v.goal+'" aria-label="'+h(d.name)+'"></progress><b>'+v.current+'/'+v.goal+'</b></div><small>'+h(d.reward)+'</small>'+(v.reached&&!v.claimed?button('Réclamer','claim',id,'primary'):v.claimed?'<span class="honor-state">✓ Réclamé</span>':'<span class="honor-state">◇ À accomplir</span>')+'</div></article>';}).join('')+'</div>'+
 panel('<h2>Titres de combat</h2><div class="rank-list">'+Object.entries(R.titles).map(([id,t])=>'<p><span aria-hidden="true">'+(p.titles.includes(id)?'✦':'◇')+'</span><span><strong>'+h(t.name)+'</strong><small>'+h(t.description)+'</small></span><b>'+(p.titles.includes(id)?'Obtenu':'À obtenir')+'</b></p>').join('')+'<p><span aria-hidden="true">'+(m.claimed.includes('expert')?'✦':'◇')+'</span><span><strong>Au-delà de l’éclipse</strong><small>Remporter une aventure en Expert, puis réclamer le succès.</small></span><b>'+(m.claimed.includes('expert')?'Obtenu':'À obtenir')+'</b></p></div>')+
 panel('<h2>Registre des aventures</h2><p><small>Ce registre sépare les difficultés depuis l’arrivée du Panthéon. Tes anciens résultats restent dans le Journal.</small></p><div class="records">'+['eclipse','archives'].map(a=>'<div><strong>'+h(R.adventures[a].name)+'</strong>'+['normal','expert'].map(v=>{const x=m.records[a+':'+v];return '<p><b>'+(v==='expert'?'Expert':'Normal')+'</b> · '+(x?x.wins+' / '+x.played+' victoire(s) · '+(x.bestMs===null?'—':h(duration(x.bestMs))):'Aucun résultat dans ce registre')+'</p>';}).join('')+'</div>').join('')+'</div>')+'</div>';
}
function honors(r){
 const m=meta(),l=m.last,gained=l?.id===r.id?l.titles:lastTitles,marks=l?.id===r.id?l.claims:[],claims=marks.filter(id=>!m.claimed.includes(id)),expertTitle=marks.includes('expert')&&m.claimed.includes('expert');
 return '<section class="panel result-honors"><div class="eyebrow">Panthéon</div><h2>Honneurs de l’aventure</h2>'+
 (gained.length||expertTitle?'<div class="earned-titles">'+[...gained.map(k=>R.titles[k]?.name||k),...(expertTitle?['Au-delà de l’éclipse']:[])].map(name=>'<div><span aria-hidden="true">✦</span><strong>'+h(name)+'</strong><small>Titre obtenu</small></div>').join('')+'</div>':'<p>Aucun nouveau titre de combat pour cette aventure.</p>')+
 (claims.includes('expert')?'<p><strong>Titre à réclamer :</strong> Au-delà de l’éclipse.</p>':'')+
 (claims.length?'<p><strong>Succès à réclamer : </strong>'+claims.map(k=>h(M.defs[k].name)).join(', ')+'.</p>':'')+
 button('Ouvrir le Panthéon','pantheon','','primary')+'</section>';
}
function runTop(title){return head(title,'Étape '+run().depth+' / 7 · '+run().hp+' / 40 PV','pause')}
function map(){
 const r=run(), avail=R.routeChoices(r).map(n=>n.id), points=new Map(), slots={1:[50],2:[32,68],3:[18,50,82]};
 r.routes.forEach(row=>row.forEach((n,i)=>points.set(n.id,[slots[row.length][i],(7-n.depth)*56+27])));
 const edges=r.routes.flat().map(n=>n.next.map(id=>{const [x,y]=points.get(n.id),[xx,yy]=points.get(id),lit=r.path.includes(n.id)&&(r.path.includes(id)||avail.includes(id));return '<path d="M'+x+' '+y+' Q'+x+' '+(y+yy)/2+' '+xx+' '+yy+'" class="'+(lit?'lit':'')+'" vector-effect="non-scaling-stroke" />';}).join('')).join('');
 return '<div class="mapframe" style="--map-image:url('+art(r.variant?.adventure==='archives'?'archives':'eclipse')+')"><div class="frame stack">'+runTop(R.adventures[r.variant?.adventure||'eclipse'].name+(r.variant?.mode==='expert'?' · Expert':''))+panel('<div class="row split"><span>Choisis un nœud lumineux.</span>'+button('Deck · '+r.deck.length,'deck','','quiet')+'</div>')+'<div class="map" aria-label="Route de la constellation"><svg class="route-lines" viewBox="0 0 100 392" preserveAspectRatio="none" aria-hidden="true">'+edges+'</svg>'+r.routes.slice().reverse().map(t=>'<div class="tier"><span>'+t[0].depth+'</span>'+t.map((n,i)=>button('<span class="node-icon">'+icon[n.type]+'</span>'+h(n.label||n.name),'node',n.id,(r.path.includes(n.id)?'past ':'' )+(avail.includes(n.id)?'reachable ':'')+(n.type==='boss'?'exit':''),(avail.includes(n.id)?'':'disabled ')+'style="--pos:'+slots[t.length][i]+'%" aria-label="'+h(n.name)+'"')).join('')+'</div>').join('')+'</div></div></div>';
}
function cardSummary(c,glow=false,upgraded=false){
 const v=upgraded?c.upgrade:glow?c.glow:c.base;
 const match=v.match(/^(\+?\d+ (?:dégâts|Bouclier|Corrosion)|Pioche (?:aussi )?\d+|Faiblesse \d+|Applique \d+ Corrosion|Retire \d+ Bouclier)/);
 return match?match[1].replace('Applique ','').replace('Retire ','−'):short[c.id]||c.category;
}
function phaseName(b){return F.lunar(b.played).label;}
function intent(e,b){const t=e.intent||{};if(t.type==='attack')return ['⚔ '+(E.intentDamage?E.intentDamage(e):Math.max(0,(t.damage||0)-e.weak))+(t.hits>1?' ×'+t.hits:''),t.bonusIfShielded?'Garde → dégâts':t.reductionIfCorroded?'Corrosion ↓':t.label];if(t.type==='guard')return ['⛨ +'+t.shield,'Bouclier'];if(t.type==='ether')return [e.shield>0?'−1 Éther':'Éclipse',e.shield>0?'Si garde intacte':'Garde brisée'];if(t.type==='summon')return [b.enemies.filter(f=>f.hp>0).length<3?'◇ Invocation':'⚔ '+Math.max(0,(t.damage||6)-e.weak),b.enemies.filter(f=>f.hp>0).length<3?'Murmure':'Places pleines'];if(t.type==='phase')return ['◉ Phase',e.id==='archiviste'?'Appel de Vigie':'Ombre'];return ['—',''];}
function aimaid(b,s,i){
 try{
  const foe=b.enemies[i], out=E.play(b,s.uid,i), strikes=out.events.filter(x=>x.type==='damage'&&x.target===foe.uid);
  const hp=strikes.reduce((n,x)=>n+x.amount,0), block=strikes.reduce((n,x)=>n+x.absorbed,0), next=out.enemies.find(z=>z.uid===foe.uid);
  if(strikes.length)return hp?'−'+hp+' PV'+(block?' · ⛨ '+block:''):'⛨ '+block+' absorbés';
  if(next?.weak>foe.weak)return 'Faiblesse '+next.weak;
  if(next?.corrosion>foe.corrosion)return 'Corrosion '+next.corrosion;
  if(next?.shield<foe.shield)return '−'+(foe.shield-next.shield)+' Bouclier';
 }catch{}
 return 'Cibler';
}
function reportStrip(report,full=false){
 if(!report)return '';
 return '<div class="action-report '+(full?'expanded':'')+(report.glow?' report-glow':'')+'"><strong>'+h(report.title)+'</strong><div class="report-bits" tabindex="0" aria-label="Résultat détaillé">'+report.bits.map(z=>'<span class="report-bit '+z.tone+'">'+h(z.label)+'</span>').join('')+'</div></div>';
}
function forecast(s){
 const f=F.forecast(s,E.intentDamage);
 if(!f.damage)return '<span class="forecast">Aucune attaque directe annoncée</span>';
 return '<span class="forecast" title="Attaques directes annoncées ; hors effets conditionnels">Menace annoncée : <b>⚔ '+f.damage+'</b> · <b>⛨ '+f.blocked+'</b> · <b class="'+(f.exposed?'risk':'safe')+'">♥ '+(f.exposed?'−'+f.exposed:'0')+' PV</b></span>';
}
function battle(){
 const b=combat(), r=training?{depth:0,node:{scene:'clearing',name:'Tutoriel guidé'}}:run(), s=selectedCard(), c=s&&E.cards[s.id], pre=s&&E.preview(b,s.uid), phase=phaseName(b), enemies=b.enemies.filter(e=>e.hp>0);
 const currentGuardian=training?'aube':r.variant?.guardian||'aube';
 const phases=[['●','Nouvelle Lune','1–2','Mise en place'],['✺','Pleine Lune','3','Éclat'],['◔','Déclin','4+','−1 PV']];
 const lesson=training&&lessons[training.step], terminal=training&&training.step===lessons.length;
 const intentLine='<div class="intent-line">'+forecast(b)+(training?'':button('Aide','aid','','quiet'))+(!training&&r.relics?.length?button('Reliques','reliclist','','quiet'):'')+'</div>';
 return '<section class="battle" aria-label="Combat"><div class="combat-hud"><div class="stat"><span class="vital">♥ Gardien</span><b>'+b.hp+'/'+b.maxHp+'</b><span>⛨ '+b.shield+'</span></div><div class="stat"><span class="ether">◆ Éther</span><b>'+b.ether+'/'+b.maxEther+'</b><span>Main '+b.hand.length+'</span></div><div class="lunar" aria-label="Prochaine carte : '+h(F.lunar(b.played).message)+'">'+phases.map(([i,n,num,what])=>'<span class="moon '+(phase===n?'on':'')+'"'+(phase===n?' aria-current="step"':'')+'><i aria-hidden="true">'+i+'</i><b>'+num+' · '+what+'</b><small>'+n+'</small></span>').join('')+'</div>'+(training?button('✕','trainleave','','quiet hud-button','aria-label="Quitter le tutoriel"'):button('Ⅱ','pause','','quiet hud-button','aria-label="Pause"'))+'</div>'+
 '<div class="arena '+(r.node.scene==='archives'?'archives ':'')+(b.played===2?'is-moonlight':b.played>=3?'is-decline':'')+'" style="'+scenePath(r.node.scene)+'"><div class="scene-bg"></div><div class="scene-fog"></div><div class="scene-light"></div><div class="scene-near"></div><div class="scene-dust"></div><div class="turnline"><span>'+(training?'Entraînement '+Math.min(5,training.step+1)+'/5':'Étape '+r.depth+'/7 · Tour '+b.turn+(r.variant?.mode==='expert'?' · Expert':''))+'</span><span>'+h(r.node.name)+'</span></div><div class="actors">'+button(img(gimage(currentGuardian),'')+'<span class="actor-label"><b>'+h(arcName(currentGuardian))+'</b></span>','guardianinfo',currentGuardian,'actor',previewAttr('guardian:'+currentGuardian)+' aria-label="Fiche de '+h(arcName(currentGuardian))+'"')+'<div class="enemygroup '+(enemies.length>1?'many':'')+'">'+b.enemies.map((e,i)=>{
 if(e.hp<=0)return '';
 const [n,t]=intent(e,b), armed=c?.target&&pre.available, boss=['regent','archiviste'].includes(e.id)?' boss '+(e.pendingPhase||e.phase>1?'awakened':''):e.id==='colosse'?' boss':'';
 const aim=armed?aimaid(b,s,i):'';
 return button('<div class="intent '+(e.intent?.type==='attack'?'':'other')+'">'+h(n)+'<em>'+h(t)+'</em></div>'+img(e.id==='ombre'?'murmure':e.id,e.name)+'<div class="actor-label">'+(aim?'<strong class="aim-preview">'+h(aim)+'</strong>':'')+'<b>'+h(e.name)+'</b><br>'+e.hp+'/'+e.maxHp+' PV'+(e.shield?' · ⛨ '+e.shield:'')+(e.corrosion?' · ◈ '+e.corrosion:'')+(e.weak?' · ⇣ '+e.weak:'')+'<div class="bar"><span style="width:'+100*e.hp/e.maxHp+'%"></span></div></div>',armed?'target':'enemy',i,'enemy '+(armed?'aim':'')+boss,'data-enemy="'+h(e.uid)+'" '+previewAttr('enemy:'+i)+' aria-label="'+h(e.name+' : '+e.hp+' PV, '+n+' '+t+(aim?' · aperçu '+aim:''))+'"');
 }).join('')+ '</div></div>'+(lesson?'<div class="lesson-tip"><strong>'+h(lesson[1])+'</strong><span>'+h(lesson[2])+'</span></div>':'')+'<div class="fx" aria-hidden="true"></div></div>'+
 '<div class="combat-cardzone">'+intentLine+reportStrip(lastReport)+'<div class="combat-choice">'+(s?'<span><b>'+h(c.name)+'</b> · '+(pre.available?(pre.glow?'✺ Éclat : ':'')+h(s.upgraded?c.upgrade:pre.glow?c.glow:c.base)+(pre.hpCost?' · −1 PV au Gardien':'')+(c.target?' · Choisis la cible.':''):h(pre.reason))+'</span><div class="row">'+button('Fiche','handinfo',s.uid)+(pre.available&&!c.target?button('Jouer','request-play',s.uid,'primary'):button('Annuler','cancel'))+'</div>':'<span>'+(phase==='Pleine Lune'?'<b>✺ Éclat sur la prochaine carte</b>':phase==='Déclin'?'<b>Déclin</b> · jouer coûte 1 PV au Gardien':'Touche pour sélectionner. Maintiens pour lire.')+'</span>'+(b.hand.length>5?button('Autres →','handmore','','quiet','aria-label="Faire défiler les cartes de la main"'):''))+'</div>'+
 '<div class="hand" aria-label="Main de '+b.hand.length+' cartes">'+(b.hand.map(z=>card(z.id,'selectcard',z,b)).join('')||'<small>Main vide. Termine le tour.</small>')+'</div>'+
 '<div class="battle-actions">'+button('Pioche<span>'+b.draw.length+'</span>','pile','draw','quiet')+button(training?.step===3?'Fin sans Déclin':'Fin du tour','endturn','','primary',terminal||training&&training.step<3?'disabled':'')+button('Défausse<span>'+b.discard.length+'</span>','pile','discard','quiet')+'</div></div></section>';
}
function rewards(){let r=run(),isEvent=r.phase==='event',take=r.deck.length<18;
 return '<div class="frame stack">'+runTop(isEvent?'Écho des Veilleurs':'Récompense')+(!isEvent&&lastReport?reportStrip(lastReport,true):'')+panel('<h2>Une carte parmi trois</h2><p>'+(take?'Compare les arcanes ou ignore l’offre pour garder un deck plus court.':'Le deck est complet (18 cartes). Ignore cette offre pour continuer.')+'</p><div class="collection">'+r.choices.map(id=>card(id,take?(isEvent?'eventcard':'rewardcard'):'inspect')).join('')+'</div><p class="row">'+button('Ignorer',isEvent?'eventchoose':'choosereward',isEvent?'leave':'')+button('Consulter le deck','deck','','quiet')+'</p>')+'</div>';}
function relic(){return '<div class="frame stack">'+runTop('Relique')+panel('<h2>Butin d’élite</h2><div class="stack">'+run().choices.map(id=>'<div class="relic-row">'+button('<strong>'+h(R.relics[id].name)+'</strong><br><small>'+h(R.relics[id].description)+'</small>','relicoffer',id,'',previewAttr('relic:'+id))+button('Fiche','relicinfo',id,'quiet','aria-label="Fiche : '+h(R.relics[id].name)+'"')+'</div>').join('')+button('Ignorer','chooserelic','','quiet')+'</div>')+'</div>';}
function altar(){const r=run(),s=r.phase==='sanctuary',a=r.node.event==='autel';if(!s&&r.node.event==='echo')return rewards();return '<div class="frame stack">'+runTop(s?'Sanctuaire':R.events[r.node.event].name)+panel('<p>'+(s?'Choisis une seule action. Ton choix ne vaut que pour cette aventure.':h(R.events[r.node.event].description))+'</p><div class="action-grid">'+(s?button('Repos · +10 PV','confirm','rest')+button('Améliorer une carte','deckaction','upgrade','',' '+(r.deck.every(c=>c.upgraded)?'disabled':''))+button('Retirer une carte','deckaction','remove','',' '+(r.deck.length<=6?'disabled':''))+button('Atelier des Arcanes','atelier','','quiet'):a?button('Améliorer · −4 PV','deckaction','upgrade','',' '+(r.hp<=4||r.deck.every(c=>c.upgraded)?'disabled':''))+button('Repartir','eventchoose','leave'):button('Boire · +5 PV','confirm','heal')+button('Retirer une carte','deckaction','remove','',' '+(r.deck.length<=6?'disabled':'')))+'</div>')+'</div>';}
function result(){const r=run(),s=r.stats;return '<div class="frame stack">'+'<section class="ending '+r.phase+'"><div class="ending-art" style="--ending-art:url('+art(r.variant?.adventure==='archives'?'archives':'eclipse-wide')+')"></div><div class="ending-ring" aria-hidden="true"></div><p class="ending-label">'+(r.phase==='won'?'Victoire · '+(r.variant?.adventure==='archives'?'Les Archives sont ouvertes':'Le Régent est tombé'):'Défaite · La nuit l’emporte')+(r.variant?.mode==='expert'?' · Expert':'')+'</p><span class="ending-mark" aria-hidden="true">'+(r.phase==='won'?'✷':'◒')+'</span><h1 class="ending-title">'+(r.phase==='won'?'L’aube revient':'L’éclipse demeure')+'</h1></section>'+(lastReport?reportStrip(lastReport,true):'')+honors(r)+panel('<h2>Bilan de l’aventure</h2><p>Code d’aventure <strong>'+h(r.seed)+'</strong></p><div class="stats-grid">'+profileStat('Temps',duration((r.endedAt??r.startedAt)-r.startedAt))+profileStat('Étape',r.depth+'/7')+profileStat('PV restants',r.hp+'/40')+profileStat('Éclats joués',s.glows)+profileStat('Ennemis vaincus par Corrosion',s.corrosionKills)+profileStat('PV perdus',s.damageTaken)+'</div>'+'<p>Les titres et statistiques sont conservés. Les cartes, soins et reliques de cette aventure ne se reportent pas à la suivante.</p><div class="row">'+button('Rejouer','new','','primary')+button('Accueil','home')+'</div>')+'</div>'}
function draw(){
 hoverPreview?.hide();
 const y=(view==='training'||view==='run'&&key(run())==='combat')?($('.hand')?.scrollLeft||0):0;
 document.body.classList.toggle('reduced',opts().reduced);document.body.classList.toggle('fast',opts().fast);
 if(corrupt){app.innerHTML='<div class="frame stack">'+head('Sauvegarde à restaurer','Nocturne Arcana')+panel('<p>Le fichier actuel n’a pas été écrasé. Vérifie la copie précédente ou importe une sauvegarde connue.</p><div class="row">'+button('Copie précédente','backup')+button('Exporter le fichier brut','raw')+button('Importer','import')+'</div>')+'</div>';return;}
 if(view==='splash'||view==='home')app.innerHTML=hero(view==='splash');
 else if(view==='training')app.innerHTML=battle();
 else if(view==='atelier')app.innerHTML=atelier();
 else if(view==='pantheon')app.innerHTML=pantheon();
 else if(view==='collection')app.innerHTML=collection();
 else if(view==='journal')app.innerHTML=journal();
 else {const v=key(run());app.innerHTML=v==='map'?map():v==='combat'?battle():v==='reward'?rewards():v==='relic'?relic():v==='sanctuary'||v==='event'?altar():v==='won'||v==='lost'?result():hero(false);}
 if(y&&$('.hand'))$('.hand').scrollLeft=y;
}
function closeModal(focus=true){hoverPreview?.hide();if(overlay.hidden)return;overlay.hidden=true;overlay.innerHTML='';app.inert=false;if(focus&&lastFocus?.isConnected)lastFocus.focus();modalClose=null;}
function dialog(title,body,kind=''){hoverPreview?.hide();if(overlay.hidden)lastFocus=document.activeElement;overlay.hidden=false;overlay.innerHTML='<div class="modal-mask" data-mask><section class="modal '+kind+'" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1"><header class="topbar"><h2 id="modal-title">'+h(title)+'</h2>'+button('✕','close','','quiet','aria-label="Fermer"')+'</header>'+body+'</section></div>';app.inert=true;modalClose=()=>training?.step===lessons.length?exitTraining(true):closeModal();$('.modal').focus();}
function confirmed(title,text,act,arg){dialog(title,'<p>'+h(text)+'</p><div class="row">'+button('Annuler','close','','quiet')+button('Confirmer',act,arg,'primary')+'</div>');}
function cardDialog(c,entry=null,decision='',arg=''){const p=entry&&combat()?.hand.some(x=>x.uid===entry.uid)?E.preview(combat(),entry.uid):null;dialog(c.name,cardDetails(c,entry)+(p?'<p>'+(p.glow?'✺ Éclat actif. ':'')+'Coût actuel : '+p.cost+' Éther'+(p.hpCost?' + 1 PV':'')+(p.available?'':'. '+h(p.reason))+'</p>':'')+(decision?'<div class="row">'+button('Annuler','close','','quiet')+button(decision==='play-selected'?'Jouer la carte':'Confirmer',decision,arg,'primary')+'</div>':''));}
function choicesDialog(action){const r=run(), upgrade=action==='upgrade';dialog(upgrade?'Choisir la carte à améliorer':'Choisir la carte à retirer','<div class="items-list">'+r.deck.filter(z=>!upgrade||!z.upgraded).map(z=>button(h(E.cards[z.id].name)+(z.upgraded?' +':''),'stageitem',action+':'+z.uid)).join('')+'</div>');}
function showPile(kind){
 const b=combat(),all=kind==='deck'?run().deck:b?.[kind]||[];
 const count={};for(const e of all){let k=e.id+(e.upgraded?'+':'');count[k]=(count[k]||0)+1;}
 dialog(kind==='deck'?'Deck de cette aventure':kind==='draw'?'Pioche · ordre masqué':'Défausse','<p>'+all.length+' carte(s). '+(kind==='draw'?'L’ordre de pioche n’est pas révélé.':'')+'</p><div class="items-list">'+Object.entries(count).sort().map(([k,n])=>button(n+' × '+h(E.cards[k.replace('+','')].name)+(k.endsWith('+')?' +':''),'inspect',k.replace('+',''))).join('')+'</div>');
}
function showOpts(){const q=opts();dialog('Options','<div class="settings-list">'+Object.entries({music:'Musique',sound:'Effets sonores',reduced:'Effets réduits',fast:'Animations rapides',damage:'Chiffres de dégâts'}).map(([id,n])=>'<label>'+n+'<input type="checkbox" class="arc-switch" data-option="'+id+'" '+(q[id]?'checked':'')+'></label>').join('')+'</div><div class="row">'+button('Plein écran','fullscreen')+button('Sauvegardes','saves')+'</div>');}
function saves(){dialog('Sauvegardes locales','<p>Ce profil reste sur cet appareil. Exporte une copie pour la déplacer vers un autre appareil. Aucun compte n’est nécessaire.</p><div class="row">'+button('Exporter','export')+button('Importer','import')+button('Copie précédente','backup')+(R.evidence(storage)?button('Copie brute préservée','raw'):'')+'</div>');}
function download(file,str){const blob=new Blob([str],{type:'application/json'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(u),4000);}
function chooseFile(){dialog('Importer une sauvegarde','<p>Le fichier sera vérifié avant tout remplacement.</p><input type="file" id="importfile" accept=".json,application/json" hidden>'+button('Choisir un fichier JSON…','pickfile','','primary'));}
function showBackup(){const old=R.backup(storage);if(!old){dialog('Copie précédente','<p>Aucune copie précédente lisible.</p>');return;}confirmed('Restaurer la copie précédente','Cette copie contient '+old.profile.played+' aventure(s) et la révision '+old.revision+'. Remplacer la version courante sur cet appareil ?','restore','');}
const relicIcons={lentille:'◉',sceau:'⛨',eclat:'✷',compas:'✥',encrier:'✒'};
function describePreview(ref){
 const b=combat(),[kind,id]=ref.split(':');
 if(kind==='prep'){const [,k,v]=ref.split(':'),x=ArcPrep.inspect(k,v,prepContext());return x&&{title:h(x.title),rawTitle:x.title,body:x.html};}
 if(kind==='hand'||kind==='card'){
  const entry=kind==='hand'?b?.hand.find(x=>x.uid===id):null,c=E.cards[entry?.id||id];
  if(!c)return;
  const p=entry&&E.preview(b,id);
  const phase=p?(p.glow?' · Éclat actif':p.hpCost?' · Déclin : 1 PV de plus':''):'';
  return {title:h(c.name),rawTitle:c.name,body:cardDetails(c,entry)+(p?'<p class="preview-status"><b>Coût actuel : '+p.cost+' Éther'+h(phase)+'</b>'+(p.available?'':' · '+h(p.reason))+'</p>':'')};
 }
 if(kind==='enemydef'){
  const e=E.enemies[id];if(!e)return;return {title:h(e.name),rawTitle:e.name,body:'<div class="card-detail">'+img(id==='ombre'?'murmure':id,'')+'<div><span class="chip">'+e.hp+' PV de base</span><p>'+e.pattern.map(a=>h(a.label)).join(' → ')+'</p></div></div>'};
 }
 if(kind==='enemy'){
  const e=b?.enemies[Number(id)];if(!e?.hp)return;
  const [n,t]=intent(e,b);return {title:h(e.name),rawTitle:e.name,body:'<div class="card-detail">'+img(e.id==='ombre'?'murmure':e.id,'')+'<div><p><strong>'+e.hp+'/'+e.maxHp+' PV</strong></p><p>Intention : <strong>'+h(n)+' '+h(t)+'</strong></p><p>'+h(e.intent?.condition||'')+'</p><p>Bouclier '+e.shield+' · Corrosion '+e.corrosion+' · Faiblesse '+e.weak+'</p></div></div>'};
 }
 if(kind==='guardian'){
  const g=R.guardians[id];if(!g)return;const active=(view==='training'||view==='run'&&run()?.phase==='combat')&&(training?'aube':run()?.variant?.guardian||'aube')===id&&b;
  return {title:h(g.name),rawTitle:g.name,body:'<div class="card-detail">'+img(gimage(id),'')+'<div><span class="chip">'+(active?b.hp+'/'+b.maxHp+' PV · '+b.ether+'/'+b.maxEther+' Éther':'40 PV · 3 Éther par tour')+'</span><p>'+h(g.description)+'</p>'+(active?'<p>Bouclier : '+b.shield+'</p>':'')+'</div></div>'};
 }
 if(kind==='relic'){
  const r=R.relics[id];if(!r)return;return {title:h(r.name),rawTitle:r.name,body:'<div class="card-detail"><div class="relic-sigil" aria-hidden="true">'+relicIcons[id]+'</div><div><span class="chip">Relique d’aventure</span><p>'+h(r.description)+'</p></div></div>'};
 }
}
function openPreview(ref,decision=false){
 const [kind,id]=ref.split(':');
 if(kind==='prep'){prepInspect(ref.slice(5));return;}
 const x=describePreview(ref);if(!x)return;
 const hand=kind==='hand'&&combat()?.hand;
 let body=x.body;
 if(hand){
  const i=hand.findIndex(z=>z.uid===id), prev=i>0?'hand:'+hand[i-1].uid:'',next=i<hand.length-1?'hand:'+hand[i+1].uid:'';
  body='<div class="preview-card-sheet" data-swipe-card data-prev="'+h(prev)+'" data-next="'+h(next)+'">'+body+'</div><nav class="preview-nav" aria-label="Parcourir la main">'+button('←','preview-info',prev,'quiet',(prev?'':'disabled ')+'aria-label="Carte précédente"')+'<span>Carte '+(i+1)+' / '+hand.length+'</span>'+button('→','preview-info',next,'quiet',(next?'':'disabled ')+'aria-label="Carte suivante"')+'</nav>';
 }
 dialog(x.rawTitle,body+(decision?'<div class="row">'+button('Annuler','close','','quiet')+button('Prendre la relique','chooserelic',id,'primary')+'</div>':'<p class="preview-notice">Aperçu uniquement · aucune action effectuée.</p>'),'arc-inspect');
 
}
function showRelicList(){
 const relics=run()?.relics||[];
 dialog('Reliques de l’aventure','<div class="items-list">'+relics.map(id=>button(relicIcons[id]+' '+h(R.relics[id].name),'ownedrelic',id,'',previewAttr('relic:'+id))).join('')+'</div>');
}
function eventLine(e){
 const get=(uid)=>uid==='player'?'Gardien':combat()?.enemies.find(t=>t.uid===uid)?.name||'Ennemi',c=E.cards[e.card];
 switch(e.type){case 'card':return (c?.name||'Carte')+' jouée.';case 'damage':if(e.source==='decline')return 'Déclin : −'+e.amount+' PV pour le Gardien, coût de la carte.';return get(e.target)+' : −'+e.amount+' PV'+(e.absorbed?' ; '+e.absorbed+' absorbés.':'.');case 'glow':return '✺ Éclat déclenché.';case 'guard':return get(e.target)+' : +'+e.amount+' Bouclier.';case 'heal':return 'Gardien : +'+e.amount+' PV.';case 'phase':return get(e.target)+' change de phase.';case 'corrosion':return 'Corrosion appliquée.';case 'summon':return 'Un nouvel ennemi rejoint le combat.';case 'ether-loss':return 'L’Éclipse retire 1 Éther au prochain tour.';case 'enemy-defeated':return 'Ennemi vaincu.';default:return '';}
}
function ensureAudio(){if(!opts().sound&&!opts().music)return;try{sound??=new (window.AudioContext||window.webkitAudioContext)();if(sound.state==='suspended')sound.resume().catch(()=>{});}catch{}}
function note(freq,time=.12,vol=.035,type='sine',delay=0,end=null){if(!sound||sound.state!=='running')return;const o=sound.createOscillator(),g=sound.createGain(),t=sound.currentTime+delay;o.type=type;o.frequency.setValueAtTime(freq,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+time);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+time);o.connect(g);g.connect(sound.destination);o.start(t);o.stop(t+time+.015);}
function music(){if(musicTimer)return;musicTimer=setInterval(()=>{if(!opts().music||document.hidden||!sound||sound.state!=='running')return;const notes=[110,130.81,164.81,146.83,98,123.47,146.83,130.81],n=notes[toneIndex++%notes.length];note(n,1.05,.014,'sine');if(toneIndex%2)note(n*2,1.1,.008,'sine',.28);if(toneIndex%4===0)note(n*1.5,.9,.011,'triangle',.17);},1200);}
function vfx(events){
 log=[...log,...events.map(eventLine).filter(Boolean)].slice(-45);
 const zone=$('.fx'),b=combat();if(!b||!zone){
  if(opts().sound&&events.some(e=>e.type==='won')){note(391,.32,.035,'triangle');note(493,.36,.025,'sine',.09);note(587,.45,.023,'sine',.15);}
  else if(opts().sound&&events.some(e=>e.type==='lost'))note(174,.56,.05,'triangle',0,78);
  return;
 }
 const defender=$('.actor'), zoneRect=zone.getBoundingClientRect(), instant=opts().fast||opts().reduced,d=instant?300:710;
 const foe=(uid)=>uid&&uid!=='player'?$('.enemy[data-enemy="'+CSS.escape(uid)+'"]'):defender;
 const point=(uid)=>{
  const box=foe(uid)?.getBoundingClientRect();
  if(!box||!zoneRect.width||!zoneRect.height)return{x:uid==='player'?24:70,y:68};
  return{x:100*(box.left+box.width*.52-zoneRect.left)/zoneRect.width,y:Math.max(28,100*(box.top+box.height*.72-zoneRect.top)/zoneRect.height)};
 };
 const shape=(cl,p={x:50,y:55},from=null,delay=0,msg='')=>{
  const div=document.createElement('span');div.className=cl;div.textContent=msg;
  div.style.setProperty('--fx-x',p.x+'%');div.style.setProperty('--fx-y',p.y+'%');
  div.style.setProperty('--fx-d',Math.round((instant ? .65 : 1)*(cl.includes('pop')?770:510))+'ms');
  if(from){div.style.setProperty('--fx-start-x',from.x+'%');div.style.setProperty('--fx-start-y',from.y+'%');}
  const job=()=>{if(!zone.isConnected)return;zone.append(div);setTimeout(()=>div.remove(),d+95);};
  if(delay&&!instant)setTimeout(job,delay);else job();
 };
 const cast=events.find(e=>e.type==='card'), glow=events.some(e=>e.type==='glow'), phase=events.find(e=>e.type==='phase');
 const dmg=events.filter(e=>e.type==='damage'&&(e.amount||e.absorbed)), hits=dmg.filter(e=>e.target!=='player'&&e.source==='card');
 const guard=events.filter(e=>e.type==='guard'), evil=dmg.filter(e=>e.target==='player'&&e.source!=='decline');
 const status=events.filter(e=>e.type==='corrosion');
 if(cast){
  if(hits.length){
   defender?.classList.add('cast');const origin=point('player');
   [...new Set(hits.map(e=>e.target))].slice(0,3).forEach((uid,i)=>{
    const dest=point(uid);shape('fx-orb',dest,origin,i*64);shape('fx-burst',dest,null,170+i*64);foe(uid)?.classList.add('impact');
   });
  }else if(!guard.length&&status.length)defender?.classList.add('cast');
 }
 if(evil.length){const distinct=[...new Set(evil.map(e=>e.source))].slice(0,3), dest=point('player');
  distinct.forEach((uid,i)=>{const src=point(uid);foe(uid)?.classList.add('attacking');shape('fx-orb enemy-orb',dest,src,i*95);});
  if(evil.some(e=>e.amount))defender?.classList.add('impact');else defender?.classList.add('guard');
  if(evil.some(e=>e.absorbed))shape('fx-ward',dest,null,175);
 }
 guard.forEach(e=>{foe(e.target)?.classList.add('guard');shape('fx-ward',point(e.target));});
 [...new Set([...status,...dmg.filter(e=>e.source==='corrosion')].map(e=>e.target))].slice(0,3).forEach(uid=>{
  foe(uid)?.classList.add('afflicted','curse');shape('fx-hex',point(uid));
 });
 if(glow)shape('fx-flash');
 if(phase){foe(phase.target)?.classList.add('phase-shift');$('.arena')?.classList.add('phase-change');shape('fx-phase',point(phase.target));}
 if(opts().damage){
  const tally=new Map();
  dmg.forEach(e=>{const type=e.source==='decline'?'cost':e.source==='corrosion'?'corrosion':e.target==='player'?'player':'foe';
   const k=e.target+'|'+type,z=tally.get(k)||{uid:e.target,type,amount:0,absorbed:0};z.amount+=e.amount;z.absorbed+=e.absorbed;tally.set(k,z);
  });
  [...tally.values()].slice(0,6).forEach((z,i)=>{const p=point(z.uid);p.y-=14-2*(i%3);
   shape('fx-pop fx-labeled '+z.type,p,null,135+i*42,z.type==='cost'?'Déclin −'+z.amount+' PV':z.amount?'−'+z.amount+' PV':'⛨ '+z.absorbed+' absorbés');
  });
 }
 if(!opts().sound)return;
 if(phase){note(78,.42,.045,'triangle',0,54);note(204,.38,.02,'sine',.09,130);}
 else if(glow){note(440,.3,.045,'triangle');note(659,.36,.025,'sine',.09);}
 else if(hits.length)note(305,.22,.07,'triangle',0,95);
 else if(evil.some(e=>e.amount))note(117,.24,.055,'triangle',0,60);
 else if(guard.length||evil.some(e=>e.absorbed))note(310,.22,.04,'sine',0,406);
 else if(status.length){note(191,.35,.028,'triangle',0,113);note(257,.33,.016,'sine',.04,160);}
 else note(210,.12,.02);
}
function advanceCombat(n){if(training){tutorAdvance(n);return;}const events=n.events||[],old=lastReport;lastReport=F.report(combat(),n,E.cards);if(!setRun(R.syncCombat(run(),n))){lastReport=old;return;}say(lastReport.title+' : '+lastReport.bits.map(x=>x.label).join('. '));vfx(events);}
function selectCard(uid){
 const s=combat()?.hand.find(c=>c.uid===uid);if(!s||(training&&s.id!==lessons[training.step]?.[0]))return;
 if(selected===uid){selected=null;draw();say('Carte désélectionnée.');return;}
 const p=E.preview(combat(),uid),c=E.cards[s.id];selected=uid;draw();
 $('.hand button[aria-pressed="true"]')?.focus({preventScroll:true});
 say(!p.available?p.reason:c.target?c.name+' sélectionnée. Choisis une cible.':c.name+' sélectionnée. Confirme avec Jouer.');
}
function prepContext(seed='',advanced=false){
 const opt=config();
 return {opt,access:M.clearances(meta()),guardians:R.guardians,adventures:R.adventures,records:meta().records,profile:profile(),deck:R.startingDeckFor(opt),cards:E.cards,seed,advanced,inRun:inRun(),guardianGates,specGates};
}
function prepDraft(){return [$('#seed')?.value||'',Boolean($('#prep-code')?.open)];}
function initial(seed='',advanced=false){dialog('Préparer l’aventure',ArcPrep.render(prepContext(seed,advanced)),'arc-prepare');}
function prepInspect(v){
 const [k,id]=v.split(':'),draft=prepDraft(),x=ArcPrep.inspect(k,id,prepContext(...draft));
 if(!x)return;
 dialog(x.title,x.html,'arc-inspect');
 modalClose=()=>initial(...draft);
 prepBack=draft;
}
let prepBack=['',false];
let importPreview=null;
async function action(a,v){
 switch(a){
 case 'close':modalClose?.();break;case 'home':display('home');break;
 case 'atelier':display('atelier');break;case 'pantheon':display('pantheon');break;
 case 'setguardian':if(configSet('guardian',v))draw();break;
 case 'setspecialty':if(configSet('specialty',v||null))draw();break;
 case 'guardlock':dialog(arcName(v),'<p>'+h(guardianGates[v])+'</p><div class="row">'+button('Voir le Panthéon','pantheon','','primary')+'</div>');break;
 case 'speclock':dialog('Spécialisation verrouillée','<p>'+h(specGates[config().guardian])+'</p><div class="row">'+button('Voir le Panthéon','pantheon','','primary')+'</div>');break;
 case 'unlockcard':{const d=E.cards[v];if(!d)break;const stage=M.cardGroups[0].includes(v)?'Aube retrouvée':'Mémoire des Archives';dialog(d.name,cardDetails(d)+'<p>Réclame le succès « '+h(stage)+' » au Panthéon pour ajouter cette carte aux offres des nouvelles expéditions.</p>'+button('Ouvrir le Panthéon','pantheon','','primary'));break;}
 case 'claim':{const m=M.claim(meta(),profile(),v);if(!m)break;if(commit({...save,meta:m})){draw();say('Récompense réclamée : '+M.defs[v].reward);}break;}
 case 'atelierupgrade':display('run');choicesDialog('upgrade');break;
 case 'collection':display('collection');break;case 'journal':display('journal');break;case 'settings':showOpts();break;case 'filter':category=v;draw();break;
 case 'resume':display('run');break;case 'new':
 if(!inRun()&&!tutorSeen())dialog('Découvrir le combat','<p>Fais un tour guidé pour apprendre à viser, te protéger et repérer le coût en PV. Ça ne modifie pas ta progression.</p><div class="row">'+button('Passer le tuto','trainskip','','quiet')+button('Faire le tutoriel','trainenter','first','primary')+'</div>');else initial();break;
 case 'trainskip':finishTutor();initial();break;case 'trainenter':startTraining(v==='first'?'home':v,v==='first');break;
 case 'trainleave':exitTraining(v==='next');break;case 'aid':aid();break;case 'start':log=[];lastReport=null;setRun(R.create($('#seed')?.value.trim()||undefined,config()));break;
 case 'pause':dialog('Pause','<p>Ton aventure est enregistrée. Elle reprendra au même point.</p><div class="stack">'+button('Reprendre la partie','close','','primary')+button('Options','settings')+button('Aide au combat','aid')+button('Accueil','home')+'</div>');break;
 case 'node':{const n=R.routeChoices(run()).find(z=>z.id===v);if(!n)return;const foes=(n.enemies||[]).map(id=>E.enemies[id]?.name).filter(Boolean);dialog(n.name,'<p>'+h(n.label)+'</p>'+(foes.length?'<p>Adversaires : '+h(foes.join(', '))+'</p>':'')+'<div class="row">'+button('Annuler','close','','quiet')+button('Emprunter cette route','enter',n.id,'primary')+'</div>');break;}
 case 'enter':log=[];lastReport=null;setRun(R.enter(run(),v));break;
 case 'inspect':openPreview('card:'+v);break;case 'deck':showPile('deck');break;case 'pile':showPile(v);break;
 case 'prepset':{const [k,id]=v.split(':'),draft=$('.arc-prep')?prepDraft():prepBack;if(!configSet(k,id)){break;}const scroll=$('.modal')?.scrollTop||0;initial(...draft);$('.modal').scrollTop=scroll;[...overlay.querySelectorAll('[data-act="prepset"]')].find(x=>x.dataset.arg===v)?.focus({preventScroll:true});break;}
 case 'prepinspect':prepInspect(v);break;case 'prepreturn':initial(...prepBack);break;
 case 'selectcard':selectCard(v);break;case 'cancel':selected=null;draw();break;
 case 'handinfo':openPreview('hand:'+v);break;
 case 'preview-info':openPreview(v);break;
 case 'guardianinfo':openPreview('guardian:'+v);break;
 case 'enemyinfo':openPreview('enemydef:'+v);break;
 case 'relicinfo':openPreview('relic:'+v);break;
 case 'reliclist':showRelicList();break;
 case 'ownedrelic':openPreview('relic:'+v);modalClose=showRelicList;break;
 case 'relicoffer':openPreview('relic:'+v,true);break;
 case 'target':if(selected)confirmPlay(selected,Number(v));break;
 case 'enemy':openPreview('enemy:'+v);break;
 case 'request-play':confirmPlay(v,-1);break;
 case 'commitplay':{const [uid,n]=v.split('|');if(uid===selected)advanceCombat(E.play(combat(),uid,Number(n)));break;}
 case 'endturn':if(training?.step===3){training.skipDecline=true;training.step=4;}advanceCombat(E.endTurn(combat()));break;
 case 'handmore':{const hand=$('.hand');if(hand){const end=hand.scrollWidth-hand.clientWidth;hand.scrollTo({left:hand.scrollLeft>=end-3?0:end,behavior:opts().reduced?'instant':'smooth'});say('Main : '+combat().hand.length+' cartes.');}break;}
 case 'combatlog':dialog('Historique du combat','<p>Dernières actions de cette session.</p><ul class="log">'+(log.length?log.slice().reverse().map(x=>'<li>'+h(x)+'</li>').join(''):'<li>Pas encore d’action.</li>')+'</ul>');break;
 case 'rewardcard':cardDialog(E.cards[v],null,'choosereward',v);break;
 case 'eventcard':cardDialog(E.cards[v],null,'chooseeventcard',v);break;
 case 'choosereward':setRun(R.chooseCard(run(),v||null));break;
 case 'chooserelic':setRun(R.chooseRelic(run(),v||null));break;
 case 'chooseeventcard':setRun(R.chooseEvent(run(),'card',v));break;
 case 'eventchoose':setRun(R.chooseEvent(run(),v));break;
 case 'confirm':confirmed(v==='heal'?'Boire à la source':'Se reposer',v==='heal'?'Tu récupères jusqu’à 5 PV.':'Tu récupères jusqu’à 10 PV.','stagecommit',v);break;
 case 'deckaction':choicesDialog(v);break;
 case 'stageitem':{const [ac,uid]=v.split(':'),z=run().deck.find(c=>c.uid===uid);if(!z)break;const c=E.cards[z.id];dialog(ac==='upgrade'?'Améliorer '+c.name:'Retirer '+c.name,cardDetails(c,z)+'<p>'+(ac==='upgrade'?(run().phase==='event'?'Coût : 4 PV. ':'')+'Cette amélioration ne vaut que pour cette aventure.':'Cet exemplaire disparaît uniquement de cette aventure.')+'</p><div class="row">'+button('Annuler','close','','quiet')+button('Confirmer','stagecommit',v,'primary')+'</div>');break;}
 case 'stagecommit':{const [ac,uid]=v.split(':');setRun(run().phase==='sanctuary'?R.sanctuary(run(),ac,uid):R.chooseEvent(run(),ac,uid));break;}
 case 'fullscreen':try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else throw Error();say('Affichage modifié.');}catch{say('Le plein écran n’est pas disponible dans ce navigateur.');dialog('Plein écran','<p>Ce navigateur ne permet pas de passer en plein écran ici. Le jeu reste utilisable.</p>');}break;
 case 'saves':saves();break;case 'export':download('Nocturne-Arcana-sauvegarde.json',R.exportSave(save));say('Export lancé.');break;
 case 'raw':{const raw=R.evidence(storage)||R.rawSave(storage);if(!raw)throw Error('Aucun fichier brut.');download('Nocturne-Arcana-sauvegarde-brute.json',raw);break;}
 case 'import':chooseFile();break;case 'pickfile':$('#importfile')?.click();break;
 case 'applyimport':{if(!importPreview)return;save=R.applyImport(storage,importPreview,{preserveUnreadable:corrupt});importPreview=null;corrupt=false;display(inRun()?'run':'home');say('Sauvegarde importée.');break;}
 case 'backup':showBackup();break;
 case 'restore':save=R.restore(storage);corrupt=false;display(inRun()?'run':'home');say('Copie précédente restaurée.');break;
 }
}
const hoverPreview=ArcPreview.install({describe:describePreview,open:openPreview});
let busy=false;
document.addEventListener('click',async(ev)=>{
 const el=ev.target.closest('button[data-act]');if(!el)return;if(busy||el.disabled)return;if(corrupt&&['home','resume','new'].includes(el.dataset.act))return;
 ensureAudio();music();busy=true;
 try{await action(el.dataset.act,el.dataset.arg);}catch(err){dialog('Action non effectuée','<p>'+h(err.message||'Cette action n’a pas pu aboutir.')+'</p>');}
 finally{busy=false;}
});
document.addEventListener('change',async(ev)=>{
 if(ev.target.dataset.option){const p=R.updateOptions(profile(),{[ev.target.dataset.option]:ev.target.checked});if(commit({...save,profile:p})){draw();showOpts();}return;}
 if(ev.target.id==='importfile'&&ev.target.files[0]){try{const file=ev.target.files[0];if(file.size>128*1024)throw Error('Ce fichier dépasse la limite de 128 Ko.');importPreview=R.previewImport(await file.text());confirmed('Confirmer le remplacement','Le fichier contient '+importPreview.profile.played+' aventure(s) et '+(importPreview.run?'une aventure à l’étape '+importPreview.run.depth+'/7.':'aucune aventure en cours.')+(corrupt?' Le fichier illisible sera conservé à part.':' La copie précédente est conservée.'),'applyimport','');}catch(err){importPreview=null;dialog('Import refusé','<p>'+h(err.message)+'</p><p>La sauvegarde locale est inchangée.</p>');}}
});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){if(!overlay.hidden){modalClose?.();ev.preventDefault();}else if(selected){selected=null;draw();ev.preventDefault();}else if(view==='training'){exitTraining(false);ev.preventDefault();}else if(view==='run'){action('pause','');ev.preventDefault();}}else if(ev.key==='Tab'&&!overlay.hidden){const els=[...overlay.querySelectorAll('button:not(:disabled),input:not(:disabled):not([hidden]),summary')].filter(e=>e.getClientRects().length);if(!els.length)return;if(ev.shiftKey&&(document.activeElement===els[0]||document.activeElement===$('.modal'))){ev.preventDefault();els.at(-1).focus();}else if(!ev.shiftKey&&document.activeElement===els.at(-1)){ev.preventDefault();els[0].focus();}}});
draw();
})();
