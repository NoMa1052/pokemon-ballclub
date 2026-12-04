/* Victory Road: a club you keep, on its own screen under the Road tab.
   Pick a starter and open four starter packs to fill your 16. After that every pack is a choice: keep one card,
   the rest sell for coins. Players who share a type or a region link up for chemistry. Beat the eight Kanto gyms
   in best-of-5 series. Coins come from gyms, exhibitions, missions, a daily pack and draft seasons.
   Saves to the signed-in profile (column vr), with this browser as a cache. */
window.vrRendering=false;
(() => {
 // RESET: bump to restart everyone's Victory Road. Saves from an earlier reset are ignored here and in v5-account.js mergeVR.
 const KEY='pbc8-vr',TAB='pbc8-tab',V=3,RESET=1,$=id=>document.getElementById(id);
 const PACK_PRICE=150,BENCH_MAX=6,STARTER_PACKS=4,REMATCH=.25,EXH_DAY=5,EXH_WIN=25,EXH_LOSS=5,CHEM_PTS=2;
 const QUICK={bronze:3,silver:10,gold:30};
 // Levels: every game pays XP to the Pokémon who played. Each level is +1 to every rating.
 // A basic form evolves at Lv 5, a middle form at Lv 9. A repeat card from a pack is XP for the one you own.
 const MAX_LV=10,EVO_LV=[5,9],LV_XP=[0,0,60,160,300,480,700,960,1260,1600,1980],XP_DUPE=200,XP_FAMILY=100,GYM_XP=1.25;
 const lvOf=xp=>{let L=1;while(L<MAX_LV&&xp>=LV_XP[L+1])L++;return L};
 // Pokémon missions unlock TMs: a hitter's first 10 hits, then 5 home runs; a pitcher's first 15 strikeouts, then 45.
 const TM_GOALS={bat:[['h',10,'hits'],['hr',5,'home runs']],pit:[['k',15,'strikeouts'],['k',45,'strikeouts']]},TM_PTS=3;
 const TM_KIND={bat:['Batting','Power, Contact, Speed'],glove:['Fielding','Defense, Arm'],sp:['Starter','Control, Stamina'],rp:['Closer','Stuff']};
 const DAILY=[['win','Win 3 games',3],['hits','Get 25 hits',25],['hr','Hit 3 home runs',3],['k','Strike out 20 batters',20],['runs','Score 15 runs',15],['games','Play 5 games',5],['pack','Open a pack',1],['practice','Finish 2 practices',2],['clutch','Come through in the clutch',1]];
 // Practice: three a day, one Pokémon at a time. Batting is 3 at-bats, pitching is 3 batters.
 const PRACTICE_DAY=3,DERBY_DAY=1,DERBY_HR=5,DERBY_TEN=25;
 const DAILY_COINS=40;
 const GEN=[[1,151],[152,251],[252,386],[387,493],[494,649]];
 const REGIONS=['Kanto','Johto','Hoenn','Sinnoh','Unova'];
 // One pack per region, Gen 1 to 5. You pick which one to open; your own region builds region chemistry.
 const PACK_ART=r=>`vr-pack-${REGIONS[r>=0&&r<5?r:0].toLowerCase()}.webp`;
 const STARTERS=[[1,4,7],[152,155,158],[252,255,258],[387,390,393],[495,498,501]];
 // Per card: bronze, silver, gold. Starter packs mix Gen 1 to 5 and are mostly bronze on purpose.
 const ODDS={starter:[.75,.24,.01],store:[.55,.40,.05]};
 // Region packs get better as you earn badges: a 90+ card is 1 in 100 before Brock, about 1 in 9 at the end.
 const STORE_ODDS=[[.72,.27,.01],[.66,.31,.03],[.66,.31,.03],[.58,.37,.05],[.58,.37,.05],[.50,.42,.08],[.50,.42,.08],[.44,.45,.11],[.44,.45,.11]];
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
 const ITEM_NAME={rod:'Super Rod',candy:'Rare Candy',candy2:'2 Rare Candy',pack:'Free pack',master:'Master Ball'};
 const ITEM_ICON={rod:'super-rod',candy:'rare-candy',candy2:'rare-candy',master:'master-ball'};
 // Elite Four (Dec 4): opens with all 8 badges. Back to back, best of 5 each, Blue waits at the end. No Pokémon Center
 // during a run and HP carries over (wear is halved so a deep bench can see it through). Lose a series: the run is over.
 // Clubs climb 93 to 96, Blue 98 (Lance's pool adds rock types, like his Aerodactyl, to reach 96).
 // Stadiums are Nolan's art (vr-e4-field-1..4); the Champion plays in vr-field.webp until his park exists.
 const E4_FEE=300,E4_HP=.5;
 const E4=[
  {n:9,e4:1,leader:'Lorelei',types:['ice','water'],ace:131,target:93,coins:500,item:'candy',pic:'lorelei',park:'vr-e4-field-1.webp',tile:'vr-gym-2.png',ts:96,line:'Cold pitching, cold bats. Yours will freeze.'},
  {n:10,e4:1,leader:'Bruno',types:['fighting','rock'],ace:68,target:94,coins:500,item:'candy',pic:'bruno',park:'vr-e4-field-2.webp',tile:'vr-gym-1.png',ts:96,line:'My lineup hits hard and never stops. Brace yourself.'},
  {n:11,e4:1,leader:'Agatha',types:['ghost','poison'],ace:94,target:95,coins:500,item:'candy',pic:'agatha',park:'vr-e4-field-3.webp',tile:'vr-gym-6.png',ts:48,line:'Night games are my games. Mind the shadows.'},
  {n:12,e4:1,leader:'Lance',types:['dragon','flying'],pool:['dragon','flying','rock'],ace:149,target:96,coins:600,item:'candy2',pic:'lance',park:'vr-e4-field-4.webp',tile:'vr-gym-7.png',ts:96,line:'Dragons close games. Get through me and the title is next.'},
  {n:13,e4:1,champ:1,leader:'Blue',types:[],ace:18,target:98,coins:2000,item:'master',pic:'blue',park:'vr-field.webp',tile:'vr-gym-8.png',ts:48,line:'I built my club to beat yours. Let\'s see who\'s Champion.'}];
 const gymOf=n=>n>8?E4[n-9]:GYMS[n-1];
 const HOME5=[false,false,true,true,false];
 const COIN='<svg class="vr-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ffcb05"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#a87800" stroke-width="1.8"/></svg>';
 const fmt=n=>Number(n||0).toLocaleString('en-US');
 const day=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 const yesterday=()=>{const d=new Date();d.setDate(d.getDate()-1);return day(d)};

 // ---------- save ----------
 const blank=uid=>({v:V,e:RESET,t:0,uid,region:0,starter:null,coins:0,rods:0,candy:0,free:0,starterLeft:STARTER_PACKS,cards:[],lineup:{},badges:[],record:{},pending:null,
  stats:{packs:0,trained:0,evolved:0,exh:0,exhWon:0,drafts:0,levels:0},dex:[],claimed:[],daily:null,exhDay:null,earned:0,pk:{},dm:null});
 // Version 2 saves had training points instead of levels: each point becomes a level, so every rating stays the same.
 function migrate(v){
  if(!v)return null;if(v.v===V){v.pk=v.pk||{};return v}if(v.v!==2)return null;
  v.pk={};const swap=new Map();
  for(const id of v.cards||[]){const m=card(id);if(!m)continue;const L=Math.min(MAX_LV,(m.friendship||0)+1);v.pk[root(m.num)]={xp:LV_XP[L],st:{},tm:[]};
   const nid=developedCard(m.num,L-1,m.evolutionSteps||0)?.id;if(nid&&nid!==id)swap.set(id,nid)}
  v.cards=(v.cards||[]).map(id=>swap.get(id)||id);for(const s in v.lineup||{})v.lineup[s]=swap.get(v.lineup[s])||v.lineup[s];
  v.stats.levels=0;v.dm=null;v.v=V;return v;
 }
 function load(){try{const v=JSON.parse(store.get(KEY)||'null');return v&&v.e===RESET?migrate(v):null}catch(e){return null}}
 let S=null;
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
 // Evolving keeps the level: a Lv 6 Charmeleon becomes a Lv 6 Charizard.
 const evolved=(m,to)=>card(developedCard(to,m.friendship||0,Math.min(2,(m.evolutionSteps||0)+stages(m.num,to))).id);
 const depth=n=>{let d=0,p=EVOLUTION_PARENT[n];while(p&&d<5){d++;p=EVOLUTION_PARENT[p]}return d};
 // A Pokémon with more than one evolution takes its best one.
 function evoTarget(m,L){const d=depth(m.num);if(d>=2||L<EVO_LV[d])return null;const k=kidsOf(m.num).filter(n=>n<=649).map(card).filter(Boolean).sort((a,b)=>b.ovr-a.ovr)[0];return k?k.num:null}
 const evoAt=m=>{const d=depth(m.num);return d<2&&kidsOf(m.num).some(n=>n<=649)?EVO_LV[d]:null};
 // Progress lives with the family, so it survives evolving: XP, stats for missions and learned TMs.
 const pk=m=>{const r=root(m.num);return S.pk[r]||(S.pk[r]={xp:LV_XP[Math.min(MAX_LV,(m.friendship||0)+1)],st:{},tm:[]})};
 const lvl=m=>lvOf(pk(m).xp);
 const roleOf=m=>m.hspot==='SP'||m.hspot==='RP'?'pit':'bat';
 const tmChoices=m=>roleOf(m)==='pit'?['sp','rp']:['bat','glove'];
 // What XP would do to a card: the new level, and an evolution if it reaches the level for one.
 function xpPreview(m,x){
  const p=pk(m),from=lvOf(p.xp),to=lvOf(Math.min(LV_XP[MAX_LV],p.xp+x));
  let n=card(developedCard(m.num,to-1,m.evolutionSteps||0).id),evo=null;
  for(let i=0;i<2;i++){const k=evoTarget(n,to);if(!k)break;n=card(developedCard(k,to-1,Math.min(2,(n.evolutionSteps||0)+1)).id);evo=n}
  return {from,to,m:n,evo};
 }
 const curOf=num=>S.cards.map(card).find(c=>c&&root(c.num)===root(num));
 // ---------- evolution scene ----------
 // Every evolution queues the classic scene: "What? X is evolving!", the sprite turns white and flickers between the two
 // forms faster and faster, a flash, then the new form. It waits until the screen is free (no game, mini game, pack or
 // dialog open) and plays them one after another. Tap to skip ahead; tap again to close.
 const evoQ=[];let evoOn=false,evoTry=0;
 const evoNm=m=>String(m.name).replace(/^Shiny /,'');
 function queueEvo(a,b){if(!a||!b||a.num===b.num)return;evoQ.push({a:{num:a.num,name:evoNm(a),shiny:!!a.shiny,ovr:a.ovr},b:{num:b.num,name:evoNm(b),shiny:!!b.shiny,ovr:b.ovr}});evoTry=0;setTimeout(playEvo,700)}
 const evoBusy=()=>!!(document.getElementById('series')||document.querySelector('.mg,.vr-kask,.vr-evs')||S?.pending||ui.packUp||!document.getElementById('vrIn'));
 // Release: the ball opens, he pops out, hops twice, waves goodbye by turning and running off; the coins float up.
 // Short and closes on its own so trimming a few players in a row stays quick. Tap closes it early.
 function playRelease(m,coins){
  if(!m)return;
  const el=document.createElement('div'),rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.className='vr-evs vr-rls';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',`Released ${m.name}`);el.tabIndex=-1;
  el.innerHTML=`<div class="vr-evs-stage"><span class="vr-rls-spot" aria-hidden="true">
    <span class="vr-rls-walk"><img class="vr-rls-mon" src="${SPRITE_URL(m.num,m.shiny)}" alt="" draggable="false"></span>
    <img class="vr-rls-ball" src="vr-ball.webp" alt="" draggable="false"><span class="vr-rls-coin">${COIN}<b>+${coins}</b></span></span></div>
   <div class="vr-evs-box" aria-live="polite"><p>Bye-bye, <b>${esc(m.name)}</b>!</p><small>+${coins} coins</small></div>`;
  document.body.appendChild(el);el.focus({preventScroll:true});
  const T=[],at=(ms,f)=>T.push(setTimeout(f,ms));let gone=false;
  const close=()=>{if(gone)return;gone=true;T.forEach(clearTimeout);el.classList.add('out');setTimeout(()=>el.remove(),rm?0:200)};
  el.onclick=close;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '||e.key==='Escape'){e.preventDefault();close()}};
  if(rm){el.classList.add('open','shown');at(1200,close);return}
  el.classList.add('shake');
  at(450,()=>{el.querySelector('.vr-rls-ball').src='vr-ball-open.webp';el.classList.add('open')});
  at(650,()=>el.classList.add('shown'));
  at(800,()=>el.classList.add('hop'));
  at(1500,()=>el.classList.add('go','coin'));
  at(2700,close);
 }
 // Pokémon Center: the most hurt players (up to 6) go into Poké Balls, drop into the healing machine, the tray blinks,
 // then they pop back out at full HP. Tap skips to the end, tap again closes. `hurt` is [{m,hp}] from before healing.
 function playHeal(hurt,cost,more){
  if(!hurt.length)return;
  const el=document.createElement('div'),rm=matchMedia('(prefers-reduced-motion: reduce)').matches,n=hurt.length;
  el.className='vr-evs vr-pcs';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Pokémon Center');el.tabIndex=-1;
  const hpc=v=>v<=0?' fnt':v<35?' low':v<70?' mid':'';
  el.innerHTML=`<div class="vr-evs-stage vr-pcs-stage"><div class="vr-pcs-in">
   <b class="vr-pcs-sign" aria-hidden="true">Pokémon Center</b>
   <div class="vr-pcs-row">${hurt.map(({m,hp},i)=>`<span class="vr-pcs-mon" style="--i:${i}"><img src="${SPRITE_URL(m.num,m.shiny)}" alt="" draggable="false"><i class="vr-pcs-hp"><i class="${hpc(hp)}" style="width:${Math.max(0,hp)}%"></i></i></span>`).join('')}</div>
   ${more?`<small class="vr-pcs-plus">+${more} more</small>`:''}
   <div class="vr-pcs-mach" aria-hidden="true"><span class="vr-pcs-scr"><i></i></span><span class="vr-pcs-tray">${Array.from({length:6},(_,i)=>`<span class="vr-pcs-slot" style="--i:${i}">${i<n?'<img src="vr-ball.webp" alt="">':''}</span>`).join('')}</span></div>
  </div></div>
  <div class="vr-evs-box" aria-live="polite"><p id="vrPcsT">Welcome to the <b>Pokémon Center</b>. Let's get your club back to full HP.</p><small id="vrPcsS"></small><i class="vr-evs-more" aria-hidden="true">▼</i></div>`;
  document.body.appendChild(el);el.focus({preventScroll:true});
  const T=[],at=(ms,f)=>T.push(setTimeout(f,ms)),mons=[...el.querySelectorAll('.vr-pcs-mon')],balls=[...el.querySelectorAll('.vr-pcs-slot img')];let done=false;
  const full=()=>el.querySelectorAll('.vr-pcs-hp i').forEach(b=>{b.className='';b.style.width='100%'});
  const finish=()=>{if(done)return;done=true;T.forEach(clearTimeout);el.classList.remove('heal');el.classList.add('done');
   mons.forEach(x=>x.classList.remove('away'));balls.forEach(b=>b.classList.remove('on'));full();
   el.querySelector('#vrPcsT').innerHTML=`Your club is back to <b>full HP</b>!`;el.querySelector('#vrPcsS').textContent=`Paid ${cost} coins`};
  const close=()=>{el.classList.add('out');setTimeout(()=>el.remove(),rm?0:200)};
  el.onclick=()=>{if(!done)finish();else close()};
  el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '||e.key==='Escape'){e.preventDefault();el.onclick()}};
  if(rm){at(700,finish);return}
  // In: each player turns red and shrinks into his ball, which drops into the tray.
  let t=700;for(let i=0;i<n;i++){const j=i;at(t,()=>{mons[j].classList.add('away');balls[j].classList.add('on')});t+=260}
  // The machine runs: tray and screen blink.
  at(t+250,()=>{el.classList.add('heal');el.querySelector('#vrPcsT').textContent='Healing…'});t+=250+1650;
  // Out: the balls open and the players hop back at full HP.
  at(t,()=>{el.classList.remove('heal');balls.forEach(b=>{b.src='vr-ball-open.webp';b.classList.add('pop')})});
  for(let i=0;i<n;i++){const j=i;at(t+150+j*110,()=>{mons[j].classList.remove('away');mons[j].classList.add('back');balls[j].classList.remove('on')})}
  at(t+250+n*110,full);at(t+950+n*110,finish);
 }
 function playEvo(){
  if(evoOn||!evoQ.length)return;
  if(evoBusy()){if(++evoTry<240)setTimeout(playEvo,500);return}
  evoOn=true;const {a,b}=evoQ.shift(),el=document.createElement('div'),rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.className='vr-evs';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',`${a.name} is evolving`);el.tabIndex=-1;
  el.innerHTML=`<div class="vr-evs-stage"><span class="vr-evs-dots" aria-hidden="true">${'<i></i>'.repeat(12)}</span><span class="vr-evs-mon"><img class="vr-evs-a" src="${SPRITE_URL(a.num,a.shiny)}" alt="" draggable="false"><img class="vr-evs-b" src="${SPRITE_URL(b.num,b.shiny)}" alt="" draggable="false"></span></div>
   <div class="vr-evs-box" aria-live="polite"><p id="vrEvsT">What? <b>${esc(a.name)}</b> is evolving!</p><small id="vrEvsS"></small><i class="vr-evs-more" aria-hidden="true">▼</i></div><i class="vr-evs-flash" aria-hidden="true"></i>`;
  document.body.appendChild(el);el.focus({preventScroll:true});
  const T=[],at=(ms,f)=>T.push(setTimeout(f,ms));let done=false;
  const finish=()=>{if(done)return;done=true;T.forEach(clearTimeout);el.classList.remove('white','flick','show-b-only');el.classList.add('done');
   el.querySelector('.vr-evs-flash').classList.add('go');
   el.querySelector('#vrEvsT').innerHTML=`Congratulations! Your <b>${esc(a.name)}</b> evolved into <b>${esc(b.name)}</b>!`;
   el.querySelector('#vrEvsS').textContent=b.ovr>a.ovr?`Rating ${a.ovr} › ${b.ovr}`:'';};
  const close=()=>{el.classList.add('out');setTimeout(()=>{el.remove();evoOn=false;if(evoQ.length)setTimeout(playEvo,250)},rm?0:200)};
  el.onclick=()=>{if(!done)finish();else close()};
  el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '||e.key==='Escape'){e.preventDefault();el.onclick()}};
  if(rm){at(900,finish);return}
  // Turn white, then flicker between the two forms, each swap quicker than the last.
  at(1200,()=>el.classList.add('white'));
  let t=1700,show=false;const gaps=[460,420,380,340,300,260,230,200,170,150,130,110,95,85,75,70,65,60,60,60,60,60];
  for(const g of gaps){t+=g;const s2=show=!show;at(t,()=>{el.classList.toggle('show-b',s2);el.classList.add('flick')})}
  at(t+120,()=>el.classList.add('show-b'));at(t+260,finish);
 }
 function giveXP(id,x){
  const m0=card(id);if(!m0||!S.cards.includes(id))return null;
  const pv=xpPreview(m0,x),p=pk(m0);p.xp=Math.min(LV_XP[MAX_LV],p.xp+x);
  if(pv.to>pv.from)bump('levels',pv.to-pv.from);if(pv.evo){bump('evolved');queueEvo(m0,pv.m)}
  if(pv.m.id!==m0.id)swapId(m0.id,pv.m.id);
  return {m0,m:pv.m,x,from:pv.from,to:pv.to,evo:pv.evo};
 }
 // TMs: role-focused training, the same way levels and chemistry add rating points.
 function focus(b,kind,pts){
  const m={...b,z:{...b.z},r:{...b.r},fldR:{...b.fldR},pd:{...b.pd}};
  const vf=r=>{const target=Math.min(99,ovr99(r)+pts);if(target<=ovr99(r))return r;const v=target>KNEE?KNEE-(CEIL-KNEE)*Math.log(1-(target-KNEE)/(CEIL-KNEE)):target;return (v-OVR_MID)/OVR_PER_RUN};
  const up=(keys,z)=>{for(const k of keys)if(k in m.r)m.r[k]=Math.min(99,b.r[k]+pts);for(const k of z)if(k in m.z)m.z[k]+=pts/18};
  if(kind==='bat'){m.dhR=vf(b.dhR);m.batR=b.batR+(m.dhR-b.dhR);m.zBat=b.zBat+pts/18;up(['atk','spd','spe'],['pow','con','eye','run'])}
  else if(kind==='glove'){for(const s in b.fldR){m.fldR[s]=vf(b.batR+b.fldR[s])-b.batR;m.pd[s]=b.pd[s]+pts}m.arm=b.arm+pts;up(['def','arm'],['glv','rng','arm'])}
  else if(kind==='sp'){m.spR=vf(b.spR);up(['ctl','hp'],['ctl','sta'])}
  else if(kind==='rp'){m.rpR=vf(b.rpR);m.clR=vf(b.clR);m.suR=vf(b.suR);up(['spa'],['stf','vel'])}
  return m;
 }
 const TMC=new Map();
 function withTM(m){
  if(!m||!S?.pk)return m;const t=S.pk[root(m.num)]?.tm;if(!t?.length)return m;
  const key=m.id+'|'+t.join();if(TMC.has(key))return TMC.get(key);
  let x=m;for(const k of t)x=focus(x,k,TM_PTS);setOverall(x);TMC.set(key,x);return x;
 }
 const mine=id=>withTM(card(id));
 const owned=()=>(live()?.cards||[]).map(mine).filter(Boolean);
 const ownerOf=(num,list)=>list.find(m=>root(m.num)===root(num));
 const seen=n=>{if(!S.dex.includes(n))S.dex.push(n)};
 function addCard(id){S.cards.push(id);seen(card(id).num);S.nw=[...(S.nw||[]),id].slice(-12)}
 // The bench can go over 6 while you open packs; trim it before the next game.
 const overBy=()=>Math.max(0,bench().length-BENCH_MAX),trimTxt=n=>`Release ${n} bench player${n>1?'s':''} first`,newMark=()=>{S.nw=[]};
 function swapId(a,b){S.cards=S.cards.map(id=>id===a?b:id);for(const s in S.lineup)if(S.lineup[s]===a)S.lineup[s]=b;seen(card(b).num)}
 function removeCard(id){const m=card(id);S.cards=S.cards.filter(x=>x!==id);for(const s in S.lineup)if(S.lineup[s]===id)delete S.lineup[s];if(m&&!curOf(m.num))delete S.pk[root(m.num)]}
 // Cards you own show their level on the art.
 const cardHTML=(m,mini,lv)=>{const was=window.vrRendering;window.vrRendering=true;try{const h=tcardHTML(m,mini);return lv?h.replace('<div class="tc-art">',`<div class="tc-art"><span class="vr-lvb">Lv ${lv}</span>`):h}finally{window.vrRendering=was}};
 S=load();

 // ---------- chemistry ----------
 // Players link with teammates who share a type (3 or more: +1, 6 or more: +2) or a region (5 or more: +1, 9 or more: +2).
 // Each player tops out at 3 chemistry, and every point is worth +2 to his ratings.
 const genOf=n=>GEN.findIndex(([a,b])=>n>=a&&n<=b);
 const TYPE_STEPS=[[6,2],[3,1]],GEN_STEPS=[[9,2],[5,1]];
 const step=(n,steps)=>{for(const [k,v] of steps)if(n>=k)return v;return 0};
 function chemistry(sl){
  const list=FULL.filter(s=>sl[s]),tc={},gc={},per={};let total=0;
  for(const s of list){const m=sl[s];for(const t of m.types)tc[t]=(tc[t]||0)+1;const g=genOf(m.num);gc[g]=(gc[g]||0)+1}
  for(const s of list){const m=sl[s],t=Math.max(...m.types.map(x=>step(tc[x],TYPE_STEPS))),g=step(gc[genOf(m.num)],GEN_STEPS);per[s]=Math.min(3,t+g);total+=per[s]}
  const links=[...Object.entries(tc).filter(([,n])=>n>=3).map(([t,n])=>({k:cap(t),n,v:step(n,TYPE_STEPS),c:TYPE_COLORS[t]})),
   ...Object.entries(gc).filter(([,n])=>n>=5).map(([g,n])=>({k:REGIONS[g],n,v:step(n,GEN_STEPS),c:'#7aa7ff'}))].sort((a,b)=>b.v-a.v||b.n-a.n);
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
 const slots=()=>{const o={};for(const s of FULL){const m=S.lineup[s]&&mine(S.lineup[s]);if(m)o[s]=m}return o};
 const full=sl=>FULL.every(s=>sl[s]);
 const clubRating=sl=>Object.keys(sl).length?rosterRating(sl,FULL):0;
 const projected=sl=>full(sl)?winsFor(rating(sl,FULL)):0;
 const bench=()=>{const used=new Set(Object.values(S.lineup));return owned().filter(m=>!used.has(m.id)).sort((a,b)=>b.ovr-a.ovr)};
 const toSlots=L=>{const o={};for(const s of FULL)if(L[s]){const m=mine(L[s]);if(m)o[s]=m}return o};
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
 function drawPack(kind,region){
  const [lo,hi]=kind==='starter'?[1,649]:GEN[region]||GEN[S.region]||GEN[0],P=pool().filter(m=>m.num>=lo&&m.num<=hi),ids=[];
  let odds=kind==='starter'?ODDS.starter:storeOdds(),mb=false;
  // Items you switched on for this pack: Luck Incense triples the gold odds, a Big Nugget makes one card gold.
  if(kind!=='starter'){if(S.useInc&&S.incense>0){odds=[Math.max(.1,odds[0]-odds[2]*2-.08),odds[1]+.08,odds[2]*3];S.incense--;S.useInc=false}if(S.useNug&&S.nugget>0){mb=true;S.nugget--;S.useNug=false}}
  for(let guard=0;ids.length<5&&guard<200;guard++){
   const r=Math.random(),t=mb&&!ids.length?'gold':r<odds[0]?'bronze':r<odds[0]+odds[1]?'silver':'gold';
   let b=P.filter(m=>tierOf(m)===t&&!ids.includes(m.id));if(!b.length)b=P.filter(m=>!ids.includes(m.id));
   ids.push(b[Math.floor(Math.random()*b.length)].id);
  }
  return ids;
 }
 // What keeping a card would do, given the club as it is now.
 function outcome(m,list=owned()){
  const o=ownerOf(m.num,list);if(!o)return {kind:'new',m};
  const L=lvl(o),xp=m.num===o.num?XP_DUPE:XP_FAMILY;
  if(descends(m.num,o.num))return {kind:'evolve',m,o,next:evolved(o,m.num)};
  if(m.num===o.num||descends(o.num,m.num)){if(L>=MAX_LV)return {kind:'maxed',m,o};const pv=xpPreview(o,xp);return {kind:m.num===o.num?'train':'family',m,o,xp,next:pv.m,from:pv.from,to:pv.to,evo:pv.evo}}
  return {kind:'sibling',m,o};
 }
 const keepable=x=>['new','train','family','evolve'].includes(x.kind);
 function applyOutcome(x){
  if(x.kind==='new'){addCard(x.m.id);return}
  const cur=curOf(x.m.num);if(!cur)return;
  if(x.kind==='evolve'){const nx=evolved(cur,x.m.num);swapId(cur.id,nx.id);bump('evolved');queueEvo(cur,nx)}
  else if(x.kind==='train'||x.kind==='family'){giveXP(cur.id,x.xp);bump('trained')}
 }
 // Starter packs keep everything: repeats train or evolve on their own, anything that can't sells.
 function starterPlan(ids){const list=owned(),out=[];for(const id of ids){const m=card(id),x=outcome(m,list);out.push(x);if(x.kind==='new')list.push(m);else if(x.next)list[list.indexOf(x.o)]=x.next}return out}
 function ensurePending(kind){if(!S.pending){S.pending={kind,ids:drawPack(kind,S.region),region:S.region};save()}return S.pending}

 // ---------- clubs to play ----------
 // Try every rating cap on a set of cards and keep the club (chemistry applied) closest to the target.
 function buildClub(cards,target){
  let pick=null,gap=1e9;
  for(let cap=45;cap<=99;cap++){const c=cards.filter(m=>m.ovr<=cap);if(c.length<16)continue;const s=assign(c,FULL);if(!full(s))continue;const e=effective(s),r=rosterRating(e,FULL),d=Math.abs(r-target);if(d<gap){gap=d;pick=e}if(r>target+3)break}
  return pick;
 }
 const GYM_CACHE={};
 const gymClub=g=>GYM_CACHE[g.n]||(GYM_CACHE[g.n]=buildClub(pool().filter(m=>!g.types.length||m.types.some(t=>(g.pool||g.types).includes(t))),g.target));
 // Blue's ace: the starter that beats yours, like FireRed (Pidgeot when your starter isn't fire, water or grass).
 const blueAce=()=>{const t=card(S?.starter)?.types||[];return t.includes('fire')?9:t.includes('water')?3:t.includes('grass')?6:18};
 const e4Run=()=>S.e4?.run||null,e4Now=()=>e4Run()?E4[e4Run().i]:null,e4Open=()=>S.badges.length>=8;
 const nextGym=()=>GYMS.find(g=>!S.badges.includes(g.n))||null;
 const unlocked=g=>S.badges.includes(g.n)||g===nextGym();
 const storeOdds=()=>STORE_ODDS[Math.min(8,S.badges.length)];
 // Route trainers: beat the three on the road to a gym before you can challenge it. Their clubs climb toward the gym's level.
 const ROUTES=[null,
  {at:'Viridian Forest',t:[['bug_catcher','Bug Catcher Wes'],['youngster','Youngster Theo'],['lass','Lass Rena']]},
  {at:'Mt. Moon',t:[['hiker','Hiker Dale'],['super_nerd','Super Nerd Ivan'],['camper','Camper Gus']]},
  {at:'Route 6',t:[['picnicker','Picnicker Nell'],['sailor','Sailor Brody'],['swimmer_m','Swimmer Cole']]},
  {at:'Route 8',t:[['gentleman','Gentleman Hale'],['beauty','Beauty Vera'],['lass','Lass Pia']]},
  {at:'Cycling Road',t:[['black_belt','Black Belt Kenji'],['fisherman','Fisherman Rudy'],['cool_trainer_f','Ace Trainer Sasha']]},
  {at:'Silph Co.',t:[['scientist','Scientist Orin'],['psychic_m','Psychic Ezra'],['rocket_grunt_m','Rocket Grunt']]},
  {at:'Seafoam Islands',t:[['swimmer_m','Swimmer Dex'],['fisherman','Fisherman Lou'],['beauty','Beauty Coral']]},
  {at:'Route 22',t:[['cool_trainer_m','Ace Trainer Rex'],['cool_trainer_f','Ace Trainer Lena'],['black_belt','Black Belt Toru']]}];
 const ROUTE_GAP=[8,5,2],trainerCoins=n=>20+10*n,TR_CACHE={};
 function trainerClub(n,i){const k=n*10+i;if(TR_CACHE[k])return TR_CACHE[k];const g=GYMS[n-1],cards=shuffle(pool().slice(),rngFrom(9001+k*7919)).slice(0,140);return TR_CACHE[k]=buildClub(cards,g.target-ROUTE_GAP[i])}
 const routeBeat=n=>S.route?.[n]||[],routeClear=g=>S.badges.includes(g.n)||routeBeat(g.n).length>=3;
 // A gym costs coins to challenge (half for a rematch). Lose and the fee is gone.
 const gymFee=g=>Math.round(g.coins*(S.badges.includes(g.n)?.125:.25)/10)*10;
 // HP: games wear players down; sitting out and time bring them back. At 0 a Pokémon faints and can't play until healed.
 const HP_HOUR=10,HP_REST=12;
 function regenHP(){const now=Date.now();if(!S.hpT){S.hpT=now;return false}const h=(now-S.hpT)/36e5;if(h<.02)return false;S.hpT=now;if(!S.hp)return false;for(const k in S.hp){const v=S.hp[k]+h*HP_HOUR;if(v>=100||!S.cards.includes(+k))delete S.hp[k];else S.hp[k]=v}return true}
 const hpOf=id=>Math.round(Math.max(0,Math.min(100,S.hp?.[id]??100))),isFnt=id=>hpOf(id)<=0;
 const lineupFnt=()=>[...new Set(Object.values(S.lineup))].filter(isFnt).map(id=>card(id)).filter(Boolean);
 const healMiss=()=>S.cards.reduce((a,id)=>a+100-hpOf(id),0),healCost=()=>{const m=healMiss();return m>0?Math.max(10,Math.ceil(m/5)):0};
 const hurtList=()=>{const all=S.cards.map(id=>({m:card(id),hp:hpOf(id)})).filter(x=>x.m&&x.hp<100).sort((a,b)=>a.hp-b.hp);return {list:all.slice(0,6),more:Math.max(0,all.length-6)}};
 const healHours=()=>Math.ceil(Math.max(0,...S.cards.map(id=>100-hpOf(id)))/HP_HOUR);
 // After a game: who played loses HP (outs without hits drain hitters; outs and runs drain pitchers), everyone else rests.
 function wearHP(res,k=1){
  S.hp=S.hp||{};const used=new Set(),games=Math.max(1,res.results?.length||1),before={};for(const id of S.cards)before[id]=hpOf(id);
  const hit=(id,x)=>{if(!S.cards.includes(id))return;used.add(id);S.hp[id]=hpOf(id)-Math.round(x*k)};
  for(const b of res.bat||[])if(b.ab+b.bb)hit(b.id,8*games+Math.max(0,b.ab-3*b.h));
  for(const [id,t] of Object.entries(res.box?.pit?.[0]||{})){const n=+id,outs=t[0],r=t[2];if(n&&outs)hit(n,Math.round(outs*1.5+r*3))}
  for(const id of S.cards)if(!used.has(id)&&S.hp[id]!=null)S.hp[id]=hpOf(id)+HP_REST*games;
  const fnt=[];for(const k in S.hp){if(S.hp[k]>=100)delete S.hp[k];else if(S.hp[k]<=0){S.hp[k]=0;if(before[k]>0)fnt.push(card(+k)?.name)}}
  return fnt.filter(Boolean);
 }
 const hpBar=id=>{const v=hpOf(id);return v>=100?'':`<i class="vr-hpb${v<=0?' fnt':v<35?' low':''}" style="--hp:${v}%" aria-label="HP ${v}"></i>`};
 // Win a gym for the first time and you take any one of the leader's Pokémon (Nolan, Dec 4: not just his five best). Best first.
 function spoilIds(g){const c=gymClub(g);return FULL.map(x=>[x,c[x]]).filter(([,m])=>m).sort((a,b)=>posOvr(b[1],b[0])-posOvr(a[1],a[0])).map(([,m])=>m.id).filter((id,i,a)=>a.indexOf(id)===i)}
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
  ['p5','Open 5 packs',5,()=>stat('packs'),{coins:75}],
  ['e3','Win 3 exhibitions',3,()=>stat('exhWon'),{coins:60}],
  ['t3','Level up 10 times',10,()=>stat('levels'),{coins:60}],
  ['tr3','Beat 3 route trainers',3,()=>stat('trWon'),{coins:60}],
  ['g1','Earn your first badge',1,()=>S.badges.length,{coins:75}],
  ['d1','Finish a draft season',1,()=>stat('drafts'),{coins:100}],
  ['ev2','Evolve 2 cards',2,()=>stat('evolved'),{coins:75}],
  ['ch44','Reach 44 team chemistry',44,()=>chemistry(slots()).total,{coins:75}],
  ['c70','Reach a 70 club rating',70,()=>clubRating(effective(slots())),{coins:100}],
  ['dx40','Collect 40 different Pokémon',40,()=>S.dex.length,{free:1}],
  ['p20','Open 20 packs',20,()=>stat('packs'),{incense:1}],
  ['max','Get a Pokémon to Lv 10',1,()=>owned().some(m=>lvl(m)>=MAX_LV)?1:0,{free:1}],
  ['g4','Earn 4 badges',4,()=>S.badges.length,{candy:1}],
  ['ch48','Max out team chemistry at 48',48,()=>chemistry(slots()).total,{rods:1}],
  ['c80','Reach an 80 club rating',80,()=>clubRating(effective(slots())),{nugget:1}],
  ['e15','Win 15 exhibitions',15,()=>stat('exhWon'),{free:1}],
  ['tr12','Beat 12 route trainers',12,()=>stat('trWon'),{free:1}],
  ['p50','Open 50 packs',50,()=>stat('packs'),{candy:1}],
  ['dx100','Collect 100 different Pokémon',100,()=>S.dex.length,{free:1}],
  ['c90','Reach a 90 club rating',90,()=>clubRating(effective(slots())),{master:1}],
  ['g8','Earn all 8 badges',8,()=>S.badges.length,{coins:1000}]].map(([id,t,goal,v,rw])=>({id,t,goal,v,rw}));
 const rewardText=rw=>[rw.coins?`${fmt(rw.coins)} coins`:'',rw.free?`${rw.free} free pack${rw.free>1?'s':''}`:'',rw.rods?`${rw.rods} Super Rod`:'',rw.candy?`${rw.candy} Rare Candy`:''].filter(Boolean).join(' + ');
 const give=rw=>{S.coins+=rw.coins||0;S.free+=rw.free||0;S.rods+=rw.rods||0;S.candy+=rw.candy||0;S.incense=(S.incense||0)+(rw.incense||0);S.master=(S.master||0)+(rw.master||0);S.nugget=(S.nugget||0)+(rw.nugget||0)};
 const claimable=()=>MISSIONS.filter(m=>!S.claimed.includes(m.id)&&m.v()>=m.goal);
 const dailyReady=()=>S.daily?.day!==day();
 const exhLeft=()=>EXH_DAY-(S.exhDay?.day===day()?S.exhDay.n:0);
 // Three daily missions, the same three for the whole day. Each pays coins; all three add a Rare Candy.
 function dailies(){
  if(S.dm?.day!==day()){const r=rngFrom(hash(day()+'|'+(S.uid||''))),ids=shuffle(DAILY.map(d=>d[0]),r).slice(0,3);S.dm={day:day(),ids,p:{},done:[],bonus:false}}
  return S.dm;
 }
 const dailyDef=id=>{const d=DAILY.find(x=>x[0]===id);return {id,t:d[1],goal:d[2]}};
 function tickDaily(ev){
  const d=dailies(),out=[];
  for(const id of d.ids){const def=dailyDef(id);if(d.done.includes(id))continue;d.p[id]=Math.min(def.goal,(d.p[id]||0)+(ev[id]||0));if(d.p[id]>=def.goal){d.done.push(id);S.coins+=DAILY_COINS;out.push(def.t)}}
  if(d.done.length===d.ids.length&&!d.bonus){d.bonus=true;S.candy++;out.push('All 3 dailies: Rare Candy')}
  return out;
 }
 // Missions that teach a TM: they count the Pokémon's stats in Victory Road games.
 function tmNext(m){const p=pk(m),g=TM_GOALS[roleOf(m)],i=p.tmGot||0;if(i>=g.length)return null;const [k,n,t]=g[i];return {k,n,t,v:Math.min(n,p.st[k]||0)}}
 function checkTM(m){const p=pk(m);let got=0;for(let x=tmNext(m);x&&x.v>=x.n;x=tmNext(m)){p.tmGot=(p.tmGot||0)+1;p.tmReady=(p.tmReady||0)+1;got++}return got}
 const tmReady=()=>owned().filter(m=>(pk(m).tmReady||0)>0);
 // XP after a game or series. Everyone who played gets some; hits, homers, runs, walks, outs and strikeouts add more.
 function awardGame(res,mult){
  const gain=new Map(),add=(id,x)=>{if(id&&S.cards.includes(id))gain.set(id,(gain.get(id)||0)+x)},st=new Map(),tally=(id,o)=>{const t=st.get(id)||{};for(const k in o)t[k]=(t[k]||0)+o[k];st.set(id,t)};
  const wins=res.w||0,ev={win:wins,games:res.results.length,hits:0,hr:0,k:0,runs:res.results.reduce((a,x)=>a+x.me,0),clutch:(res.clutch||[]).filter(c=>c.ok).length};
  for(const b of res.bat||[]){const pa=b.ab+b.bb;if(!pa)continue;add(b.id,pa*3+b.h*8+b.hr*12+b.rbi*4+b.r*4+b.bb*3+wins*8);tally(b.id,{h:b.h,hr:b.hr,rbi:b.rbi});ev.hits+=b.h;ev.hr+=b.hr}
  for(const [id,t] of Object.entries(res.box?.pit?.[0]||{})){const n=+id,[outs,,,,k,starts]=t;if(!n||!outs)continue;add(n,outs*2+k*3+starts*5+wins*8);tally(n,{k,outs});ev.k+=k}
  if(res.mvp?.m?.id)add(res.mvp.m.id,20);
  for(const c of res.clutch||[])if(c.ok)add(c.id,25);
  // Games you managed yourself (a call, a clutch at-bat, a pitching change) pay 50% more XP than simmed ones.
  const play=1+.5*Math.min(1,(res.engaged||0)/Math.max(1,res.results.length));
  const rows=[],tms=[];
  for(const [id,x0] of gain){const before=card(id),t=st.get(id)||{},p=pk(before);for(const k in t)p.st[k]=(p.st[k]||0)+t[k];
   const r=giveXP(id,Math.round(x0*mult*play));if(!r)continue;const now=mine(r.m.id);if(checkTM(now))tms.push(now);
   rows.push({id:r.m.id,name:before.name,x:r.x,from:r.from,to:r.to,evo:r.evo?{from:before.name,fromNum:before.num,to:r.evo.name,num:r.evo.num}:null,xp:pk(now).xp})}
  rows.sort((a,b)=>b.x-a.x);
  return {rows,tms:tms.map(m=>root(m.num)),daily:tickDaily(ev),play};
 }

 // ---------- the screen ----------
 // Victory Road is its own page under the Road tab: the tab bar stays, and a reload comes back here.
 const ui={view:'home',region:0,pick:null,sel:null,gym:null,result:null,msg:'',candy:null,keep:null,release:null};
 const page=document.createElement('div');page.className='vr-page';page.id='vr';page.hidden=true;page.setAttribute('role','region');page.setAttribute('aria-label','Victory Road');
 page.innerHTML='<div class="vr-in" id="vrIn"></div>';
 document.body.appendChild(page);
 function open(){
  // Tapping Road while already here goes back to the Road home.
  if(!page.hidden&&!revealEl&&!document.getElementById('series')){ui.view='home';ui.psel=null;ui.cardPop=null;ui.clubOpen=null;ui.gymTeam=false}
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
 const go=v=>{ui.view=v;ui.sel=null;ui.keep=null;ui.cardPop=null;draw();page.scrollTop=0};
 // Redraw without losing your place in a full-screen list.
 const keepScroll=f=>{const y=$('vrEList')?.scrollTop||0;f();const el=$('vrEList');if(el)el.scrollTop=y};
 let earnTimer=0;
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!page.hidden&&ui.cardPop){ui.cardPop=null;draw();return}if(e.key==='Escape'&&!page.hidden&&ui.view==='club'&&ui.clubOpen!=null){ui.clubOpen=null;draw();return}if(e.key==='Escape'&&!page.hidden&&ui.view==='gym'&&ui.gymTeam&&ui.gymCard){ui.gymCard=null;draw();return}if(e.key==='Escape'&&!page.hidden&&ui.view==='gym'&&ui.gymTeam){ui.gymTeam=false;draw();return}if(e.key==='Escape'&&!page.hidden&&ui.regOpen){ui.regOpen=false;draw();return}if(e.key==='Escape'&&!page.hidden&&ui.field&&ui.packUp&&!revealEl){ui.packUp=false;draw();return}if(e.key==='Escape'&&!page.hidden&&ui.psel){ui.psel=null;draw();return}if(e.key==='Escape'&&!page.hidden&&page.querySelector('.vr-sheet')){ui.pick=null;ui.pop=null;draw();return}if(e.key==='Escape'&&!page.hidden&&!revealEl&&!document.getElementById('series')&&ui.view!=='home')go(ui.view==='gym'?'gyms':ui.view==='tm'?(ui.tmFrom||'home'):ui.view==='practice'?'earn':'home')});
 document.addEventListener('ballclub-signed-in',()=>{S=load();if(!page.hidden)draw();chip()});
 document.addEventListener('pbc-vr-synced',()=>{const was=JSON.stringify(S);S=load();if(JSON.stringify(S)!==was&&!page.hidden&&!revealEl&&!ui.packUp&&!document.getElementById('series'))draw();chip()});

 const dash=(n,on)=>`<div class="vr-dash" style="--n:${n}" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i class="${i<on?'on':''}"></i>`).join('')}</div>`;
 const stepHTML=(label,n,of)=>`<div class="vr-step"><b>${label}</b>${n!=null?`<strong>${n}</strong><span>/ ${of}</span>`:''}</div>`;
 const types=g=>g.types.map(cap).join(' and ');
 const art=n=>`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${n}.png`;
 const itemImg=k=>ITEM_ART[k]?`<img src="${ITEM_ART[k]}" alt="">`:'';
 const BACK={club:['home','Road'],packs:['home','Road'],gyms:['home','Road'],earn:['home','Road'],gym:['gyms','Gyms'],candy:['home','Road'],result:['home','Road'],tm:['club','Club'],practice:['earn','Earn'],derby:['earn','Earn'],options:['home','Road'],trim:['home','Road']};

 function draw(){
  const box=$('vrIn');if(!box)return;closePMenu();
  const u=user();let body,ready=false;
  if(!u)body=introHTML();
  else{
   if(S&&S.uid&&S.uid!==u.id)S=null;
   if(!S||S.starter==null)body=pickHTML();
   else if(ui.field)body=parkHTML();
   else if(S.pending?.kind==='starter'||S.starterLeft>0){ui.field=parkIdle();body=parkHTML()}
   else{ready=true;
    {const was=JSON.stringify(S.lineup);fillRotation();if(regenHP()||JSON.stringify(S.lineup)!==was)save()}
    if(S.pending&&ui.view!=='packs')ui.view='packs';
    body=ui.view==='club'?clubHTML():ui.view==='packs'?packsHTML():ui.view==='gyms'?gymsHTML():ui.view==='earn'?earnHTML():ui.view==='gym'?gymHTML(gymOf(ui.gym)):ui.view==='result'&&ui.result?resultHTML():ui.view==='candy'?candyHTML():ui.view==='tm'?tmHTML():ui.view==='practice'?practiceHTML():ui.view==='derby'?derbyHTML():ui.view==='options'?optionsHTML():ui.view==='spoil'?spoilHTML():ui.view==='trim'?trimHTML():homeHTML();
   }
  }
  const back=ready&&BACK[ui.view],s=live(),msg=ui.msg;ui.msg='';
  // Full-screen screens would hide an inline message, so there it shows as a toast over the screen.
  if(msg)body=(/class="vr-(gp|ep|cs|fs|open)[\s"]/.test(body)?`<p class="vr-msg vr-toast" role="status">${msg}</p>`:`<p class="vr-msg" role="status">${msg}</p>`)+body;
  const fsY=ui.packUp?0:box.querySelector('.vr-fs')?.scrollTop||0;
  box.innerHTML=`<header class="vr-top">${back?`<button type="button" class="vr-backbtn" id="vrBack"><span aria-hidden="true">‹</span> ${back[1]}</button>`:'<span class="vr-brand">Victory Road</span>'}<span class="vr-topr">${s?`<span class="vr-coins" aria-label="${s.coins} coins">${COIN}${fmt(s.coins)}</span>`:''}<button type="button" class="btn vr-exit" id="vrClose">Back to draft</button></span></header><div class="vr-body">${body}</div>`;
  wire();chip();
  if(fsY){const f=box.querySelector('.vr-fs');if(f)f.scrollTop=fsY}
 }

 // ---------- screens ----------
 // Signed out: the same dugout as the starter pick, without the Poké Balls until you sign in.
 function introHTML(){
  return `<div class="vr-open vr-gate">
   <div class="vr-scene" aria-hidden="true"></div>
   <button type="button" class="vr-obk" id="vrOpenBack" aria-label="Back to the draft"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg></button>
   <header class="vr-ohead"><img src="logo.webp" alt="Pokémon Ballclub" class="vr-ologo"><h1 class="vr-otitle">Victory Road</h1></header>
   <div class="vr-obox"><b>Build a club that lasts</b><span>Pick a starter, open packs and beat the 8 Kanto gyms. Your club saves to your account.</span>
    <button type="button" class="vr-fgo vr-ogo" id="vrSignIn">Sign in to play</button></div>
  </div>`;
 }
 function line(n){
  const out=[card(n)];for(let i=0;i<2;i++){const k=evoTarget(out[i],EVO_LV[depth(out[i].num)]||99);if(!k)break;out.push(card(k))}
  return out;
 }
 // The opening: the view from the dugout at sunset, Victory Road winding up the mountain past the outfield.
 // The scene is real pixel art (341 x 512) and the Poké Balls are drawn on the same pixel grid, sitting on the dugout rail.
 const BALL_POS=[-28,0,28];
 // The card keeps its real layout and is zoomed to whatever room the panel leaves, so small phones still see the whole thing.
 function fitStarter(){
  const sh=page?.querySelector('.vr-sheet');if(!sh)return;
  const box=sh.querySelector('.vr-sheet-card'),inner=sh.querySelector('.vr-sheet-in'),t=box?.querySelector('.tcard');if(!t)return;
  box.style.zoom=1;const h=t.offsetHeight,w=t.offsetWidth,rest=inner.offsetHeight-box.offsetHeight;
  box.style.zoom=Math.max(.45,Math.min(1,(sh.clientHeight-rest-6)/h,sh.clientWidth*.66/w)).toFixed(3);
 }
 addEventListener('resize',()=>fitStarter());
 function pickHTML(){
  const list=STARTERS[ui.region];if(!list.includes(ui.pick))ui.pick=null;
  const m=ui.pick?card(ui.pick):null,pop=m&&ui.pop===ui.pick;
  return `<div class="vr-open">
   <div class="vr-scene" aria-hidden="true"></div>
   <div class="vr-rail" role="radiogroup" aria-label="${REGIONS[ui.region]} starters">${list.map((n,i)=>`<button type="button" role="radio" aria-checked="${n===ui.pick}" aria-label="Poké Ball ${i+1}" class="vr-pball${n===ui.pick?' open':''}${n===ui.pick&&pop?' pop':''}" data-st="${n}" style="--x:${BALL_POS[i]};--d:${(i*.6).toFixed(1)}s"><span></span></button>`).join('')}</div>
   <div class="vr-ocatch" id="vrRegCatch"${ui.regOpen?'':' hidden'}></div>
   <button type="button" class="vr-obk" id="vrOpenBack" aria-label="Back to the draft"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg></button>
   <header class="vr-ohead"><img src="logo.webp" alt="Pokémon Ballclub" class="vr-ologo"><h1 class="vr-otitle">Victory Road</h1>
    <div class="vr-oregwrap"><button type="button" class="vr-oreg" id="vrRegBtn" aria-haspopup="listbox" aria-expanded="${!!ui.regOpen}" aria-controls="vrRegMenu"><span>Change region</span><b>${REGIONS[ui.region]}</b><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="3"/></svg></button>
     <div class="vr-oregmenu" id="vrRegMenu" role="listbox" aria-label="Region"${ui.regOpen?'':' hidden'}>${REGIONS.map((r,i)=>`<button type="button" role="option" aria-selected="${i===ui.region}" data-rg2="${i}"><b>${r}</b><small>Gen ${i+1}</small></button>`).join('')}</div></div></header>
   <div class="vr-obox"><b>Choose your first teammate</b><span>Tap a Poké Ball to see who's inside.</span></div>
   ${m?starterSheet(m,pop):''}</div>`;
 }
 // Out of the ball: the card, its evolution line and the classic question.
 function starterSheet(m,pop){
  const forms=line(m.num),kind=m.types[0];
  return `<div class="vr-sheet${pop?' pop':''}" role="dialog" aria-modal="true" aria-label="${esc(m.name)}">
   <div class="vr-sheet-in">
    <div class="vr-sheet-card">${cardHTML(m,false)}</div>
    <div class="vr-opanel">
     <h3>Evolution line</h3>
     <ol class="vr-oevo">${forms.map((x,i)=>`<li><small>Lv. ${i?EVO_LV[i-1]:1}</small><img src="${ART_URL(x.num)}" alt=""><b>${esc(x.name)}</b><span><strong>${x.ovr}</strong> OVR</span></li>`).join('')}</ol>
     <p class="vr-oq">So! You want the ${esc(kind)} Pokémon, <b>${esc(m.name)}</b>?</p>
     <div class="vr-obtns"><button type="button" class="vr-oyes" id="vrChoose" data-autofocus>Choose ${esc(m.name)}</button><button type="button" class="vr-ono" id="vrNotThis">Look at another</button></div>
    </div>
   </div></div>`;
 }
 const tearHTML=src=>`<div class="vr-tearwrap"><button type="button" class="pack vr-tear" id="vrPack" data-src="${src}" aria-label="Open the pack"></button></div><p class="vr-cue">Swipe across the seam · or tap</p>`;
 // After each starter pack: the club on the field at sunset. New teammates drop into their spots,
 // players the lineup moved glide over, repeats show the XP they got.
 // Rows are spaced so each name tag clears the head of the player below it (field sprites are at most 38px tall).
 const PARK_XY={C:[50,74.9],SP1:[50,57.6],'1B':[80.5,57.8],'2B':[63.5,46.6],SS:[36.5,46.6],'3B':[19.5,57.8],LF:[23,35.4],CF:[50,31.8],RF:[77,35.4],DH:[10.7,75]};
 const PARK_PEN=['SP2','SP3','SP4','SP5','RP2','RP1'];
 const parkIdle=()=>({no:STARTER_PACKS-S.starterLeft+1,bonus:S.bonus>0,prev:{},fresh:[],ups:{},evos:[],reps:[],coins:0,done:false,settled:true,idle:true});
 const packLbl=()=>S.bonus>0?'Bonus pack':`Pack ${STARTER_PACKS-S.starterLeft+1} / ${STARTER_PACKS}`;
 const parkLbl=s=>s==='SP1'?'P':lbl(s);
 function parkMap(){const o={};for(const s of FULL){const m=S.lineup[s]&&mine(S.lineup[s]);if(m)o[root(m.num)]=s}return o}
 // The lineup pieces shared by the field screen and home: players on the field, rotation and bullpen circles, bench boxes.
 // f carries the animation state (drops, XP tags, glides); home passes a settled one.
 function lineupParts(f,bestInBench=true,oneRow=false){
  const anim=!f.settled,fresh=anim?f.fresh:[],at=r=>fresh.indexOf(r),sl=slots(),b=bench(),sel=ui.psel;
  const who=m=>{const r=root(m.num),i=at(r),up=anim&&f.ups[r];return {r,cls:(i>=0?' fresh':'')+(up?' up':''),d:`--d:${i>=0?260+i*190:0}ms`,tag:up?`<i class="vr-plup">${up}</i>`:''}};
  const on=s=>sel?.slot===s?' sel':'';
  const pickM=sel&&(sel.slot?sl[sel.slot]:mine(sel.id));
  // While moving someone, every spot shows his rating there (gold ▲ when he beats whoever is there now).
  const prev=(s,m)=>{if(!pickM||sel.slot===s||(m&&m.id===pickM.id))return '';const v=posOvr(pickM,s),c=m?posOvr(m,s):0;return `<i class="vr-plprev${v>c?' up':''}" aria-hidden="true">→${v}</i>`};
  const player=s=>{const [x,y]=PARK_XY[s],m=sl[s];
   if(!m)return `<button type="button" class="vr-pl empty${on(s)}" data-ps="${s}" style="left:${x}%;top:${y}%" aria-label="${SLOT_NAME[s]}, empty"><span class="vr-pltag"><b>${parkLbl(s)}</b>${prev(s)}</span></button>`;
   const w=who(m),from=f.prev[w.r],glide=from&&from!==s&&PARK_XY[from]&&at(w.r)<0?PARK_XY[from]:null;
   return `<button type="button" class="vr-pl${w.cls}${on(s)}" data-ps="${s}" data-r="${w.r}" style="left:${(glide||[x])[0]}%;top:${(glide||[0,y])[1]}%;${w.d}"${glide?` data-to="${x},${y}"`:''} aria-label="${SLOT_NAME[s]}: ${esc(m.name)}, ${posOvr(m,s)}"><img class="vr-plimg" data-fit="field" crossorigin="anonymous" src="${SPRITE_URL(m.num,m.shiny)}" alt="">${w.tag}<span class="vr-pltag${isFnt(m.id)?' fnt':''}"><b>${parkLbl(s)}</b>${pickM?'':` · ${esc(m.name)}`}<em>${isFnt(m.id)?'FNT':posOvr(m,s)}</em>${prev(s,m)}${hpBar(m.id)}</span></button>`};
  const pen=s=>{const m=sl[s];if(!m)return `<button type="button" class="vr-fslot${on(s)}" data-ps="${s}" aria-label="${SLOT_NAME[s]}, empty"><span class="vr-fcirc"></span>${prev(s)}<small>${parkLbl(s)}</small></button>`;
   const w=who(m);return `<button type="button" class="vr-fslot on${w.cls}${on(s)}" data-ps="${s}" style="${w.d}" aria-label="${SLOT_NAME[s]}: ${esc(m.name)}, ${posOvr(m,s)}"><span class="vr-fcirc"><img data-fit="circ" crossorigin="anonymous" src="${SPRITE_URL(m.num,m.shiny)}" alt=""></span>${prev(s,m)}${w.tag}${hpBar(m.id)}<small>${parkLbl(s)} · <em>${isFnt(m.id)?'FNT':posOvr(m,s)}</em></small><b>${esc(m.name)}</b></button>`};
  const benchBox=i=>{const m=b[i];if(!m)return `<button type="button" class="vr-fbn" data-pb="0" aria-label="Empty bench spot"><span aria-hidden="true">–</span></button>`;
   const w=who(m);return `<button type="button" class="vr-fbn on${w.cls}${sel?.id===m.id?' sel':''}" data-pb="${m.id}" style="${w.d}" aria-label="Bench: ${esc(m.name)}, ${m.ovr} ${m.hspot}"><img data-fit="bench" crossorigin="anonymous" src="${SPRITE_URL(m.num,m.shiny)}" alt="">${sel?.slot?`<i class="vr-fbr at${posOvr(m,sel.slot)>(sl[sel.slot]?posOvr(sl[sel.slot],sel.slot):0)?' up':''}">${posOvr(m,sel.slot)}</i>`:`<i class="vr-fbr">${m.ovr}</i>`}${hpBar(m.id)}${w.tag}</button>`};
  const cur=clubRating(effective(sl)),best=parkBest();
  const bestBtn=best.score>cur?`<button type="button" class="vr-fbest" id="vrParkBest">Best lineup · ${best.score}</button>`:'';
  return {cur,bestBtn,
   field:[...FIELD_SLOTS,'SP1'].map(player).join(''),
   pen:(oneRow?`<div class="vr-fpen one"><div class="vr-frot"><h3>Rotation</h3><div class="vr-frow">${PARK_PEN.slice(0,4).map(pen).join('')}</div></div><div class="vr-fbull"><h3>Bullpen</h3><div class="vr-frow">${PARK_PEN.slice(4).map(pen).join('')}</div></div></div>`:`<div class="vr-fpen"><div class="vr-frot"><h3>Rotation <span>SP1 is on the mound</span></h3><div class="vr-frow">${PARK_PEN.slice(0,4).map(pen).join('')}</div></div><div class="vr-fbull"><h3>Bullpen <span>Setup and closer</span></h3><div class="vr-frow">${PARK_PEN.slice(4).map(pen).join('')}</div></div></div>`)+`
    <div class="vr-fbh"><h3>Bench</h3>${bestInBench?bestBtn:''}</div>
    <div class="vr-fbench">${Array.from({length:Math.max(BENCH_MAX,b.length)},(_,i)=>benchBox(i)).join('')}</div>`,
   hint:pickM?`<b>${esc(pickM.name)}</b> · Tap where he goes. → is his rating there, gold beats who's there`:sel?.slot?`<b>${SLOT_NAME[sel.slot]}</b> · Tap a player to move him here`:''};
 }
 function parkHTML(){
  const f=ui.field,sel=ui.psel,L=lineupParts(f,true,true);
  const n=f.fresh.length,bits=[`${n} new teammate${n===1?'':'s'}`];
  if(f.evos.length)bits.push(`${f.evos.join(', ')} evolved`);
  bits.push(...f.reps);
  if(f.coins)bits.push(`+${f.coins} coins`);
  const line=L.hint?L.hint:f.joined?`<b>${esc(f.joined)} joined your club</b> · ${STARTER_PACKS} packs to open`:f.idle?`<b>${packLbl().replace(' / ',' of ')}</b> · ready to open`:`<b>${f.done?'Your club is set':`${f.bonus?'Bonus pack':`Pack ${f.no}`} added`}</b> · ${bits.join(' · ')}`;
  const next=f.done?'Start Victory Road':S.bonus>0?'Open bonus pack':`Open pack ${STARTER_PACKS-S.starterLeft+1}`;
  return `<div class="vr-fs${sel?' picking':''}">
   <div class="vr-fscene"><div class="vr-fstage"><div class="vr-fbg" aria-hidden="true"></div>${L.field}</div>
    <div class="vr-ftop"><header class="vr-fhead"><b>Victory Road</b><span>Club ${L.cur}</span></header>
     ${L.hint?`<div class="vr-fbox"><p role="status"><span>${L.hint}</span></p><button type="button" class="vr-fcancel" id="vrMoveCancel">Cancel</button></div>`:`<p class="vr-sr" role="status">${line}</p><button type="button" class="vr-fgo" id="vrParkGo">${next}</button>`}</div></div>
   <section class="vr-fpanel" aria-label="Your club">${L.pen}</section>
   ${ui.packUp&&!f.done?`<div class="vr-fpk" role="dialog" aria-modal="true" aria-label="${packLbl()}"><button type="button" class="vr-obk" id="vrPackBack" aria-label="Back to your club"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg></button><p class="vr-fpk-h">${packLbl()}</p>${tearHTML('vr-starter-pack.webp')}</div>`:''}</div>`;
 }
 // Moving players on the field: tap one then a spot, or drag him there. Field, rotation, bullpen and bench all trade places.
 const parkTarget=el=>el.dataset.ps?{slot:el.dataset.ps}:{id:+el.dataset.pb||0};
 function parkMove(a,t){
  const before=parkMap();
  if(a.slot&&t.slot){if(a.slot===t.slot)return false;swap(a.slot,t.slot)}
  else if(a.slot){if(t.id)S.lineup[a.slot]=t.id;else if(S.lineup[a.slot]&&bench().length<BENCH_MAX)delete S.lineup[a.slot];else return false}
  else if(a.id&&t.slot)S.lineup[t.slot]=a.id;
  else return false;
  fillRotation();
  if(ui.field){Object.assign(ui.field,{prev:before,settled:true});S.manual=true}else ui.hprev=before;
  save();return true;
 }
 function parkTap(t,el){
  const a=ui.psel;if(ui.field)ui.field.settled=true;
  if(!a&&!ui.field&&(t.slot?S.lineup[t.slot]:t.id)){showPMenu(el,t);return}
  if(!a){if(t.slot?(S.lineup[t.slot]||bench().length):t.id)ui.psel=t}
  else if(a.slot?a.slot===t.slot:a.id===t.id)ui.psel=null;
  else if(a.id&&t.id)ui.psel=t;
  else{parkMove(a,t);ui.psel=null}
  draw();
 }
 // The rotation always fills from SP1. A lineup the player arranged keeps its spots; new teammates only fill open ones.
 function fillRotation(L=S.lineup){
  const by=(k)=>(a,b)=>posOvr(mine(b),k)-posOvr(mine(a),k),put=(R,ids)=>R.forEach((x,i)=>{if(ids[i])L[x]=ids[i];else delete L[x]});
  const R=['SP1','SP2','SP3','SP4','SP5'],P=['RP1','RP2'];put(R,R.map(x=>L[x]).filter(Boolean).sort(by('SP1')));put(P,P.map(x=>L[x]).filter(Boolean).sort(by('RP1')));return L}
 const parkBest=()=>{const L=fillRotation({...bestLineup().L});return {L,score:clubRating(effective(toSlots(L)))}};
 function fillHoles(){
  const used=new Set(Object.values(S.lineup));let pool=owned().filter(m=>!used.has(m.id));
  for(const s of [...FULL].sort((a,b)=>(WEIGHT[b]||1)-(WEIGHT[a]||1))){
   if(S.lineup[s]||!pool.length)continue;
   const m=pool.reduce((x,y)=>posOvr(y,s)>posOvr(x,s)?y:x);S.lineup[s]=m.id;pool=pool.filter(z=>z!==m);
  }
 }
 // Home: the small menu by a tapped player. Card pops his card up, Move picks him (then tap a spot).
 function closePMenu(){page.querySelector('.vr-pmenu')?.remove();page.querySelector('.vr-pcatch')?.remove()}
 function showPMenu(el,t){
  closePMenu();const id=t.slot?S.lineup[t.slot]:t.id,m=mine(id);if(!m)return;
  const r=(el.querySelector('.vr-pltag')||el.querySelector('.vr-fcirc')||el).getBoundingClientRect();
  const catcher=Object.assign(document.createElement('div'),{className:'vr-pcatch'}),menu=document.createElement('div');
  menu.className='vr-pmenu';menu.setAttribute('role','menu');menu.setAttribute('aria-label',m.name);
  menu.innerHTML=`<b>${esc(m.name)}</b><button type="button" role="menuitem" data-pm="card">Card</button><button type="button" role="menuitem" data-pm="move">Move</button>`;
  page.append(catcher,menu);
  const w=menu.offsetWidth,h=menu.offsetHeight;let top=r.bottom+6;if(top+h>innerHeight-8)top=r.top-h-6;
  menu.style.left=Math.round(Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2)))+'px';menu.style.top=Math.round(Math.max(8,top))+'px';
  catcher.onclick=closePMenu;page.addEventListener('scroll',closePMenu,{once:true});
  menu.querySelector('[data-pm=card]').onclick=()=>{closePMenu();ui.cardPop={id,slot:t.slot||null};draw()};
  menu.querySelector('[data-pm=move]').onclick=()=>{closePMenu();ui.psel=t;draw()};
  menu.onkeydown=e=>{const b=[...menu.querySelectorAll('button')],i=b.indexOf(document.activeElement);if(e.key==='Escape'){e.stopPropagation();closePMenu();el.focus()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();b[(i+1)%2].focus()}};
  if(!el.matches(':hover'))menu.querySelector('button').focus({preventScroll:true});
 }
 function wirePark(){
  const scr=page.querySelector('.vr-fs')||page.querySelector('.vr-home');if(!scr)return;
  let drag=null,lastDrag=0;
  const targets=[...scr.querySelectorAll('[data-ps],[data-pb]')];
  const under=(x,y)=>{const e=document.elementFromPoint(x,y)?.closest('[data-ps],[data-pb]');return e&&scr.contains(e)?e:null};
  for(const el of targets){
   el.onclick=()=>{if(Date.now()-lastDrag<400)return;parkTap(parkTarget(el),el)};
   if(scr.classList.contains('vr-fs'))el.onpointerdown=e=>{const t=parkTarget(el),img=el.querySelector('img');if(e.button>0||!img||(t.slot&&!S.lineup[t.slot]))return;drag={el,t,img,x:e.clientX,y:e.clientY,on:false,over:null}};
  }
  scr.onpointermove=e=>{
   if(!drag)return;
   if(!drag.on){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;drag.on=true;drag.g=Object.assign(document.createElement('img'),{src:drag.img.src,className:'vr-ghost',alt:''});scr.appendChild(drag.g);drag.el.classList.add('dragging');scr.classList.add('picking')}
   e.preventDefault();drag.g.style.transform=`translate(${e.clientX-32}px,${e.clientY-52}px)`;
   const o=under(e.clientX,e.clientY);if(o!==drag.over){drag.over?.classList.remove('over');drag.over=o!==drag.el?o:null;drag.over?.classList.add('over')}
  };
  const end=e=>{
   if(!drag)return;const d=drag;drag=null;if(!d.on)return;
   lastDrag=Date.now();d.g.remove();d.el.classList.remove('dragging');d.over?.classList.remove('over');
   const o=e.type==='pointerup'?under(e.clientX,e.clientY):null;
   ui.psel=null;if(ui.field)ui.field.settled=true;if(o&&o!==d.el)parkMove(d.t,parkTarget(o));draw();
  };
  scr.onpointerup=end;scr.onpointercancel=end;
  const bb=$('vrParkBest');if(bb)bb.onclick=(()=>{const before=parkMap();S.lineup=parkBest().L;S.manual=false;ui.psel=null;if(ui.field)Object.assign(ui.field,{prev:before,settled:true});else ui.hprev=before;save();draw()});
 }
 // Sprites sit anywhere in their 96 px frame, so read where the Pokémon actually is (cached) and place that:
 // feet on the spot for the field, centered in the circle or bench box. Big Pokémon shrink, tiny ones grow a little.
 const SBOX=(()=>{try{return JSON.parse(localStorage.getItem('pbc-sbox')||'{}')}catch(e){return {}}})();let sboxT=0;
 function spriteBox(img){
  const k=img.src;if(SBOX[k])return SBOX[k];
  try{const N=img.naturalWidth,M=img.naturalHeight;if(!N)return null;const c=document.createElement('canvas');c.width=N;c.height=M;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
   const d=g.getImageData(0,0,N,M).data;let x0=N,y0=M,x1=-1,y1=-1;
   for(let y=0;y<M;y++)for(let x=0;x<N;x++)if(d[(y*N+x)*4+3]>24){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
   if(x1<0)return null;const b=[x0,y0,x1-x0+1,y1-y0+1,N];SBOX[k]=b;
   clearTimeout(sboxT);sboxT=setTimeout(()=>{try{localStorage.setItem('pbc-sbox',JSON.stringify(SBOX))}catch(e){}},600);return b}catch(e){return null}
 }
 function fitSprite(img,fallback){
  const b=spriteBox(img)||(fallback?[24,24,48,48,96]:null);if(!b)return false;
  const [x,y,w,h,N]=b,m=Math.max(w,h),k=img.dataset.fit;
  let sc=k==='field'?Math.min(.75,48/w,38/h):k==='lead'?+img.dataset.sc:k==='ace'?Math.min(1.5,+img.dataset.max/m):Math.min(1.1,30/m);if(k==='field'&&m*sc<30)sc=Math.min(1.1,30/m);
  const st=img.style;st.width=st.height=(N*sc).toFixed(1)+'px';st.bottom='auto';st.marginLeft=st.marginTop='';
  if(k==='field'||k==='lead'||k==='ace'){st.left=(-(x+w/2)*sc).toFixed(1)+'px';st.top=((k==='field'?3:0)-(y+h)*sc).toFixed(1)+'px'}
  else{st.left=st.top='50%';st.marginLeft=(-(x+w/2)*sc).toFixed(1)+'px';st.marginTop=(-(y+h/2)*sc).toFixed(1)+'px'}
  img.classList.add('fit');return true;
 }
 window.vrFitSprites=root=>root&&fitSprites(root);
 function fitSprites(root){
  for(const img of root.querySelectorAll('img[data-fit]:not(.fit)')){
   if(img.complete&&img.naturalWidth){fitSprite(img,true);continue}
   if(SBOX[img.src]){fitSprite(img,true);continue}
   img.addEventListener('load',()=>fitSprite(img,true),{once:true});img.addEventListener('error',()=>fitSprite(img,true),{once:true});
  }
 }
 // The whole park, sky to dugout, as wide as the screen (like a leader's park); the club panel scrolls up under it.
 function fitPark(){
  const scr=page?.querySelector('.vr-fs');if(!scr)return;
  const W=scr.clientWidth,L=scr.getBoundingClientRect().left;
  for(const t of scr.querySelectorAll('.vr-pltag')){t.style.marginLeft='';const r=t.getBoundingClientRect(),a=r.left-L,z=r.right-L;if(a<6)t.style.marginLeft=(6-a)+'px';else if(z>W-6)t.style.marginLeft=(W-6-z)+'px'}
 }
 addEventListener('resize',()=>fitPark());
 function scoreboard(cells){return `<div class="vr-board" role="group" aria-label="Club summary">${cells.map(([k,v])=>`<span><small>${k}</small><b>${v}</b></span>`).join('')}</div>`}
 const LEADER_PIC=['','brock','misty','ltsurge','erika','koga','sabrina','blaine','giovanni'],GYM_TILE=['',96,96,48,96,48,48,96,48];
 const aceOf=g=>g.champ?blueAce():g.ace,picOf=g=>g.pic||LEADER_PIC[g.n],parkOf=g=>g.park||`vr-gym-field-${g.n}.webp`,lineOf=g=>g.line||GYM_LINE[g.n];
 const arenaHTML=(g,big)=>`<span class="vr-arena${big?' big':''}${g.e4?' e4':''}" style="--tile:url(${g.tile||`vr-gym-${g.n}.png`});--ts:${g.ts||GYM_TILE[g.n]}px${g.e4?`;--park:url(${g.park})`:''}" aria-hidden="true"><span class="vr-apt vr-apt-ace"><img data-fit="ace" data-max="${big?136:92}" crossorigin="anonymous" src="${SPRITE_URL(aceOf(g))}" alt=""></span><span class="vr-apt vr-apt-lead"><img data-fit="lead" data-sc="${big?3:2}" src="vr-leader-${picOf(g)}.png" alt=""></span></span>`;
 function gymCard(g){
  return `<button type="button" class="panel vr-next" data-gym="${g.n}" style="--gc:${TYPE_COLORS[g.types[0]]}">
   <img src="${art(g.ace)}" alt="" class="vr-ace"><span class="vr-next-in"><span class="vr-label">GYM ${g.n} / 8</span><b class="vr-title">${g.town} Gym</b><span class="vr-sub">${esc(g.leader)} · ${types(g)}</span>
   <span class="vr-rew">${COIN}${fmt(g.coins)}${g.item?`<i>+</i>${ITEM_ICON[g.item]?itemImg(ITEM_ICON[g.item]):''}${ITEM_NAME[g.item]}`:''}</span><span class="vr-go">Challenge ›</span></span></button>`;
 }
 const hudChip=(k,n,label,use)=>{const inner=`<span class="ico">${itemImg(k)}<b>${n}</b></span><small>${label}${use?'<i>Tap to use</i>':''}</small>`;return use?`<button type="button" class="use" id="vrCandy" aria-label="Use ${label}, ${n} left">${inner}</button>`:`<span class="chip${n?'':' out'}" role="img" aria-label="${label}, ${n}">${inner}</span>`};
 const hud=()=>`<div class="pk-hud vr-hud" role="group" aria-label="Your items">${hudChip('super-rod',S.rods,'Super Rod')}${hudChip('rare-candy',S.candy,'Rare Candy',S.candy>0&&candyList().length>0)}<span class="chip${S.free?'':' out'}" role="img" aria-label="Free packs, ${S.free}"><span class="ico"><img class="pk" src="${PACK_ART(S.region)}" alt=""><b>${S.free}</b></span><small>Free packs</small></span></div>`;
 const ICON={
  hr:'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 40h36v4H6z" fill="#2c7341"/><path d="M8 40V22h32v18" fill="#14233a" stroke="#f4eedc" stroke-width="2"/><circle cx="34" cy="12" r="6" fill="#fff" stroke="#0b1b33" stroke-width="2"/><path d="M10 38 30 16" stroke="#ffcb05" stroke-width="3" stroke-dasharray="3 3"/></svg>',
  bat:'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 40 36 9a4 4 0 0 1 6 5L14 43Z" fill="#c9935a"/><path d="M8 38l4 4" stroke="#0b1b33" stroke-width="4" stroke-linecap="round"/><circle cx="33" cy="34" r="7" fill="#f4eedc"/><path d="M28 31a7 7 0 0 0 0 6M38 31a7 7 0 0 1 0 6" stroke="#d8312a" stroke-width="1.6" fill="none"/></svg>',
  club:'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 44 6 26a25 25 0 0 1 36 0Z" fill="#2c7341"/><path d="M24 40 13 29l11-11 11 11Z" fill="#b8693f"/><path d="M24 34l-5-5 5-5 5 5Z" fill="#348049"/><circle cx="24" cy="11" r="3" fill="#f4eedc"/><circle cx="13" cy="20" r="3" fill="#f4eedc"/><circle cx="35" cy="20" r="3" fill="#f4eedc"/><circle cx="24" cy="38" r="3" fill="#f4eedc"/></svg>',
  gyms:'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4l17 10v20L24 44 7 34V14Z" fill="#2b3240"/><path d="M24 8l13 8v16l-13 8-13-8V16Z" fill="#c5b78c"/><path d="M24 8l13 8-13 8Z" fill="#fff" opacity=".35"/><path d="M11 16l13-8v16Z" fill="#fff" opacity=".5"/><path d="M37 32l-13 8V24Z" fill="#000" opacity=".2"/></svg>',
  earn:'<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="20" cy="26" r="15" fill="#ffcb05"/><circle cx="20" cy="26" r="10" fill="none" stroke="#a87800" stroke-width="2.5"/><circle cx="32" cy="17" r="11" fill="#ffd84a" stroke="#0b1b33" stroke-width="2"/><circle cx="32" cy="17" r="7" fill="none" stroke="#a87800" stroke-width="2"/></svg>'};
 // Home: your ballpark at sunset with the lineup standing in it, a stadium scoreboard, the next gym, and a battle-style menu.
 function homeHTML(){
  const sl=slots(),eff=effective(sl),c=chemistry(sl),g=nextGym(),b=bench(),claims=claimable().length,daily=dailyReady(),due=claims+(daily?1:0),tms=tmReady().length;
  const L=lineupParts({settled:true,prev:ui.hprev||{},fresh:[],ups:{}},false,true);
  const item=(v,name,sub,note)=>`<button type="button" data-go="${v}"><b>${name}</b><small>${sub}</small>${note?`<i class="vr-hnote">${note}</i>`:''}</button>`;
  const gym=g?`<button type="button" class="vr-hgym" data-gym="${g.n}">
    <span class="vr-hgym-in"><small>Gym ${g.n} / 8</small><b>${g.town} Gym</b><span>${esc(g.leader)} · ${types(g)}</span>
     <span class="vr-hrew">${COIN}${fmt(g.coins)}${g.item?`<em>+</em>${ITEM_ICON[g.item]?itemImg(ITEM_ICON[g.item]):''}${ITEM_NAME[g.item]}`:''}</span><span class="vr-hgo">${liveGym()?.n===g.n?`Resume · ${liveTxt(liveGym())}`:routeClear(g)?`Challenge · ${COIN}${gymFee(g)}`:`Route ${routeBeat(g.n).length} / 3`}</span></span>
    ${arenaHTML(g)}</button>`
   :(()=>{const x=e4Now()||E4[0],run=e4Run(),lv=liveGym();return `<button type="button" class="vr-hgym vr-he4" data-gym="${x.n}">
    <span class="vr-hgym-in"><small>${x.champ?'Champion':`Elite Four ${x.n-8} / 4`}</small><b>${esc(x.leader)}</b><span>${x.champ?'Mixed club':types(x)}</span>
     <span class="vr-hgo">${lv?.kind==='e4'?`Resume · ${liveTxt(lv)}`:run?`Run · ${run.i} of 5 beaten`:`Enter · ${COIN}${E4_FEE}`}</span></span>
    ${arenaHTML(x)}</button>`})();
  return `<div class="vr-home${ui.psel?' picking':''}">${navHTML()}
   <div class="vr-hscene"><div class="vr-hstage"><div class="vr-fbg" aria-hidden="true"></div>${L.field}</div></div>
   <section class="vr-hpanel" aria-label="Your lineup">${L.hint?`<div class="vr-hhint" role="status"><p>${L.hint}</p><button type="button" id="vrMoveCancel">Cancel</button></div>`:[
     liveGym()?`<div class="vr-hhint vr-htm vr-hlive"><p><span><b>Unfinished series vs ${esc(gymOf(liveGym().n).leader)}</b><small>${liveTxt(liveGym())} · fee already paid</small></span></p><button type="button" id="vrResume"${lineupFnt().length?' disabled':''}>Resume</button></div>`:'',
     overBy()?`<div class="vr-hhint vr-htm vr-hbench"><p><span><b>Bench ${bench().length} / ${BENCH_MAX}</b><small>Release ${overBy()} before your next game</small></span></p><button type="button" data-go="trim">Choose</button></div>`:'',
     S.spoil?`<div class="vr-hhint vr-htm vr-hspoil"><p><b>Take one of ${esc(gymOf(S.spoil.n).leader)}'s Pokémon</b></p><button type="button" data-go="spoil">Pick</button></div>`:'',
     healCost()?`<div class="vr-hhint vr-hcenter"><p><i class="vr-pcic" aria-hidden="true"></i><span><b>Pokémon Center${lineupFnt().length?` · ${lineupFnt().length} fainted`:''}</b><small>${e4Run()?'Closed during the Elite Four · ':''}Full HP in ${healHours()}h on its own</small></span></p>${e4Run()?'':`<button type="button" id="vrHeal"${S.coins>=healCost()?'':' disabled'}>Heal ${COIN}${healCost()}</button>`}</div>`:'',
     tms?`<div class="vr-hhint vr-htm"><p><i class="vr-pltm">TM</i><b>${tms===1?`${esc(tmReady()[0].name)} has a TM ready`:`${tms} players have a TM ready`}</b></p><button type="button" data-tm="${root(tmReady()[0].num)}">Learn</button></div>`:''].join('')}
    <div class="vr-hstats"><span><small>Club</small><b>${L.cur}</b></span><span><small>Chemistry</small><b>${c.total}<em>/48</em></b></span>${L.bestBtn}</div>${L.pen}</section>
   ${gym}
   <button type="button" class="vr-optlink" data-go="options">Options</button>${cardPopHTML()}</div>`;
 }
 // A player's card over home: the card, his spot, level, TM and the same Move / Learn TM / Release buttons as Club.
 function cardPopHTML(){
  const c=ui.cardPop,m=c&&mine(c.id);if(!m)return '';
  return `<div class="vr-csheet" role="dialog" aria-modal="true" aria-label="${esc(m.name)}"><div class="vr-csheet-in">
   <button type="button" class="vr-cclose" id="vrPopClose" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg></button>
   <div class="vr-csheet-card">${cardHTML(m,false)}</div><section class="vr-cinfo">${clubInfo({m,slot:c.slot})}</section></div></div>`;
 }
 function fitPop(){
  const sh=page?.querySelector('.vr-csheet');if(!sh)return;
  const box=sh.querySelector('.vr-csheet-card'),inner=sh.querySelector('.vr-csheet-in'),t=box?.querySelector('.tcard');if(!t)return;
  box.style.zoom=1;const h=t.offsetHeight,w=t.offsetWidth,rest=inner.offsetHeight-box.offsetHeight;
  box.style.zoom=Math.max(.45,Math.min(1,(sh.clientHeight-rest-12)/h,(sh.classList.contains('vr-rsheet')?Math.min(sh.clientWidth,480)-130:sh.clientWidth*.72)/w)).toFixed(3);
 }
 addEventListener('resize',()=>fitPop());
 function wirePop(){
  const sh=page.querySelector('.vr-csheet'),c=ui.cardPop;if(!sh||!c)return;
  const m=mine(c.id),shut=()=>{ui.cardPop=null;draw()};
  sh.onclick=e=>{if(e.target===sh)shut()};$('vrPopClose').onclick=shut;
  $('vrCMove').onclick=()=>{ui.cardPop=null;ui.psel=c.slot?{slot:c.slot}:{id:c.id};draw()};
  wireRelease({m,slot:c.slot},()=>{ui.cardPop=null;draw()});
  sh.querySelectorAll('[data-tm]').forEach(b=>b.onclick=()=>{ui.cardPop=null;openTM(+b.dataset.tm)});
  fitPop();
 }
 // The ballpark keeps its shape: home plate sits at the bottom of the scene, the sky gives way first.
 function fitHome(){
  const sc=page?.querySelector('.vr-hscene');if(!sc)return;
  const W=sc.clientWidth,H=sc.clientHeight,sh=W*512/341;
  // Home and a leader's park are both shown whole, sky to dugout.
  sc.querySelector('.vr-hstage').style.transform='';
  const L=sc.getBoundingClientRect().left;
  for(const t of sc.querySelectorAll('.vr-pltag')){t.style.marginLeft='';const r=t.getBoundingClientRect(),a=r.left-L,z=r.right-L;if(a<6)t.style.marginLeft=(6-a)+'px';else if(z>W-6)t.style.marginLeft=(W-6-z)+'px'}
 }
 addEventListener('resize',()=>fitHome());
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
 // Club: every card, swipe through them in lineup order (field, rotation, bullpen, bench), in the dugout.
 function clubList(){const sl=slots(),out=[];for(const x of [...orderSlots(),'SP1','SP2','SP3','SP4','SP5','RP1','RP2'])if(sl[x])out.push({m:sl[x],slot:x});for(const m of bench())out.push({m:mine(m.id),slot:null});return out}
 function clubInfo(x){
  const m=x.m,p=pk(m),L=lvOf(p.xp),e=evoAt(m),t=tmNext(m),ready=p.tmReady||0,per=x.slot?chemistry(slots()).per[x.slot]||0:0;
  return `<p class="vr-cpos">${x.slot?`<b>${parkLbl(x.slot)}</b> ${SLOT_NAME[x.slot]}<strong>${posOvr(m,x.slot)}</strong>`:`<b>Bench</b> Best at ${m.hspot}<strong>${m.ovr}</strong>`}</p>
   <div class="vr-clv"><b>Lv ${L}</b><span class="vr-bar" aria-hidden="true"><i style="width:${xpBar(p.xp,L)}%"></i></span></div>
   <p class="vr-cnote">${L>=MAX_LV?'Max level':`${LV_XP[L+1]-p.xp} XP to Lv ${L+1}`}${e?` · evolves at Lv ${e}`:''}${per?` · chemistry +${per}`:''}</p>
   <p class="vr-cnote">${ready?'TM ready to learn':t?`TM at ${t.n} ${t.t}: ${t.v} / ${t.n}`:'Both TMs learned'}</p>
   <div class="vr-cbtns"><button type="button" class="vr-oyes" id="vrCMove">Move</button>${ready?`<button type="button" class="vr-ono" data-tm="${root(m.num)}">Learn TM</button>`:''}</div>
   <details class="vr-cmore"><summary>More options</summary><div class="vr-cmore-in" id="vrCMoreIn">${relBtn(x)}</div></details>`;
 }
 // Release anyone. A lineup player's spot goes to the bench player who rates best there.
 function releaseCard(id){const m=card(id);if(!m)return false;const slot=Object.keys(S.lineup).find(k=>S.lineup[k]===id);if(slot&&!bench().length)return false;
  S.coins+=QUICK[tierOf(m)];removeCard(id);if(slot){const b=bench();if(b.length)S.lineup[slot]=b.reduce((a,y)=>posOvr(y,slot)>posOvr(a,slot)?y:a).id;fillRotation()}return true}
 // Release lives under More options and always asks first, with the name, the coins and who takes his spot.
 const relBtn=x=>x.slot&&!bench().length?'<p class="vr-cnote">Release needs a bench player to take his spot.</p>':`<button type="button" class="vr-ono vr-crel" id="vrCRelease">Release ${esc(x.m.name)}</button>`;
 function wireRelease(x,done){
  const b=$('vrCRelease');if(!b)return;
  b.onclick=()=>{
   const m=x.m,coins=QUICK[tierOf(m)],bn=bench().filter(y=>y.id!==m.id),sub=x.slot&&bn.length?bn.reduce((a,y)=>posOvr(y,x.slot)>posOvr(a,x.slot)?y:a):null;
   const box=$('vrCMoreIn');
   box.innerHTML=`<div class="vr-cconfirm" role="alertdialog" aria-label="Release ${esc(m.name)}"><p>Release <b>${esc(m.name)}</b>? You get <b>${coins} coins</b>${sub?`, and ${esc(sub.name)} takes ${parkLbl(x.slot)}`:''}. This can't be undone.</p>
    <div><button type="button" class="vr-ono" id="vrCRelNo">Keep ${esc(m.name)}</button><button type="button" class="vr-oyes vr-cdanger" id="vrCRelYes">Release · +${coins} coins</button></div></div>`;
   $('vrCRelNo').onclick=()=>{box.innerHTML=relBtn(x);wireRelease(x,done);$('vrCRelease')?.focus({preventScroll:true})};
   $('vrCRelYes').onclick=()=>{if(!releaseCard(m.id))return;save();done();playRelease(m,coins)};
   $('vrCRelNo').focus({preventScroll:true});fitPop();
  };
  const d=b.closest('details');if(d)d.ontoggle=()=>fitPop();
 }
 const autoOrder=()=>simTeam(effective(slots()),'',false).order.map(h=>h.pos);
 function orderSlots(){
  const auto=autoOrder();if(!S.order)return auto;
  const sl=slots(),by={};for(const p of FIELD_SLOTS)if(sl[p])by[root(sl[p].num)]=p;
  const out=[];for(const r of S.order){const p=by[r];if(p&&!out.includes(p))out.push(p)}
  for(const p of auto)if(!out.includes(p))out.push(p);return out;
 }
 // What the game gets: the club with chemistry, plus your batting order when you set one.
 function gameSlots(){const me=effective(slots());if(S.order)Object.defineProperty(me,'battingOrder',{value:orderSlots(),enumerable:false});Object.defineProperty(me,'typeMatch',{value:true,enumerable:false});return me}
 // Club: a grid of every card (sort and filter), tap one to open the close-up ring you can spin all the way round.
 const CLUB_SORT=[['line','Lineup'],['ovr','Rating'],['lv','Level'],['type','Type']];
 const clubRate=x=>x.slot?posOvr(x.m,x.slot):x.m.ovr;
 // The numbers a lineup needs: hitters POW CON SPD, starters STU CTL STA, relievers STU CTL.
 function statLine(m,slot){const k=slot?(slot.startsWith('SP')?'sp':slot.startsWith('RP')?'rp':'bat'):(m.hspot==='SP'?'sp':m.hspot==='RP'||m.hspot==='CL'?'rp':'bat'),r=m.r||{};
  const L=k==='bat'?[['POW',r.atk],['CON',r.spd],['SPD',r.spe]]:k==='sp'?[['STU',r.spa],['CTL',r.ctl],['STA',r.hp]]:[['STU',r.spa],['CTL',r.ctl]];
  return `<span class="vr-cst">${L.map(([a,v])=>`<span><i>${a}</i>${v??'–'}</span>`).join('')}</span>`}
 function clubView(){const all=clubList();return {all,list:all}}
 function clubHTML(){
  const {all,list}=clubView(),bn=all.filter(x=>!x.slot).length;
  const back=`<button type="button" class="vr-obk" id="vrClubBack" aria-label="${ui.clubOpen!=null?'Back to your club':'Back to Victory Road'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg></button>`;
  if(ui.clubOpen!=null&&list.length){
   let at=Math.max(0,list.findIndex(x=>x.m.id===ui.clubOpen));
   return `<div class="vr-cs">${navHTML()}<header class="vr-chead">${back}<b>Your club</b><span id="vrCCount">${at+1} / ${list.length}</span></header>
    <div class="vr-cmid"><div class="vr-car vr-ring" id="vrCCar" tabindex="0" aria-label="Cards, swipe to spin">${list.map((x,i)=>`<div class="vr-ci" data-i="${i}">${cardHTML(x.m,false)}</div>`).join('')}</div></div>
    <section class="vr-cinfo" id="vrCInfo" aria-live="polite">${clubInfo(list[at])}</section></div>`;
  }
  const ng=nextGym(),them=ng&&gymClub(ng),mk=x=>!them?'':edgeMark(x.slot&&!FIELD_SLOTS.includes(x.slot)?pitEdge(x.m,them):roleOf(x.m)==='pit'&&!x.slot?pitEdge(x.m,them):hitEdge(x.m,them));
  const row=(x,n,drag)=>{const m=x.m,lab=x.slot?parkLbl(x.slot):m.hspot,r=x.slot?posOvr(m,x.slot):m.ovr,tm=(pk(m).tmReady||0)>0;
   return `<li class="vr-crow" data-id="${m.id}"><button type="button" class="vr-crow-main" data-ccard="${m.id}" aria-label="${esc(m.name)}, ${x.slot?SLOT_NAME[x.slot]:'bench, best at '+m.hspot}, ${r}${hpOf(m.id)<100?`, ${isFnt(m.id)?'fainted':`HP ${hpOf(m.id)}`}`:''}. Open card">${n!=null?`<span class="vr-cn">${n}</span>`:''}<span class="vr-cspw"><span class="vr-csp"><img data-fit="circ" crossorigin="anonymous" src="${SPRITE_URL(m.num,m.shiny)}" alt=""></span>${hpOf(m.id)<100?(isFnt(m.id)?'<i class="vr-chpf">FNT</i>':`<i class="vr-chpb${hpOf(m.id)<20?' low':hpOf(m.id)<50?' mid':''}" style="--hp:${hpOf(m.id)}%"></i>`):''}</span><span class="vr-cnm"><b><span class="vr-cnmt">${esc(m.name)}</span>${typeChips(m)}${mk(x)}${tm?'<i class="vr-pltm">TM</i>':''}</b><small>${statLine(m,x.slot)}</small></span><i class="vr-cpos2${x.slot?'':' bn'}">${lab}</i><strong>${r}</strong></button>${drag?`<button type="button" class="vr-chandle" aria-label="Move ${esc(m.name)} in the batting order"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14" stroke="currentColor" stroke-width="2.5" stroke-linecap="square"/></svg></button>`:''}</li>`};
  const bat=list.filter(x=>x.slot&&FIELD_SLOTS.includes(x.slot)),pit=list.filter(x=>x.slot&&!FIELD_SLOTS.includes(x.slot)),bnc=list.filter(x=>!x.slot);
  return `<div class="vr-cs">${navHTML()}<header class="vr-chead"><b>Your club</b><span>${all.length} cards · ${bn} bench</span></header>
   <div class="vr-clist">
    <section class="vr-csec"><div class="vr-csec-h"><h3>Batting order</h3>${S.order?'<button type="button" class="vr-fbest" id="vrOrderAuto">Auto order</button>':'<span>Auto · drag to change</span>'}</div>
     ${them?`<p class="vr-csub vr-ckey">Types vs ${esc(ng.leader)} ${typeChips({types:ng.types})} <span><b class="up">▲</b> better <b class="dn">▼</b> worse</span></p>`:''}
     <ol class="vr-crows" id="vrOrder">${bat.map((x,i)=>row(x,i+1,true)).join('')}</ol></section>
    <section class="vr-csec"><div class="vr-csec-h"><h3>Rotation</h3><span>Sorted by rating</span></div><ol class="vr-crows">${pit.filter(x=>x.slot.startsWith('SP')).map(x=>row(x)).join('')}</ol></section>
    <section class="vr-csec"><div class="vr-csec-h"><h3>Bullpen</h3><span>Closer and setup</span></div><ol class="vr-crows">${pit.filter(x=>x.slot.startsWith('RP')).map(x=>row(x)).join('')}</ol></section>
    <section class="vr-csec"><div class="vr-csec-h"><h3>Bench</h3><span${bnc.length>BENCH_MAX?' class="vr-over"':''}>${bnc.length} / ${BENCH_MAX}</span></div>${bnc.length>BENCH_MAX?`<p class="vr-csub vr-overnote">Release ${bnc.length-BENCH_MAX} before your next game. <button type="button" class="vr-linkbtn" data-go="trim">Choose who goes</button></p>`:''}${bnc.length?`<ol class="vr-crows">${bnc.map(x=>row(x)).join('')}</ol>`:'<p class="vr-cempty">Nobody on the bench</p>'}</section>
   </div></div>`;
 }
 // The close-up: cards stand on a ring and spin round it. It wraps, so after the last card comes the first.
 function ringCarousel(car,at,onPick){
  const items=[...car.querySelectorAll('.vr-ci')],n=items.length,W=264,STEP=32;let rot=at,cur=at,k=1,R=300,px=160,raf=0,dr=null;
  const idx=r=>((Math.round(r)%n)+n)%n,off=(i,r)=>{let d=((i-r)%n+n)%n;if(d>n/2)d-=n;return d};
  const place=anim=>{car.classList.toggle('anim',!!anim);
   items.forEach((it,i)=>{const a=n>1?off(i,rot)*STEP:0,b=Math.abs(a);
    it.style.transform=`translate(-50%,-50%) translateZ(${(-R).toFixed(1)}px) rotateY(${a.toFixed(2)}deg) translateZ(${R.toFixed(1)}px) scale(${k.toFixed(4)})`;
    it.style.opacity=b>100?'0':(1-b/160).toFixed(3);it.style.visibility=b>100?'hidden':'';it.style.zIndex=String(200-Math.round(b));it.setAttribute('aria-hidden',String(i!==idx(rot)))});
   const r=idx(rot);if(r!==cur){cur=r;onPick(r)}};
  const go=t=>{rot=t;place(true)};
  const mid=car.parentElement;
  const measure=()=>{const H=items[0]?.offsetHeight||410,cw=car.clientWidth,avail=mid.clientHeight;if(!cw||avail<=0)return;
   k=Math.max(.5,Math.min(1,(avail-24)/H,cw*.54/W));R=W*k*1.3;px=R*Math.sin(STEP*Math.PI/180);car.style.height=Math.floor(H*k+24)+'px';place(false)};
  car.addEventListener('pointerdown',e=>{if(e.button>0||n<2)return;dr={x:e.clientX,y:e.clientY,r:rot,id:e.pointerId,on:false,t:[[e.timeStamp,e.clientX]]}});
  car.addEventListener('pointermove',e=>{if(!dr||e.pointerId!==dr.id)return;const dx=e.clientX-dr.x,dy=e.clientY-dr.y;
   if(!dr.on){if(Math.abs(dx)<6)return;if(Math.abs(dy)>Math.abs(dx)){dr=null;return}dr.on=true;try{car.setPointerCapture(e.pointerId)}catch{}car.classList.remove('anim')}
   rot=dr.r-dx/px;dr.t.push([e.timeStamp,e.clientX]);if(dr.t.length>5)dr.t.shift();
   if(!raf)raf=requestAnimationFrame(()=>{raf=0;place(false)})});
  const end=e=>{if(!dr||e.pointerId!==dr.id)return;const d=dr;dr=null;if(raf){cancelAnimationFrame(raf);raf=0}
   if(!d.on){if(e.type==='pointerup'){const it=e.target.closest?.('.vr-ci');if(it){const o=off(+it.dataset.i,rot);if(Math.round(o)!==0)go(Math.round(rot)+Math.round(o))}}return}
   const [t0,x0]=d.t[0],v=(e.clientX-x0)/Math.max(16,e.timeStamp-t0),from=Math.round(d.r);let t=Math.round(rot+(-v*120)/px);
   if(v<-.3&&t<=from)t=from+1;else if(v>.3&&t>=from)t=from-1;go(t)};
  car.addEventListener('pointerup',end);car.addEventListener('pointercancel',end);
  car.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();go(Math.round(rot)+1)}else if(e.key==='ArrowLeft'){e.preventDefault();go(Math.round(rot)-1)}});
  carRO?.disconnect();carRO=new ResizeObserver(measure);carRO.observe(mid);
  measure();document.fonts?.ready.then(measure);
 }
 function wireClub(){
  const cs=page.querySelector('.vr-cs');if(!cs)return;
  {const cb=$('vrClubBack');if(cb)cb.onclick=()=>{if(ui.clubOpen!=null){ui.clubOpen=null;draw()}else go('home')}}
  {const a=$('vrOrderAuto');if(a)a.onclick=()=>{S.order=null;save();draw()}}
  const ol=$('vrOrder');
  if(ol){
   const keep=()=>{S.order=[...ol.children].map(r=>root(mine(+r.dataset.id).num));save()};
   const renum=()=>[...ol.children].forEach((r,i)=>{const n=r.querySelector('.vr-cn');if(n)n.textContent=i+1});
   ol.querySelectorAll('.vr-chandle').forEach(h=>{
    const row=h.closest('li');
    h.onclick=e=>e.stopPropagation();
    h.onkeydown=e=>{if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;e.preventDefault();const sib=e.key==='ArrowUp'?row.previousElementSibling:row.nextElementSibling?.nextElementSibling;if(e.key==='ArrowUp'&&!sib)return;ol.insertBefore(row,sib||null);renum();keep();h.focus()};
    // Listen on the window: moving the row in the page drops pointer capture, so the handle alone would lose the drag.
    h.onpointerdown=e=>{if(e.button>0)return;e.preventDefault();const id=e.pointerId;row.classList.add('lift');
     const move=ev=>{if(ev.pointerId!==id)return;ev.preventDefault();const y=ev.clientY,others=[...ol.children].filter(r=>r!==row),before=others.find(r=>{const b=r.getBoundingClientRect();return y<b.top+b.height/2});if((before||null)!==row.nextElementSibling){ol.insertBefore(row,before||null);renum()}};
     const up=ev=>{if(ev.pointerId!==id)return;removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);row.classList.remove('lift');keep();draw()};
     addEventListener('pointermove',move,{passive:false});addEventListener('pointerup',up);addEventListener('pointercancel',up)};
   });
  }
  cs.querySelectorAll("[data-ccard]").forEach(b=>b.onclick=()=>{ui.clubOpen=+b.dataset.ccard;draw()});
  const el=$('vrCCar');if(!el)return;
  const {list}=clubView();let at=Math.max(0,list.findIndex(x=>x.m.id===ui.clubOpen));
  const show=i=>{const x=list[i];if(!x)return;ui.clubOpen=x.m.id;$('vrCInfo').innerHTML=clubInfo(x);$('vrCCount').textContent=`${i+1} / ${list.length}`;
   $('vrCMove').onclick=()=>{ui.psel=x.slot?{slot:x.slot}:{id:x.m.id};ui.clubOpen=null;go('home')};
   wireRelease(x,()=>{ui.clubOpen=(list[i+1]||list[i-1])?.m.id??null;draw()});
   page.querySelectorAll('#vrCInfo [data-tm]').forEach(b=>b.onclick=()=>{openTM(+b.dataset.tm)})};
  ringCarousel(el,at,show);show(at);
 }
 // Victory Road sections, the same strip on every screen. The lit one is where you are.
 const NAV=[['home','Home'],['club','Club'],['packs','Shop'],['gyms','Gyms'],['earn','Earn']];
 const navAt=()=>{const v=ui.view;return v==='tm'?'club':v==='candy'?'packs':v==='gym'?'gyms':v==='practice'||v==='derby'?'earn':v==='result'?(ui.result?.exh&&!ui.result?.tr?'earn':'gyms'):v==='spoil'?'gyms':v==='options'?'home':NAV.some(([k])=>k===v)?v:'home'};
 function navHTML(){
  const at=navAt(),tms=tmReady().length,due=claimable().length+(dailyReady()?1:0),n={club:tms,packs:S.free,earn:due};
  return `<nav class="vr-snav" aria-label="Victory Road">${NAV.map(([k,l])=>`<button type="button" data-go="${k}"${k===at?' aria-current="page"':''}>${l}${n[k]?`<i>${n[k]}</i>`:''}</button>`).join('')}<button type="button" class="vr-snavx" data-exit>Draft ›</button></nav>`;
 }
 // One frame for the list screens: the strip, a header (back only on screens one level down), then the page.
 const frame=o=>`<div class="vr-ep ${o.cls||''}">${navHTML()}<header class="vr-chead">${o.back?`<button type="button" class="vr-obk" data-back="${o.back}" aria-label="Back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg></button>`:''}<b>${o.title}</b>${o.right||''}</header><div class="vr-elist" id="vrEList">${o.body}</div>${o.foot||''}</div>`;
 // Shop (packs, bag, Poké Mart): full screen in the dugout. Swipe the shelf to pick a region, then buy or open a free pack.
 const BACKBTN=id=>`<button type="button" class="vr-obk" id="${id}" aria-label="Back to Victory Road"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg></button>`;
 // A result in a cream text box: the headline, then coins and anything else on a smaller line.
 const sayHTML=say=>{const a=String(say).split(' · ');let k=a.findIndex(x=>/^\+[\d,]+ coins$/.test(x)||/^Daily done/.test(x)||/^Next:/.test(x));if(k<1)k=a.length;return `<p class="vr-gsay vr-ksaid" role="status"><strong>${a.slice(0,k).join(' · ')}</strong>${k<a.length?`<span>${a.slice(k).join(' · ')}</span>`:''}</p>`};
 // Poké Mart: coins for items. Incense and the Big Nugget work on the next pack once switched on; a Master Ball is used after opening, to keep 2.
 const MART=[['incense','Luck Incense','Next pack: 3× the gold odds',100,'luck-incense'],['nugget','Big Nugget','Next pack: one card is gold',500,'big-nugget'],['master','Master Ball','Keep 2 cards from one pack',400,'master-ball'],['rods','Super Rod','Reroll a pack you just opened',120,'super-rod'],['candy','Rare Candy','+1 level for any Pokémon',250,'rare-candy']];
 const TIERS=[['bronze','Bronze',55],['silver','Silver',40],['gold','Gold',5]];
 function packsHTML(){
  const p=S.pending,coins=`<span class="vr-ecoins" aria-label="${S.coins} coins">${COIN}${fmt(S.coins)}</span>`;
  if(p){const r=p.region??S.region;return `<div class="vr-ep vr-kp opening"><header class="vr-chead"><i class="vr-kph" aria-hidden="true"></i><b>Shop</b>${coins}</header>
   <div class="vr-kopen"><p class="vr-fpk-h">${p.kind==='free'?'Free ':''}${REGIONS[r]} pack</p>${tearHTML(PACK_ART(r))}</div></div>`}
  const r=ui.packRegion??S.region,N=REGIONS.length,off=i=>((i-r+N+2)%N)-2,canBuy=S.coins>=PACK_PRICE;
  const say=ui.kSay;ui.kSay=null;
  const shelf=`<section class="vr-kshop" aria-label="Region packs">
   <div class="vr-kstage" id="vrKStage">${REGIONS.map((n,i)=>`<img class="vr-kpk" data-kp="${i}" data-o="${off(i)}" src="${PACK_ART(i)}" alt="" draggable="false">`).join('')}
    <button type="button" class="vr-obk vr-kar prev" data-kstep="-1" aria-label="Previous region"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg></button>
    <button type="button" class="vr-obk vr-kar next" data-kstep="1" aria-label="Next region"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg></button></div>
   <div class="vr-kname" aria-live="polite"><b id="vrKName">${REGIONS[r]}</b><span><span id="vrKGen">Gen ${r+1}</span> · 5 cards</span></div>
   <div class="vr-kdots" role="radiogroup" aria-label="Region">${REGIONS.map((n,i)=>`<button type="button" role="radio" aria-checked="${i===r}" aria-label="${n}" data-kdot="${i}"></button>`).join('')}</div>
   ${S.incense||S.nugget?`<div class="vr-kuse">${S.incense?`<button type="button" class="vr-kuseb" data-use="useInc" aria-pressed="${!!S.useInc}">${itemImg('luck-incense')}<span><b>Luck Incense</b><small>${S.useInc?'On for this pack':`Off · ${S.incense} left`}</small></span></button>`:''}${S.nugget?`<button type="button" class="vr-kuseb" data-use="useNug" aria-pressed="${!!S.useNug}">${itemImg('big-nugget')}<span><b>Big Nugget</b><small>${S.useNug?'On for this pack':`Off · ${S.nugget} left`}</small></span></button>`:''}</div>`:''}
   <div class="vr-kbuy">${S.free?`<button type="button" class="vr-ebig" id="vrFree">Open free pack<i>${S.free}</i></button>`:''}<button type="button" class="vr-ebig${S.free?' alt':''}" id="vrBuy"${canBuy?'':' disabled'}>Buy ${COIN}<span>${PACK_PRICE}</span></button>
    ${canBuy||S.free?'':`<p class="vr-kneed"><span>${PACK_PRICE-S.coins} more coins needed</span><button type="button" class="vr-kearn" data-go="earn">Earn coins</button></p>`}</div></section>`;
  const od=storeOdds(),nod=STORE_ODDS[Math.min(8,S.badges.length+1)],pcs=od.map(v=>Math.round(v*100));
  const odds=`<section class="vr-etoday vr-kodds" aria-labelledby="vrKOddsH"><div class="vr-ehead"><h3 id="vrKOddsH">In every pack</h3>${nod[2]>od[2]?`<span>Next badge: Gold ${Math.round(nod[2]*100)}%</span>`:''}</div>
   <p class="vr-ksay">5 cards. Keep 1, the rest sell for coins.</p><p class="vr-knote">Gold cards get likelier with every other badge.</p>
   <ul class="vr-ktiers">${TIERS.map(([k,n],ti)=>{const pc=pcs[ti];return `<li class="t-${k}"><i aria-hidden="true"></i><b>${n}</b><em>${pc}%</em><small>Sells ${COIN}${QUICK[k]}</small></li>`}).join('')}</ul></section>`;
  const cl=candyList().length>0,item=(ic,n,name,what,btn)=>`<li class="${n?'':'none'}"><span class="vr-ebonus-ic">${ic}</span><span class="vr-ejob"><b>${name} <i>×${n}</i></b><small>${what}</small></span>${btn||''}</li>`;
  const bag=`<section class="vr-emiss vr-kbag" aria-labelledby="vrKBagH"><div class="vr-ehead"><h3 id="vrKBagH">Bag</h3><span>Gyms and missions fill it</span></div><ol class="vr-emlist">
   ${item(itemImg('super-rod'),S.rods,'Super Rod','Reroll a pack you just opened')}
   ${item(itemImg('rare-candy'),S.candy,'Rare Candy','+1 level for any Pokémon',S.candy&&cl?'<button type="button" class="vr-eclaim" id="vrCandy">Use</button>':'')}
   ${item(`<img class="pk" src="${PACK_ART(r)}" alt="">`,S.free,'Free pack','Any region, opened above')}
   ${item(itemImg('luck-incense'),S.incense||0,'Luck Incense','3× the gold odds on one pack')}
   ${item(itemImg('big-nugget'),S.nugget||0,'Big Nugget','One gold card in one pack')}
   ${item(itemImg('master-ball'),S.master||0,'Master Ball','Keep 2 cards from a pack. Use it after opening')}</ol></section>`;
  const mart=`<section class="vr-emiss vr-kmart" aria-labelledby="vrKMartH"><div class="vr-ehead"><h3 id="vrKMartH">Poké Mart</h3><span>${COIN}${fmt(S.coins)}</span></div><ol class="vr-emlist">
   ${MART.map(([k,name,what,price,art])=>`<li><span class="vr-ebonus-ic">${itemImg(art)}</span><span class="vr-ejob"><b>${name}</b><small>${what}</small></span><button type="button" class="vr-eclaim" data-buy="${k}"${S.coins>=price?'':' disabled'}>${COIN}${price}</button></li>`).join('')}</ol></section>`;
  return frame({cls:'vr-kp',title:'Shop',right:coins,body:`${say?sayHTML(say):''}${shelf}${odds}${bag}${mart}`});
 }
 function wireShop(){
  const st=$('vrKStage');if(!st)return;
  const N=REGIONS.length;let r=ui.packRegion??S.region;
  const set=v=>{r=(v+N)%N;ui.packRegion=r;
   st.querySelectorAll('[data-kp]').forEach(el=>{el.dataset.o=((+el.dataset.kp-r+N+2)%N)-2});
   $('vrKName').textContent=REGIONS[r];$('vrKGen').textContent=`Gen ${r+1}`;
   page.querySelectorAll('[data-kdot]').forEach(d=>d.setAttribute('aria-checked',+d.dataset.kdot===r));
   const bp=page.querySelector('.vr-kbag img.pk');if(bp)bp.src=PACK_ART(r)};
  page.querySelectorAll('[data-kstep]').forEach(b=>b.onclick=()=>set(r+ +b.dataset.kstep));
  page.querySelectorAll('[data-kdot]').forEach(b=>{b.onclick=()=>set(+b.dataset.kdot);b.onkeydown=e=>{const d=e.key==='ArrowRight'||e.key==='ArrowDown'?1:e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:0;if(!d)return;e.preventDefault();set(r+d);page.querySelector(`[data-kdot="${r}"]`)?.focus()}});
  let x0=null,y0=0;
  st.onpointerdown=e=>{if(e.target.closest('button'))return;x0=e.clientX;y0=e.clientY};
  st.onpointerup=e=>{if(x0==null)return;const dx=e.clientX-x0,dy=e.clientY-y0;x0=null;
   if(Math.abs(dx)>34&&Math.abs(dx)>Math.abs(dy))set(r+(dx<0?1:-1));
   else{const k=e.target.closest('[data-kp]');if(k&&k.dataset.o!=='0')set(r+ +k.dataset.o);else if(k)askBuy(r)}};
  st.onpointercancel=()=>{x0=null};
 }
 // Tapping the front pack asks before spending anything.
 function askBuy(r){
  if(S.pending||document.querySelector('.vr-kask'))return;
  const can=S.coins>=PACK_PRICE,box=document.createElement('div'),on=[S.useInc&&S.incense?'Luck Incense':'',S.useNug&&S.nugget?'Big Nugget':''].filter(Boolean);
  box.className='vr-kask';
  box.innerHTML=`<div class="vr-kask-box" role="alertdialog" aria-modal="true" aria-labelledby="vrKAskH">
   <img class="vr-kask-pk" src="${PACK_ART(r)}" alt="">
   <div class="vr-kask-t"><b id="vrKAskH">${S.free?`Open a ${REGIONS[r]} pack?`:can?`Buy a ${REGIONS[r]} pack?`:`${PACK_PRICE-S.coins} more coins needed`}</b>
    <span>5 cards, keep 1. You have ${COIN}${fmt(S.coins)}${S.free?` and ${S.free} free pack${S.free>1?'s':''}`:''}.</span>${on.length?`<span>${on.join(' and ')} on for this pack.</span>`:''}</div>
   <div class="vr-kask-b">${S.free?`<button type="button" class="vr-ebig" data-ka="free">Open free pack</button>`:''}${can?`<button type="button" class="vr-ebig${S.free?' alt':''}" data-ka="buy">Buy ${COIN}<span>${PACK_PRICE}</span></button>`:S.free?'':`<button type="button" class="vr-ebig" data-ka="earn">Earn coins</button>`}<button type="button" class="vr-ebig vr-kask-no" data-ka="no">Not now</button></div></div>`;
  const close=()=>{box.remove();document.removeEventListener('keydown',esc_)},esc_=e=>{if(e.key==='Escape')close()};
  box.onclick=e=>{const b=e.target.closest('[data-ka]');if(!b){if(!e.target.closest('.vr-kask-box'))close();return}
   const a=b.dataset.ka;close();ui.packRegion=r;if(a==='buy')buyPack();else if(a==='free')freePack();else if(a==='earn')go('earn')};
  document.addEventListener('keydown',esc_);document.body.appendChild(box);box.querySelector('[data-ka]')?.focus();
 }
 function buyPack(){if(S.pending||S.coins<PACK_PRICE)return;const r=ui.packRegion??S.region;S.coins-=PACK_PRICE;S.pending={kind:'store',ids:drawPack('store',r),region:r};save();draw()}
 function freePack(){if(S.pending||S.free<1)return;const r=ui.packRegion??S.region;S.free--;S.pending={kind:'free',ids:drawPack('store',r),region:r};save();draw()}
 function gymsHTML(){
  return frame({cls:'vr-gl',title:'Gyms',right:`<span>${S.badges.length} / 8 badges</span>`,body:gymsBody()});
 }
 function gymsBody(){
  return `<section class="vr-bcase" aria-label="Badges: ${S.badges.length} of 8"><div class="vr-ehead"><h3>Badges</h3><span>${S.badges.length} / 8</span></div>
    <div class="vr-bslots">${GYMS.map(x=>{const on=S.badges.includes(x.n);return `<span class="vr-bslot${on?' on':''}"><img src="vr-badge-${x.n}.png" alt="${on?`${x.badge} Badge`:''}"><small>${x.badge}</small></span>`}).join('')}</div></section>
   <p class="vr-gsay vr-ksaid"><strong>Best of 5. Win to earn the badge.</strong><span>Beaten gyms can be replayed for coins.</span></p>
   <ol class="vr-gyms">${GYMS.map(x=>{const won=S.badges.includes(x.n),open=unlocked(x),rec=S.record[x.n];return `<li><button type="button" data-gym="${x.n}"${open?'':' disabled'} class="${won?'won':open?'next':''}"><span class="vr-glead${open?'':' locked'}" style="--tile:url(vr-gym-${x.n}.png);--ts:${GYM_TILE[x.n]/2}px" aria-hidden="true"><img src="vr-leader-${LEADER_PIC[x.n]}.png" alt="">${won?`<img class="vr-gwon" src="vr-badge-${x.n}.png" alt="">`:''}</span><span><b>${x.town} Gym</b><small>${esc(x.leader)} · ${types(x)}${rec?` · ${rec.w}–${rec.l}`:''}</small></span><em>${won?`Rematch`:open?(routeClear(x)?'Ready':`Route ${routeBeat(x.n).length}/3`):'Locked'}</em></button></li>`}).join('')}</ol>
   ${e4ListHTML()}`;
 }
 // Indigo Plateau on the Gyms list: the five in order, where the current run stands, Hall of Fame count.
 function e4ListHTML(){
  const open=e4Open(),run=e4Run(),hof=S.e4?.hof||0;
  const st=(x,i)=>!open?'Locked':run?(i<run.i?'Beaten':i===run.i?'Next':''):(S.e4?.first?.[x.n]?'Rematch':'');
  return `<section class="vr-e4list" aria-labelledby="vrE4H"><div class="vr-e4head"><h3 id="vrE4H">Indigo Plateau</h3><span>${hof?`Hall of Fame ×${hof}`:open?'Elite Four':'All 8 badges to enter'}</span></div>
   <p class="vr-gsay vr-ksaid"><strong>${!open?'The Elite Four opens with all 8 badges.':run?`Run in progress · ${esc(E4[run.i].leader)} is next.`:'Four series back to back, then the Champion.'}</strong><span>${!open?`${8-S.badges.length} to go.`:run?'No Pokémon Center until the run ends.':`Best of 5 each. Entry ${E4_FEE} coins. No Pokémon Center during the run.`}</span></p>
   <ol class="vr-gyms vr-e4gyms">${E4.map((x,i)=>{const s2=st(x,i),rec=S.record[x.n];return `<li><button type="button" data-gym="${x.n}"${open?'':' disabled'} class="${s2==='Next'?'next':s2==='Beaten'?'won':''}"><span class="vr-glead${open?'':' locked'}" style="--tile:url(${x.tile});--ts:${x.ts/2}px" aria-hidden="true"><img src="vr-leader-${x.pic}.png" alt=""></span><span><b>${esc(x.leader)}</b><small>${x.champ?'Champion · Mixed club':`Elite Four · ${types(x)}`}${rec?` · ${rec.w}–${rec.l}`:''}</small></span><em>${s2}</em></button></li>`}).join('')}</ol></section>`;
 }
 // Earn: full screen. The daily pack calendar, today's three jobs, exhibitions and practice, then missions.
 const untilTomorrow=()=>{const n=new Date(),t=new Date(n);t.setHours(24,0,0,0);const m=Math.max(1,Math.ceil((t-n)/60000)),h=Math.floor(m/60);return h?`${h}h ${m%60}m`:`${m}m`};
 const segs=(v,goal,max=10)=>{const n=Math.min(goal,max),on=Math.floor(Math.min(1,v/goal)*n+1e-9);return `<span class="vr-eseg" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i${i<on?' class="on"':''}></i>`).join('')}</span>`};
 const rwChip=rw=>{const one=(ic,n,t)=>`<span class="vr-erw" title="${t}">${ic}<b aria-hidden="true">${n}</b><span class="vr-sr">${t}</span></span>`;return [rw.coins?one(COIN,fmt(rw.coins),`${fmt(rw.coins)} coins`):'',rw.free?one(`<img class="pk" src="${PACK_ART(S.region)}" alt="">`,`×${rw.free}`,`${rw.free} free pack${rw.free>1?'s':''}`):'',rw.rods?one(itemImg('super-rod'),`×${rw.rods}`,'Super Rod'):'',rw.candy?one(itemImg('rare-candy'),`×${rw.candy}`,'Rare Candy'):'',rw.incense?one(itemImg('luck-incense'),`×${rw.incense}`,'Luck Incense'):'',rw.master?one(itemImg('master-ball'),`×${rw.master}`,'Master Ball'):'',rw.nugget?one(itemImg('big-nugget'),`×${rw.nugget}`,'Big Nugget'):''].join('')};
 const CHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="square"/></svg>';
 function earnHTML(){
  const back=`<button type="button" class="vr-obk" id="vrEarnBack" aria-label="Back to Victory Road"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg></button>`;
  // Daily pack: a 7-day calendar. Day 7 adds a Super Rod, then it starts again.
  const ready=dailyReady(),streak=S.daily?.day===yesterday()||S.daily?.day===day()?S.daily.streak:0,got=ready?streak%7:((streak-1)%7)+1,today=ready?got+1:got,rodDay=today===7;
  const tile=i=>{const d=i+1,past=d<today||(!ready&&d===today),now=ready&&d===today;return `<span class="vr-eday${past?' got':now?' now':''}${d===7?' rod':''}">${past||d===7?`<small>${d}</small>`:''}${past?CHECK:d===7?itemImg('super-rod'):`<b>${d}</b>`}</span>`};
  const daily=`<section class="vr-edaily" aria-labelledby="vrEDailyH">
   <div class="vr-edaily-top"><div><small id="vrEDailyH">Daily pack</small><b>Day ${today} of 7</b><p>${rodDay?'Today: a pack and a Super Rod':`Day 7 adds a Super Rod`}</p></div><img class="vr-edaily-pk${ready?'':' used'}" src="${PACK_ART(S.region)}" alt=""></div>
   <div class="vr-edays" role="img" aria-label="${ready?`Day ${today} of 7 ready to claim`:`Day ${today} of 7 claimed`}. Day 7 adds a Super Rod">${Array.from({length:7},(_,i)=>tile(i)).join('')}</div>
   ${ready?`<button type="button" class="vr-ebig" id="vrDaily">Claim day ${today}</button>`
    :`<div class="vr-edone"><span>${CHECK}<b>Claimed</b><small>Next in <span class="vr-eclock">${untilTomorrow()}</span></small></span>${S.free?`<button type="button" class="vr-ebig sm" data-go="packs">Open ${S.free>1?`${S.free} packs`:'pack'}</button>`:''}</div>`}</section>`;
  // Today: three jobs, coins for each, a Rare Candy for all three.
  const d=dailies(),n=d.done.length;
  const job=id=>{const x=dailyDef(id),v=Math.min(x.goal,d.p[id]||0),done=d.done.includes(id);return `<li class="${done?'done':''}"><i class="vr-ebox" aria-hidden="true">${done?CHECK:''}</i><span class="vr-ejob"><b>${esc(x.t)}</b><span class="vr-eprog">${segs(v,x.goal)}<em>${done?'Done':`${v} / ${x.goal}`}</em></span></span><span class="vr-erw${done?' got':''}">${COIN}<b>${DAILY_COINS}</b></span></li>`};
  const jobs=`<section class="vr-etoday" aria-labelledby="vrETodayH"><div class="vr-ehead"><h3 id="vrETodayH">Today</h3><span>New in <span class="vr-eclock">${untilTomorrow()}</span></span></div>
   <ol class="vr-ejobs">${d.ids.map(job).join('')}</ol>
   <div class="vr-ebonus${d.bonus?' got':''}"><span class="vr-ebonus-ic">${itemImg('rare-candy')}</span><span><b>${d.bonus?'Rare Candy earned':'Finish all 3'}</b><small>${d.bonus?'In your bag':'Bonus: Rare Candy'}</small></span><span class="vr-epips" aria-label="${n} of 3 done">${[0,1,2].map(i=>`<i${i<n?' class="on"':''}></i>`).join('')}</span></div></section>`;
  // Play: exhibitions pay coins, practice pays XP.
  const ex=exhLeft(),ok=full(slots()),pr=practiceLeft(),dl=derbyLeft(),pips=(left,of)=>`<span class="vr-epips sm" aria-hidden="true">${Array.from({length:of},(_,i)=>`<i${i<left?' class="on"':''}></i>`).join('')}</span>`;
  const play=`<div class="vr-eplay">
   <button type="button" class="vr-etile" id="vrExh"${ex>0&&ok&&!lineupFnt().length&&!overBy()?'':' disabled'}><img class="vr-etile-ic" src="vr-mode-exhibition.svg" width="44" height="44" alt=""><b>Exhibition</b><span class="vr-etile-rw"><span><i>Win</i>${COIN}<em>${EXH_WIN}</em></span><span><i>Lose</i>${COIN}<em>${EXH_LOSS}</em></span></span>${pips(ex,EXH_DAY)}<small>${!ok?'Fill all 16 spots':lineupFnt().length?'Heal your club first':overBy()?trimTxt(overBy()):ex>0?`${ex} left today`:'Back tomorrow'}</small><span class="vr-etile-go">Play</span></button>
   <button type="button" class="vr-etile" data-go="practice"${pr>0?'':' disabled'}><img class="vr-etile-ic" src="vr-mode-practice.svg" width="44" height="44" alt=""><b>Practice</b><span class="vr-etile-rw"><span><i>XP for one Pokémon</i></span></span>${pips(pr,PRACTICE_DAY)}<small>${pr>0?`${pr} left today`:'Back tomorrow'}</small><span class="vr-etile-go">Go</span></button>
   <button type="button" class="vr-etile vr-ederby" data-go="derby"${dl>0?'':' disabled'}><img class="vr-etile-ic" src="vr-mode-derby.svg" width="44" height="44" alt=""><b>Home Run Derby</b><span class="vr-etile-rw"><span><i>Each homer</i>${COIN}<em>${DERBY_HR}</em></span>${S.derby?.best?`<span><i>Best</i><em>${S.derby.best} HR</em></span>`:''}</span>${pips(dl,DERBY_DAY)}<small>${dl>0?'1 a day':'Back tomorrow'}</small><span class="vr-etile-go">Hit</span></button></div>`;
  // Missions: ready to claim first, then the next few. All shows the rest and the ones you've done.
  const can=MISSIONS.filter(m=>!S.claimed.includes(m.id)&&m.v()>=m.goal),open=MISSIONS.filter(m=>!S.claimed.includes(m.id)&&m.v()<m.goal),done=MISSIONS.filter(m=>S.claimed.includes(m.id));
  const show=ui.allMissions?[...can,...open,...done]:[...can,...open.slice(0,4)];
  const mrow=m=>{const v=Math.min(m.goal,m.v()),c=S.claimed.includes(m.id),r=!c&&v>=m.goal;return `<li class="${c?'got':r?'ready':''}"><span class="vr-ejob"><b>${esc(m.t)}</b>${c?'<span class="vr-eprog"><em>Done</em></span>':r?'<span class="vr-eprog"><em>Complete</em></span>':`<span class="vr-eprog">${segs(v,m.goal)}<em>${fmt(v)} / ${fmt(m.goal)}</em></span>`}</span>${rwChip(m.rw)}${r?`<button type="button" class="vr-eclaim" data-claim="${m.id}">Claim</button>`:c?`<i class="vr-ebox" aria-label="Claimed">${CHECK}</i>`:''}</li>`};
  const missions=`<section class="vr-emiss" aria-labelledby="vrEMissH"><div class="vr-ehead"><h3 id="vrEMissH">Missions</h3><span>${done.length} / ${MISSIONS.length} done</span></div>
   <ol class="vr-emlist">${show.map(mrow).join('')}</ol>
   <button type="button" class="vr-emore" id="vrAllM" aria-expanded="${!!ui.allMissions}">${ui.allMissions?'Show less':`Show all ${MISSIONS.length}`}</button></section>`;
  const toast=ui.eToast;ui.eToast=null;
  return frame({title:'Earn',right:`<span class="vr-ecoins" aria-label="${S.coins} coins">${COIN}${fmt(S.coins)}</span>`,body:`${daily}${jobs}<h3 class="vr-esec">Play</h3>${play}${missions}`,foot:toast?`<p class="vr-etoast" role="status">${toast}</p>`:''});
 }
 // Gym page: full screen. The leader stands on his gym floor with his ace, says one line, then the matchup,
 // the rewards and Play series. "See his club" shows his whole lineup on the field.
 // Type matchups against a club: a hitter's average edge against its staff, a pitcher's against its lineup.
 const staffOf=sl=>['SP1','SP2','SP3','SP4','SP5','RP1','RP2'].map(x=>sl[x]).filter(Boolean),batsOf=sl=>FIELD_SLOTS.map(x=>sl[x]).filter(Boolean);
 const hitEdge=(m,them)=>{const st=staffOf(them);return st.length?st.reduce((a,p)=>a+typeEdge(m,p),0)/st.length:0};
 const pitEdge=(m,them)=>{const bs=batsOf(them);return bs.length?-bs.reduce((a,h)=>a+typeEdge(h,m),0)/bs.length:0};
 const edgeMark=v=>v>=.4?'<i class="vr-edge up" aria-label="type edge">▲</i>':v<=-.4?'<i class="vr-edge dn" aria-label="type disadvantage">▼</i>':'';
 const typesOf=list=>[...new Set(list.flatMap(m=>m.types))];
 const GYM_LINE=['','Rock and Ground. Hit through this wall if you can.','My club plays like the tide. Try to keep up.','Electric pitching. Hope your bats are quick.','Grass grows on you. So does my rotation.','Poison works slowly. So does losing.','I already know how this series ends.','My lineup runs hot. Bring water.','The last badge is mine to give. Earn it.'];
 function teamParts(sl){
  const player=x=>{const [px,py]=PARK_XY[x],m=sl[x];return m?`<button type="button" class="vr-pl" data-gcard="${x}" style="left:${px}%;top:${py}%" aria-label="${parkLbl(x)}, ${esc(m.name)} ${posOvr(m,x)}. Open card"><img class="vr-plimg" data-fit="field" crossorigin="anonymous" src="${SPRITE_URL(m.num,m.shiny)}" alt=""><span class="vr-pltag"><b>${parkLbl(x)}</b> · ${esc(m.name)}<em>${posOvr(m,x)}</em></span></button>`:''};
  const pen=x=>{const m=sl[x];return m?`<button type="button" class="vr-fslot on" data-gcard="${x}" aria-label="${parkLbl(x)}, ${esc(m.name)} ${posOvr(m,x)}. Open card"><span class="vr-fcirc"><img data-fit="circ" crossorigin="anonymous" src="${SPRITE_URL(m.num,m.shiny)}" alt=""></span><small>${parkLbl(x)} · <em>${posOvr(m,x)}</em></small><b>${esc(m.name)}</b></button>`:''};
  return {field:[...FIELD_SLOTS,'SP1'].map(player).join(''),pen:`<div class="vr-fpen one"><div class="vr-frot"><h3>Rotation</h3><div class="vr-frow">${PARK_PEN.slice(0,4).map(pen).join('')}</div></div><div class="vr-fbull"><h3>Bullpen</h3><div class="vr-frow">${PARK_PEN.slice(4).map(pen).join('')}</div></div></div>`};
 }
 // A leader's roster, one card at a time: swipe or use the arrows to scout the rest; close goes back to his field.
 const ROSTER=[...FIELD_SLOTS,'SP1','SP2','SP3','SP4','SP5','RP1','RP2'];
 function rosterCardHTML(g,them){
  const list=ROSTER.filter(x=>them[x]),i=Math.max(0,list.indexOf(ui.gymCard)),x=list[i],m=them[x];if(!m)return '';
  const me=effective(slots()),e=x.startsWith('SP')||x.startsWith('RP')?pitEdge(m,me):hitEdge(m,me);
  const arrow=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg>`;
  return `<div class="vr-csheet vr-rsheet" role="dialog" aria-modal="true" aria-label="${esc(g.leader)}'s roster: ${esc(m.name)}"><div class="vr-csheet-in">
   <button type="button" class="vr-cclose" id="vrRosterClose" aria-label="Back to ${esc(g.leader)}'s field">${arrow('M6 6l12 12M18 6L6 18')}</button>
   <p class="vr-rhead"><b>${esc(g.leader)}'s roster</b><span>${i+1} / ${list.length}</span></p>
   <div class="vr-rrow"><button type="button" class="vr-rarrow" id="vrRPrev" aria-label="Previous player">${arrow('M15 5l-7 7 7 7')}</button>
    <div class="vr-csheet-card" id="vrRCard">${cardHTML(m,false)}</div>
    <button type="button" class="vr-rarrow" id="vrRNext" aria-label="Next player">${arrow('M9 5l7 7-7 7')}</button></div>
   <section class="vr-cinfo"><p class="vr-cpos"><b>${parkLbl(x)}</b> ${SLOT_NAME[x]}<strong>${posOvr(m,x)}</strong></p>
    <p class="vr-cnote">${e>=.4?(x.startsWith('S')||x.startsWith('R')?'▲ Has the edge on your hitters':'▲ Has the edge on your pitchers'):e<=-.4?(x.startsWith('S')||x.startsWith('R')?'▼ Your hitters have the edge on him':'▼ Your pitchers have the edge on him'):'No type edge either way'}</p></section></div></div>`;
 }
 function wireRoster(g){
  const sh=page.querySelector('.vr-rsheet');if(!sh)return;
  const list=ROSTER.filter(x=>gymClub(g)[x]),i=Math.max(0,list.indexOf(ui.gymCard));
  const go2=d=>{ui.gymCard=list[(i+d+list.length)%list.length];draw();page.querySelector('.vr-rsheet .vr-csheet-card')?.classList.add(d>0?'from-r':'from-l')};
  const shut=()=>{const at=ui.gymCard;ui.gymCard=null;draw();page.querySelector(`[data-gcard="${at}"]`)?.focus({preventScroll:true})};
  $('vrRosterClose').onclick=shut;sh.onclick=e=>{if(e.target===sh)shut()};$('vrRPrev').onclick=()=>go2(-1);$('vrRNext').onclick=()=>go2(1);
  const c=$('vrRCard');let sx=null;
  c.addEventListener('pointerdown',e=>{sx=e.clientX});
  c.addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)>40)go2(dx<0?1:-1)});
  sh.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();go2(-1)}else if(e.key==='ArrowRight'){e.preventDefault();go2(1)}});
  fitPop();$('vrRNext').focus({preventScroll:true});
 }
 // The road to a gym: three trainers, each one game. Beaten ones can be replayed for a few coins.
 function routeHTML(g){
  const R=ROUTES[g.n],beat=routeBeat(g.n),me=clubRating(effective(slots())),ok=full(slots())&&!lineupFnt().length&&!overBy(),done=S.badges.includes(g.n);
  return `<section class="vr-emiss vr-groute" aria-labelledby="vrRouteH"><div class="vr-ehead"><h3 id="vrRouteH">${R.at}</h3><span>${done?'Cleared':`${beat.length} / 3 beaten`}</span></div>
   <ol class="vr-emlist">${R.t.map(([pic,name],i)=>{const c=trainerClub(g.n,i),r=c?clubRating(c):0,b=beat.includes(i)||done,next=!b&&beat.length===i;
    return `<li class="${b?'got':''}"><span class="vr-trpic"><img src="vr-tr-${pic}.png" alt=""></span><span class="vr-ejob"><b>${name}</b><small>Club ${r} · ${b?`replay ${COIN}${Math.round(trainerCoins(g.n)/4)}`:`win ${COIN}${trainerCoins(g.n)}`}</small></span>${b?`<button type="button" class="vr-trgo again" data-tr="${g.n}-${i}"${ok?'':' disabled'}>Again</button>`:`<button type="button" class="vr-eclaim" data-tr="${g.n}-${i}"${ok?'':' disabled'}>Battle</button>`}</li>`}).join('')}</ol></section>`;
 }
 function gymHTML(g){
  const them=gymClub(g),me=effective(slots()),ok=full(me),p=ok?seriesOdds(me,them):0,won=g.e4?!!S.e4?.first?.[g.n]:S.badges.includes(g.n);
  const top=FULL.map(s=>[s,them[s]]).sort((a,b)=>posOvr(b[1],b[0])-posOvr(a[1],a[0])).slice(0,4),coins=won?Math.round(g.coins*REMATCH):g.coins,odds=Math.max(5,Math.min(95,Math.round(p*20)*5));
  const myBats=orderSlots().map(x=>({x,m:me[x]})).filter(o=>o.m),myArms=staffOf(me),hE=myBats.map(o=>hitEdge(o.m,them)),pE=myArms.map(m=>pitEdge(m,them));
  const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,odds2=Math.max(5,Math.min(95,Math.round((p+.06*(avg(hE)+avg(pE)))*20)*5));
  const clear=routeClear(g),fee=gymFee(g),fntN=lineupFnt().length;
  const mine=clubRating(me),his=clubRating(them),back=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg>`;
  if(ui.gymTeam){const T=teamParts(them);
   return `<div class="vr-gp vr-gteam">${navHTML()}<div class="vr-hscene vr-gfield"><div class="vr-hstage"><div class="vr-fbg" style="background-image:url(${parkOf(g)})" aria-hidden="true"></div>${T.field}</div></div>
    <header class="vr-gphead"><button type="button" class="vr-obk" id="vrGymTeamBack" aria-label="Back to ${g.e4?esc(g.leader):`${g.town} Gym`}">${back}</button><b>${esc(g.leader)}'s roster</b><span>Club ${his}</span></header>
    <section class="vr-hpanel vr-gpen"><p class="vr-ghint">Tap a player to see his card</p>${T.pen}</section>${ui.gymCard?rosterCardHTML(g,them):''}</div>`;
  }
  return `<div class="vr-gp">${navHTML()}
   <div class="vr-gscene">${arenaHTML(g,true)}
    <header class="vr-gphead"><button type="button" class="vr-obk" id="vrGymBack" aria-label="Back to gyms">${back}</button><span>${g.e4?(g.champ?'Champion':`Elite Four ${g.n-8} / 4`):`Gym ${g.n} / 8`}</span></header></div>
   <div class="vr-gsay"><b>${esc(g.leader)}</b><p>${lineOf(g)}</p></div>
   <div class="vr-gbody">
    <div class="vr-gname">${g.e4?`<h2>${esc(g.leader)}</h2><p>${g.champ?'Champion · Mixed club':`Elite Four · ${types(g)}`}</p>`:`<h2>${g.town} Gym</h2><p>${types(g)} · <img class="vr-gbi" src="vr-badge-${g.n}.png" alt="">${g.badge} Badge</p>`}</div>
    <section class="vr-gvs" aria-label="Matchup">
     <div class="vr-gvs-row"><span><small>You</small><b>${mine}</b></span><i>vs</i><span><small>${esc(g.leader)}</small><b>${his}</b></span></div>
     <p class="vr-gvs-odds">${ok?`<b>${odds2}%</b> chance to win · best of 5`:'Fill all 16 spots to play'}</p>
     <div class="vr-gtop"><span class="vr-gtop-h">Top players</span><div class="vr-gtop-row">${top.map(([x,m])=>`<button type="button" class="vr-gtop-p" data-gtop="${x}" aria-label="${esc(m.name)}, ${parkLbl(x)} ${posOvr(m,x)}. Open card"><span class="vr-gtop-i"><img data-fit="circ" crossorigin="anonymous" src="${SPRITE_URL(m.num,m.shiny)}" alt=""></span><b>${posOvr(m,x)}</b></button>`).join('')}<button type="button" class="vr-fbest" id="vrGymTeam">See ${esc(g.leader)}'s roster</button></div></div>
    </section>
    <section class="vr-gmatch" aria-label="Type matchups"><div class="vr-gmatch-h"><h3>Type matchups</h3><span>His club ${g.types.length?typeChips({types:g.types}):'Mixed'}</span></div>
     <div class="vr-gmx">${myBats.map((o,i)=>`<span class="vr-gmh${hE[i]>=.4?' up':hE[i]<=-.4?' dn':''}"><span class="vr-gtop-i"><img data-fit="circ" crossorigin="anonymous" src="${SPRITE_URL(o.m.num,o.m.shiny)}" alt="${esc(o.m.name)}"></span>${edgeMark(hE[i])||'<i class="vr-edge">–</i>'}</span>`).join('')}</div>
     <p class="vr-gmnote">Hitters: ${hE.filter(v=>v>=.4).length} ▲ · ${hE.filter(v=>v<=-.4).length} ▼. Pitchers: ${pE.filter(v=>v>=.4).length} ▲ · ${pE.filter(v=>v<=-.4).length} ▼. Bat the ▲ hitters higher.</p>
     <button type="button" class="vr-fbest" data-go="club">Set batting order</button></section>
    <section class="vr-grew" aria-label="${won?'Rematch reward':'First win rewards'}"><h3>${won?'Rematch reward':'First win'}</h3><div><span>${COIN}<b>${fmt(coins)}</b></span>${!won&&g.item?`<span>${ITEM_ICON[g.item]?itemImg(ITEM_ICON[g.item]):`<img class="pk" src="${PACK_ART(S.region)}" alt="">`}<b>${ITEM_NAME[g.item]}</b></span>`:''}${won||g.e4?'':`<span>${badgeSVG(g)}<b>${g.badge} Badge</b></span>`}${!won&&g.champ?`<span><b>Hall of Fame</b></span>`:''}</div></section>
    ${g.e4?'':routeHTML(g)}
    ${g.e4?e4Btns(g):`    <div class="vr-gbtns">${(()=>{const lv=liveGym(),mine=lv&&lv.n===g.n,other=lv&&lv.n!==g.n;return `<button type="button" class="vr-oyes" id="vrPlay"${ok&&clear&&(mine||!other&&S.coins>=fee&&!overBy())&&!fntN?'':' disabled'}>${fntN?'Heal your club first':mine?`Resume series · ${liveTxt(lv)}`:other?`Finish your ${esc(GYMS[lv.n-1].leader)} series first`:overBy()?trimTxt(overBy()):!clear?'Beat the 3 trainers first':S.coins<fee?`Need ${COIN}${fee} to challenge`:`Challenge · ${COIN}${fee}`}</button>`})()}<button type="button" class="vr-ono" data-go="home">Edit lineup</button></div>
    <p class="vr-gfee">${liveGym()?.n===g.n?'Fee already paid. Games you finished still count.':clear?`The fee is ${fee} coins. Lose the series and it's gone.`:''}</p>`}
   </div></div>`;
 }
 // Elite Four buttons: start a run (fee), play the member who's up, or see who's next. One run at a time.
 function e4Btns(g){
  const run=e4Run(),now=e4Now(),me=effective(slots()),ok=full(me),fntN=lineupFnt().length,lv=liveGym(),mine=lv&&lv.n===g.n,other=lv&&!mine;
  let lab,on=false;
  if(!e4Open())lab='Earn all 8 badges first';
  else if(fntN)lab='Make a substitution first';
  else if(mine){lab=`Resume series · ${liveTxt(lv)}`;on=true}
  else if(other)lab=`Finish your ${esc(gymOf(lv.n).leader)} series first`;
  else if(!run){lab=S.coins<E4_FEE?`Need ${COIN}${E4_FEE} to enter`:overBy()?trimTxt(overBy()):`Enter the Elite Four · ${COIN}${E4_FEE}`;on=S.coins>=E4_FEE&&!overBy()}
  else if(now.n!==g.n)lab=`${esc(now.leader)} is next`;
  else{lab=overBy()?trimTxt(overBy()):`Challenge ${esc(g.leader)} · ${run.i+1} of 5`;on=!overBy()}
  const note=!run?`Lorelei, Bruno, Agatha and Lance back to back, then the Champion. Best of 5 each. No Pokémon Center until the run ends; HP carries over. Lose a series and the run is over.`
   :`Run in progress · ${run.i} of 5 beaten. No Pokémon Center until it ends.`;
  return `<div class="vr-gbtns"><button type="button" class="vr-oyes" id="vrPlay"${ok&&on?'':' disabled'}>${lab}</button><button type="button" class="vr-ono" data-go="home">Edit lineup</button></div>
   <p class="vr-gfee">${note}${run&&!lv?' <button type="button" class="vr-linkbtn" id="vrE4Quit">Give up the run</button>':''}</p>`;
 }
 function playE4(g){
  const me=gameSlots(),lv=liveGym();if(!e4Open()||!full(me)||lineupFnt().length)return;
  if(lv&&lv.n!==g.n)return;
  if(!lv){
   if(!e4Run()){if(g.n!==9||S.coins<E4_FEE||overBy())return;S.coins-=E4_FEE;S.e4=S.e4||{};S.e4.run={i:0,t:Date.now()};bump('e4runs')}
   if(e4Now()?.n!==g.n||overBy())return;
   newMark();S.live={kind:'e4',n:g.n,fee:0,t:Date.now(),st:null};save();
  }
  window.playGymSeries?.({team:g.leader,slots:gymClub(g),mySlots:me,device:'e4'+g.n},{bestOf:5,home:HOME5,clutch:true,park:g.park,title:`${g.champ?'Champion':'Elite Four'} · ${g.leader} · Best of 5`,resume:S.live?.st||null,
   onGame:st=>{S=load()||S;if(S.live?.n===g.n){S.live.st=st;save()}},onEnd:res=>finishE4(g,res)});
 }
 function finishE4(g,res){
  S=load()||S;S.live=null;S.e4=S.e4||{};S.e4.first=S.e4.first||{};
  const rec=S.record[g.n]||{w:0,l:0};rec[res.won?'w':'l']++;S.record[g.n]=rec;
  const first=res.won&&!S.e4.first[g.n];let coins=0,item=null,hof=false;
  if(res.won){
   coins=first?g.coins:Math.round(g.coins*REMATCH);S.coins+=coins;
   if(first){S.e4.first[g.n]=1;item=g.item;if(item==='candy')S.candy++;else if(item==='candy2')S.candy+=2;else if(item==='master')S.master=(S.master||0)+1}
   if(S.e4.run){S.e4.run.i++;S.e4.best=Math.max(S.e4.best||0,S.e4.run.i);if(g.champ){hof=true;S.e4.hof=(S.e4.hof||0)+1;S.e4.run=null;if(first)S.spoil={n:g.n,ids:spoilIds(g)}}}
  }else S.e4.run=null;
  const fnt=wearHP(res,E4_HP),xp=awardGame(res,GYM_XP);
  save();ui.result={e4:1,n:g.n,won:res.won,w:res.w,l:res.l,results:res.results,first,coins,item,hof,mvp:res.mvp,xp,fnt};go('result');
 }
 // The real Kanto badges (PokeAPI sprites, vr-badge-1..8.png).
 const badgeSVG=g=>`<img class="vr-badge" src="vr-badge-${g.n}.png" alt="">`;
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
 const xpBar=(xp,L)=>L>=MAX_LV?100:Math.max(0,Math.min(100,Math.round((xp-LV_XP[L])/(LV_XP[L+1]-LV_XP[L])*100)));
 // After every game: who earned XP, who leveled up or evolved, TMs to learn and dailies finished.
 function xpHTML(X){
  if(!X)return '';
  const evo=X.rows.filter(r=>r.evo),list=[...X.rows.filter(r=>r.to>r.from),...X.rows.filter(r=>r.to<=r.from)];
  const row=r=>{const m=card(r.id);return m?`<li class="${r.to>r.from?'up':''}">${tok(m)}<span><b>${esc(m.name)}</b><span class="vr-bar" aria-hidden="true"><i style="width:${xpBar(r.xp,r.to)}%"></i></span></span><em>+${r.x}</em><strong>${r.to>r.from?`Lv ${r.from} › ${r.to}`:`Lv ${r.to}`}</strong></li>`:''};
  const tms=X.tms.map(n=>curOf(n)).filter(m=>m&&(pk(m).tmReady||0)>0);
  const bonus=X.play>1?`<p class="vr-xpplay">${X.play>=1.5?'You played it out':'You managed some of it'}: +${Math.round((X.play-1)*100)}% XP</p>`:'<p class="vr-xpplay sim">Simmed: play it out next time for +50% XP</p>';
  return `${bonus}${evo.map(r=>`<div class="vr-evo" role="status"><img src="${SPRITE_URL(r.evo.fromNum)}" alt=""><i aria-hidden="true">›</i><img src="${SPRITE_URL(r.evo.num)}" alt=""><b>${esc(r.evo.from)} evolved into ${esc(r.evo.to)}!</b></div>`).join('')}
   ${tms.map(m=>`<button type="button" class="vr-tmready" data-tm="${root(m.num)}">${tok(m)}<span><b>${esc(m.name)} can learn a TM</b><small>Pick a stat to improve</small></span><em>›</em></button>`).join('')}
   ${X.daily.length?`<p class="vr-dldone">${X.daily.map(t=>`<span>✓ ${esc(t)}</span>`).join('')}</p>`:''}
   ${list.length?`<section class="vr-xp" aria-label="XP earned"><div class="vr-sec-h"><h3>XP</h3><span class="vr-label">${list.filter(r=>r.to>r.from).length} leveled up</span></div><ol class="vr-xpl">${list.slice(0,5).map(row).join('')}</ol>${list.length>5?`<details class="vr-xpmore"><summary>All ${list.length}</summary><ol class="vr-xpl">${list.slice(5).map(row).join('')}</ol></details>`:''}</section>`:''}`;
 }
 // The selected player on the club screen: level, XP to the next one, evolution and TM progress.
 function pstrip(){
  const id=ui.sel?.slot?S.lineup[ui.sel.slot]:ui.sel?.id,m=id&&mine(id);if(!m)return '';
  const p=pk(m),L=lvOf(p.xp),e=evoAt(m),t=tmNext(m),ready=p.tmReady||0;
  return `<div class="vr-ps">${tok(m)}<span class="vr-ps-in"><b>${esc(m.name)} <i>Lv ${L}</i></b><span class="vr-bar" aria-hidden="true"><i style="width:${xpBar(p.xp,L)}%"></i></span><small>${L>=MAX_LV?'Max level':`${LV_XP[L+1]-p.xp} XP to Lv ${L+1}`}${e?` · evolves at Lv ${e}`:''}</small><small>${ready?'TM ready':t?`TM at ${t.n} ${t.t}: ${t.v} / ${t.n}`:'Both TMs learned'}${p.tm?.length?` · ${p.tm.map(k=>TM_KIND[k][0]).join(', ')}`:''}</small></span>${ready?`<button type="button" class="btn primary sm" data-tm="${root(m.num)}">Learn TM</button>`:''}</div>`;
 }
 const TM_BOX={bat:x=>['OFF',x.off],glove:x=>['DEF',x.def],sp:x=>['SP',posOvr(x,'SP1')],rp:x=>['RP',posOvr(x,'RP1')]};
 // Learn a TM: full screen, the choices first. After one, the next player with a TM ready comes up.
 const openTM=r=>{if(ui.view!=='tm')ui.tmFrom=ui.view;ui.tm=r;go('tm')};
 function tmHTML(){
  const c=curOf(ui.tm),w=c&&mine(c.id),ready=tmReady(),say=ui.tSay;ui.tSay=null;
  const F=body=>frame({cls:'vr-tp',back:ui.tmFrom||'club',title:'Learn a TM',right:ready.length?`<span>${ready.length} ready</span>`:'',body});
  if(!w||!(pk(w).tmReady>0))return F(`${say?sayHTML(say):''}<p class="vr-gsay vr-ksaid"><strong>No TMs to learn right now.</strong><span>Hitters earn one at 10 hits and 5 home runs, pitchers at 15 and 45 strikeouts.</span></p><button type="button" class="vr-ebig" id="vrTmDone">Done</button>`);
  const opts=tmChoices(w).map(k=>{const n=focus(w,k,TM_PTS);setOverall(n);const [lab,a]=TM_BOX[k](w),[,b]=TM_BOX[k](n);return `<button type="button" class="vr-tmo" data-tmk="${k}"><b>${TM_KIND[k][0]}</b><small>${TM_KIND[k][1]}</small><span><i>${lab}</i>${a}<em>›</em><strong>${b}</strong></span></button>`}).join('');
  const others=ready.filter(m=>m.id!==w.id),slot=Object.keys(S.lineup).find(k=>S.lineup[k]===w.id)||null;
  return F(`${say?sayHTML(say):''}
   <section class="vr-tpwho"><span class="vr-csp"><img data-fit="circ" crossorigin="anonymous" src="${SPRITE_URL(w.num,w.shiny)}" alt=""></span><span class="vr-cnm"><b>${esc(w.name)}<i>Lv ${lvl(w)}</i></b><small>${typeChips(w)}${statLine(w,slot)}</small></span><strong>${slot?posOvr(w,slot):w.ovr}<small>${slot?parkLbl(slot):w.hspot}</small></strong></section>
   <p class="vr-gsay vr-ksaid"><strong>${esc(w.name)} can learn one TM.</strong><span>Pick one. It's for good.</span></p>
   <div class="vr-tmos">${opts}</div>
   ${others.length?`<section class="vr-emiss vr-tpnext"><div class="vr-ehead"><h3>Also ready</h3><span>${others.length}</span></div><div class="vr-tpnext-row">${others.map(m=>`<button type="button" data-tm="${root(m.num)}"><span class="vr-csp"><img data-fit="circ" crossorigin="anonymous" src="${SPRITE_URL(m.num,m.shiny)}" alt=""></span><b>${esc(m.name)}</b></button>`).join('')}</div></section>`:''}
   <details class="vr-tpcard"><summary>${esc(w.name)}'s card</summary><div class="vr-tmcard">${cardHTML(w,false,lvl(w))}</div></details>`);
 }
 function learnTM(k){
  const c=curOf(ui.tm),w=c&&mine(c.id);if(!w||!tmChoices(w).includes(k))return;const p=pk(w);if(!(p.tmReady>0))return;
  const n=focus(w,k,TM_PTS);setOverall(n);const [lab,a]=TM_BOX[k](w),[,b]=TM_BOX[k](n);
  p.tm.push(k);p.tmReady--;const nx=tmReady()[0];
  ui.tSay=`${esc(w.name)} learned ${TM_KIND[k][0]}: ${lab} ${a} › ${b}`+(nx?` · Next: ${esc(nx.name)}`:'');if(nx)ui.tm=root(nx.num);save();draw();
 }
 const practiceLeft=()=>PRACTICE_DAY-(S.prDay?.day===day()?S.prDay.n:0);
 // Someone near your level to practice against.
 function sparring(role,n){
  const me=clubRating(effective(slots()))||60,P=pool().filter(m=>(role==='pit'?roleOf(m)==='pit':roleOf(m)==='bat')&&Math.abs(m.ovr-me)<=6);
  return shuffle((P.length>=n?P:pool()).slice(),rngFrom((Math.random()*2**32)>>>0)).slice(0,n);
 }
 // Practice types: what the list is sorted by, and the one-line instruction.
 const PR={bat:{tab:'Bat',lab:'OFF ',say:'3 at-bats. Tap to swing.'},pit:{tab:'Pitch',lab:'',say:'Face 3 batters. Pick a pitch, aim, stop the meter.'},
  steal:{tab:'Steal',lab:'SPD ',say:'3 steals. Tap GO when he throws home.'},bunt:{tab:'Bunt',lab:'CON ',say:'3 bunts. Tap where the pitch will cross.'},
  field:{tab:'Field',lab:'DEF ',say:'3 plays. Tap in the green.'}};
 const prVal=(m,k)=>k==='pit'?m.pit:k==='steal'?Math.round(m.r?.spe??0):k==='bunt'?Math.round(m.r?.spd??0):k==='field'?m.def:m.off;
 function practiceHTML(){
  const mode=ui.prMode||'bat',left=practiceLeft(),list=owned().filter(m=>roleOf(m)===(mode==='pit'?'pit':'bat')).sort((a,b)=>prVal(b,mode)-prVal(a,mode));
  const row=m=>{const p=pk(m),L=lvOf(p.xp),slot=Object.keys(S.lineup).find(k=>S.lineup[k]===m.id);return `<li><button type="button" class="vr-cdr" data-prm="${m.id}"${left>0?'':' disabled'}><span class="vr-csp"><img data-fit="circ" crossorigin="anonymous" src="${SPRITE_URL(m.num,m.shiny)}" alt=""></span><span class="vr-ejob"><b>${esc(m.name)}</b><small>Lv ${L} · ${L>=MAX_LV?'max':`${LV_XP[L+1]-p.xp} XP to Lv ${L+1}`} · ${slot?parkLbl(slot):'Bench'}</small></span><em class="vr-prr">${PR[mode].lab}${prVal(m,mode)}</em></button></li>`};
  return frame({cls:'vr-pp',back:'earn',title:'Practice',right:`<span>${left} left today</span>`,body:`<div class="vr-ptabs five" role="group" aria-label="Practice type">${Object.entries(PR).map(([k,v])=>`<button type="button" data-pr="${k}" aria-pressed="${mode===k}">${v.tab}</button>`).join('')}</div>
   <p class="vr-gsay vr-ksaid"><strong>${left<=0?'Done for today. Back tomorrow.':PR[mode].say}</strong><span>XP for the Pokémon you pick.</span></p>
   ${list.length?`<ol class="vr-emlist vr-cdl">${list.map(row).join('')}</ol>`:'<p class="vr-gsay">No one for this yet.</p>'}`});
 }
 function practice(id){
  const m=mine(id);if(!m||practiceLeft()<=0||!window.vrMini)return;const mode=ui.prMode||'bat';
  const done=r=>{
   S=load()||S;const t=r.results||[];let x=0;
   if(mode==='bat')for(const k of t)x+=6+({'1B':12,'2B':18,'3B':22,HR:35,BB:8}[k]||0);
   else if(mode==='pit')for(const k of t)x+=6+(k==='OUT'?12:k==='K'?20:0);
   else for(const ok of t)x+=6+(ok?14:0);
   S.prDay={day:day(),n:(S.prDay?.day===day()?S.prDay.n:0)+1};
   const cur=curOf(m.num),g=cur&&giveXP(cur.id,x),dn=tickDaily({practice:1});save();
   ui.msg=g?`${esc(m.name)} +${x} XP${g.evo?` · evolved into ${esc(g.evo.name)}!`:g.to>g.from?` · Lv ${g.to}`:''}${dn.length?` · Daily done: ${esc(dn[0])}`:''}`:'';
   draw();page.scrollTop=0;
  };
  if(mode==='bat'){const p=sparring('pit',1)[0];window.vrMini.bat({batter:m,pitcher:p,abs:3,kicker:'Batting practice',title:`${m.name} vs ${p.name}`}).then(done)}
  else if(mode==='pit'){const b=sparring('bat',3);window.vrMini.pitch({pitcher:m,batters:b,kicker:'Pitching practice',title:`${m.name} on the mound`,fielders:myFielders()}).then(done)}
  else if(mode==='field'){const slot=Object.keys(S.lineup).find(k=>S.lineup[k]===m.id),spot=slot&&!slot.startsWith('SP')&&!slot.startsWith('RP')?slot:m.hspot;
   const plays=['LF','CF','RF'].includes(spot)?['of','of','of']:spot==='DH'?['of','if','of']:['if','if','if'];
   window.vrMini.fielding({fielder:m,plays,runners:sparring('bat',3),pitcher:mine(S.lineup.SP1)||m,kicker:'Fielding practice',title:`${m.name} at ${spot}`}).then(done)}
  else{
   // Steals and bunts: three tries in a row, each its own mini game.
   const p=sparring('pit',1)[0],odds=Math.max(.35,Math.min(.92,.73+.12*(m.z?.run||0))),out=[];
   const one=i=>{if(i>=3)return done({results:out});
    const go=mode==='steal'?window.vrMini.steal({runner:m,pitcher:p,base:2,odds,kicker:`Steal practice · ${i+1} of 3`,title:`${m.name} on first`}).then(r=>!!r.ok)
     :window.vrMini.bunt({batter:m,pitcher:p,kicker:`Bunt practice · ${i+1} of 3`,title:`${m.name} squares around`}).then(r=>r.res==='sac');
    go.then(ok=>{out.push(ok);setTimeout(()=>one(i+1),250)})};
   one(0)}
 }
 const myFielders=()=>Object.fromEntries(Object.entries(S.lineup).map(([k,id])=>[k,mine(id)]).filter(x=>x[1]));
 // Home Run Derby: once a day, any hitter. 10 outs; coins for every homer, a bonus for 10 or more, XP for the hitter.
 const derbyLeft=()=>DERBY_DAY-(S.derby?.day===day()?S.derby.n:0);
 function derbyHTML(){
  const left=derbyLeft(),list=owned().filter(m=>roleOf(m)==='bat').sort((a,b)=>(b.r?.atk||0)-(a.r?.atk||0)),d=S.derby||{};
  const row=m=>`<li><button type="button" class="vr-cdr" data-dbm="${m.id}"${left>0?'':' disabled'}><span class="vr-csp"><img data-fit="circ" crossorigin="anonymous" src="${SPRITE_URL(m.num,m.shiny)}" alt=""></span><span class="vr-ejob"><b>${esc(m.name)}</b><small>CON ${m.r?.spd??'-'} · Lv ${lvOf(pk(m).xp)}</small></span><em class="vr-prr">POW ${m.r?.atk??'-'}</em></button></li>`;
  return frame({cls:'vr-pp vr-dp',back:'earn',title:'Home Run Derby',right:`<span>${left>0?'1 left today':'Back tomorrow'}</span>`,body:`
   <p class="vr-gsay vr-ksaid"><strong>${left>0?'Pick a hitter. 10 outs. Anything but a homer is an out.':'Done for today. Back tomorrow.'}</strong><span>${COIN}${DERBY_HR} a homer, ${COIN}${DERBY_TEN} more for 10 or more.${d.best?` Your best: ${d.best} HR, longest ${d.longest} ft.`:''}</span></p>
   ${list.length?`<ol class="vr-emlist vr-cdl">${list.map(row).join('')}</ol>`:'<p class="vr-gsay">No hitters yet.</p>'}`});
 }
 function playDerby(id){
  const m=mine(id);if(!m||derbyLeft()<=0||!window.vrMini?.derby)return;
  window.vrMini.derby({batter:m,pitcher:sparring('pit',1)[0]}).then(r=>{
   S=load()||S;const hrs=r?.hrs||0,coins=hrs*DERBY_HR+(hrs>=10?DERBY_TEN:0),d=S.derby?.day===day()?S.derby:{day:day(),n:0,best:S.derby?.best||0,longest:S.derby?.longest||0};
   const best=hrs>(S.derby?.best||0);d.n++;d.best=Math.max(d.best||0,hrs);d.longest=Math.max(d.longest||0,r?.longest||0);S.derby=d;S.coins+=coins;
   const cur=curOf(m.num),g=cur&&giveXP(cur.id,6+5*hrs);save();
   ui.msg=`${esc(m.name)}: ${hrs} home run${hrs===1?'':'s'}${r?.longest?`, longest ${r.longest} ft`:''} · +${coins} coins${g?` · +${6+5*hrs} XP`:''}${best&&hrs?' · New best!':''}`;
   ui.view='earn';draw();page.scrollTop=0;
  });
 }
 // Starting over is on purpose hard to reach: Options, then type START OVER.
 const RESET_WORD='START OVER';
 // Bench over 6 after opening packs: pick who goes before the next game. Lowest rated first; new arrivals are marked.
 function trimHTML(){
  const b=bench().slice().sort((x,y)=>x.ovr-y.ovr),k=overBy(),nw=new Set(S.nw||[]);
  return frame({cls:'vr-trim',back:'home',title:'Bench',right:`<span class="${k?'vr-over':''}">${b.length} / ${BENCH_MAX}</span>`,
   body:`<p class="vr-gsay vr-ksaid"><strong>${k?`Release ${k} to play your next game.`:'Your bench is set.'}</strong><span>${k?'Lowest rated first. New ones are marked.':'Open more packs or go play.'}</span></p>
    <section class="vr-emiss vr-trimbox"><ol class="vr-emlist vr-trimlist">${b.map(m=>`<li><span class="vr-csp"><img data-fit="circ" crossorigin="anonymous" src="${SPRITE_URL(m.num,m.shiny)}" alt=""></span><span class="vr-ejob"><b>${esc(m.name)}${nw.has(m.id)?' <i class="vr-new">New</i>':''}</b><small>Best ${m.hspot} · ${m.ovr}</small></span><button type="button" class="vr-eclaim" data-trim="${m.id}"${k?'':' disabled'}>Release · +${QUICK[tierOf(m)]} coins</button></li>`).join('')}</ol></section>`});
 }
 function optionsHTML(){
  return frame({cls:'vr-op',back:'home',title:'Options',body:`
   <section class="panel vr-danger" aria-labelledby="vrResetH"><h3 id="vrResetH">Start over</h3>
    <p>Deletes your Victory Road club for good: every card, level, TM, badge, coin and item. Your draft game is not touched.</p>
    <label for="vrResetIn">Type <b>${RESET_WORD}</b> to confirm</label>
    <input id="vrResetIn" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false">
    <button type="button" class="btn vr-cta vr-reset" id="vrReset" disabled>Start over</button></section>`});
 }
 function startOver(){
  const u=user(),v=$('vrResetIn')?.value.trim().toUpperCase();if(!u||v!==RESET_WORD)return;
  S=blank(u.id);save();ui.view='home';ui.result=null;ui.sel=null;ui.packRegion=null;ui.msg='';ui.field=null;ui.packUp=false;ui.psel=null;draw();page.scrollTop=0;
 }
 // The next step stays pinned at the bottom, so you never scroll past the XP list to find it.
 function resultHTML(){const R=ui.result,[body,ft]=resultBody();return frame({cls:'vr-rp',back:R.tr?'gym':R.exh?'earn':'gyms',title:R.tr?'Route':R.exh?'Exhibition':R.e4?'Elite Four':'Gym result',body,foot:ft.trim()?`<div class="vr-cpbar vr-rfoot">${ft}</div>`:''})}
 function resultBody(){
  const R=ui.result,fntBox=recoveryHTML(),down=lineupFnt().length>0;
  if(R.tr){const g=R.results[0],G=GYMS[R.tr.n-1],clear=routeClear(G),nt=ROUTES[R.tr.n].t.findIndex((x,i)=>!routeBeat(R.tr.n).includes(i));
   return [`<p class="vr-banner ${R.won?'w':'l'}"><small>${ROUTES[R.tr.n].at} · ${esc(R.name)}</small><b>${R.won?'You win':'You lose'} ${g.me}–${g.opp}</b></p>${fntBox}
   ${inningsHTML(R,R.name)}${starHTML(R.mvp)}
   <div class="vr-tiles"><span class="vr-tile">${COIN}<b class="vr-cnt wide">+${R.coins}</b><small>COINS</small></span><span class="vr-tile"><b class="vr-big">${routeBeat(R.tr.n).length}/3</b><small>TRAINERS</small></span></div>
   ${xpHTML(R.xp)}`,`${down?'':!R.won?`<button type="button" class="btn primary vr-cta" data-tr="${R.tr.n}-${R.tr.i}">Try again</button>`:clear?`<button type="button" class="btn primary vr-cta" data-gym="${G.n}">Challenge ${esc(G.leader)}</button>`:nt>=0?`<button type="button" class="btn primary vr-cta" data-tr="${R.tr.n}-${nt}">Next: ${esc(ROUTES[R.tr.n].t[nt][1])}</button>`:''}
   <button type="button" class="btn quiet vr-back" data-gym="${G.n}">Back to ${G.town} Gym</button>`]}
  if(R.exh){const g=R.results[0];return [`<p class="vr-banner ${R.won?'w':'l'}"><small>Exhibition · ${esc(R.name)}</small><b>${R.won?'You win':'You lose'} ${g.me}–${g.opp}</b></p>${fntBox}
   ${inningsHTML(R,R.name)}${starHTML(R.mvp)}
   <div class="vr-tiles"><span class="vr-tile">${COIN}<b class="vr-cnt wide">+${R.coins}</b><small>COINS</small></span><span class="vr-tile"><b class="vr-big">${exhLeft()}</b><small>LEFT TODAY</small></span></div>
   ${xpHTML(R.xp)}`,`${down?'':`<button type="button" class="btn primary vr-cta" id="vrExh"${exhLeft()>0?'':' disabled'}>Play another</button>`}<button type="button" class="btn quiet vr-back" data-go="earn">Back to Earn</button>`]}
  if(R.e4){const g=gymOf(R.n),table=lineScore(R,g.leader),now=e4Now(),tag=g.champ?'Champion':'Elite Four';
   if(!R.won)return [`<p class="vr-banner l"><small>${tag} · lost ${R.l}–${R.w}</small><b>${esc(g.leader)} wins this one</b></p>${fntBox}<p class="vr-gsay vr-ksaid"><strong>Your run is over.</strong><span>Rest up, fix the matchups and start again from Lorelei.</span></p>${table}${starHTML(R.mvp)}${xpHTML(R.xp)}`,
    `<button type="button" class="btn primary vr-cta" data-gym="9">Back to the Elite Four</button><button type="button" class="btn quiet vr-back" data-go="club">Edit your club</button>`];
   const rew=[`<span class="vr-tile">${COIN}<b class="vr-cnt wide">+${fmt(R.coins)}</b><small>COINS</small></span>`];
   if(R.item)rew.push(`<span class="vr-tile">${itemImg(ITEM_ICON[R.item])}<b class="vr-cnt">${R.item==='candy2'?2:1}</b><small>${R.item==='candy2'?'RARE CANDY':ITEM_NAME[R.item].toUpperCase()}</small></span>`);
   return [`<p class="vr-victory">${R.hof?'Hall of Fame!':'Victory!'}</p><p class="vr-label vr-center">${tag} · ${esc(g.leader)} · won ${R.w}–${R.l}</p>
    ${fntBox}${S.spoil?.n===g.n?`<button type="button" class="vr-ebig vr-spoilbtn" data-go="spoil">Take one of ${esc(g.leader)}'s Pokémon</button>`:''}
    ${R.hof?`<p class="vr-gsay vr-ksaid"><strong>You beat the Elite Four and the Champion.</strong><span>Your club is in the Hall of Fame${(S.e4?.hof||0)>1?`, ${S.e4.hof} times now`:''}.</span></p>`:''}
    ${table}${starHTML(R.mvp)}<div class="vr-tiles">${rew.join('')}</div>${xpHTML(R.xp)}
    ${now?`<button type="button" class="panel vr-next sm" data-gym="${now.n}"${now.types[0]?` style="--gc:${TYPE_COLORS[now.types[0]]}"`:''}><span class="vr-next-in"><span class="vr-label">NEXT · ${now.champ?'CHAMPION':`ELITE FOUR ${now.n-8} / 4`}</span><b class="vr-title">${esc(now.leader)}</b><span class="vr-sub">${now.champ?'Mixed club':types(now)} · HP carries over</span></span></button>`:''}`,
    `${now&&!down?`<button type="button" class="btn primary vr-cta" data-gym="${now.n}">Next: ${esc(now.leader)}</button>`:''}<button type="button" class="btn ${now?'quiet vr-back':'primary vr-cta'}" data-go="home">Back to Victory Road</button>`];
  }
  const g=GYMS[R.n-1],nx=nextGym(),table=lineScore(R,g.leader);
  if(!R.won)return [`<p class="vr-banner l"><small>${g.town} Gym · lost ${R.l}–${R.w}</small><b>${esc(g.leader)} wins this one</b></p>${fntBox}<p class="vr-gsay vr-ksaid"><strong>${esc(g.leader)} keeps your ${R.fee} coin fee.</strong><span>Level up, fix the matchups and come back.</span></p>${table}${starHTML(R.mvp)}${xpHTML(R.xp)}`,`${down?'':'<button type="button" class="btn primary vr-cta" id="vrRetry">Try again</button>'}<button type="button" class="btn quiet vr-back" data-go="club">Edit your club</button>`];
  const rew=[`<span class="vr-tile">${COIN}<b class="vr-cnt wide">+${fmt(R.coins)}</b><small>COINS</small></span>`];
  if(R.item)rew.push(`<span class="vr-tile">${ITEM_ICON[R.item]?itemImg(ITEM_ICON[R.item]):`<img class="pk" src="${PACK_ART(S.region)}" alt="">`}<b class="vr-cnt">${R.item==='candy2'?2:1}</b><small>${R.item==='candy2'?'RARE CANDY':ITEM_NAME[R.item].toUpperCase()}</small></span>`);
  return [`<p class="vr-victory">Victory!</p><p class="vr-label vr-center">${g.town} Gym · won ${R.w}–${R.l}</p>
   ${fntBox}${S.spoil?.n===g.n?`<button type="button" class="vr-ebig vr-spoilbtn" data-go="spoil">Take one of ${esc(g.leader)}'s Pokémon</button>`:''}
   ${R.first?`<div class="vr-badgewrap">${badgeSVG(g)}<b class="vr-title">${g.badge} Badge</b></div>`:''}
   ${table}${starHTML(R.mvp)}
   <div class="vr-tiles">${rew.join('')}</div>
   ${xpHTML(R.xp)}
   ${nx&&R.first?`<button type="button" class="panel vr-next sm" data-gym="${nx.n}" style="--gc:${TYPE_COLORS[nx.types[0]]}"><span class="vr-next-in"><span class="vr-label">NEXT · GYM ${nx.n} / 8</span><b class="vr-title">${nx.town} Gym</b><span class="vr-sub">${esc(nx.leader)} · ${types(nx)}</span></span></button>`:''}
`,`<button type="button" class="btn primary vr-cta" data-go="home">Back to Victory Road</button>`];
 }
 // A starter fainted: name him, offer the Pokémon Center and, when a bench player can step in, a substitution.
 // Either one sends you back to the next matchup, ready to play.
 function subPlan(){
  const used=new Set(),plan=[];
  for(const s of FULL){const id=S.lineup[s];if(id==null||!isFnt(id))continue;
   const c=bench().filter(m=>!isFnt(m.id)&&!used.has(m.id));if(!c.length)continue;
   const b=c.reduce((a,y)=>posOvr(y,s)>posOvr(a,s)?y:a);used.add(b.id);plan.push({s,out:card(id),in:b})}
  return plan;
 }
 function recoveryHTML(){
  const f=lineupFnt();if(!f.length)return '';
  const cost=healCost(),plan=subPlan(),names=f.map(m=>esc(m.name)),who=names.length>1?names.slice(0,-1).join(', ')+' and '+names[names.length-1]:names[0];
  return `<section class="vr-fntbox" aria-label="Fainted players"><p><strong>${who} fainted.</strong><span>${f.length>1?'They':'He'} can't play until ${f.length>1?'they heal':'he heals'} or you put someone in.</span></p>
   <div class="vr-fntbtns">${e4Run()?'<p class="vr-cnote">No Pokémon Center during the Elite Four.</p>':`<button type="button" class="vr-oyes" id="vrRecHeal"${S.coins<cost?' disabled':''}>${S.coins<cost?`Need ${COIN}${cost} to heal`:`Visit Pokémon Center · ${COIN}${cost}`}</button>`}
   ${plan.length?`<button type="button" class="vr-ono" id="vrRecSub">Make a substitution</button>`:''}</div>
   ${plan.length?`<ul class="vr-fntsub">${plan.map(p=>`<li><b>${parkLbl(p.s)}</b> ${esc(p.in.name)} <em>${posOvr(p.in,p.s)}</em> in for ${esc(p.out.name)}</li>`).join('')}</ul>`:''}</section>`;
 }
 // Where "ready to play" is after recovering: the gym page for routes and gyms, Earn for exhibitions.
 function nextMatchup(){const R=ui.result;if(!R)return go('home');if(R.exh&&!R.tr)return go('earn');ui.gym=R.e4?(e4Now()?.n||9):R.tr?R.tr.n:(R.won&&nextGym()?nextGym().n:R.n);ui.gymTeam=false;go('gym')}
 // The prize for a first gym win: any one of the leader's Pokémon joins your club (a repeat trains or evolves yours).
 function spoilHTML(){
  const sp=S.spoil,g=sp&&gymOf(sp.n);
  if(!g)return frame({back:'home',title:'Prize',body:'<p class="vr-gsay vr-ksaid"><strong>Nothing to take right now.</strong><span>Win a gym for the first time to take one of the leader\'s Pokémon.</span></p>'});
  // His whole club as full cards: swipe, use the arrows or tap one in the strip; the button says exactly what taking the one in view does.
  // A prize saved before Dec 4 only listed five; it opens up to the whole club.
  {const all=spoilIds(g);if(all.length>sp.ids.length){sp.ids=all;save()}}
  const list=owned(),opts=sp.ids.map(id=>card(id)).filter(Boolean).map(m=>({m,x:outcome(m,list)}));
  if(!opts.some(o=>o.m.id===ui.spoil))ui.spoil=(opts.find(o=>keepable(o.x))||opts[0])?.m.id;
  const i=Math.max(0,opts.findIndex(o=>o.m.id===ui.spoil)),pick=opts[i],x=pick.x,nm=esc(pick.m.name);
  const what=x.kind==='new'?`Joins your bench`:x.kind==='evolve'?`${esc(x.o.name)} evolves into ${esc(x.next.name)}`:x.kind==='train'||x.kind==='family'?`${esc(x.o.name)} gets +${x.xp} XP${x.to>x.from?` · Lv ${x.from} → ${x.to}`:''}${x.evo?` · evolves into ${esc(x.evo.name)}`:''}`:x.kind==='maxed'?`${esc(x.o.name)} is already max level`:`You already have ${esc(x.o.name)} from this family`;
  const ok=keepable(x);
  const btn=x.kind==='new'?`Add ${nm} to bench`:x.kind==='evolve'?`Evolve ${esc(x.o.name)} into ${esc(x.next.name)}`:x.kind==='train'||x.kind==='family'?`Give ${esc(x.o.name)} +${x.xp} XP`:x.kind==='maxed'?`${esc(x.o.name)} is maxed`:`Can't take ${nm}`;
  const arrow=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg>`;
  return frame({cls:'vr-spoil',back:'home',title:'Prize',right:`<span>${g.e4?'Champion':`Gym ${g.n}`}</span>`,
   body:`<p class="vr-gsay vr-ksaid"><strong>Take one of ${esc(g.leader)}'s Pokémon.</strong><span>Any one from his club. Swipe or tap one below, then take it.</span></p>
    <div class="vr-pzrow"><button type="button" class="vr-rarrow" id="vrPzPrev" aria-label="Previous Pokémon">${arrow('M15 5l-7 7 7 7')}</button>
     <div class="vr-pzc" id="vrPzCard" aria-live="polite">${cardHTML(pick.m,false)}</div>
     <button type="button" class="vr-rarrow" id="vrPzNext" aria-label="Next Pokémon">${arrow('M9 5l7 7-7 7')}</button></div>
    <div class="vr-pzpick" role="tablist" aria-label="${esc(g.leader)}'s Pokémon">${opts.map((o,j)=>`<button type="button" role="tab" aria-selected="${j===i}" aria-label="${esc(o.m.name)}, ${o.m.ovr}${keepable(o.x)?'':', can\'t take'}" data-spk="${o.m.id}" class="${j===i?'on':''}${keepable(o.x)?'':' no'}">${tok(o.m)}<b>${o.m.ovr}</b></button>`).join('')}</div>
    <p class="vr-pzwhat${keepable(x)?'':' no'}"><b>${nm}</b><small>Best at ${pick.m.hspot} · ${pick.m.ovr}</small><span>${what}</span></p>`,
   foot:`<div class="vr-cpbar"><button type="button" class="vr-ebig" id="vrTake"${ok?'':' disabled'}>${btn}</button></div>`});
 }
 // Prize card: fit it between the arrows; swipe to move through his club.
 function wireSpoil(){
  const c=$('vrPzCard');if(!c)return;const sp=S.spoil;if(!sp)return;const ids=sp.ids.filter(id=>card(id)),i=Math.max(0,ids.indexOf(ui.spoil));
  const t=c.querySelector('.tcard');if(t){c.style.zoom=1;const w=t.offsetWidth,h=t.offsetHeight,room=c.parentElement.clientWidth-112;c.style.zoom=Math.max(.5,Math.min(1,room/w,(innerHeight*.4)/h)).toFixed(3)}
  const go2=d=>{ui.spoil=ids[(i+d+ids.length)%ids.length];keepScroll(draw);page.querySelector('#vrPzCard')?.classList.add(d>0?'from-r':'from-l')};
  $('vrPzPrev').onclick=()=>go2(-1);$('vrPzNext').onclick=()=>go2(1);
  let sx=null;c.addEventListener('pointerdown',e=>{sx=e.clientX});c.addEventListener('pointerup',e=>{if(sx==null)return;const dx=e.clientX-sx;sx=null;if(Math.abs(dx)>40)go2(dx<0?1:-1)});
 }
 function takeSpoil(){
  const sp=S.spoil,m=sp&&sp.ids.includes(ui.spoil)&&card(ui.spoil);if(!m)return;const x=outcome(m);if(!keepable(x))return;
  applyOutcome(x);const g=gymOf(sp.n);S.spoil=null;ui.spoil=null;
  ui.msg=x.kind==='new'?`${esc(m.name)} left ${esc(g.leader)}'s club and joined your bench`:x.kind==='evolve'?`${esc(x.o.name)} evolved into ${esc(x.next.name)}`:`${esc(x.o.name)} +${x.xp} XP`;save();go('home');
 }
 // Rare Candy is one level: enough XP to reach the next one, which can set off an evolution.
 function candyList(){
  const out=[];for(const m of owned()){const L=lvl(m);if(L>=MAX_LV)continue;const need=LV_XP[L+1]-pk(m).xp,pv=xpPreview(m,need);out.push({m,need,L,next:withTM(pv.m),evo:pv.evo})}
  return out.sort((a,b)=>!!b.evo-!!a.evo||(b.next.ovr-b.m.ovr)-(a.next.ovr-a.m.ovr)||b.m.ovr-a.m.ovr);
 }
 function candyHTML(){
  const list=candyList(),pick=ui.candy,pm=pick&&card(pick.id),say=ui.cSay;ui.cSay=null;
  const row=x=>{const on=pick&&pick.id===x.m.id,slot=Object.keys(S.lineup).find(k=>S.lineup[k]===x.m.id),up=x.next.ovr-x.m.ovr;
   return `<li><button type="button" role="radio" aria-checked="${!!on}" class="vr-cdr${on?' on':''}" data-cid="${x.m.id}"><span class="vr-csp"><img data-fit="circ" crossorigin="anonymous" src="${SPRITE_URL(x.m.num,x.m.shiny)}" alt=""></span><span class="vr-ejob"><b>${esc(x.m.name)}${x.evo?` <i>› ${esc(x.evo.name)}</i>`:''}</b><small>Lv ${x.L} › ${x.L+1}${x.evo?' · evolves':''} · ${slot?parkLbl(slot):'Bench'}</small></span>${up>0?`<em>+${up}</em>`:''}<i class="vr-ebox" aria-hidden="true">${on?CHECK:''}</i></button></li>`};
  return frame({cls:'vr-candyp',back:'packs',title:'Rare Candy',right:`<span class="vr-ecoins" aria-label="${S.candy} Rare Candy">${itemImg('rare-candy')}×${S.candy}</span>`,
   body:`${say?sayHTML(say):''}<p class="vr-gsay vr-ksaid"><strong>Pick who gets +1 level.</strong><span>Ones about to evolve are at the top.</span></p>
    ${list.length?`<ol class="vr-emlist vr-cdl" role="radiogroup" aria-label="Choose a Pokémon">${list.map(row).join('')}</ol>`:'<p class="vr-gsay">Every Pokémon is Lv 10.</p>'}`,
   foot:`<div class="vr-cpbar"><button type="button" class="vr-ebig" id="vrUseCandy"${pm&&S.candy?'':' disabled'}>${pm?`Give it to ${esc(pm.name)}`:S.candy?'Pick a Pokémon':'No Rare Candy left'}</button></div>`});
 }
 // ---------- packs: tear, reveal, choose ----------
 function wireTear(){
  const pk=$('vrPack');if(!pk||!window.vrTearPack)return;
  const kind=S.pending?.kind||'starter';
  vrTearPack(pk,pk.dataset.src,{ids:()=>ensurePending(kind).ids,open:()=>{ensurePending(kind);reveal()}});
 }
 function reveal(){if(!S.pending)return;openReveal({ids:S.pending.ids.slice(),vr:{spread}})}
 function spread(el){const p=S.pending;if(!p){closeReveal();draw();return}if(p.kind==='starter')starterSpread(el,p);else keepSpread(el,p)}
 const FLAG={new:['new','New'],train:['dupe',`+${XP_DUPE} XP`],family:['dupe',`+${XP_FAMILY} XP`],evolve:['evo','Evolves'],maxed:['dull','Maxed'],sibling:['dull','Same family']};
 function starterSpread(el,p){
  const pl=starterPlan(p.ids),no=STARTER_PACKS-S.starterLeft+1;
  el.innerHTML=`<div class="rv-top"><span class="rv-count">${S.bonus>0?'Bonus pack':`Pack ${no} of ${STARTER_PACKS}`}</span><span class="vr-rvcoins">${COIN}${fmt(S.coins)}</span></div>
   <div class="rv-grid">${pl.map(x=>`<div class="rv-mini vr-mini">${cardHTML(x.m,true)}<span class="vr-flag ${FLAG[x.kind][0]}">${x.kind==='maxed'||x.kind==='sibling'?`Sells ${QUICK[tierOf(x.m)]}`:FLAG[x.kind][1]}</span></div>`).join('')}</div>
   <button type="button" class="btn primary vr-keep" id="vrKeep">Add to your club</button>`;
  el.querySelector('#vrKeep').onclick=()=>{
   const prev=parkMap(),fresh=[],ups={},evos=[],reps=[],bonus=S.bonus>0;let coins=0;
   for(const x of pl){
    if(!keepable(x)){coins+=QUICK[tierOf(x.m)];continue}
    applyOutcome(x);const r=root(x.m.num);
    if(x.kind==='new')fresh.push(r);else if(x.kind==='evolve'){evos.push(x.o.name);ups[r]='Evolved'}else{ups[r]=`+${x.xp} XP`;reps.push(`${x.o.name} +${x.xp} XP`)}
   }
   S.coins+=coins;S.pending=null;S.starterLeft=Math.max(0,S.starterLeft-1);
   if(!S.starterLeft&&S.cards.length<16){S.starterLeft=1;S.bonus=(S.bonus||0)+1}
   if(S.manual){fillHoles();fillRotation()}else S.lineup=parkBest().L;
   const done=!S.starterLeft;if(done){S.bonus=0;delete S.manual;ui.view='home'}
   ui.field={no,bonus,prev,fresh,ups,evos,reps,coins,done};ui.packUp=false;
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
   return {gain:g,tone:'up',main:`${x.o.name} +${x.xp} XP`,sub:x.evo?`Evolves into ${x.evo.name}`:x.to>x.from?`Lv ${x.from} › ${x.to}${c>base?` · Club ${base} › ${c}`:''}`:`Lv ${x.from} · ${Math.max(0,LV_XP[x.from+1]-pk(x.o).xp-x.xp)} XP to Lv ${x.from+1}`};
  }
  return {gain:-1,tone:'sell',main:`Sells for ${QUICK[tierOf(x.m)]}`,sub:x.kind==='maxed'?`${x.o.name} is Lv ${MAX_LV}`:`You have ${x.o.name}`};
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
  el.innerHTML=`<div class="rv-top"><span class="rv-count">${p.mb===1?`Keep 2 of ${xs.length}`:p.mb===2?`Keep 1 more of ${xs.length}`:`Keep 1 of ${xs.length}`}</span><span class="vr-rvcoins">${COIN}${fmt(S.coins)}</span></div>
   <div class="vr-mid"><div class="vr-car" id="vrCar" tabindex="0" role="group" aria-roledescription="carousel" aria-label="Pack cards. Swipe or use arrow keys.">
    ${xs.map((x,i)=>`<div class="vr-ci${i===top?' best':''}" data-i="${i}">${i===top?'<i class="vr-bestpick">Best pick</i>':''}${cardHTML(x.m)}</div>`).join('')}
    <button type="button" class="vr-nav prev" data-nav="-1" aria-label="Previous card">‹</button><button type="button" class="vr-nav next" data-nav="1" aria-label="Next card">›</button>
   </div>
   <div class="vr-tip" id="vrTip" aria-live="polite"></div>
   <div class="vr-dots" aria-hidden="true">${xs.map(()=>'<i></i>').join('')}</div></div>
   <div class="vr-act"><button type="button" class="btn primary vr-keepbtn" id="vrKeepOne"></button>
    <div class="vr-minor">${S.master&&!p.mb?`<button type="button" class="vr-mi" id="vrMB" aria-label="Master Ball: keep 2 cards. ${S.master} left"><span class="vr-mi-ic">${itemImg('master-ball')}<i>${S.master}</i></span><span>Keep 2</span></button>`:''}${S.rods&&!p.mb?`<button type="button" class="vr-mi" id="vrRod" aria-label="Super Rod: a new pack. ${S.rods} left"><span class="vr-mi-ic">${itemImg('super-rod')}<i>${S.rods}</i></span><span>New pack</span></button>`:''}<button type="button" class="vr-mi" id="vrSellAll" aria-label="${p.mb===2?'Sell the rest':'Sell all'} for ${all} coins"><span class="vr-mi-ic vr-mi-coin">${COIN}<b>+${all}</b></span><span>${p.mb===2?'Sell the rest':'Sell all'}</span></button></div></div>`;
  const tip=el.querySelector('#vrTip'),kb=el.querySelector('#vrKeepOne'),dots=[...el.querySelectorAll('.vr-dots i')];
  const show=i=>{const r=recs[i],x=xs[i],ok=keepable(x);
   tip.className='vr-tip '+r.tone;tip.innerHTML=`<b>${esc(r.main)}</b><span>${esc(r.sub)}</span>`;void tip.offsetWidth;tip.classList.add('in');
   dots.forEach((d,j)=>d.classList.toggle('on',j===i));
   kb.disabled=!ok;kb.textContent=ok?`Keep ${x.m.name}`:`Can't keep · sells for ${sells[i]}`};
  show(start);
  const car=carousel(el.querySelector('#vrCar'),start,show);
  // With a Master Ball the first keep stays on this screen: that card joins, then you pick one more from the rest.
  const keepIt=(i,rel)=>{const x=xs[i];
   if(p.mb===1){if(rel){const r=card(rel);if(r)S.coins+=QUICK[tierOf(r)];removeCard(rel)}applyOutcome(x);p.first=keepMsg(x);p.ids=p.ids.filter((_,j)=>j!==i);p.mb=2;save();keepSpread(el,p);return}
   finishKeep(x,all-sells[i],rel||null)};
  kb.onclick=()=>{const i=car.at,x=xs[i];if(!keepable(x))return;
   keepIt(i,null)};
  const mbb=el.querySelector('#vrMB');if(mbb)mbb.onclick=()=>{if(!S.master||p.mb)return;S.master--;p.mb=1;save();keepSpread(el,p)};
  const rod=el.querySelector('#vrRod');if(rod)rod.onclick=()=>{if(!S.rods)return;S.rods--;p.ids=drawPack('store',p.region??S.region);save();closeReveal();ui.view='packs';draw();page.scrollTop=0};
  el.querySelector('#vrSellAll').onclick=()=>finishKeep(null,all,null);
  el.querySelector('#vrCar').focus({preventScroll:true});
 }
 const keepMsg=x=>x.kind==='new'?`${esc(x.m.name)} joined your bench`:x.kind==='evolve'?`${esc(x.o.name)} evolved into ${esc(x.next.name)}`:`${esc(x.o.name)} +${x.xp} XP${x.evo?` · evolved into ${esc(x.evo.name)}`:x.to>x.from?` · Lv ${x.to}`:''}`;
 function finishKeep(pick,coins,release){
  if(release){const r=card(release);if(r)S.coins+=QUICK[tierOf(r)];removeCard(release)}
  if(pick)applyOutcome(pick);
  S.coins+=coins;bump('packs');const first=S.pending?.first;S.pending=null;const dn=tickDaily({pack:1}),ov=overBy();
  ui.msg=(first?first+' · ':'')+(!pick?(first?`+${coins} coins`:`Sold for ${coins} coins`):`${keepMsg(pick)} · +${coins} coins`)+(dn.length?` · Daily done: ${esc(dn[0])}`:'')+(ov?` · Bench ${bench().length} / ${BENCH_MAX}: release ${ov} before your next game`:'');
  ui.kSay=ui.msg;ui.msg='';carRO?.disconnect();carRO=null;ui.view='packs';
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
 // A gym series is saved as it goes (S.live): the fee is paid once, and a refresh or Leave picks it back up from the
 // last finished game instead of losing the series and the fee.
 const liveGym=()=>S.live?.kind==='gym'||S.live?.kind==='e4'?S.live:null;
 const liveTxt=l=>{const w=l.st?.w||0,lo=l.st?.l||0;return !w&&!lo?'Game 1 next':w>lo?`You lead ${w}–${lo}`:w<lo?`You trail ${w}–${lo}`:`Tied ${w}–${lo}`};
 function playGym(g){
  const me=gameSlots(),fee=gymFee(g),lv=liveGym();if(!full(me)||!routeClear(g)||lineupFnt().length||!lv&&overBy())return;
  if(lv&&lv.n!==g.n)return;
  if(!lv){if(S.coins<fee)return;S.coins-=fee;newMark();S.live={kind:'gym',n:g.n,fee,t:Date.now(),st:null};save()}
  window.playGymSeries?.({team:g.leader,slots:gymClub(g),mySlots:me,device:'gym'+g.n},{bestOf:5,home:HOME5,clutch:true,park:`vr-gym-field-${g.n}.webp`,title:`${g.town} Gym · Best of 5`,resume:S.live?.st||null,
   onGame:st=>{S=load()||S;if(S.live?.n===g.n){S.live.st=st;save()}},onEnd:res=>finishSeries(g,res)});
 }
 function finishSeries(g,res){
  S=load()||S;S.live=null;
  const first=res.won&&!S.badges.includes(g.n),rec=S.record[g.n]||{w:0,l:0};
  rec[res.won?'w':'l']++;S.record[g.n]=rec;
  let coins=0,item=null;
  if(res.won){
   coins=first?g.coins:Math.round(g.coins*REMATCH);S.coins+=coins;
   if(first){S.badges.push(g.n);item=g.item;if(item==='rod')S.rods++;else if(item==='candy')S.candy++;else if(item==='candy2')S.candy+=2;else if(item==='pack')S.free++}
  }
  if(first)S.spoil={n:g.n,ids:spoilIds(g)};
  const fnt=wearHP(res),xp=awardGame(res,GYM_XP);
  save();ui.result={n:g.n,won:res.won,w:res.w,l:res.l,results:res.results,first,coins,item,mvp:res.mvp,xp,fee:gymFee(g),fnt};go('result');
 }
 function playTrainer(n,i){
  const t=ROUTES[n]?.t[i],sl=t&&trainerClub(n,i);if(!sl||!full(slots())||lineupFnt().length||overBy())return;newMark();
  window.playGymSeries?.({team:t[1],slots:sl,mySlots:gameSlots(),device:`tr${n}${i}`},{bestOf:1,home:[Math.random()<.5],clutch:true,park:'vr-field.webp',title:`${ROUTES[n].at} · ${t[1]}`,onEnd:res=>{
   S=load()||S;const was=routeBeat(n).includes(i);let coins=0;
   if(res.won){S.route=S.route||{};const L=S.route[n]=S.route[n]||[];if(!L.includes(i))L.push(i);coins=was?Math.round(trainerCoins(n)/4):trainerCoins(n);S.coins+=coins;if(!was)bump('trWon')}
   const fnt=wearHP(res),xp=awardGame(res,1);save();
   ui.gym=n;ui.result={exh:true,tr:{n,i,was},name:t[1],won:res.won,w:res.w,l:res.l,results:res.results,coins,box:res.box,mvp:res.mvp,xp,fnt};go('result');
  }});
 }
 function playExh(){
  if(exhLeft()<=0||!full(slots())||lineupFnt().length||overBy())return;newMark();
  const o=exhClub();if(!o.slots)return;
  window.playGymSeries?.({team:o.name,slots:o.slots,mySlots:gameSlots(),device:'exh'},{bestOf:1,home:[Math.random()<.5],clutch:true,park:'vr-field.webp',title:`Exhibition · ${o.name}`,onEnd:res=>{
   S=load()||S;const coins=res.won?EXH_WIN:EXH_LOSS;S.coins+=coins;bump('exh');if(res.won)bump('exhWon');
   S.exhDay={day:day(),n:(S.exhDay?.day===day()?S.exhDay.n:0)+1};const fnt=wearHP(res),xp=awardGame(res,1);save();
   ui.result={exh:true,name:o.name,won:res.won,w:res.w,l:res.l,results:res.results,coins,box:res.box,mvp:res.mvp,xp,fnt};go('result');
  }});
 }
 function useCandy(){
  const c=ui.candy;if(!c||!S.candy)return;const m=card(c.id);if(!m||!S.cards.includes(m.id))return;const L=lvl(m);if(L>=MAX_LV)return;
  const r=giveXP(m.id,LV_XP[L+1]-pk(m).xp);S.candy--;ui.candy=null;
  const t=r.evo?`${esc(m.name)} reached Lv ${r.to} and evolved into ${esc(r.evo.name)}`:`${esc(m.name)} is now Lv ${r.to}`;save();
  if(S.candy>0){ui.cSay=t;draw();$('vrEList')?.scrollTo(0,0)}else{ui.msg=t;go('home')}
 }
 function wire(){
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f};
  on('vrClose',close);
  on('vrBack',()=>go((BACK[ui.view]||['home'])[0]));
  on('vrSignIn',()=>window.Account?.open('in'));
  page.querySelectorAll('[data-region]').forEach(b=>b.onclick=()=>{ui.region=+b.dataset.region;ui.pick=null;ui.pop=null;draw()});
  {const btn=$('vrRegBtn'),menu=$('vrRegMenu');
   if(btn&&menu){
    const opts=[...menu.querySelectorAll('[role=option]')];
    const catcher=$('vrRegCatch'),shut=f=>{ui.regOpen=false;menu.hidden=true;catcher.hidden=true;btn.setAttribute('aria-expanded','false');if(f)btn.focus()};
    const show=()=>{ui.regOpen=true;menu.hidden=false;catcher.hidden=false;btn.setAttribute('aria-expanded','true');opts[ui.region]?.focus()};catcher.onclick=()=>shut();
    btn.onclick=()=>menu.hidden?show():shut();
    opts.forEach((o,i)=>o.onclick=e=>{const kb=!e.detail;shut(kb);if(i!==ui.region){ui.region=i;ui.pick=null;ui.pop=null;draw();if(kb)$('vrRegBtn')?.focus()}});
    menu.onkeydown=e=>{const i=opts.indexOf(document.activeElement);
     if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();opts[(i+(e.key==='ArrowDown'?1:opts.length-1))%opts.length].focus()}
     else if(e.key==='Home'||e.key==='End'){e.preventDefault();opts[e.key==='Home'?0:opts.length-1].focus()}
     else if(e.key==='Escape'){e.stopPropagation();shut(true)}
     else if(e.key==='Tab')shut()};
   }}
  on('vrOpenBack',()=>{ui.regOpen=false;close()});
  page.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{const n=+b.dataset.st;ui.pick=n;ui.pop=n;draw();setTimeout(()=>{if(ui.pop===n)ui.pop=null},1500)});
  {const no=$('vrNotThis'),sh=page.querySelector('.vr-sheet');const back=e=>{const n=ui.pick;ui.pick=null;ui.pop=null;draw();if(e&&!e.detail)page.querySelector(`[data-st="${n}"]`)?.focus({preventScroll:true})};if(no)no.onclick=back;if(sh)sh.onclick=e=>{if(e.target===sh)back()}}
  wireClub();fitStarter();fitHome();if(!ui.field)fitSprites(page);
  if(!ui.field&&page.querySelector('.vr-home')){wirePark();wirePop();on('vrMoveCancel',()=>{ui.psel=null;draw()});
   requestAnimationFrame(()=>requestAnimationFrame(()=>{for(const p of page.querySelectorAll('.vr-pl[data-to]')){const [x,y]=p.dataset.to.split(',');p.style.left=x+'%';p.style.top=y+'%'}}));ui.hprev=null}
  if(ui.field){fitPark();fitSprites(page);
   requestAnimationFrame(()=>requestAnimationFrame(()=>{for(const p of page.querySelectorAll('.vr-pl[data-to]')){const [x,y]=p.dataset.to.split(',');p.style.left=x+'%';p.style.top=y+'%'}}));
   ui.field.prev={};ui.field.settled=true;
   wirePark();
   on('vrParkGo',()=>{ui.psel=null;if(ui.field.done){if(!full(slots())){fillHoles();fillRotation();save()}ui.field=null;ui.packUp=false;draw();page.scrollTop=0;return}ui.field.settled=true;ui.packUp=true;draw()});
   on('vrPackBack',()=>{ui.packUp=false;draw()});
   on('vrMoveCancel',()=>{ui.psel=null;draw()});
  }
  on('vrChoose',()=>{const u=user();if(!u||!ui.pick)return;S=blank(u.id);S.region=ui.region;S.starter=ui.pick;addCard(ui.pick);S.lineup=parkBest().L;const m=card(ui.pick);ui.field={...parkIdle(),idle:false,settled:false,fresh:[root(m.num)],joined:m.name};ui.packUp=false;save();draw();page.scrollTop=0});
  page.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{if(b.dataset.go==='club')ui.clubOpen=null;go(b.dataset.go)});
  // Trim the bench: first tap asks, second tap releases.
  page.querySelectorAll('[data-trim]').forEach(b=>b.onclick=()=>{const m=card(+b.dataset.trim);if(!m||!overBy())return;
   if(!b.classList.contains('sure')){page.querySelectorAll('[data-trim].sure').forEach(x=>{x.classList.remove('sure');x.textContent=x.dataset.t});b.dataset.t=b.textContent;b.classList.add('sure');b.textContent='Tap again to release';clearTimeout(b._t);b._t=setTimeout(()=>{if(b.isConnected){b.classList.remove('sure');b.textContent=b.dataset.t}},2600);return}
   const c=QUICK[tierOf(m)];if(!releaseCard(m.id))return;save();
   if(!overBy()){ui.msg=`Bench set · ${esc(m.name)} released · +${c} coins`;go('home')}else{ui.msg=`${esc(m.name)} released · +${c} coins`;keepScroll(draw)}playRelease(m,c)});
  page.querySelectorAll('[data-gym]').forEach(b=>b.onclick=()=>{ui.gym=+b.dataset.gym;ui.gymTeam=false;go('gym')});
  page.querySelectorAll('[data-vrslot]').forEach(b=>b.onclick=()=>tapSlot(b.dataset.vrslot));
  page.querySelectorAll('[data-bench]').forEach(b=>b.onclick=()=>tapBench(+b.dataset.bench));
  page.querySelectorAll('[data-claim]').forEach(b=>b.onclick=()=>{const m=MISSIONS.find(x=>x.id===b.dataset.claim);if(!m||S.claimed.includes(m.id)||m.v()<m.goal)return;S.claimed.push(m.id);give(m.rw);ui.eToast=`<small>Mission complete</small>${rwChip(m.rw)}`;save();keepScroll(draw)});
  page.querySelectorAll('[data-cid]').forEach(b=>b.onclick=()=>{ui.candy={id:+b.dataset.cid};keepScroll(draw)});
  on('vrCandyBack',()=>go('home'));on('vrTmBack',()=>go(ui.tmFrom||'home'));on('vrTmDone',()=>go(ui.tmFrom||'home'));
  on('vrAuto',()=>{S.lineup={...bestLineup().L};ui.sel=null;save();draw()});
  on('vrRelease',()=>{const id=ui.sel?.id,m=id&&card(id);if(!m)return;S.coins+=QUICK[tierOf(m)];removeCard(id);ui.sel=null;save();draw()});
  on('vrBuy',buyPack);on('vrFree',freePack);
  page.querySelectorAll('[data-rg]').forEach(b=>b.onclick=()=>{ui.packRegion=+b.dataset.rg;draw()});
  on('vrDaily',()=>{if(!dailyReady())return;const streak=S.daily?.day===yesterday()?S.daily.streak+1:1;S.daily={day:day(),streak};S.free++;const rod=streak%7===0;if(rod)S.rods++;ui.eToast=`<small>Added to your bag</small>${rwChip({free:1,rods:rod?1:0})}`;save();keepScroll(draw)});
  on('vrEarnBack',()=>go('home'));
  page.querySelectorAll('[data-tr]').forEach(b=>b.onclick=()=>{const [n,i]=b.dataset.tr.split('-').map(Number);playTrainer(n,i)});
  page.querySelectorAll('[data-spk]').forEach(b=>b.onclick=()=>{ui.spoil=+b.dataset.spk;keepScroll(draw)});
  on('vrTake',takeSpoil);wireSpoil();
  on('vrRecHeal',()=>{const c=healCost();if(!c||S.coins<c||e4Run())return;const h=hurtList();S.coins-=c;S.hp={};ui.msg=`Your club is back to full HP · -${c} coins`;save();nextMatchup();playHeal(h.list,c,h.more)});
  on('vrRecSub',()=>{const plan=subPlan();if(!plan.length)return;for(const p of plan)S.lineup[p.s]=p.in.id;fillRotation();ui.msg=plan.map(p=>`${p.in.name} in for ${p.out.name}`).join(' · ');save();nextMatchup()});
  on('vrHeal',()=>{const c=healCost();if(!c||S.coins<c||e4Run())return;const h=hurtList();S.coins-=c;S.hp={};ui.msg=`Your club is back to full HP · -${c} coins`;save();draw();playHeal(h.list,c,h.more)});
  page.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{const k=b.dataset.use;S[k]=!S[k];save();keepScroll(draw)});
  page.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{const it=MART.find(x=>x[0]===b.dataset.buy);if(!it||S.coins<it[3])return;S.coins-=it[3];S[it[0]]=(S[it[0]]||0)+1;ui.kSay=`Bought a ${it[1]} · -${it[3]} coins`;save();keepScroll(draw)});
  page.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>go(b.dataset.back));
  page.querySelectorAll('[data-exit]').forEach(b=>b.onclick=close);
  on('vrPacksBack',()=>go('home'));
  wireShop();
  clearInterval(earnTimer);earnTimer=0;
  if(page.querySelector('.vr-ep')){const on0=day();earnTimer=setInterval(()=>{const els=page.querySelectorAll('.vr-eclock');if(!els.length||page.hidden){clearInterval(earnTimer);earnTimer=0;return}if(day()!==on0){keepScroll(draw);return}els.forEach(e=>e.textContent=untilTomorrow())},30000)}
  on('vrExh',playExh);
  on('vrAllM',()=>{ui.allMissions=!ui.allMissions;keepScroll(draw)});
  on('vrCandy',()=>{ui.candy=null;go('candy')});
  on('vrUseCandy',useCandy);
  on('vrPlay',()=>{const g=gymOf(ui.gym);if(g?.e4)playE4(g);else if(g)playGym(g)});
  on('vrResume',()=>{const lv=liveGym();if(!lv)return;const g=gymOf(lv.n);if(g.e4)playE4(g);else playGym(g)});
  on('vrE4Quit',()=>{const b=$('vrE4Quit');if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Tap again to give up';setTimeout(()=>{if(b.isConnected){b.classList.remove('sure');b.textContent='Give up the run'}},2600);return}
   S.e4.run=null;if(S.live?.kind==='e4')S.live=null;ui.msg='Run over. Start again from Lorelei any time.';save();draw()});
  on('vrGymBack',()=>{ui.gymTeam=false;go('gyms')});
  on('vrGymTeam',()=>{ui.gymTeam=true;ui.gymCard=null;draw();page.scrollTop=0});
  on('vrGymTeamBack',()=>{ui.gymTeam=false;ui.gymCard=null;draw()});
  page.querySelectorAll('[data-gcard]').forEach(b=>b.onclick=()=>{ui.gymCard=b.dataset.gcard;draw()});
  page.querySelectorAll('[data-gtop]').forEach(b=>b.onclick=()=>{ui.gymTeam=true;ui.gymCard=b.dataset.gtop;draw();page.scrollTop=0});
  if(ui.view==='gym'&&ui.gymTeam&&ui.gymCard)wireRoster(gymOf(ui.gym));
  if(page.querySelector('.vr-gfield'))fitHome();
  on('vrRetry',()=>go('gym'));
  page.querySelectorAll('[data-tm]').forEach(b=>b.onclick=()=>{openTM(+b.dataset.tm)});
  page.querySelectorAll('[data-tmk]').forEach(b=>b.onclick=()=>learnTM(b.dataset.tmk));
  page.querySelectorAll('[data-pr]').forEach(b=>b.onclick=()=>{ui.prMode=b.dataset.pr;draw()});
  {const i=$('vrResetIn'),b=$('vrReset');if(i&&b){i.oninput=()=>{b.disabled=i.value.trim().toUpperCase()!==RESET_WORD};b.onclick=startOver}}
  page.querySelectorAll('[data-prm]').forEach(b=>b.onclick=()=>practice(+b.dataset.prm));
  page.querySelectorAll('[data-dbm]').forEach(b=>b.onclick=()=>playDerby(+b.dataset.dbm));
  wireTear();
 }

 // ---------- outside the screen ----------
 // Coins only show inside Victory Road (the draft screen used to carry a coin chip; the Road tab replaced it).
 function chip(){
  $('vrChip')?.remove();
  const btn=$('vrBtn');if(btn)btn.textContent='Victory Road';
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
 if(/vrdebug/.test(location.search))window.__vr={state:()=>S,card:id=>mine(id),fielders:()=>myFielders(),testEvo:(a,b,n1='Charmander',n2='Charmeleon')=>queueEvo({num:a,name:n1,ovr:52},{num:b,name:n2,ovr:68}),orderSlots:()=>orderSlots(),gameOrder:()=>gameSlots().battingOrder||null,spRatings:()=>['SP1','SP2','SP3','SP4','SP5','RP1','RP2'].map(x=>S.lineup[x]?posOvr(mine(S.lineup[x]),x.startsWith('SP')?'SP1':'RP1'):null),giveXP:(id,x)=>{const r=giveXP(id,x);save();return r},lvl:id=>lvl(card(id)),reload:()=>{S=load();draw()},redraw:()=>{save();draw()},slots:()=>gameSlots(),spoilIds:n=>spoilIds(gymOf(n)),chemistry,effective,buildClub,seriesOdds,gymClub,GYMS,E4,gymOf,clubRating:sl=>clubRating(sl),e4end:(n,won)=>{const R=won?[[5,2],[1,3],[4,3],[6,2]]:[[1,3],[5,2],[2,4],[0,3]];finishE4(gymOf(n),{won,w:won?3:1,l:won?1:3,results:R.map(([me,opp])=>({won:me>opp,me,opp})),bat:[],box:{pit:[{}]},clutch:[],engaged:0})},pool,drawPackFor:(region,kind)=>{const keep=S;S={region};const ids=drawPack(kind);S=keep;return ids}};
 chip();
 // Left the app on the Road tab: come back to it.
 if(store.get(TAB)==='road')setTimeout(open,0);
})();
