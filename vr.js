/* Victory Road: a club you keep, on its own screen under the Road tab.
   Pick a starter and open four starter packs to fill your 16. After that every pack is a choice: keep one card,
   the rest sell for coins. Players who share a type or a region link up for chemistry. Beat the eight Kanto gyms
   in best-of-5 series. Coins come from gyms, exhibitions, missions, a daily pack and draft seasons.
   Saves to the signed-in profile (column vr), with this browser as a cache. */
window.vrRendering=false;
(() => {
 const KEY='pbc8-vr',TAB='pbc8-tab',V=2,$=id=>document.getElementById(id);
 const PACK_PRICE=100,BENCH_MAX=6,STARTER_PACKS=4,REMATCH=.25,EXH_DAY=10,EXH_WIN=40,EXH_LOSS=10,CHEM_PTS=2;
 const QUICK={bronze:5,silver:15,gold:40};
 const GEN=[[1,151],[152,251],[252,386],[387,493],[494,649]];
 const REGIONS=['Kanto','Johto','Hoenn','Sinnoh','Unova'];
 const STARTERS=[[1,4,7],[152,155,158],[252,255,258],[387,390,393],[495,498,501]];
 // Per card: bronze, silver, gold. Starter packs come from your region and are mostly bronze on purpose.
 const ODDS={starter:[.75,.24,.01],store:[.55,.40,.05]};
 // Gym clubs are built from the leader's types to land near a target rating, chemistry included.
 const GYMS=[
  {n:1,town:'Pewter',leader:'Brock',types:['rock','ground'],ace:95,target:64,coins:200,item:'rod',badge:'Boulder'},
  {n:2,town:'Cerulean',leader:'Misty',types:['water'],ace:121,target:68,coins:250,item:'candy',badge:'Cascade'},
  {n:3,town:'Vermilion',leader:'Lt. Surge',types:['electric'],ace:26,target:72,coins:300,item:'rod',badge:'Thunder'},
  {n:4,town:'Celadon',leader:'Erika',types:['grass'],ace:45,target:76,coins:400,item:'candy',badge:'Rainbow'},
  {n:5,town:'Fuchsia',leader:'Koga',types:['poison'],ace:110,target:80,coins:500,item:'pack',badge:'Soul'},
  {n:6,town:'Saffron',leader:'Sabrina',types:['psychic'],ace:65,target:84,coins:600,item:'candy',badge:'Marsh'},
  {n:7,town:'Cinnabar',leader:'Blaine',types:['fire'],ace:59,target:88,coins:750,item:'rod',badge:'Volcano'},
  {n:8,town:'Viridian',leader:'Giovanni',types:['ground','dark'],ace:112,target:92,coins:1000,item:'candy2',badge:'Earth'}];
 const TRAINERS=['Youngster Joey','Lass Haley','Bug Catcher Rick','Hiker Marcos','Picnicker Liz','Camper Ethan','Ace Trainer Kim','Swimmer Luis','Black Belt Koji','Beauty Olivia','Fisherman Wade','Super Nerd Miguel','Sailor Dwayne','Gentleman Arthur'];
 const ITEM_NAME={rod:'Super Rod',candy:'Rare Candy',candy2:'2 Rare Candy',pack:'Free pack'};
 const ITEM_ICON={rod:'super-rod',candy:'rare-candy',candy2:'rare-candy'};
 const HOME5=[false,false,true,true,false];
 const COIN='<svg class="vr-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ffcb05"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#a87800" stroke-width="1.8"/></svg>';
 const fmt=n=>Number(n||0).toLocaleString('en-US');
 const day=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 const yesterday=()=>{const d=new Date();d.setDate(d.getDate()-1);return day(d)};

 // ---------- save ----------
 const blank=uid=>({v:V,t:0,uid,region:0,starter:null,coins:0,rods:0,candy:0,free:0,starterLeft:STARTER_PACKS,cards:[],lineup:{},badges:[],record:{},pending:null,
  stats:{packs:0,trained:0,evolved:0,exh:0,exhWon:0,drafts:0},dex:[],claimed:[],daily:null,exhDay:null,earned:0});
 function load(){try{const v=JSON.parse(store.get(KEY)||'null');return v&&v.v===V?v:null}catch(e){return null}}
 let S=load();
 const user=()=>window.Account?.user||null;
 // The save on this browser only counts for the account that made it.
 const live=()=>{const u=user();return S&&S.starter!=null&&u&&(!S.uid||S.uid===u.id)?S:null};
 function save(){if(!S)return;S.t=Date.now();store.set(KEY,JSON.stringify(S));chip()}
 const stat=k=>S.stats[k]||0,bump=(k,n=1)=>{S.stats[k]=stat(k)+n};

 // ---------- cards ----------
 const card=id=>{const m=BYID.get(id);if(m)setOverall(m);return m};
 const root=n=>{let r=n;for(let i=0;i<5&&EVOLUTION_PARENT[r];i++)r=EVOLUTION_PARENT[r];return r};
 const kidsOf=n=>Object.keys(EVOLUTION_PARENT).filter(c=>EVOLUTION_PARENT[c]===n&&BYID.get(+c)).map(Number);
 const descends=(child,anc)=>{let p=EVOLUTION_PARENT[child];for(let i=0;i<5&&p;i++,p=EVOLUTION_PARENT[p])if(p===anc)return true;return false};
 const stages=(anc,child)=>{let n=0,p=child;while(p&&p!==anc&&n<5){p=EVOLUTION_PARENT[p];n++}return p===anc?n:1};
 const tierOf=m=>m.ovr>=90?'gold':m.ovr>=65?'silver':'bronze';
 const trained=(m,amt)=>card(developedCard(m.num,Math.min(10,(m.friendship||0)+amt),m.evolutionSteps||0).id);
 // Evolving keeps training and adds the draft's evolution boost: +5 the first time, +3 the second.
 function evolved(m,to){let f=m.friendship||0,st=m.evolutionSteps||0;for(let i=0;i<stages(m.num,to);i++){f=Math.min(10,f+(st?3:5));st=Math.min(2,st+1)}return card(developedCard(to,f,st).id)}
 const owned=()=>(live()?.cards||[]).map(card).filter(Boolean);
 const ownerOf=(num,list)=>list.find(m=>root(m.num)===root(num));
 const seen=n=>{if(!S.dex.includes(n))S.dex.push(n)};
 function addCard(id){S.cards.push(id);seen(card(id).num)}
 function swapId(a,b){S.cards=S.cards.map(id=>id===a?b:id);for(const s in S.lineup)if(S.lineup[s]===a)S.lineup[s]=b;seen(card(b).num)}
 function removeCard(id){S.cards=S.cards.filter(x=>x!==id);for(const s in S.lineup)if(S.lineup[s]===id)delete S.lineup[s]}
 const cardHTML=(m,mini)=>{const was=window.vrRendering;window.vrRendering=true;try{return tcardHTML(m,mini)}finally{window.vrRendering=was}};

 // ---------- chemistry ----------
 // Players link with teammates who share a type (3 or more: +1, 6 or more: +2) or a region (5 or more: +1, 9 or more: +2).
 // Each player tops out at 3 chemistry, and every point is worth +2 to his ratings.
 const genOf=n=>GEN.findIndex(([a,b])=>n>=a&&n<=b);
 const TYPE_STEPS=[[6,2],[3,1]],GEN_STEPS=[[9,2],[5,1]];
 const lvl=(n,steps)=>{for(const [k,v] of steps)if(n>=k)return v;return 0};
 function chemistry(sl){
  const list=FULL.filter(s=>sl[s]),tc={},gc={},per={};let total=0;
  for(const s of list){const m=sl[s];for(const t of m.types)tc[t]=(tc[t]||0)+1;const g=genOf(m.num);gc[g]=(gc[g]||0)+1}
  for(const s of list){const m=sl[s],t=Math.max(...m.types.map(x=>lvl(tc[x],TYPE_STEPS))),g=lvl(gc[genOf(m.num)],GEN_STEPS);per[s]=Math.min(3,t+g);total+=per[s]}
  const links=[...Object.entries(tc).filter(([,n])=>n>=3).map(([t,n])=>({k:cap(t),n,v:lvl(n,TYPE_STEPS),c:TYPE_COLORS[t]})),
   ...Object.entries(gc).filter(([,n])=>n>=5).map(([g,n])=>({k:REGIONS[g],n,v:lvl(n,GEN_STEPS),c:'#7aa7ff'}))].sort((a,b)=>b.v-a.v||b.n-a.n);
  return {per,total,links};
 }
 // A copy of a card with extra rating points, the same way training adds them.
 function boost(b,pts){
  if(!pts)return b;
  const m={...b,z:{...b.z},r:{...b.r},fldR:{...b.fldR},pd:{...b.pd}};
  const valueFor=r=>{const target=Math.min(99,ovr99(r)+pts);if(target<=ovr99(r))return r;const v=target>KNEE?KNEE-(CEIL-KNEE)*Math.log(1-(target-KNEE)/(CEIL-KNEE)):target;return (v-OVR_MID)/OVR_PER_RUN};
  m.dhR=valueFor(b.dhR);m.spR=valueFor(b.spR);m.rpR=valueFor(b.rpR);m.clR=valueFor(b.clR);m.suR=valueFor(b.suR);m.batR=b.batR+(m.dhR-b.dhR);
  for(const s in b.fldR){m.fldR[s]=valueFor(b.batR+b.fldR[s])-m.batR;m.pd[s]=b.pd[s]+pts}
  const bz=pts/18;for(const k in m.z)if(k!=='tall')m.z[k]+=bz;m.zBat=b.zBat+bz;m.arm=b.arm+pts;
  for(const k in m.r)m.r[k]=Math.min(99,b.r[k]+pts);
  return m;
 }
 const effective=sl=>{const c=chemistry(sl),o={};for(const s in sl)o[s]=boost(sl[s],c.per[s]*CHEM_PTS);return o};

 // ---------- club ----------
 const slots=()=>{const o={};for(const s of FULL){const m=S.lineup[s]&&card(S.lineup[s]);if(m)o[s]=m}return o};
 const full=sl=>FULL.every(s=>sl[s]);
 const clubRating=sl=>Object.keys(sl).length?rosterRating(sl,FULL):0;
 const projected=sl=>full(sl)?winsFor(rating(sl,FULL)):0;
 const bench=()=>{const used=new Set(Object.values(S.lineup));return owned().filter(m=>!used.has(m.id)).sort((a,b)=>b.ovr-a.ovr)};
 const toSlots=L=>{const o={};for(const s of FULL)if(L[s]){const m=card(L[s]);if(m)o[s]=m}return o};
 // Best lineup counts chemistry: start from the best ratings, then keep any swap that raises the club.
 let bestCache={key:'',L:null,score:0};
 function bestLineup(){
  const key=S.cards.join()+'|'+FULL.map(s=>S.lineup[s]||0).join();if(bestCache.key===key)return bestCache;
  const cards=owned(),a=assign(cards,FULL),score=L=>rating(effective(toSlots(L)),FULL);
  let L={};for(const s of FULL)if(a[s])L[s]=a[s].id;
  const mine={...S.lineup};if(score(mine)>score(L))L=mine;
  let top=score(L);
  for(let pass=0,better=true;better&&pass<6;pass++){better=false;
   const out=cards.map(m=>m.id).filter(id=>!Object.values(L).includes(id));
   for(let i=0;i<FULL.length;i++){const x=FULL[i];
    for(let j=i+1;j<FULL.length;j++){const y=FULL[j],T={...L,[x]:L[y],[y]:L[x]},v=score(T);if(v>top+1e-9){top=v;L=T;better=true}}
    for(const id of out){if(Object.values(L).includes(id))continue;const T={...L,[x]:id},v=score(T);if(v>top+1e-9){top=v;L=T;better=true}}
   }
  }
  for(const s of FULL)if(!L[s])delete L[s];
  return bestCache={key,L,score:clubRating(effective(toSlots(L)))};
 }

 // ---------- packs ----------
 let POOL=null;const pool=()=>POOL||(POOL=BASE.filter(m=>m.num<=649&&!m.shiny).map(m=>(setOverall(m),m)));
 function drawPack(kind){
  const [lo,hi]=kind==='starter'?GEN[S.region]||GEN[0]:[1,649],P=pool().filter(m=>m.num>=lo&&m.num<=hi),odds=ODDS[kind==='starter'?'starter':'store'],ids=[];
  for(let guard=0;ids.length<5&&guard<200;guard++){
   const r=Math.random(),t=r<odds[0]?'bronze':r<odds[0]+odds[1]?'silver':'gold';
   let b=P.filter(m=>tierOf(m)===t&&!ids.includes(m.id));if(!b.length)b=P.filter(m=>!ids.includes(m.id));
   ids.push(b[Math.floor(Math.random()*b.length)].id);
  }
  return ids;
 }
 // What keeping a card would do, given the club as it is now.
 function outcome(m,list=owned()){
  const o=ownerOf(m.num,list);if(!o)return {kind:'new',m};
  const f=o.friendship||0;
  if(m.num===o.num)return f<10?{kind:'train',m,o,next:trained(o,2)}:{kind:'maxed',m,o};
  if(descends(m.num,o.num))return {kind:'evolve',m,o,next:evolved(o,m.num)};
  if(descends(o.num,m.num))return f<10?{kind:'family',m,o,next:trained(o,1)}:{kind:'maxed',m,o};
  return {kind:'sibling',m,o};
 }
 const keepable=x=>['new','train','family','evolve'].includes(x.kind);
 function applyOutcome(x){
  if(x.kind==='new')addCard(x.m.id);
  else if(x.kind==='evolve'){swapId(x.o.id,x.next.id);bump('evolved')}
  else if(x.kind==='train'||x.kind==='family'){swapId(x.o.id,x.next.id);bump('trained')}
 }
 // Starter packs keep everything: repeats train or evolve on their own, anything that can't sells.
 function starterPlan(ids){const list=owned(),out=[];for(const id of ids){const m=card(id),x=outcome(m,list);out.push(x);if(x.kind==='new')list.push(m);else if(x.next)list[list.indexOf(x.o)]=x.next}return out}
 function ensurePending(kind){if(!S.pending){S.pending={kind,ids:drawPack(kind)};save()}return S.pending}

 // ---------- clubs to play ----------
 // Try every rating cap on a set of cards and keep the club (chemistry applied) closest to the target.
 function buildClub(cards,target){
  let pick=null,gap=1e9;
  for(let cap=45;cap<=99;cap++){const c=cards.filter(m=>m.ovr<=cap);if(c.length<16)continue;const s=assign(c,FULL);if(!full(s))continue;const e=effective(s),r=rosterRating(e,FULL),d=Math.abs(r-target);if(d<gap){gap=d;pick=e}if(r>target+3)break}
  return pick;
 }
 const GYM_CACHE={};
 const gymClub=g=>GYM_CACHE[g.n]||(GYM_CACHE[g.n]=buildClub(pool().filter(m=>m.types.some(t=>g.types.includes(t))),g.target));
 const nextGym=()=>GYMS.find(g=>!S.badges.includes(g.n))||null;
 const unlocked=g=>S.badges.includes(g.n)||g===nextGym();
 function exhClub(){
  const me=clubRating(effective(slots())),target=me+Math.floor(Math.random()*7)-3;
  const cards=shuffle(pool().slice(),rngFrom((Math.random()*2**32)>>>0)).slice(0,110);
  return {name:TRAINERS[Math.floor(Math.random()*TRAINERS.length)],slots:buildClub(cards,target)};
 }
 // Chance to win a gym series: the same ballgame engine, played out quietly.
 const ODDS_CACHE=new Map();
 function seriesOdds(me,them,n=120){
  const key=FULL.map(s=>me[s].id+':'+posOvr(me[s],s)).join()+'|'+FULL.map(s=>them[s].id).join();
  if(ODDS_CACHE.has(key))return ODDS_CACHE.get(key);
  const r=rngFrom(hash(key)),a=Ballgame.club(me,'me'),b=Ballgame.club(them,'them');let won=0;
  for(let k=0;k<n;k++){
   a.rot.forEach(p=>p.lastStart=-9);b.rot.forEach(p=>p.lastStart=-9);let w=0,l=0,no=0;
   while(w<3&&l<3){
    const mine=a.rot.filter(p=>Ballgame.rested(p,no)).sort((x,y)=>posOvr(y.m,'SP1')-posOvr(x.m,'SP1'))[0]||a.rot[0],theirs=b.rot[no%4],home=HOME5[no];
    const g=home?Ballgame.create(b,a,r,no,[theirs,mine]):Ballgame.create(a,b,r,no,[mine,theirs]);
    while(!g.done){Ballgame.autoManage(g,0);Ballgame.autoManage(g,1);Ballgame.step(g)}
    g.winner===(home?1:0)?w++:l++;no++;
   }
   if(w===3)won++;
  }
  const p=won/n;ODDS_CACHE.set(key,p);return p;
 }

 // ---------- missions ----------
 const MISSIONS=[
  ['p5','Open 5 packs',5,()=>stat('packs'),{coins:150}],
  ['e3','Win 3 exhibitions',3,()=>stat('exhWon'),{coins:100}],
  ['t3','Train cards 3 times',3,()=>stat('trained'),{coins:100}],
  ['g1','Earn your first badge',1,()=>S.badges.length,{coins:100}],
  ['d1','Finish a draft season',1,()=>stat('drafts'),{coins:100}],
  ['ev2','Evolve 2 cards',2,()=>stat('evolved'),{coins:150}],
  ['ch44','Reach 44 team chemistry',44,()=>chemistry(slots()).total,{coins:150}],
  ['c70','Reach a 70 club rating',70,()=>clubRating(effective(slots())),{coins:200}],
  ['dx40','Collect 40 different Pokémon',40,()=>S.dex.length,{free:1}],
  ['p20','Open 20 packs',20,()=>stat('packs'),{rods:1}],
  ['max','Max a card at +10',1,()=>owned().some(m=>(m.friendship||0)>=10)?1:0,{free:1}],
  ['g4','Earn 4 badges',4,()=>S.badges.length,{candy:1}],
  ['ch48','Max out team chemistry at 48',48,()=>chemistry(slots()).total,{rods:1}],
  ['c80','Reach an 80 club rating',80,()=>clubRating(effective(slots())),{candy:1}],
  ['e15','Win 15 exhibitions',15,()=>stat('exhWon'),{free:2}],
  ['p50','Open 50 packs',50,()=>stat('packs'),{candy:1}],
  ['dx100','Collect 100 different Pokémon',100,()=>S.dex.length,{free:2}],
  ['c90','Reach a 90 club rating',90,()=>clubRating(effective(slots())),{free:3}],
  ['g8','Earn all 8 badges',8,()=>S.badges.length,{coins:1000}]].map(([id,t,goal,v,rw])=>({id,t,goal,v,rw}));
 const rewardText=rw=>[rw.coins?`${fmt(rw.coins)} coins`:'',rw.free?`${rw.free} free pack${rw.free>1?'s':''}`:'',rw.rods?`${rw.rods} Super Rod`:'',rw.candy?`${rw.candy} Rare Candy`:''].filter(Boolean).join(' + ');
 const give=rw=>{S.coins+=rw.coins||0;S.free+=rw.free||0;S.rods+=rw.rods||0;S.candy+=rw.candy||0};
 const claimable=()=>MISSIONS.filter(m=>!S.claimed.includes(m.id)&&m.v()>=m.goal);
 const dailyReady=()=>S.daily?.day!==day();
 const exhLeft=()=>EXH_DAY-(S.exhDay?.day===day()?S.exhDay.n:0);

 // ---------- the screen ----------
 // Victory Road is its own page under the Road tab: the tab bar stays, and a reload comes back here.
 const ui={view:'home',region:0,pick:null,sel:null,gym:null,result:null,msg:'',candy:null,keep:null,release:null};
 const page=document.createElement('div');page.className='vr-page';page.id='vr';page.hidden=true;page.setAttribute('role','region');page.setAttribute('aria-label','Victory Road');
 page.innerHTML='<div class="vr-in" id="vrIn"></div>';
 document.body.appendChild(page);
 function open(){
  S=load();ui.sel=null;ui.msg='';if(ui.view==='result'&&!ui.result)ui.view='home';
  page.hidden=false;document.body.classList.add('vr-on');document.documentElement.classList.add('lg-lock');
  store.set(TAB,'road');draw();page.scrollTop=0;
 }
 function close(){
  if(page.hidden)return;page.hidden=true;document.body.classList.remove('vr-on');store.set(TAB,'draft');
  const under=[...document.querySelectorAll('.bg')].some(el=>!el.hidden&&getComputedStyle(el).display!=='none');
  document.documentElement.classList.toggle('lg-lock',under);
 }
 window.openVR=open;window.closeVR=close;
 const go=v=>{ui.view=v;ui.sel=null;ui.keep=null;draw();page.scrollTop=0};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!page.hidden&&!revealEl&&!document.getElementById('series')&&ui.view!=='home')go(ui.view==='gym'?'gyms':'home')});
 document.addEventListener('ballclub-signed-in',()=>{S=load();if(!page.hidden)draw();chip()});
 document.addEventListener('pbc-vr-synced',()=>{S=load();if(!page.hidden&&!revealEl&&!document.getElementById('series'))draw();chip()});

 const dash=(n,on)=>`<div class="vr-dash" style="--n:${n}" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i class="${i<on?'on':''}"></i>`).join('')}</div>`;
 const stepHTML=(label,n,of)=>`<div class="vr-step"><b>${label}</b>${n!=null?`<strong>${n}</strong><span>/ ${of}</span>`:''}</div>`;
 const types=g=>g.types.map(cap).join(' and ');
 const art=n=>`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${n}.png`;
 const itemImg=k=>ITEM_ART[k]?`<img src="${ITEM_ART[k]}" alt="">`:'';
 const BACK={club:['home','Road'],packs:['home','Road'],gyms:['home','Road'],earn:['home','Road'],gym:['gyms','Gyms'],candy:['home','Road'],result:['home','Road']};

 function draw(){
  const box=$('vrIn');if(!box)return;
  const u=user();let body,ready=false;
  if(!u)body=introHTML();
  else{
   if(S&&S.uid&&S.uid!==u.id)S=null;
   if(!S||S.starter==null)body=pickHTML();
   else if(S.pending?.kind==='starter'||S.starterLeft>0)body=packHTML();
   else{ready=true;
    if(S.pending&&ui.view!=='packs')ui.view='packs';
    body=ui.view==='club'?clubHTML():ui.view==='packs'?packsHTML():ui.view==='gyms'?gymsHTML():ui.view==='earn'?earnHTML():ui.view==='gym'?gymHTML(GYMS[ui.gym-1]):ui.view==='result'&&ui.result?resultHTML():ui.view==='candy'?candyHTML():homeHTML();
   }
  }
  const back=ready&&BACK[ui.view],s=live(),msg=ui.msg;ui.msg='';
  if(msg)body=`<p class="vr-msg" role="status">${msg}</p>`+body;
  box.innerHTML=`<header class="vr-top">${back?`<button type="button" class="vr-backbtn" id="vrBack"><span aria-hidden="true">‹</span> ${back[1]}</button>`:'<span class="vr-brand">Victory Road</span>'}<span class="vr-topr">${s?`<span class="vr-coins" aria-label="${s.coins} coins">${COIN}${fmt(s.coins)}</span>`:''}<button type="button" class="btn vr-exit" id="vrClose">Back to draft</button></span></header><div class="vr-body">${body}</div>`;
  wire();chip();
 }

 // ---------- screens ----------
 function introHTML(){
  return `<section class="panel vr-intro"><img src="vr-starter-pack.webp" alt="" class="vr-intro-pack"><div><h2 class="vr-title">Victory Road</h2><p class="vr-sub">Build a club that lasts. Beat the 8 Kanto gyms.</p></div></section>
   <button type="button" class="btn primary vr-cta" id="vrSignIn">Sign in to play</button>
   <p class="vr-note">Your club saves to your account</p>`;
 }
 function line(n){
  const m=card(n),out=[m];let cur=m,f=0,st=0;
  while(st<2){const k=kidsOf(cur.num);if(!k.length)break;f=Math.min(10,f+(st?3:5));st++;cur=k.map(c=>card(developedCard(c,f,st).id)).sort((a,b)=>b.ovr-a.ovr)[0];out.push(cur)}
  return out;
 }
 function pickHTML(){
  const list=STARTERS[ui.region];if(!list.includes(ui.pick))ui.pick=list[1];
  const forms=line(ui.pick),m=forms[0],c=TYPE_COLORS[m.types[0]]||'#777';
  return `<div>${stepHTML('STEP',1,4)}${dash(4,1)}</div>
   <div><h2 class="vr-title">Choose your starter</h2><p class="vr-sub">Your region sets your starter packs.</p></div>
   <div class="seg vr-seg" role="group" aria-label="Region">${REGIONS.map((r,i)=>`<button type="button" data-region="${i}" aria-pressed="${i===ui.region}">${r}</button>`).join('')}</div>
   <div class="vr-starters" role="radiogroup" aria-label="${REGIONS[ui.region]} starters">${list.map(n=>{const s=card(n);return `<button type="button" role="radio" class="vr-st${n===ui.pick?' on':''}" aria-checked="${n===ui.pick}" data-st="${n}" aria-label="${esc(s.name)}, rated ${s.ovr}">${cardHTML(s,true)}</button>`}).join('')}</div>
   <section class="panel vr-line" aria-label="How ${esc(m.name)} evolves"><div class="vr-forms">${forms.map((x,i)=>`${i?'<i aria-hidden="true">›</i>':''}<span><span class="vr-orb" style="--c:${c}"><img src="${SPRITE_URL(x.num)}" alt=""></span><small>${esc(x.name)}</small><b class="${x.ovr>=80?'hi':''}">${x.ovr}</b></span>`).join('')}</div></section>
   <button type="button" class="btn primary vr-cta" id="vrChoose">Choose ${esc(m.name)}</button>`;
 }
 const tearHTML=src=>`<div class="vr-tearwrap"><button type="button" class="pack vr-tear" id="vrPack" data-src="${src}" aria-label="Open the pack"></button></div><p class="vr-cue">Swipe across the seam · or tap</p>`;
 function packHTML(){
  const no=STARTER_PACKS-S.starterLeft+1,bonus=S.bonus>0,first=no===1&&!S.pending,s=card(S.starter);
  return `<section class="panel vr-packp">${bonus?stepHTML('BONUS PACK'):stepHTML('PACK',no,STARTER_PACKS)+dash(STARTER_PACKS,no)}
    ${first?`<div class="vr-joined">${tok(s)}<span><b>${esc(s.name)} joined your club</b><small>STARTER · ${s.ovr} ${s.hspot}</small></span></div>`:''}
    ${tearHTML('vr-starter-pack.webp')}</section>`;
 }
 function scoreboard(cells){return `<div class="vr-board" role="group" aria-label="Club summary">${cells.map(([k,v])=>`<span><small>${k}</small><b>${v}</b></span>`).join('')}</div>`}
 function gymCard(g){
  return `<button type="button" class="panel vr-next" data-gym="${g.n}" style="--gc:${TYPE_COLORS[g.types[0]]}">
   <img src="${art(g.ace)}" alt="" class="vr-ace"><span class="vr-next-in"><span class="vr-label">GYM ${g.n} / 8</span><b class="vr-title">${g.town} Gym</b><span class="vr-sub">${esc(g.leader)} · ${types(g)}</span>
   <span class="vr-rew">${COIN}${fmt(g.coins)}${g.item?`<i>+</i>${ITEM_ICON[g.item]?itemImg(ITEM_ICON[g.item]):''}${ITEM_NAME[g.item]}`:''}</span><span class="vr-go">Challenge ›</span></span></button>`;
 }
 const hudChip=(k,n,label,use)=>{const inner=`<span class="ico">${itemImg(k)}<b>${n}</b></span><small>${label}${use?'<i>Tap to use</i>':''}</small>`;return use?`<button type="button" class="use" id="vrCandy" aria-label="Use ${label}, ${n} left">${inner}</button>`:`<span class="chip${n?'':' out'}" role="img" aria-label="${label}, ${n}">${inner}</span>`};
 const hud=()=>`<div class="pk-hud vr-hud" role="group" aria-label="Your items">${hudChip('super-rod',S.rods,'Super Rod')}${hudChip('rare-candy',S.candy,'Rare Candy',S.candy>0&&candyList().length>0)}<span class="chip${S.free?'':' out'}" role="img" aria-label="Free packs, ${S.free}"><span class="ico"><img class="pk" src="pack-foil-v6.webp" alt=""><b>${S.free}</b></span><small>Free packs</small></span></div>`;
 const ICON={
  club:'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 44 6 26a25 25 0 0 1 36 0Z" fill="#2c7341"/><path d="M24 40 13 29l11-11 11 11Z" fill="#b8693f"/><path d="M24 34l-5-5 5-5 5 5Z" fill="#348049"/><circle cx="24" cy="11" r="3" fill="#f4eedc"/><circle cx="13" cy="20" r="3" fill="#f4eedc"/><circle cx="35" cy="20" r="3" fill="#f4eedc"/><circle cx="24" cy="38" r="3" fill="#f4eedc"/></svg>',
  gyms:'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4l17 10v20L24 44 7 34V14Z" fill="#2b3240"/><path d="M24 8l13 8v16l-13 8-13-8V16Z" fill="#c5b78c"/><path d="M24 8l13 8-13 8Z" fill="#fff" opacity=".35"/><path d="M11 16l13-8v16Z" fill="#fff" opacity=".5"/><path d="M37 32l-13 8V24Z" fill="#000" opacity=".2"/></svg>',
  earn:'<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="20" cy="26" r="15" fill="#ffcb05"/><circle cx="20" cy="26" r="10" fill="none" stroke="#a87800" stroke-width="2.5"/><circle cx="32" cy="17" r="11" fill="#ffd84a" stroke="#0b1b33" stroke-width="2"/><circle cx="32" cy="17" r="7" fill="none" stroke="#a87800" stroke-width="2"/></svg>'};
 function homeHTML(){
  const sl=slots(),eff=effective(sl),c=chemistry(sl),g=nextGym(),b=bench(),claims=claimable().length,daily=dailyReady();
  const tile=(v,artHTML,title,sub,pill)=>`<button type="button" class="vr-tile2" data-go="${v}">${pill?`<i class="vr-pill2">${pill}</i>`:''}<span class="vr-ti">${artHTML}</span><b>${title}</b><small>${sub}</small></button>`;
  const stars=FULL.filter(s=>sl[s]).sort((a,b)=>posOvr(eff[b],b)-posOvr(eff[a],a)).slice(0,3).map(s=>tok(sl[s])).join('');
  const pips=GYMS.map(x=>`<i class="${S.badges.includes(x.n)?'on':''}" style="--gc:${TYPE_COLORS[x.types[0]]}"></i>`).join('');
  const due=claims+(daily?1:0);
  return `${scoreboard([['CLUB',clubRating(eff)],['CHEMISTRY',`${c.total}<em>/48</em>`],['BADGES',`${S.badges.length}<em>/8</em>`]])}
   ${g?gymCard(g):`<section class="panel vr-champ"><b class="vr-title">All 8 badges</b><p class="vr-sub">Rematch any gym for coins.</p></section>`}
   <div class="vr-tiles2">
    ${tile('club',`<span class="vr-stars">${stars}</span>`,'Club',`Bench ${b.length}/${BENCH_MAX}`)}
    ${tile('packs',`<img class="vr-tpack" src="pack-foil-v6.webp" alt="">`,'Packs',S.free?`${S.free} free pack${S.free>1?'s':''}`:`${PACK_PRICE} coins`,S.free?`${S.free} free`:'')}
    ${tile('gyms',`<span class="vr-pips">${pips}</span>`,'Gyms',`${S.badges.length} of 8 badges`)}
    ${tile('earn',ICON.earn,'Earn',due?`${due} ready`:'Missions and games',due?String(due):'')}
   </div>`;
 }
 function tagHTML(sl,eff,per,s,xy){
  const m=sl[s],e=eff[s],sel=ui.sel?.slot===s,r=e?posOvr(e,s):0,target=ui.sel&&!sel,ch=per[s]||0;
  const pip=m?`<i class="vr-cp" data-c="${ch}" aria-hidden="true"><b></b><b></b><b></b></i>`:'';
  return `<button type="button" class="tag${m?'':' empty'}${sel?' moving':''}${target?' open':''}" data-slot="${s}" data-vrslot="${s}"${xy?` style="left:${xy[0]}%;top:${xy[1]}%"`:''} aria-label="${SLOT_NAME[s]}: ${m?`${esc(m.name)}, ${r}, chemistry ${ch} of 3`:'open'}${sel?', selected':''}">${m?tok(m,`<span class="pos">${lbl(s)}</span><span class="pr ${ovCls(r)}">${r}</span>${pip}`):`<span class="tok"><span class="pos">${lbl(s)}</span></span>`}<span class="nm">${m?esc(m.name):'Open'}</span></button>`;
 }
 function fieldHTML(sl,eff,per){
  const park=document.querySelector('#field .park')?.outerHTML||'';
  return `<div class="field vrf">${park}${[...FIELD_SLOTS,'SP1'].map(s=>tagHTML(sl,eff,per,s,POS_XY[s])).join('')}</div>
   <div class="pen vrp" style="grid-template-columns:4fr 2fr"><div class="pengrp rot"><div class="penhead"><b>Rotation</b></div><div class="staff vrs" style="grid-template-columns:repeat(4,minmax(0,1fr))">${['SP2','SP3','SP4','SP5'].map(s=>tagHTML(sl,eff,per,s)).join('')}</div></div><div class="pengrp bull"><div class="penhead"><b>Bullpen</b></div><div class="staff vrb" style="grid-template-columns:repeat(2,minmax(0,1fr))">${['RP1','RP2'].map(s=>tagHTML(sl,eff,per,s)).join('')}</div></div></div>`;
 }
 function clubHTML(){
  const sl=slots(),c=chemistry(sl),eff=effective(sl),cur=clubRating(eff),b=bench(),best=bestLineup(),w=projected(eff),pick=ui.sel?.id?card(ui.sel.id):null;
  return `<div class="vr-sec-h"><h2 class="vr-title">Your club</h2>${best.score>cur?`<button type="button" class="btn vr-auto" id="vrAuto">Best lineup · ${best.score}</button>`:''}</div>
   ${scoreboard([['CLUB',cur],['PROJECTED',w?`${w}–${162-w}`:'—'],['CHEMISTRY',`${c.total}<em>/48</em>`]])}
   <p class="vr-tip vr-center" aria-live="polite">${ui.sel?(ui.sel.slot?'Now tap a spot or a bench player':'Now tap his spot'):'Tap two players to swap'}</p>
   ${fieldHTML(sl,eff,c.per)}
   <section class="vr-chem" aria-labelledby="vrChemH"><div class="vr-sec-h"><h3 id="vrChemH">Chemistry</h3><span class="vr-label">Same type or region · up to +6</span></div>
    <div class="vr-links">${c.links.length?c.links.map(l=>`<span class="vr-link" style="--lc:${l.c}"><b>${esc(l.k)}</b> ×${l.n}<i>+${l.v}</i></span>`).join(''):'<span class="vr-tip">No links yet</span>'}</div></section>
   <section class="vr-bench" aria-labelledby="vrBenchH"><div class="vr-sec-h"><h3 id="vrBenchH">Bench</h3><span class="vr-label">${b.length} / ${BENCH_MAX}</span></div>
    ${b.length?`<div class="vr-bench-row">${b.map(m=>`<button type="button" class="vr-bc${ui.sel?.id===m.id?' on':''}" data-bench="${m.id}" aria-label="${esc(m.name)}, ${m.ovr} ${m.hspot}${ui.sel?.slot?', '+posOvr(m,ui.sel.slot)+' at '+lbl(ui.sel.slot):''}">${tok(m)}<span><b>${esc(m.name)}</b><small>${ui.sel?.slot?`${lbl(ui.sel.slot)} ${posOvr(m,ui.sel.slot)}`:`${m.hspot} ${m.ovr}`}${m.friendship?` · +${m.friendship}`:''}</small></span></button>`).join('')}</div>`:'<p class="vr-tip">Empty</p>'}
    ${pick?`<button type="button" class="btn vr-release" id="vrRelease">Release ${esc(pick.name)} · +${QUICK[tierOf(pick)]} coins</button>`:''}
   </section>`;
 }
 function packsHTML(){
  const p=S.pending;
  if(p)return `<section class="panel vr-packp">${stepHTML(p.kind==='free'?'FREE PACK':'VICTORY ROAD PACK')}${tearHTML('pack-foil-v6.webp')}</section>`;
  const canBuy=S.coins>=PACK_PRICE;
  return `<h2 class="vr-title">Packs</h2>
   <section class="panel vr-store"><img src="pack-foil-v6.webp" alt="" class="vr-store-pack"><div class="vr-store-in"><b class="vr-title">Victory Road pack</b><p class="vr-sub">5 cards · keep 1 · the rest sell</p>
    <p class="vr-odds2"><span class="t-b">55%</span><span class="t-s">40%</span><span class="t-g">5%</span></p></div>
    <div class="vr-store-btns">${S.free?`<button type="button" class="btn primary vr-cta" id="vrFree">Open free pack${S.free>1?` · ${S.free}`:''}</button>`:''}<button type="button" class="btn ${S.free?'':'primary '}vr-cta" id="vrBuy"${canBuy?'':' disabled'}>Buy ${COIN}${PACK_PRICE}</button></div></section>
   ${canBuy||S.free?'':`<p class="vr-tip vr-center">${PACK_PRICE-S.coins} more coins needed. Try Earn.</p>`}
   <div class="vr-sec-h"><h3>Bag</h3></div>${bagHTML()}`;
 }
 function bagHTML(){
  const row=(k,n,name,what,use)=>`<${use?'button type="button" id="vrCandy"':'div'} class="vr-bagrow${use?' use':''}"><span class="ico">${k==='pack'?'<img class="pk" src="pack-foil-v6.webp" alt="">':itemImg(k)}</span><span><b>${name} ×${n}</b><small>${what}</small></span>${use?'<em>Use ›</em>':''}</${use?'button':'div'}>`;
  const rows=[S.rods?row('super-rod',S.rods,'Super Rod','Swaps a pack you just opened'):'',S.candy?row('rare-candy',S.candy,'Rare Candy','Evolves any card',candyList().length>0):'',S.free?row('pack',S.free,'Free pack','Open it above'):''].join('');
  return rows?`<div class="vr-bag">${rows}</div>`:'<p class="vr-tip">Empty. Gyms and missions fill it.</p>';
 }
 function gymsHTML(){
  return `<h2 class="vr-title">Gyms</h2><p class="vr-sub">Best of 5. Win to earn the badge.</p>
   <ol class="vr-gyms">${GYMS.map(x=>{const won=S.badges.includes(x.n),open=unlocked(x),rec=S.record[x.n];return `<li><button type="button" data-gym="${x.n}"${open?'':' disabled'} class="${won?'won':open?'next':''}"><span class="vr-gpin" style="--gc:${TYPE_COLORS[x.types[0]]}" aria-hidden="true"><i>${won?'<svg viewBox="0 0 24 24"><path d="m5 12.5 4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>':x.n}</i></span><span><b>${x.town} Gym</b><small>${esc(x.leader)} · ${types(x)}${rec?` · ${rec.w}–${rec.l}`:''}</small></span><em>${won?`Rematch`:open?'Next':'Locked'}</em></button></li>`}).join('')}</ol>`;
 }
 function earnHTML(){
  const ready=MISSIONS.filter(m=>!S.claimed.includes(m.id)&&m.v()>=m.goal),open=MISSIONS.filter(m=>!S.claimed.includes(m.id)&&m.v()<m.goal),got=MISSIONS.filter(m=>S.claimed.includes(m.id));
  const show=ui.allMissions?[...ready,...open,...got]:[...ready,...open.slice(0,3)];
  const streak=S.daily?.day===yesterday()||S.daily?.day===day()?S.daily.streak:0,n=dailyReady()?streak%7:((streak-1)%7)+1;
  const week=Array.from({length:7},(_,i)=>`<i class="${i<n?'on':''}${i===6?' rod':''}"></i>`).join('');
  return `<h2 class="vr-title">Earn</h2>
   <section class="panel vr-earn"><div class="vr-earn-ic"><img src="pack-foil-v6.webp" alt=""></div><div><b>Daily pack</b><small>Day ${dailyReady()?streak%7+1:((streak-1)%7)+1} of 7</small><span class="vr-week" aria-label="Day ${dailyReady()?streak+1:streak} of 7. Day 7 adds a Super Rod">${week}</span></div><button type="button" class="btn primary sm" id="vrDaily"${dailyReady()?'':' disabled'}>${dailyReady()?'Claim':'Done'}</button></section>
   <section class="panel vr-earn"><div class="vr-earn-ic">${ICON.club}</div><div><b>Exhibition</b><small>Win ${EXH_WIN} · lose ${EXH_LOSS} · ${exhLeft()} left today</small></div><button type="button" class="btn primary sm" id="vrExh"${exhLeft()>0&&full(slots())?'':' disabled'}>Play</button></section>
   <div class="vr-sec-h"><h3>Missions</h3><span class="vr-label">${got.length} / ${MISSIONS.length}</span></div>
   <ol class="vr-missions">${show.map(m=>{const v=Math.min(m.goal,m.v()),done=v>=m.goal,claimed=S.claimed.includes(m.id);return `<li class="${claimed?'got':done?'done':''}"><span><b>${esc(m.t)}</b><small>${rewardText(m.rw)}</small><span class="vr-bar" aria-hidden="true"><i style="width:${Math.round(v/m.goal*100)}%"></i></span></span>${claimed?'<em>Done</em>':done?`<button type="button" class="btn primary sm" data-claim="${m.id}">Claim</button>`:`<em>${v} / ${m.goal}</em>`}</li>`}).join('')}</ol>
   <button type="button" class="btn quiet vr-back" id="vrAllM">${ui.allMissions?'Show less':'All missions'}</button>`;
 }
 function gymHTML(g){
  const them=gymClub(g),me=effective(slots()),ok=full(me),p=ok?seriesOdds(me,them):0,won=S.badges.includes(g.n);
  const top=FULL.map(s=>[s,them[s]]).sort((a,b)=>posOvr(b[1],b[0])-posOvr(a[1],a[0])).slice(0,4),coins=won?Math.round(g.coins*REMATCH):g.coins;
  const cell='<td></td>'.repeat(5);
  return `<div>${stepHTML('GYM',g.n,8)}${dash(8,g.n)}</div>
   <section class="panel vr-gymhero" style="--gc:${TYPE_COLORS[g.types[0]]}"><img src="${art(g.ace)}" alt="" class="vr-ace"><div class="vr-gym-in"><h2 class="vr-title">${g.town} Gym</h2><p class="vr-sub">${esc(g.leader)} · ${types(g)}</p><span class="vr-pill">Best of 5</span>
    <div class="vr-topcards" aria-label="Top cards">${top.map(([s,m])=>`<span>${tok(m)}<b>${posOvr(m,s)}</b></span>`).join('')}</div></div></section>
   <div class="vr-score"><table aria-label="Series scoreboard"><thead><tr><th></th>${[1,2,3,4,5].map(i=>`<th scope="col">${i}</th>`).join('')}<th scope="col" class="vr-tot">OVR</th></tr></thead><tbody><tr><th scope="row">You</th>${cell}<td class="vr-tot">${clubRating(me)}</td></tr><tr><th scope="row">${esc(g.leader)}</th>${cell}<td class="vr-tot">${clubRating(them)}</td></tr></tbody></table></div>
   <p class="vr-odds">${ok?`${Math.max(5,Math.min(95,Math.round(p*20)*5))}% chance to win`:'Fill all 16 spots to play'}</p>
   <section class="vr-dug" aria-label="${won?'Rematch reward':'First win rewards'}"><h4>${won?'REMATCH':'FIRST WIN'}</h4><div class="vr-dug-in"><span>${COIN}<b>${fmt(coins)}</b></span>${!won&&g.item?`<span>${ITEM_ICON[g.item]?itemImg(ITEM_ICON[g.item]):`<img class="pk" src="pack-foil-v6.webp" alt="">`}<b>${ITEM_NAME[g.item]}</b></span>`:''}</div>${won?'':`<p>+ ${g.badge} Badge</p>`}</section>
   <button type="button" class="btn primary vr-cta" id="vrPlay"${ok?'':' disabled'}>Play series</button>
   <button type="button" class="btn quiet vr-back" data-go="club">Edit lineup</button>`;
 }
 function badgeSVG(g){
  const c=TYPE_COLORS[g.types[0]]||'#968233';
  return `<svg class="vr-badge" viewBox="0 0 170 170" aria-hidden="true"><path d="M85 8L150 46V124L85 162L20 124V46Z" fill="#2b3240"/><path d="M85 18L141 51V119L85 152L29 119V51Z" fill="${c}"/><path d="M85 18L141 51L85 85Z" fill="#fff" opacity=".28"/><path d="M29 51L85 18V85Z" fill="#fff" opacity=".42"/><path d="M141 119L85 152V85Z" fill="#000" opacity=".2"/><path d="M85 152L29 119L85 85Z" fill="#000" opacity=".1"/><path d="M85 58L108 72V100L85 113L62 100V72Z" fill="#14233a" opacity=".75"/><text x="85" y="96" text-anchor="middle" font-family="Oswald,sans-serif" font-weight="700" font-size="30" fill="#fff">${g.n}</text></svg>`;
 }
 function lineScore(R,name){
  const games=R.results.map(x=>`<td class="${x.won?'w':'l'}">${x.me}</td>`).join(''),theirs=R.results.map(x=>`<td>${x.opp}</td>`).join(''),head=R.results.map((x,i)=>`<th scope="col">${i+1}</th>`).join('');
  return `<div class="vr-score"><table aria-label="Line score"><thead><tr><th></th>${head}<th scope="col" class="vr-tot">W</th></tr></thead><tbody><tr><th scope="row">You</th>${games}<td class="vr-tot${R.won?' hi':''}">${R.w}</td></tr><tr><th scope="row">${esc(name)}</th>${theirs}<td class="vr-tot${R.won?'':' hi'}">${R.l}</td></tr></tbody></table></div>`;
 }
 function starHTML(mvp){return mvp?.m?`<p class="vr-star">${tok(mvp.m)}<span><small>STAR</small><b>${esc(mvp.name)}</b><em>${mvp.line}</em></span></p>`:''}
 function inningsHTML(R,name){
  const g=R.box?.g?.[0];if(!g)return lineScore(R,name);
  const n=Math.max(9,g.ln[0].length,g.ln[1].length),cols=Array.from({length:n},(_,i)=>i);
  const row=(i,who)=>`<tr><th scope="row">${esc(who)}</th>${cols.map(c=>`<td>${g.ln[i][c]??''}</td>`).join('')}<td class="vr-tot${(i===0)===R.won?' hi':''}">${g.s[i]}</td><td class="vr-tot">${g.h[i]}</td></tr>`;
  return `<div class="vr-score inn"><table aria-label="Line score"><thead><tr><th></th>${cols.map(c=>`<th scope="col">${c+1}</th>`).join('')}<th scope="col" class="vr-tot">R</th><th scope="col" class="vr-tot">H</th></tr></thead><tbody>${row(0,'You')}${row(1,name.split(' ').pop())}</tbody></table></div>`;
 }
 function resultHTML(){
  const R=ui.result;
  if(R.exh){const g=R.results[0];return `<p class="vr-banner ${R.won?'w':'l'}"><small>Exhibition · ${esc(R.name)}</small><b>${R.won?'You win':'You lose'} ${g.me}–${g.opp}</b></p>
   ${inningsHTML(R,R.name)}${starHTML(R.mvp)}
   <div class="vr-tiles"><span class="vr-tile">${COIN}<b class="vr-cnt wide">+${R.coins}</b><small>COINS</small></span><span class="vr-tile"><b class="vr-big">${exhLeft()}</b><small>LEFT TODAY</small></span></div>
   <button type="button" class="btn primary vr-cta" id="vrExh"${exhLeft()>0?'':' disabled'}>Play another</button><button type="button" class="btn quiet vr-back" data-go="earn">Back to Earn</button>`}
  const g=GYMS[R.n-1],nx=nextGym(),table=lineScore(R,g.leader);
  if(!R.won)return `<p class="vr-banner l"><small>${g.town} Gym · lost ${R.l}–${R.w}</small><b>${esc(g.leader)} wins this one</b></p>${table}${starHTML(R.mvp)}
   <button type="button" class="btn primary vr-cta" id="vrRetry">Try again</button><button type="button" class="btn quiet vr-back" data-go="club">Edit your club</button>`;
  const rew=[`<span class="vr-tile">${COIN}<b class="vr-cnt wide">+${fmt(R.coins)}</b><small>COINS</small></span>`];
  if(R.item)rew.push(`<span class="vr-tile">${ITEM_ICON[R.item]?itemImg(ITEM_ICON[R.item]):`<img class="pk" src="pack-foil-v6.webp" alt="">`}<b class="vr-cnt">${R.item==='candy2'?2:1}</b><small>${R.item==='candy2'?'RARE CANDY':ITEM_NAME[R.item].toUpperCase()}</small></span>`);
  return `<p class="vr-victory">Victory!</p><p class="vr-label vr-center">${g.town} Gym · won ${R.w}–${R.l}</p>
   ${R.first?`<div class="vr-badgewrap">${badgeSVG(g)}<b class="vr-title">${g.badge} Badge</b></div>`:''}
   ${table}${starHTML(R.mvp)}
   <div class="vr-tiles">${rew.join('')}</div>
   ${nx&&R.first?`<button type="button" class="panel vr-next sm" data-gym="${nx.n}" style="--gc:${TYPE_COLORS[nx.types[0]]}"><span class="vr-next-in"><span class="vr-label">NEXT · GYM ${nx.n} / 8</span><b class="vr-title">${nx.town} Gym</b><span class="vr-sub">${esc(nx.leader)} · ${types(nx)}</span></span></button>`:''}
   <button type="button" class="btn primary vr-cta" data-go="home">Back to Victory Road</button>`;
 }
 function candyList(){
  const out=[];for(const m of owned())for(const k of kidsOf(m.num))out.push({m,k,next:evolved(m,k)});
  return out.sort((a,b)=>(b.next.ovr-b.m.ovr)-(a.next.ovr-a.m.ovr));
 }
 function candyHTML(){
  const list=candyList(),pick=ui.candy;
  return `<div class="vr-sec-h"><h2 class="vr-title">Rare Candy</h2><span class="vr-label">${S.candy} left</span></div>
   <div class="vr-candies" role="radiogroup" aria-label="Choose a card to evolve">${list.map(x=>{const on=pick&&pick.id===x.m.id&&pick.k===x.k;return `<button type="button" role="radio" aria-checked="${!!on}" class="vr-cd${on?' on':''}" data-cid="${x.m.id}" data-k="${x.k}">${tok(x.m)}<span><b>${esc(x.m.name)} › ${esc(x.next.name)}</b><small>${x.m.ovr} › ${x.next.ovr}</small></span><em>+${x.next.ovr-x.m.ovr}</em></button>`}).join('')||'<p class="vr-tip">No cards can evolve right now</p>'}</div>
   <button type="button" class="btn primary vr-cta" id="vrUseCandy"${pick&&S.candy?'':' disabled'}>${pick?`Evolve ${esc(card(pick.id)?.name||'')}`:'Choose a card'}</button>`;
 }
 // ---------- packs: tear, reveal, choose ----------
 function wireTear(){
  const pk=$('vrPack');if(!pk||!window.vrTearPack)return;
  const kind=S.pending?.kind||'starter';
  vrTearPack(pk,pk.dataset.src,{ids:()=>ensurePending(kind).ids,open:()=>{ensurePending(kind);reveal()}});
 }
 function reveal(){if(!S.pending)return;openReveal({ids:S.pending.ids.slice(),vr:{spread}})}
 function spread(el){const p=S.pending;if(!p){closeReveal();draw();return}if(p.kind==='starter')starterSpread(el,p);else keepSpread(el,p)}
 const FLAG={new:['new','New'],train:['dupe','Train +2'],family:['dupe','Train +1'],evolve:['evo','Evolves'],maxed:['dull','Maxed'],sibling:['dull','Same family']};
 function starterSpread(el,p){
  const pl=starterPlan(p.ids),no=STARTER_PACKS-S.starterLeft+1;
  el.innerHTML=`<div class="rv-top"><span class="rv-count">${S.bonus>0?'Bonus pack':`Pack ${no} of ${STARTER_PACKS}`}</span><span class="vr-rvcoins">${COIN}${fmt(S.coins)}</span></div>
   <div class="rv-grid">${pl.map(x=>`<div class="rv-mini vr-mini">${cardHTML(x.m,true)}<span class="vr-flag ${FLAG[x.kind][0]}">${x.kind==='maxed'||x.kind==='sibling'?`Sells ${QUICK[tierOf(x.m)]}`:FLAG[x.kind][1]}</span></div>`).join('')}</div>
   <button type="button" class="btn primary vr-keep" id="vrKeep">Add to your club</button>`;
  el.querySelector('#vrKeep').onclick=()=>{
   for(const x of pl){if(keepable(x))applyOutcome(x);else S.coins+=QUICK[tierOf(x.m)]}
   S.pending=null;S.starterLeft=Math.max(0,S.starterLeft-1);
   if(!S.starterLeft&&S.cards.length<16){S.starterLeft=1;S.bonus=(S.bonus||0)+1}
   if(!S.starterLeft){S.bonus=0;S.lineup={};const a=assign(owned(),FULL);for(const s of FULL)if(a[s])S.lineup[s]=a[s].id;S.lineup={...bestLineup().L};ui.msg='Your club is set';ui.view='home'}
   save();closeReveal();draw();page.scrollTop=0;
  };
  el.querySelector('#vrKeep').focus({preventScroll:true});
 }
 const pos=s=>lbl(s).replace(/\d+$/,"");
 // Where a pack card would help: the club change it brings, or what it trains, evolves or sells for.
 function recFor(x){
  const L=S.lineup,base=clubRating(effective(toSlots(L))),club=T=>clubRating(effective(toSlots(T)));
  if(x.kind==='new'){
   let best={s:null,c:base};for(const s of FULL){const c=club({...L,[s]:x.m.id});if(c>best.c)best={s,c}}
   if(best.s){const cur=L[best.s]&&card(L[best.s]);return {gain:best.c-base,tone:'up',main:`Club ${base} › ${best.c}`,sub:`Starts at ${pos(best.s)}${cur?` over ${cur.name}`:''}`}}
   const s=FULL.reduce((a,t)=>posOvr(x.m,t)>posOvr(x.m,a)?t:a,FULL[0]);return {gain:0,tone:'',main:'Bench',sub:`Best at ${pos(s)} · ${posOvr(x.m,s)}`};
  }
  if(x.kind==='train'||x.kind==='family'||x.kind==='evolve'){
   const T={};for(const s in L)T[s]=L[s]===x.o.id?x.next.id:L[s];const c=club(T),g=Math.max(c-base,0)+.5;
   if(x.kind==='evolve')return {gain:g,tone:'up',main:`${x.o.name} › ${x.next.name}`,sub:c>base?`Evolves · Club ${base} › ${c}`:`Evolves to ${x.next.ovr}`};
   return {gain:g,tone:'up',main:`${x.o.name} ${x.o.ovr} › ${x.next.ovr}`,sub:c>base?`Trains · Club ${base} › ${c}`:'Trains your card'};
  }
  return {gain:-1,tone:'sell',main:`Sells for ${QUICK[tierOf(x.m)]}`,sub:x.kind==='maxed'?`${x.o.name} is maxed`:`You have ${x.o.name}`};
 }
 // Swipe carousel: transform-only, so it stays smooth on phones.
 let carRO=null;
 function carousel(car,at,onPick){
  const items=[...car.querySelectorAll('.vr-ci')],n=items.length,W=264;let pos=at,cur=at,k=1,step=240,raf=0,dr=null;
  const place=(p,anim)=>{car.classList.toggle('anim',!!anim);
   items.forEach((it,i)=>{const d=i-p,a=Math.min(Math.abs(d),1);
    it.style.transform=`translate(-50%,-50%) translate3d(${(d*step).toFixed(1)}px,0,0) scale(${(k*(1-.15*a)).toFixed(4)})`;
    it.style.opacity=(1-.45*a).toFixed(3);it.style.zIndex=String(20-Math.round(Math.abs(d)*4));it.style.visibility=Math.abs(d)>2.4?'hidden':'';it.setAttribute('aria-hidden',String(i!==Math.round(p)))});
   const r=Math.max(0,Math.min(n-1,Math.round(p)));if(r!==cur){cur=r;onPick(r)}};
  const go=i=>{pos=Math.max(0,Math.min(n-1,i));place(pos,true)};
  const mid=car.parentElement;
  const measure=()=>{const H=items[0].offsetHeight||410,cw=car.clientWidth,avail=mid.clientHeight-[...mid.children].reduce((a,c)=>c===car?a:a+c.offsetHeight,0);if(!cw||avail<=0)return;
   k=Math.max(.55,Math.min(1.12,(avail-30)/H,cw*.7/W));car.style.height=Math.floor(H*k+30)+'px';car.style.setProperty('--cw',Math.round(W*k)+'px');step=W*k*.925+10;place(pos,false)};
  car.addEventListener('pointerdown',e=>{if(e.button>0)return;dr={x:e.clientX,y:e.clientY,p:pos,id:e.pointerId,on:false,t:[[e.timeStamp,e.clientX]]}});
  car.addEventListener('pointermove',e=>{if(!dr||e.pointerId!==dr.id)return;const dx=e.clientX-dr.x,dy=e.clientY-dr.y;
   if(!dr.on){if(Math.abs(dx)<6)return;if(Math.abs(dy)>Math.abs(dx)){dr=null;return}dr.on=true;try{car.setPointerCapture(e.pointerId)}catch{}car.classList.remove('anim')}
   let p=dr.p-dx/step;if(p<0)p*=.3;else if(p>n-1)p=n-1+(p-n+1)*.3;pos=p;
   dr.t.push([e.timeStamp,e.clientX]);if(dr.t.length>5)dr.t.shift();
   if(!raf)raf=requestAnimationFrame(()=>{raf=0;place(pos,false)})});
  const end=e=>{if(!dr||e.pointerId!==dr.id)return;const d=dr;dr=null;if(raf){cancelAnimationFrame(raf);raf=0}
   if(!d.on){if(e.type==='pointerup'){const it=e.target.closest?.('.vr-ci');if(it&&+it.dataset.i!==cur)go(+it.dataset.i)}return}
   const [t0,x0]=d.t[0],v=(e.clientX-x0)/Math.max(16,e.timeStamp-t0),from=Math.round(d.p);let t=Math.round(pos);
   if(v<-.3&&t<=from)t=from+1;else if(v>.3&&t>=from)t=from-1;go(t)};
  car.addEventListener('pointerup',end);car.addEventListener('pointercancel',end);
  car.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();go(cur+1)}else if(e.key==='ArrowLeft'){e.preventDefault();go(cur-1)}});
  car.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>go(cur+ +b.dataset.nav));
  carRO?.disconnect();carRO=new ResizeObserver(measure);carRO.observe(mid);
  measure();document.fonts?.ready.then(measure);
  return {go,get at(){return cur}};
 }
 function keepSpread(el,p){
  const list=owned(),xs=p.ids.map(id=>outcome(card(id),list)),recs=xs.map(recFor),sells=xs.map(x=>QUICK[tierOf(x.m)]),all=sells.reduce((a,b)=>a+b,0);
  const top=recs.reduce((bi,r,i)=>keepable(xs[i])&&r.gain>0&&(bi<0||r.gain>recs[bi].gain)?i:bi,-1);
  const start=top>=0?top:0;
  el.classList.add('vr-keeping');
  el.innerHTML=`<div class="rv-top"><span class="rv-count">Keep 1 of 5</span><span class="vr-rvcoins">${COIN}${fmt(S.coins)}</span></div>
   <div class="vr-mid"><div class="vr-car" id="vrCar" tabindex="0" role="group" aria-roledescription="carousel" aria-label="Pack cards. Swipe or use arrow keys.">
    ${xs.map((x,i)=>`<div class="vr-ci${i===top?' best':''}" data-i="${i}">${i===top?'<i class="vr-bestpick">Best pick</i>':''}${cardHTML(x.m)}</div>`).join('')}
    <button type="button" class="vr-nav prev" data-nav="-1" aria-label="Previous card">‹</button><button type="button" class="vr-nav next" data-nav="1" aria-label="Next card">›</button>
   </div>
   <div class="vr-tip" id="vrTip" aria-live="polite"></div>
   <div class="vr-dots" aria-hidden="true">${xs.map(()=>'<i></i>').join('')}</div></div>
   <div class="vr-act"><button type="button" class="btn primary vr-keepbtn" id="vrKeepOne"></button>
    <div class="vr-minor">${S.rods?`<button type="button" id="vrRod">Use Super Rod <b>${S.rods}</b></button>`:''}<button type="button" id="vrSellAll">Sell all <b>+${all}</b></button></div></div>`;
  const tip=el.querySelector('#vrTip'),kb=el.querySelector('#vrKeepOne'),dots=[...el.querySelectorAll('.vr-dots i')];
  const show=i=>{const r=recs[i],x=xs[i],ok=keepable(x);
   tip.className='vr-tip '+r.tone;tip.innerHTML=`<b>${esc(r.main)}</b><span>${esc(r.sub)}</span>`;void tip.offsetWidth;tip.classList.add('in');
   dots.forEach((d,j)=>d.classList.toggle('on',j===i));
   kb.disabled=!ok;kb.textContent=ok?`Keep ${x.m.name}`:`Can't keep · sells for ${sells[i]}`};
  show(start);
  const car=carousel(el.querySelector('#vrCar'),start,show);
  const release=i=>{const x=xs[i],b=bench();el.querySelector('.vr-relwrap')?.remove();
   el.insertAdjacentHTML('beforeend',`<div class="vr-relwrap"><div class="vr-relsheet" role="group" aria-label="Bench full"><p><b>Bench full.</b> Release one for ${esc(x.m.name)}</p><div class="vr-rels">${b.map(m=>`<button type="button" class="vr-bc" data-rel="${m.id}">${tok(m)}<span><b>${esc(m.name)}</b><small>${m.hspot} ${m.ovr} · +${QUICK[tierOf(m)]}</small></span></button>`).join('')}</div><button type="button" class="btn quiet" id="vrRelCancel">Cancel</button></div></div>`);
   const w=el.querySelector('.vr-relwrap');
   w.querySelectorAll('[data-rel]').forEach(bt=>bt.onclick=()=>finishKeep(x,all-sells[i],+bt.dataset.rel));
   w.querySelector('#vrRelCancel').onclick=()=>{w.remove();kb.focus({preventScroll:true})};w.onclick=e=>{if(e.target===w)w.remove()};w.querySelector('[data-rel]')?.focus({preventScroll:true})};
  kb.onclick=()=>{const i=car.at,x=xs[i];if(!keepable(x))return;
   if(x.kind==='new'&&!(bench().length<BENCH_MAX||Object.keys(S.lineup).length<16)){release(i);return}
   finishKeep(x,all-sells[i],null)};
  const rod=el.querySelector('#vrRod');if(rod)rod.onclick=()=>{if(!S.rods)return;S.rods--;p.ids=drawPack('store');save();closeReveal();ui.view='packs';draw();page.scrollTop=0};
  el.querySelector('#vrSellAll').onclick=()=>finishKeep(null,all,null);
  el.querySelector('#vrCar').focus({preventScroll:true});
 }
 function finishKeep(pick,coins,release){
  if(release){const r=card(release);if(r)S.coins+=QUICK[tierOf(r)];removeCard(release)}
  if(pick)applyOutcome(pick);
  S.coins+=coins;bump('packs');S.pending=null;
  ui.msg=!pick?`Sold for ${coins} coins`:pick.kind==='new'?`${esc(pick.m.name)} joined your bench · +${coins} coins`:pick.kind==='evolve'?`${esc(pick.o.name)} evolved into ${esc(pick.next.name)} · +${coins} coins`:`${esc(pick.o.name)} is now ${pick.next.ovr} · +${coins} coins`;
  carRO?.disconnect();carRO=null;ui.view=pick?.kind==='new'?'club':'home';
  save();closeReveal();draw();page.scrollTop=0;
 }
 // ---------- lineup ----------
 function swap(a,b){const x=S.lineup[a],y=S.lineup[b];if(y)S.lineup[a]=y;else delete S.lineup[a];if(x)S.lineup[b]=x;else delete S.lineup[b]}
 function tapSlot(s){
  if(!ui.sel){if(S.lineup[s]||bench().length)ui.sel={slot:s}}
  else if(ui.sel.slot===s)ui.sel=null;
  else if(ui.sel.slot){swap(ui.sel.slot,s);ui.sel=null;save()}
  else{S.lineup[s]=ui.sel.id;ui.sel=null;save()}
  draw();
 }
 function tapBench(id){
  if(ui.sel?.slot){S.lineup[ui.sel.slot]=id;ui.sel=null;save()}
  else ui.sel=ui.sel?.id===id?null:{id};
  draw();
 }

 // ---------- games ----------
 function playGym(g){
  const me=effective(slots());if(!full(me))return;
  window.playGymSeries?.({team:g.leader,slots:gymClub(g),mySlots:me,device:'gym'+g.n},{bestOf:5,home:HOME5,title:`${g.town} Gym · Best of 5`,onEnd:res=>finishSeries(g,res)});
 }
 function finishSeries(g,res){
  S=load()||S;
  const first=res.won&&!S.badges.includes(g.n),rec=S.record[g.n]||{w:0,l:0};
  rec[res.won?'w':'l']++;S.record[g.n]=rec;
  let coins=0,item=null;
  if(res.won){
   coins=first?g.coins:Math.round(g.coins*REMATCH);S.coins+=coins;
   if(first){S.badges.push(g.n);item=g.item;if(item==='rod')S.rods++;else if(item==='candy')S.candy++;else if(item==='candy2')S.candy+=2;else if(item==='pack')S.free++}
  }
  save();ui.result={n:g.n,won:res.won,w:res.w,l:res.l,results:res.results,first,coins,item,mvp:res.mvp};go('result');
 }
 function playExh(){
  if(exhLeft()<=0||!full(slots()))return;
  const o=exhClub();if(!o.slots)return;
  window.playGymSeries?.({team:o.name,slots:o.slots,mySlots:effective(slots()),device:'exh'},{bestOf:1,home:[Math.random()<.5],title:`Exhibition · ${o.name}`,onEnd:res=>{
   S=load()||S;const coins=res.won?EXH_WIN:EXH_LOSS;S.coins+=coins;bump('exh');if(res.won)bump('exhWon');
   S.exhDay={day:day(),n:(S.exhDay?.day===day()?S.exhDay.n:0)+1};save();
   ui.result={exh:true,name:o.name,won:res.won,w:res.w,l:res.l,results:res.results,coins,box:res.box,mvp:res.mvp};go('result');
  }});
 }
 function useCandy(){
  const c=ui.candy;if(!c||!S.candy)return;const m=card(c.id);if(!m)return;
  const next=evolved(m,c.k);swapId(m.id,next.id);S.candy--;bump('evolved');ui.candy=null;
  ui.msg=`${esc(m.name)} evolved into ${esc(next.name)}: ${m.ovr} › ${next.ovr}.`;save();go('home');
 }
 function wire(){
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f};
  on('vrClose',close);
  on('vrBack',()=>go((BACK[ui.view]||['home'])[0]));
  on('vrSignIn',()=>window.Account?.open('in'));
  page.querySelectorAll('[data-region]').forEach(b=>b.onclick=()=>{ui.region=+b.dataset.region;ui.pick=null;draw()});
  page.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{ui.pick=+b.dataset.st;draw()});
  on('vrChoose',()=>{const u=user();if(!u||!ui.pick)return;S=blank(u.id);S.region=ui.region;S.starter=ui.pick;addCard(ui.pick);save();draw();page.scrollTop=0});
  page.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
  page.querySelectorAll('[data-gym]').forEach(b=>b.onclick=()=>{ui.gym=+b.dataset.gym;go('gym')});
  page.querySelectorAll('[data-vrslot]').forEach(b=>b.onclick=()=>tapSlot(b.dataset.vrslot));
  page.querySelectorAll('[data-bench]').forEach(b=>b.onclick=()=>tapBench(+b.dataset.bench));
  page.querySelectorAll('[data-claim]').forEach(b=>b.onclick=()=>{const m=MISSIONS.find(x=>x.id===b.dataset.claim);if(!m||S.claimed.includes(m.id)||m.v()<m.goal)return;S.claimed.push(m.id);give(m.rw);save();draw()});
  page.querySelectorAll('[data-cid]').forEach(b=>b.onclick=()=>{ui.candy={id:+b.dataset.cid,k:+b.dataset.k};draw()});
  on('vrAuto',()=>{S.lineup={...bestLineup().L};ui.sel=null;save();draw()});
  on('vrRelease',()=>{const id=ui.sel?.id,m=id&&card(id);if(!m)return;S.coins+=QUICK[tierOf(m)];removeCard(id);ui.sel=null;save();draw()});
  on('vrBuy',()=>{if(S.pending||S.coins<PACK_PRICE)return;S.coins-=PACK_PRICE;S.pending={kind:'store',ids:drawPack('store')};save();draw()});
  on('vrFree',()=>{if(S.pending||S.free<1)return;S.free--;S.pending={kind:'free',ids:drawPack('store')};save();draw()});
  on('vrDaily',()=>{if(!dailyReady())return;const streak=S.daily?.day===yesterday()?S.daily.streak+1:1;S.daily={day:day(),streak};S.free++;const rod=streak%7===0;if(rod)S.rods++;ui.msg=`Daily pack added${rod?' plus a Super Rod for a 7-day streak':''}. Open it in Packs.`;save();go('home')});
  on('vrExh',playExh);
  on('vrAllM',()=>{ui.allMissions=!ui.allMissions;draw()});
  on('vrCandy',()=>{ui.candy=null;go('candy')});
  on('vrUseCandy',useCandy);
  on('vrPlay',()=>playGym(GYMS[ui.gym-1]));
  on('vrRetry',()=>go('gym'));
  wireTear();
 }

 // ---------- coins outside the screen ----------
 function chip(){
  const s=live();let c=$('vrChip');
  const btn=$('vrBtn');if(btn)btn.textContent=s?`Victory Road · ${fmt(s.coins)}`:'Victory Road';
  if(!s){c?.remove();return}
  if(!c){c=document.createElement('button');c.type='button';c.id='vrChip';c.className='vr-chip';c.onclick=open;document.querySelector('header.top')?.appendChild(c)}
  c.innerHTML=`${COIN}<b>${fmt(s.coins)}</b>`;c.setAttribute('aria-label',`Victory Road, ${s.coins} coins`);
 }
 // Desktop header: a button beside League and Records.
 {const b=document.createElement('button');b.className='btn lbbtn';b.id='vrBtn';b.type='button';b.textContent='Victory Road';b.onclick=open;document.getElementById('settings')?.appendChild(b)}
 function toast(text){const t=document.createElement('p');t.className='vr-toast';t.setAttribute('role','status');t.textContent=text;document.body.appendChild(t);setTimeout(()=>t.remove(),3600)}
 // Every finished draft season pays coins to your Victory Road club.
 const fin=finish;
 finish=function(){
  const had=!!run?.result,v=fin.apply(this,arguments);
  try{
   S=load();const s=live();
   if(!had&&run?.result&&!run.vrPaid&&s){const c=10+Math.floor((run.result.wins||0)/8);s.coins+=c;s.earned=(s.earned||0)+c;bump('drafts');run.vrPaid=true;saveRun();save();toast(`+${c} coins for your Victory Road club`)}
  }catch(e){}
  return v;
 };
 // Tuning hook, only with ?vrdebug in the address.
 if(/vrdebug/.test(location.search))window.__vr={chemistry,effective,buildClub,seriesOdds,gymClub,GYMS,pool,drawPackFor:(region,kind)=>{const keep=S;S={region};const ids=drawPack(kind);S=keep;return ids}};
 chip();
 // Left the app on the Road tab: come back to it.
 if(store.get(TAB)==='road')setTimeout(open,0);
})();
