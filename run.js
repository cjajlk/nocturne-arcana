/* Nocturne Arcana V1 — routes et stockage local, sans accès réseau. */
(function (root, factory) {
  const common = typeof module === 'object' && module.exports;
  const api = factory(
    () => root.ArcEngine || (common ? require('./engine.js') : undefined),
    () => root.ArcMeta || (common ? require('./meta.js') : undefined)
  );
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ArcRun = api;
})(typeof globalThis === 'object' ? globalThis : this, function (engine, meta) {
  'use strict';
  const VERSION = 1, FORMAT = 'nocturne-arcana', RULES = 'arcana-v1';
  const KEY = 'cjajlk.nocturneArcana.save.v1', BACKUP = KEY + '.previous', EVIDENCE = KEY + '.unreadable';
  const MAX_SAVE = 128 * 1024, MAX_HP = 40, MAX_DECK = 18, MIN_DECK = 6;
  // Figer ces listes : ajouter une carte au catalogue ne doit jamais changer une offre sauvegardée.
  const BASE_CARDS=Object.freeze(['AST','VEI','OMB'].flatMap(prefix=>Array.from({length:8},(_,i)=>prefix+'0'+(i+1))));
  const EXTRA_CARDS=Object.freeze(['AST09','AST10','VEI09','VEI10','OMB09','OMB10']);
  const BASE_RELICS=Object.freeze(['lentille','sceau','eclat']);
  const NEW_RELICS=Object.freeze(['compas','encrier']);
  const phases = ['map','combat','reward','relic','sanctuary','event','won','lost'];
  const options = Object.freeze({music:true,sound:true,reduced:false,fast:false,damage:true});
  const events = Object.freeze({
    autel:{name:'Autel de brume',description:'Dépense 4 PV pour améliorer une carte, ou repars.'},
    source:{name:'Source lunaire',description:'Récupère 5 PV ou retire une carte de cette aventure.'},
    echo:{name:'Écho des Veilleurs',description:'Choisis une carte parmi trois, ou ignore cette offre.'}
  });
  const relics = Object.freeze({
    lentille:{name:'Lentille lunaire',description:'Première carte jouée en Pleine Lune du combat : +2 dégâts si elle inflige des dégâts ciblés.'},
    sceau:{name:'Sceau de garde',description:'Au premier tour de chaque combat : +3 Bouclier.'},
    eclat:{name:'Éclat de l’aurore',description:'Une fois par combat : récupère 3 PV à la première fin de tour sous 15 PV, si tu es encore en vie.'},
    compas:{name:'Compas des Marges',description:'Au premier tour : pioche une carte si l’ouverture ne contient aucune carte à 0 Éther.'},
    encrier:{name:'Encrier d’Obsidienne',description:'En Pleine Lune, +1 Corrosion si ta carte ciblée pose de la Corrosion sur un ennemi qui possède du Bouclier.'}
  });
  const titles = Object.freeze({
    rayon:{name:'Premier Rayon',description:'Terminer une aventure.'},
    cycle:{name:'Maître du Cycle',description:'Gagner un combat avec au moins 3 Éclats.'},
    gardien:{name:'Gardien Inébranlable',description:'Vaincre un boss avec au moins 30 PV.'},
    brume:{name:'Tisseur de Brume',description:'Vaincre 5 ennemis grâce au tic de Corrosion.'},
    intacte:{name:'Aube Intacte',description:'Gagner une aventure sans perdre de PV, même en Déclin.'}
  });
  const configure=(name,description,from,to)=>Object.freeze({name,description,from,to});
  const guardian=(name,description,art,deck,specialties)=>Object.freeze({name,description,art,deck:deck&&Object.freeze(deck),specialties:Object.freeze(specialties)});
  const guardians=Object.freeze({
    aube:guardian('Gardien de l’Aube','Frappe et défends-toi à rythme égal : un premier deck flexible.','guardian',null,{
      impulsion:configure('Impulsion solaire','Un Éclat Solaire devient Sillage : plus de pioche, moins de dégâts immédiats.','AST01','AST06'),
      bastion:configure('Garde de l’Aube','Un Rempart de Basalte devient Bastion Nocturne : le Bouclier tient mieux, au prix d’un coût accru.','VEI01','VEI03')
    }),
    nacre:guardian('Sentinelle de Nacre','Absorbe les frappes, puis punis l’ennemi avec Miroir de Lune et Contre-Lumière.','nacre',
      ['AST01','AST01','AST01','VEI01','VEI01','VEI01','VEI01','VEI04','VEI05','VEI07'],{
      riposte:configure('Riposte de Nacre','Le Serment du Guet devient Balise du Phare : tu perds une pose gratuite pour préparer la riposte.','VEI05','VEI02'),
      opaline:configure('Garde opaline','Un Éclat Solaire devient Bouclier de Verre : davantage de Bouclier, moins de dégâts directs.','AST01','VEI06')
    }),
    crepuscule:guardian('Tisseuse du Crépuscule','Laisse la Corrosion s’accumuler et garde ton Éther pour contrôler le tempo.','crepuscule',
      ['AST01','AST01','AST01','VEI01','VEI01','VEI01','AST03','OMB02','OMB01','OMB05'],{
      brume:configure('Contrat de Brume','Un Éclat Solaire devient Nuit Persistante : menace durable, coût plus lourd.','AST01','OMB07'),
      etreinte:configure('Étreinte vive','Le Sceau Fragile devient Étreinte du Crépuscule : des dégâts immédiats, mais une carte gratuite de moins.','OMB05','OMB08')
    })
  });
  const adventures=Object.freeze({
    eclipse:Object.freeze({name:'Seuil de l’Éclipse',description:'Des clairières aux ruines astrales, affronte le Régent et ses ombres.',art:'eclipse'}),
    archives:Object.freeze({name:'Archives Crépusculaires',description:'Des salles d’encre aux lectures interdites, affronte l’Archiviste du Seuil.',art:'archives'})
  });
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const object = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const integer = (v, min=0, max=Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && v >= min && v <= max;
  const check = (v, message='Sauvegarde incompatible ou incomplète.') => { if (!v) throw new Error(message); };
  const clone = v => JSON.parse(JSON.stringify(v));
  const finished = r => r && ['won','lost'].includes(r.phase);
  const cardTable = () => { const E = engine(); check(E && E.cards, 'Le moteur de jeu est indisponible.'); return E.cards; };
  const isCard = id => typeof id === 'string' && own(cardTable(),id);
  const isRelic = id => typeof id === 'string' && own(relics,id);
  const unique = a => [...new Set(a)];
  const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
  const uidOk = v => (typeof v === 'string' && /^[a-zA-Z0-9._:-]{1,48}$/.test(v)) || integer(v,0,1000000000);

  function hash(seed) {
    const s = String(seed);
    let h = 2166136261;
    for (let i=0;i<s.length;i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function random(seed,salt) {
    let v = hash(String(seed) + '|' + salt) || 0xa5815c73;
    return function () {
      v ^= v << 13; v ^= v >>> 17; v ^= v << 5;
      return (v >>> 0) / 4294967296;
    };
  }
  function sample(list, n, rand) {
    const a = [...list];
    for (let i=a.length-1;i>0;i--) {
      const j = Math.floor(rand() * (i+1)); [a[i],a[j]] = [a[j],a[i]];
    }
    return a.slice(0,n);
  }
  function makeRoutes(seed) {
    const rd = random(seed,'route-v1');
    const pick = a => a[Math.floor(rd()*a.length)];
    const node = (d,x,type,name,scene,enemies=[],event) => {
      const n = {id:'arc-'+d+'-'+x,depth:d,type,name,label:name,scene,enemies,next:[]};
      if (event) n.event=event;
      return n;
    };
    const battle = (d,x,name,scene,foes) => node(d,x,'combat',name,scene,foes);
    const vEvents = sample(Object.keys(events),2,rd);
    const routes = [
      [battle(1,0,'Clairière céleste','clearing',['murmure']),battle(1,1,'Lisière voilée','clearing',['sentinelle'])],
      [node(2,0,'sanctuary','Havre des astres','sanctuary'),battle(2,1,'Vestiges mouvants','sanctuary',[pick(['spectre','sentinelle','tisseur'])])],
      [battle(3,0,'Cloître suspendu','sanctuary',[pick(['chasseur','sentinelle'])]),
       battle(3,1,'Jardin des reflets','clearing',['murmure',pick(['murmure','spectre'])])],
      [battle(4,0,'Arcades muettes','sanctuary',[pick(['tisseur','spectre','chasseur'])]),
       node(4,1,'elite','Colosse crépusculaire','eclipse',['colosse'])],
      [node(5,0,'event',events[vEvents[0]].name,'sanctuary',[],vEvents[0]),
       battle(5,1,'Veille des ombres','eclipse',[pick(['tisseur','chasseur']),'murmure']),
       node(5,2,'event',events[vEvents[1]].name,'eclipse',[],vEvents[1])],
      [node(6,0,'sanctuary','Dernier sanctuaire','sanctuary')],
      [node(7,0,'boss','Seuil de l’éclipse','eclipse',['regent'])]
    ];
    // Des branches se rejoignent : à la profondeur 4, aucun choix précédent n'enferme face à l'élite.
    routes.forEach((row,i)=>row.forEach((n,x)=>{
      const next = routes[i+1] || [];
      n.next = (next.length===3 ? (x===0 ? next.slice(0,2) : next.slice(1)) : next).map(k=>k.id);
    }));
    return routes;
  }
  function configuredRoutes(seed,config) {
    if (!config || config.adventure==='eclipse' && config.mode==='normal') return makeRoutes(seed);
    const archive=config.adventure==='archives', expert=config.mode==='expert';
    const rd=random(seed,'route-v13|'+config.adventure+'|'+config.mode);
    const pick=a=>a[Math.floor(rd()*a.length)];
    const node=(depth,x,type,name,scene,enemies=[],event)=>{
      const n={id:(archive?'arch':'arc-ex')+'-'+depth+'-'+x,depth,type,name,label:name,scene,enemies,next:[]};
      if(event) n.event=event;
      return n;
    };
    const battle=(d,x,name,scene,foes)=>node(d,x,'combat',name,scene,foes);
    const es=sample(Object.keys(events),2,rd);
    const E=archive?'archives':'eclipse', S=archive?'archives':'sanctuary', C=archive?'archives':'clearing';
    let rows;
    if(archive) {
      rows=[
        [battle(1,0,'Porche des Marges',C,['lithophage']),battle(1,1,'Écritoire du Garde',C,[expert?'vigie':'murmure'])],
        [node(2,0,'sanctuary','Lampe de Relecture',S),battle(2,1,'Rayonnages Perfides',S,expert?['lithophage','murmure']:['vigie'])],
        [battle(3,0,'Galerie des Sceaux',S,expert?['vigie','lithophage']:[pick(['lithophage','vigie'])]),battle(3,1,'Coursive de Craie',S,expert?['vigie','spectre']:['lithophage','murmure'])],
        [battle(4,0,'Registre Fissuré',S,expert?['vigie','chasseur']:['vigie','murmure']),node(4,1,'elite','Colosse du Dépôt',E,expert?['colosse','murmure']:['colosse'])],
        [node(5,0,'event',events[es[0]].name,S,[],es[0]),battle(5,1,'Réserve des Encres',E,expert?['tisseur','lithophage']:['lithophage','vigie']),node(5,2,'event',events[es[1]].name,E,[],es[1])],
        [node(6,0,'sanctuary','Repos du Copiste',S)], [node(7,0,'boss','Livre du Seuil',E,expert?['archiviste','lithophage']:['archiviste'])]
      ];
    } else {
      rows=[
        [battle(1,0,'Clairière assiégée',C,['spectre']),battle(1,1,'Lisière des griffes',C,['chasseur'])],
        [node(2,0,'sanctuary','Havre des astres',S),battle(2,1,'Vestiges dédoublés',S,['sentinelle','murmure'])],
        [battle(3,0,'Cloître déchiré',S,['spectre',pick(['murmure','sentinelle'])]),battle(3,1,'Jardin des embuscades',C,['chasseur','murmure'])],
        [battle(4,0,'Arcades en alerte',S,['tisseur',pick(['murmure','sentinelle'])]),node(4,1,'elite','Colosse et son guetteur',E,['colosse','murmure'])],
        [node(5,0,'event',events[es[0]].name,S,[],es[0]),battle(5,1,'Ombres de la Veille',E,['chasseur','spectre']),node(5,2,'event',events[es[1]].name,E,[],es[1])],
        [node(6,0,'sanctuary','Dernier sanctuaire',S)], [node(7,0,'boss','Régent escorté',E,['regent','sentinelle'])]
      ];
    }
    rows.forEach((row,i)=>row.forEach((n,x)=>{
      const next=rows[i+1]||[];
      n.next=(next.length===3?(x===0?next.slice(0,2):next.slice(1)):next).map(k=>k.id);
    }));
    return rows;
  }
  function cleanVariant({guardian='aube',adventure='eclipse',mode='normal',pool=[],specialty=null}={}) {
    check(typeof guardian==='string' && own(guardians,guardian),'Gardien inconnu.');
    check(typeof adventure==='string' && own(adventures,adventure),'Aventure inconnue.');
    check(mode==='normal'||mode==='expert','Mode inconnu.');
    check(okList(pool,0,EXTRA_CARDS.length,id=>EXTRA_CARDS.includes(id)),'Réserve de cartes invalide.');
    check(specialty===null || typeof specialty==='string' && own(guardians[guardian].specialties,specialty),'Spécialité incompatible avec ce gardien.');
    return {guardian,adventure,mode,pool:[...pool].sort(),specialty};
  }
  function deckFor(guardianId='aube',specialty=null) {
    const config=cleanVariant({guardian:guardianId,specialty});
    const E=engine(), g=guardians[config.guardian];
    check(E && typeof E.startingDeck === 'function','Le moteur de jeu est indisponible.');
    const deck=g.deck ? g.deck.map((id,i)=>({id,uid:'c'+(i+1),upgraded:false})) : E.startingDeck();
    if(config.specialty){
      const swap=g.specialties[config.specialty], i=deck.findIndex(x=>x.id===swap.from);
      check(i!==-1 && isCard(swap.to),'La spécialité ne peut pas être appliquée.');
      deck[i].id=swap.to;
    }
    return deck;
  }
  function startingDeckFor({guardian='aube',specialty=null}={}) { return deckFor(guardian,specialty); }
  function inputSeed(seed) {
    if (seed === undefined || seed === null || String(seed).trim() === '') return Math.floor(Math.random()*4294967296).toString(36);
    check(typeof seed === 'string' || typeof seed === 'number', 'Graine invalide.');
    const s=String(seed).trim(); check(s.length<=48 && !/[\x00-\x1f\x7f]/.test(s), 'Graine invalide.'); return s;
  }
  function create(seed, config={}) {
    const {now=Date.now(),id}=config;
    const variant=['guardian','adventure','mode','pool','specialty'].some(k=>own(config,k)) ? cleanVariant(config) : null;
    seed = inputSeed(seed);
    check(integer(now,0,8640000000000000),'Date de départ invalide.');
    const deck=variant ? startingDeckFor(variant) : deckFor();
    const runId=id || ('run-'+ now.toString(36) + '-' + Math.floor(Math.random()*4294967296).toString(36));
    check(uidOk(runId) && typeof runId==='string','Identifiant d’aventure invalide.');
    return {rules:RULES,id:runId,seed,depth:0,hp:MAX_HP,deck,relics:[],phase:'map',routes:configuredRoutes(seed,variant),node:null,combat:null,choices:[],
      path:[],decisions:[],discovered:unique(deck.map(c=>c.id)),startedAt:now,endedAt:null,
      stats:{glows:0,corrosionKills:0,damageTaken:0,farthestCombat:0,cycleCombatWon:false,turns:0},...(variant?{variant}:{})};
  }
  function routeChoices(run) {
    if (run.phase!=='map' || run.depth>=7) return [];
    return run.routes[run.depth].filter(n=>!run.node || run.node.next.includes(n.id));
  }
  function offer(run,kind,count,excluded=[]) {
    const keys=kind==='card' ? [...BASE_CARDS,...(run.variant?.pool||[])] : [...BASE_RELICS,...(run.variant?NEW_RELICS:[])];
    const salt=kind+'|'+run.path.join('/')+'|'+run.decisions.map(d=>JSON.stringify(d)).join('/');
    return sample(keys.filter(id=>!excluded.includes(id)).sort(),count,random(run.seed,salt));
  }
  function discover(run, updates) { run.discovered=unique([...run.discovered,...updates]); }
  function stepMap(run) { run.phase='map'; run.choices=[]; return run; }
  function enter(before, nodeId) {
    const id=typeof nodeId==='object' && nodeId ? nodeId.id : nodeId;
    const run=clone(before), n=routeChoices(run).find(x=>x.id===id);
    check(n, 'Ce nœud n’est pas accessible.');
    run.node=clone(n); run.path.push(n.id); run.depth=n.depth; run.choices=[];
    if (n.type==='sanctuary') run.phase='sanctuary';
    else if (n.type==='event') {
      run.phase='event';
      if (n.event==='echo') {
        run.choices=offer(run,'card',3); discover(run,run.choices);
      }
    } else {
      run.combat=engine().startCombat(run.deck,n.enemies,{hp:run.hp,seed:hash(run.seed+'|'+run.path.join('/')+'|combat-v1'),relics:run.relics});
      run.stats.farthestCombat = Math.max(run.stats.farthestCombat,run.depth);
      run.stats.turns++;
      run.phase='combat';
    }
    return run;
  }
  function syncCombat(before,state,{now=Date.now()}={}) {
    check(before.phase==='combat' && before.combat, 'Aucun combat actif.');
    check(object(state) && ['playing','won','lost'].includes(state.status) && integer(state.hp,0,MAX_HP),'État de combat invalide.');
    const run=clone(before), old=before.combat, a=old.stats || {}, b=state.stats || {};
    const delta=(key)=>Math.max(0,(b[key]||0)-(a[key]||0));
    run.stats.glows += delta('glows');
    run.stats.corrosionKills += delta('corrosionKills');
    run.stats.damageTaken += state.stats ? delta('hpLost') : Math.max(0,old.hp-state.hp);
    run.stats.turns += Math.max(0,(state.turn||0)-(old.turn||0));
    run.combat=clone(state); run.hp=state.hp;
    if (state.status==='playing') return run;
    if (state.status==='won' && (b.glows||0)>=3) run.stats.cycleCombatWon=true;
    if (state.status==='lost' || run.node.type==='boss') {
      run.phase=state.status;
      run.endedAt=Math.max(run.startedAt,integer(now,0,8640000000000000)?now:run.startedAt);
      return run;
    }
    run.combat=null; run.phase='reward'; run.choices=offer(run,'card',3);
    discover(run,run.choices);
    return run;
  }
  function deckAction(run,action,uid) {
    const i=run.deck.findIndex(c=>String(c.uid)===String(uid));
    check(i!==-1, 'Carte introuvable.');
    if (action==='remove') {
      check(run.deck.length>MIN_DECK, 'Le deck doit conserver au moins 6 cartes.'); run.deck.splice(i,1);
    } else {
      check(!run.deck[i].upgraded, 'Cet exemplaire est déjà amélioré.'); run.deck[i].upgraded=true;
    }
  }
  function record(run,action,value=null) { run.decisions.push({node:run.node.id,action,value}); }
  function acceptCard(run,id) {
    check(id===null || run.choices.includes(id), 'Cette carte n’est pas proposée.');
    if (id!==null) {
      check(run.deck.length<MAX_DECK, 'Deck complet : ignore cette récompense.');
      run.deck.push({id,uid:'reward-'+run.depth+'-'+run.decisions.length,upgraded:false});
    }
  }
  function chooseCard(before,id=null) {
    check(before.phase==='reward','Il n’y a plus de récompense à réclamer.');
    const run=clone(before); acceptCard(run,id); record(run,'card',id);
    if (run.node.type==='elite' && run.relics.length<2) {
      run.choices=offer(run,'relic',2,run.relics); run.phase='relic'; return run;
    }
    return stepMap(run);
  }
  function chooseRelic(before,id=null) {
    check(before.phase==='relic', 'Il n’y a plus de relique à réclamer.');
    const run=clone(before);
    if (id!==null) { check(run.choices.includes(id) && !run.relics.includes(id) && run.relics.length<2,'Cette relique n’est pas proposée.'); run.relics.push(id); }
    record(run,'relic',id); return stepMap(run);
  }
  function sanctuary(before,action,uid) {
    check(before.phase==='sanctuary','Le sanctuaire est inaccessible.');
    const run=clone(before);
    if (action==='rest') run.hp=Math.min(MAX_HP,run.hp+10);
    else if (action==='upgrade' || action==='remove') deckAction(run,action,uid);
    else check(false,'Choix de sanctuaire invalide.');
    record(run,action,action==='rest'?null:uid); return stepMap(run);
  }
  function chooseEvent(before,action,arg=null) {
    check(before.phase==='event','Il n’y a plus de choix ici.');
    const run=clone(before), kind=run.node.event;
    if (kind==='autel' && action==='upgrade') {
      check(run.hp>4,'Pas assez de PV pour accepter sans mourir.');
      deckAction(run,'upgrade',arg); run.hp-=4; run.stats.damageTaken+=4;
    } else if (kind==='source' && action==='heal') run.hp=Math.min(MAX_HP,run.hp+5);
    else if (kind==='source' && action==='remove') deckAction(run,'remove',arg);
    else if (kind==='echo' && action==='card') acceptCard(run,arg);
    else check(action==='leave' && (kind==='autel' || kind==='echo'), 'Choix d’événement invalide.');
    record(run,'event:'+action,arg); return stepMap(run);
  }
  function blankProfile() {
    return {played:0,wins:0,bestMs:null,farthest:0,discovered:[],titles:[],corrosionKills:0,options:{...options},lastFinished:null,finishedIds:[]};
  }
  function finishProfile(profile,run) {
    check(finished(run),'Cette aventure n’est pas terminée.');
    const p=clone(profile||blankProfile());
    if (p.finishedIds.includes(run.id)) return p;
    const win=run.phase==='won', current=p.titles;
    p.played++; if (win) p.wins++;
    if (win && run.endedAt!==null) {
      const t=Math.max(0,run.endedAt-run.startedAt);
      p.bestMs=p.bestMs===null?t:Math.min(p.bestMs,t);
    }
    p.farthest=Math.max(p.farthest,run.stats.farthestCombat);
    p.discovered=unique([...p.discovered,...run.discovered]);
    p.corrosionKills+=run.stats.corrosionKills;
    p.titles=unique([...current,'rayon',
      ...(run.stats.cycleCombatWon?['cycle']:[]),
      ...(win && run.hp>=30?['gardien']:[]),
      ...(p.corrosionKills>=5?['brume']:[]),
      ...(win && run.stats.damageTaken===0?['intacte']:[])]);
    p.lastFinished=run.id; p.finishedIds=[...p.finishedIds,run.id].slice(-64);
    return p;
  }
  function updateOptions(profile,patch) {
    const p=clone(profile);
    for(const k of Object.keys(options)) if(typeof patch[k]==='boolean') p.options[k]=patch[k];
    return p;
  }
  function blankSave() {
    return {format:FORMAT,version:VERSION,rules:RULES,revision:0,run:null,profile:blankProfile()};
  }
  function exactKeys(v, keys) {
    return object(v) && Object.keys(v).length===keys.length && keys.every(k=>own(v,k));
  }
  function okList(v, min, max, pred, clean=true) {
    return Array.isArray(v) && v.length>=min && v.length<=max && v.every(pred) && (!clean || unique(v).length===v.length);
  }
  function validateDeck(d, lo, hi) {
    return Array.isArray(d) && d.length>=lo && d.length<=hi &&
      d.every(c=>exactKeys(c,['id','uid','upgraded']) && isCard(c.id) && typeof c.uid==='string' && uidOk(c.uid) && typeof c.upgraded==='boolean') &&
      unique(d.map(c=>c.uid)).length===d.length;
  }
  function profileValid(p) {
    return exactKeys(p,['played','wins','bestMs','farthest','discovered','titles','corrosionKills','options','lastFinished','finishedIds']) &&
      integer(p.played,0,1000000000) && integer(p.wins,0,p.played) &&
      (p.bestMs===null || integer(p.bestMs,0,8640000000000000)) && (p.bestMs===null)===(p.wins===0) &&
      integer(p.farthest,0,7) && integer(p.corrosionKills,0,1000000000) &&
      okList(p.discovered,0,BASE_CARDS.length+EXTRA_CARDS.length,isCard) && okList(p.titles,0,5,x=>typeof x==='string' && own(titles,x)) &&
      exactKeys(p.options,Object.keys(options)) && Object.values(p.options).every(x=>typeof x==='boolean') &&
      okList(p.finishedIds,0,64,x=>typeof x==='string' && uidOk(x)) &&
      p.lastFinished===(p.finishedIds.length?p.finishedIds[p.finishedIds.length-1]:null);
  }
  function validateIntent(i) {
    if (i===null) return true;
    if (!object(i) || typeof i.label!=='string' || i.label.length>120) return false;
    switch(i.type) {
      case 'attack': return integer(i.damage,0,1000) && integer(i.hits,1,16) &&
        ['bonusIfShielded','reductionIfCorroded','prepareShield'].every(k=>i[k]===undefined || integer(i[k],0,5)) &&
        (i.condition===undefined || typeof i.condition==='string' && i.condition.length<=120);
      case 'guard': return integer(i.shield,0,1000);
      case 'ether': return integer(i.shield,0,1000) && (i.etherLoss===undefined || integer(i.etherLoss,1,4));
      case 'summon': return integer(i.damage,0,1000);
      case 'phase': return typeof i.condition==='string' && i.condition.length<=120;
      default: return false;
    }
  }
  function validateCombat(c, run) {
    if (!object(c) || !['playing','won','lost'].includes(c.status) ||
        c.status!==(run.phase==='combat'?'playing':run.phase) ||
        !integer(c.rng,1,0xffffffff) || c.hp!==run.hp || c.maxHp!==40 ||
        !integer(c.turn,1,1000000) || !integer(c.ether,0,5) ||
        !integer(c.maxEther,1,5) || c.ether>c.maxEther || !integer(c.played,0,12) ||
        !integer(c.shield,0,1024) || !integer(c.discount,0,1) || !integer(c.riposte,0,128) ||
        !integer(c.etherPenalty,0,4) || !Number.isFinite(c.keep) || c.keep<0 || c.keep>1 ||
        ![c.lensUsed,c.healUsed,c.riposteUsed].every(x=>typeof x==='boolean') ||
        !integer(c.enemySeq,1,1000000) || !Array.isArray(c.events) || c.events.length>128 ||
        !c.events.every(x=>object(x) && typeof x.type==='string' && x.type.length<40) ||
        !same(c.relics,run.relics) || !exactKeys(c.stats,['glows','corrosionKills','hpLost']) ||
        !Object.values(c.stats).every(x=>integer(x,0,1000000000))) return false;
    if (!validateDeck(c.hand,0,8) || !validateDeck(c.draw,0,18) || !validateDeck(c.discard,0,18)) return false;
    const all=[...c.hand,...c.draw,...c.discard];
    if (!validateDeck(all,run.deck.length,run.deck.length) || !all.every(x=>run.deck.some(y=>x.uid===y.uid && x.id===y.id && x.upgraded===y.upgraded))) return false;
    const E=engine();
    if (!Array.isArray(c.enemies) || c.enemies.length<1 || c.enemies.length>6 ||
        !c.enemies.every(x=>object(x) && typeof x.uid==='string' && uidOk(x.uid) &&
          typeof x.id==='string' && own(E.enemies,x.id) && x.name===E.enemies[x.id].name &&
          integer(x.maxHp,1,10000) && integer(x.hp,0,x.maxHp) && integer(x.shield,0,1024) &&
          integer(x.weak,0,5) && integer(x.corrosion,0,12) && integer(x.step,0,1000000) &&
          integer(x.phase,1,2) && typeof x.pendingPhase==='boolean' && validateIntent(x.intent) &&
          (x.hp===0 || x.intent!==null || c.status!=='playing'))) return false;
    const live=c.enemies.filter(x=>x.hp>0).length;
    return unique(c.enemies.map(x=>x.uid)).length===c.enemies.length && live<=3 &&
      (c.status==='won'? live===0 && c.hp>0 : c.status==='lost'? c.hp===0 : live>0 && c.hp>0);
  }
  function runValid(run) {
    const keys=['rules','id','seed','depth','hp','deck','relics','phase','routes','node','combat','choices',
                'path','decisions','discovered','startedAt','endedAt','stats'];
    if (!object(run) || !exactKeys(run,own(run,'variant')?[...keys,'variant']:keys)) return false;
    let variant=null;
    if(own(run,'variant')){
      if(!exactKeys(run.variant,['guardian','adventure','mode','pool','specialty'])) return false;
      try { variant=cleanVariant(run.variant); } catch { return false; }
      if(!same(run.variant.pool,variant.pool)) return false;
    }
    if (run.rules!==RULES || typeof run.id!=='string' || !uidOk(run.id) ||
        typeof run.seed!=='string' || run.seed.length<1 || run.seed.length>48 || /[\x00-\x1f\x7f]/.test(run.seed) ||
        !integer(run.depth,0,7) || !integer(run.hp,0,MAX_HP) ||
        !integer(run.startedAt,0,8640000000000000) || (run.endedAt!==null && !integer(run.endedAt,run.startedAt,8640000000000000)) ||
        !phases.includes(run.phase) || !validateDeck(run.deck,MIN_DECK,MAX_DECK) || !okList(run.relics,0,2,id=>isRelic(id)&&(variant||BASE_RELICS.includes(id))) ||
        !okList(run.path,run.depth,run.depth,x=>typeof x==='string' && uidOk(x)) || !okList(run.discovered,0,BASE_CARDS.length+EXTRA_CARDS.length,isCard)) return false;
    const generated=configuredRoutes(run.seed,variant);
    if (!same(generated,run.routes)) return false;
    let last=null;
    for (let i=0;i<run.path.length;i++) {
      const current=generated[i].find(x=>x.id===run.path[i]);
      if (!current || (last && !last.next.includes(current.id))) return false;
      last=current;
    }
    if (!same(last,run.node) || (finished(run)!==(run.endedAt!==null)) ||
        (run.hp===0)!==(run.phase==='lost') || (run.phase==='won' && run.depth!==7)) return false;
    if (!exactKeys(run.stats,['glows','corrosionKills','damageTaken','farthestCombat','cycleCombatWon','turns']) ||
        !['glows','corrosionKills','damageTaken','turns'].every(k=>integer(run.stats[k],0,1000000000)) ||
        !integer(run.stats.farthestCombat,0,run.depth) || typeof run.stats.cycleCombatWon!=='boolean') return false;
    if (!okList(run.decisions,0,8,d=>exactKeys(d,['node','action','value']) && run.path.includes(d.node) &&
        ['card','relic','rest','upgrade','remove','event:upgrade','event:heal','event:remove','event:card','event:leave'].includes(d.action) &&
        (d.value===null || uidOk(d.value)),false)) return false;
    if (unique(run.decisions.map(d=>d.node+':'+d.action)).length!==run.decisions.length) return false;
    if (run.phase==='combat' || finished(run)) {
      if (!run.node || !['combat','elite','boss'].includes(run.node.type) || !validateCombat(run.combat,run)) return false;
    } else if (run.combat!==null) return false;
    if (run.phase==='sanctuary' && (!run.node || run.node.type!=='sanctuary')) return false;
    if (run.phase==='event' && (!run.node || run.node.type!=='event')) return false;
    if (run.phase==='reward' && (!run.node || !['combat','elite'].includes(run.node.type))) return false;
    if (run.phase==='relic' && (!run.node || run.node.type!=='elite' || run.relics.length>=2)) return false;
    if (run.phase==='map' && run.depth>=7) return false;
    if (run.phase==='reward' || (run.phase==='event' && run.node.event==='echo')) return same(run.choices,offer(run,'card',3));
    if (run.phase==='relic') return same(run.choices,offer(run,'relic',2,run.relics));
    return Array.isArray(run.choices) && run.choices.length===0;
  }
  function validate(value) {
    check(object(value) && value.format===FORMAT,'Ce fichier n’est pas une sauvegarde Nocturne Arcana.');
    check(value.version===VERSION && value.rules===RULES,'Version de sauvegarde non prise en charge. L’original est conservé.');
    const keys=['format','version','rules','revision','run','profile'], hasMeta=own(value,'meta');
    check(exactKeys(value,hasMeta?[...keys,'meta']:keys) &&
      (!hasMeta || meta()?.valid?.(value.meta)===true) && integer(value.revision,0,Number.MAX_SAFE_INTEGER-1) && profileValid(value.profile) &&
      (value.run===null || runValid(value.run)), 'La sauvegarde contient des données incohérentes.');
    return value;
  }
  function validateText(raw) {
    check(typeof raw==='string' && raw.length>0 && raw.length<=MAX_SAVE,'Fichier de sauvegarde vide ou trop volumineux.');
    let value; try { value=JSON.parse(raw); } catch { throw new Error('Le fichier de sauvegarde est illisible.'); }
    return validate(value);
  }
  const getStore = s => s??globalThis.localStorage;
  function load(storage) {
    const raw=getStore(storage).getItem(KEY);
    return raw===null?blankSave():validateText(raw);
  }
  function backup(storage) {
    const raw=getStore(storage).getItem(BACKUP);
    return raw===null?null:validateText(raw);
  }
  function rawSave(storage) { return getStore(storage).getItem(KEY); }
  function evidence(storage) { return getStore(storage).getItem(EVIDENCE); }
  function exportSave(save) { return JSON.stringify(validate(save),null,2); }
  function previewImport(json) { return validateText(json); }
  function write(storage,next) {
    const payload=JSON.stringify(validate(next));
    check(payload.length<=MAX_SAVE,'La sauvegarde dépasse la taille maximale.');
    storage.setItem(KEY,payload);
    return next;
  }
  function commit(storage, save) {
    const s=getStore(storage), raw=s.getItem(KEY), old=raw===null?blankSave():validateText(raw);
    validate(save);
    check(old.revision===save.revision,'Sauvegarde modifiée ailleurs : recharge avant de continuer.');
    const next=clone(save); next.revision=old.revision+1;
    // Le format est validé avant de toucher la copie de secours.
    validate(next);
    if (raw!==null) s.setItem(BACKUP,raw);
    return write(s,next);
  }
  function applyImport(storage, candidate, {preserveUnreadable=false}={}) {
    const s=getStore(storage), valid=typeof candidate==='string'?previewImport(candidate):validate(candidate);
    const raw=s.getItem(KEY); let old;
    try { old=raw===null?blankSave():validateText(raw); }
    catch (error) {
      // Only an explicit recovery confirmation can replace an unreadable primary.
      if (!preserveUnreadable) throw error;
      let priorRevision=0;
      try { priorRevision=backup(s)?.revision || 0; } catch {}
      const next={...clone(valid),revision:priorRevision+1};
      validate(next);
      s.setItem(EVIDENCE,raw);
      return write(s,next); // The existing valid backup is not touched.
    }
    const next=clone(valid);
    return commit(s,{...next,revision:old.revision});
  }
  function restore(storage) {
    const s=getStore(storage), previous=backup(s);
    check(previous,'Aucune copie de secours valide.');
    const raw=s.getItem(KEY);
    if (raw===null) return applyImport(s,previous);
    let primary; try { primary=validateText(raw); } catch { s.setItem(EVIDENCE,raw); }
    if (primary) return applyImport(s,previous);
    return write(s,{...clone(previous),revision:previous.revision+1});
  }
  return Object.freeze({VERSION,FORMAT,RULES,KEY,BACKUP,EVIDENCE,events,relics,titles,options,guardians,adventures,BASE_CARDS,EXTRA_CARDS,deckFor,startingDeckFor,create,routeChoices,enter,syncCombat,
    chooseCard,chooseRelic,sanctuary,chooseEvent,blankProfile,finishProfile,updateOptions,blankSave,load,backup,rawSave,
    evidence,commit,previewImport,applyImport,exportSave,restore,validate});
});
