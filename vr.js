/* Victory Road: a club you keep. Choose a starter, open four starter packs, set your 16 and take on the
   eight Kanto gyms in best-of-5 series. Gyms pay coins and items, coins buy packs, duplicates train a card
   (+2, up to +10) or sell. Saves to the signed-in profile (column vr), with this browser as a cache. */
window.vrRendering=false;
(() => {
 const KEY='pbc8-vr',$=id=>document.getElementById(id);
 const PACK_PRICE=100,SELL={bronze:25,silver:75,gold:250},REMATCH=.25,STARTER_PACKS=4;
 const GEN=[[1,151],[152,251],[252,386],[387,493],[494,649]];
 const REGIONS=['Kanto','Johto','Hoenn','Sinnoh','Unova'];
 const STARTERS=[[1,4,7],[152,155,158],[252,255,258],[387,390,393],[495,498,501]];
 // Per card: bronze, silver, gold. Starter packs come from your region and are mostly bronze on purpose.
 const ODDS={starter:[.75,.24,.01],store:[.55,.40,.05]};
 // Gym clubs are built from the leader's types, capped so the club lands on its target rating.
 const GYMS=[
  {n:1,town:'Pewter',leader:'Brock',types:['rock','ground'],ace:95,target:60,coins:200,item:'rod',badge:'Boulder'},
  {n:2,town:'Cerulean',leader:'Misty',types:['water'],ace:121,target:64,coins:250,item:'candy',badge:'Cascade'},
  {n:3,town:'Vermilion',leader:'Lt. Surge',types:['electric'],ace:26,target:68,coins:300,item:'rod',badge:'Thunder'},
  {n:4,town:'Celadon',leader:'Erika',types:['grass'],ace:45,target:72,coins:400,item:'candy',badge:'Rainbow'},
  {n:5,town:'Fuchsia',leader:'Koga',types:['poison'],ace:110,target:76,coins:500,item:'pack',badge:'Soul'},
  {n:6,town:'Saffron',leader:'Sabrina',types:['psychic'],ace:65,target:80,coins:600,item:'candy',badge:'Marsh'},
  {n:7,town:'Cinnabar',leader:'Blaine',types:['fire'],ace:59,target:84,coins:750,item:'rod',badge:'Volcano'},
  {n:8,town:'Viridian',leader:'Giovanni',types:['ground','dark'],ace:112,target:88,coins:1000,item:'candy2',badge:'Earth'}];
 const ITEM_NAME={rod:'Super Rod',candy:'Rare Candy',candy2:'2 Rare Candy',pack:'Free pack'};
 const ITEM_ICON={rod:'super-rod',candy:'rare-candy',candy2:'rare-candy'};
 const HOME5=[false,false,true,true,false];
 const COIN='<svg class="vr-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ffcb05"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#a87800" stroke-width="1.8"/></svg>';
 const fmt=n=>Number(n||0).toLocaleString('en-US');

 // ---------- save ----------
 const blank=uid=>({v:1,t:0,uid,region:0,starter:null,coins:0,rods:0,candy:0,free:0,starterLeft:STARTER_PACKS,cards:[],lineup:{},badges:[],record:{},pending:null,earned:0});
 function load(){try{const v=JSON.parse(store.get(KEY)||'null');return v&&v.v===1?v:null}catch(e){return null}}
 let S=load();
 const user=()=>window.Account?.user||null;
 // The save on this browser only counts for the account that made it.
 const live=()=>{const u=user();return S&&S.starter!=null&&u&&(!S.uid||S.uid===u.id)?S:null};
 function save(){if(!S)return;S.t=Date.now();store.set(KEY,JSON.stringify(S));chip()}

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
 function swapId(a,b){S.cards=S.cards.map(id=>id===a?b:id);for(const s in S.lineup)if(S.lineup[s]===a)S.lineup[s]=b}
 const cardHTML=(m,mini)=>{const was=window.vrRendering;window.vrRendering=true;try{return tcardHTML(m,mini)}finally{window.vrRendering=was}};

 // ---------- club ----------
 const slots=()=>{const o={};for(const s of FULL){const m=S.lineup[s]&&card(S.lineup[s]);if(m)o[s]=m}return o};
 const full=sl=>FULL.every(s=>sl[s]);
 const clubRating=sl=>Object.keys(sl).length?rosterRating(sl,FULL):0;
 const projected=sl=>full(sl)?winsFor(rating(sl,FULL)):0;
 const bench=()=>{const used=new Set(Object.values(S.lineup));return owned().filter(m=>!used.has(m.id)).sort((a,b)=>b.ovr-a.ovr)};
 const best=()=>assign(owned(),FULL);
 function autoFill(){const a=best();S.lineup={};for(const s of FULL)if(a[s])S.lineup[s]=a[s].id}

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
 // What each card in an opened pack does: new cards join, the rest train, evolve or sell. Worked out in pack order,
 // so a second card from the same family sees what the first one did.
 function plan(ids,choices={}){
  const list=owned(),out=[];
  ids.forEach((id,i)=>{
   const m=card(id);if(!m)return;const o=ownerOf(m.num,list);
   if(!o){out.push({i,m,kind:'new'});list.push(m);return}
   const acts=[],f=o.friendship||0;
   if(m.num===o.num){if(f<10)acts.push('train')}
   else if(descends(m.num,o.num))acts.push('evolve');
   else if(descends(o.num,m.num)&&f<10)acts.push('family');
   acts.push('sell');
   const act=acts.includes(choices[i])?choices[i]:acts[0];
   const next=nextFor(o,act,m);
   out.push({i,m,o,kind:'dupe',acts,act,next});
   if(next)list[list.indexOf(o)]=next;
  });
  return out;
 }
 const nextFor=(o,act,m)=>act==='train'?trained(o,2):act==='family'?trained(o,1):act==='evolve'?evolved(o,m.num):null;
 function applyPlan(p){
  for(const x of p){
   if(x.kind==='new'){S.cards.push(x.m.id);continue}
   if(x.act==='sell'){S.coins+=SELL[tierOf(x.m)];continue}
   swapId(x.o.id,x.next.id);
  }
 }

 // ---------- gyms ----------
 const GYM_CACHE={};
 function gymSlots(g){
  if(GYM_CACHE[g.n])return GYM_CACHE[g.n];
  const typed=pool().filter(m=>m.types.some(t=>g.types.includes(t)));
  // Try every rating cap and keep the club closest to the target (the lower cap on a tie).
  let pick=null,gap=1e9;
  for(let cap=45;cap<=99;cap++){const c=typed.filter(m=>m.ovr<=cap);if(c.length<16)continue;const s=assign(c,FULL);if(!full(s))continue;const d=Math.abs(rosterRating(s,FULL)-g.target);if(d<gap){gap=d;pick=s}}
  return GYM_CACHE[g.n]=pick;
 }
 const gymRoster=g=>{const s=gymSlots(g);return FULL.map(x=>s[x].id)};
 const nextGym=()=>GYMS.find(g=>!S.badges.includes(g.n))||null;
 const unlocked=g=>S.badges.includes(g.n)||g===nextGym();
 // Chance to win the series: the same ballgame engine as the real thing, played out quietly.
 const ODDS_CACHE=new Map();
 function seriesOdds(me,them,n=120){
  const key=FULL.map(s=>me[s].id).join()+'|'+FULL.map(s=>them[s].id).join();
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

 // The live field's look is keyed to #field and #pen. Copy those rules for the Victory Road field (.vrf / .vrp).
 function cloneFieldCss(){
  const swap=sel=>sel.replace(/#field\b/g,'.vrf').replace(/#pen\b/g,'.vrp').replace(/#staff\b/g,'.vrs').replace(/#bullpen\b/g,'.vrb');
  const walk=(rules,target)=>{for(const r of [...rules]){
   if(r.cssRules&&r.conditionText!==undefined){walk(r.cssRules,r);continue}
   const sel=r.selectorText;if(!sel||!/#(field|pen|staff|bullpen)\b/.test(sel))continue;
   try{target.insertRule(swap(sel)+'{'+r.style.cssText+'}',target.cssRules.length)}catch(e){}
  }};
  for(const ss of [...document.styleSheets]){try{walk(ss.cssRules,ss)}catch(e){}}
 }
 cloneFieldCss();

 // ---------- the sheet ----------
 const ui={view:null,region:0,pick:null,sel:null,gym:null,result:null,msg:'',candy:null};
 const sheet=document.createElement('div');sheet.className='bg vr';sheet.id='vr';sheet.hidden=true;sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','Victory Road');
 sheet.innerHTML='<div class="bg-in"><header class="bg-top"><span>Victory Road</span><span class="vr-topr"><span class="vr-coins" id="vrCoins"></span><button type="button" class="btn" id="vrClose">Close</button></span></header><div id="vrBody" class="vr-body"></div></div>';
 document.body.appendChild(sheet);
 function open(){
  S=load();ui.sel=null;ui.msg='';if(ui.view!=='result')ui.view=null;
  document.querySelectorAll('.sheet').forEach(x=>{if(!x.hidden)x.hidden=true});
  sheet.hidden=false;document.documentElement.classList.add('lg-lock');draw();sheet.scrollTop=0;$('vrClose').focus({preventScroll:true});
 }
 function close(){
  sheet.hidden=true;
  const under=[...document.querySelectorAll('.bg')].some(el=>el!==sheet&&!el.hidden&&getComputedStyle(el).display!=='none');
  document.documentElement.classList.toggle('lg-lock',under);
 }
 window.openVR=open;
 $('vrClose').onclick=close;
 sheet.addEventListener('keydown',e=>{if(e.key==='Escape'&&!revealEl){if(ui.view&&ui.view!=='home'){ui.view=null;draw()}else close()}});
 let reopen=false;
 document.addEventListener('ballclub-signed-in',()=>{S=load();if(reopen){reopen=false;open()}else if(!sheet.hidden)draw();chip()});
 document.addEventListener('ballclub-account-cancel',()=>{if(reopen){reopen=false;open()}});
 document.addEventListener('pbc-vr-synced',()=>{S=load();if(!sheet.hidden&&!revealEl&&!document.getElementById('series'))draw();chip()});

 const dash=(n,on)=>`<div class="vr-dash" style="--n:${n}" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i class="${i<on?'on':''}"></i>`).join('')}</div>`;
 const step=(label,n,of)=>`<div class="vr-step"><b>${label}</b>${n!=null?`<strong>${n}</strong><span>/ ${of}</span>`:''}</div>`;
 const types=g=>g.types.map(cap).join(' and ');
 const art=n=>`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${n}.png`;
 const itemImg=k=>ITEM_ART[k]?`<img src="${ITEM_ART[k]}" alt="">`:'';

 function draw(){
  const body=$('vrBody');if(!body)return;
  const u=user();let html;
  if(!u)html=introHTML();
  else{
   if(S&&S.uid&&S.uid!==u.id)S=null;
   if(!S||S.starter==null)html=pickHTML();
   else if(S.pending)html=packHTML(S.pending.kind);
   else if(S.starterLeft>0)html=packHTML('starter');
   else if(ui.view==='gym')html=gymHTML(GYMS[ui.gym-1]);
   else if(ui.view==='result'&&ui.result)html=resultHTML();
   else if(ui.view==='candy')html=candyHTML();
   else html=homeHTML();
  }
  body.innerHTML=html;wire();chip();
 }

 // ---------- screens ----------
 function introHTML(){
  return `<section class="panel vr-intro"><img src="vr-starter-pack.webp" alt="" class="vr-intro-pack"><div><h2 class="vr-title">Victory Road</h2>
   <p class="vr-sub">Pick a starter, open starter packs and build a club that lasts. Beat the eight Kanto gyms in best-of-5 series to earn coins, items and badges.</p></div></section>
   <p class="vr-note">Your club saves to your account, so sign in to start.</p>
   <button type="button" class="btn primary vr-cta" id="vrSignIn">Sign in to play</button>`;
 }
 function line(n){
  const m=card(n),out=[m];let cur=m,f=0,st=0;
  while(st<2){const k=kidsOf(cur.num);if(!k.length)break;f=Math.min(10,f+(st?3:5));st++;cur=k.map(c=>card(developedCard(c,f,st).id)).sort((a,b)=>b.ovr-a.ovr)[0];out.push(cur)}
  return out;
 }
 function pickHTML(){
  const list=STARTERS[ui.region];if(!list.includes(ui.pick))ui.pick=list[1];
  const forms=line(ui.pick),m=forms[0],c=TYPE_COLORS[m.types[0]]||'#777';
  return `<div>${step('STEP',1,4)}${dash(4,1)}</div>
   <div><h2 class="vr-title">Choose your starter</h2><p class="vr-sub">Your first card. The rest of your club comes from packs.</p></div>
   <div class="seg vr-seg" role="group" aria-label="Region">${REGIONS.map((r,i)=>`<button type="button" data-region="${i}" aria-pressed="${i===ui.region}">${r}</button>`).join('')}</div>
   <div class="vr-starters" role="radiogroup" aria-label="${REGIONS[ui.region]} starters">${list.map(n=>{const s=card(n);return `<button type="button" role="radio" class="vr-st${n===ui.pick?' on':''}" aria-checked="${n===ui.pick}" data-st="${n}" aria-label="${esc(s.name)}, rated ${s.ovr}">${cardHTML(s,true)}</button>`}).join('')}</div>
   <section class="panel vr-line" aria-label="How ${esc(m.name)} evolves"><p class="vr-label">${esc(m.name)}'s line</p><div class="vr-forms">${forms.map((x,i)=>`${i?'<i aria-hidden="true">›</i>':''}<span><span class="vr-orb" style="--c:${c}"><img src="${SPRITE_URL(x.num)}" alt=""></span><small>${esc(x.name)}</small><b class="${x.ovr>=80?'hi':''}">${x.ovr}</b></span>`).join('')}</div>
    <p class="vr-sub">Evolve it by pulling the next form in a pack, or with a Rare Candy from a gym.</p></section>
   <button type="button" class="btn primary vr-cta" id="vrChoose">Choose ${esc(m.name)}</button>`;
 }
 function packHTML(kind){
  const starter=kind==='starter',no=STARTER_PACKS-S.starterLeft+1,bonus=starter&&S.bonus>0;
  const first=starter&&no===1&&!S.pending,s=card(S.starter);
  return `<section class="panel vr-packp">
    ${starter?(bonus?step('BONUS PACK'):step('PACK',no,STARTER_PACKS))+(bonus?'':dash(STARTER_PACKS,no)):step(kind==='free'?'FREE PACK':'VICTORY ROAD PACK')}
    ${first?`<div class="vr-joined">${tok(s)}<span><b>${esc(s.name)} joined your club</b><small>STARTER · ${s.ovr} ${s.hspot}</small></span></div>`:''}
    <button type="button" class="vr-pack" id="vrPack" aria-label="Open the pack"><img src="${starter?'vr-starter-pack.webp':'pack-foil-v6.webp'}" alt=""></button>
    <p class="vr-cue">Tap the pack to open it</p>
    <p class="vr-label vr-center">${bonus?'You need 16 players, so here is one more':starter?'Mostly bronze · enough for all 16 spots':'5 cards · any region · gold 1 in 20'}</p>
   </section>`;
 }
 function scoreboard(sl){
  const w=projected(sl);
  return `<div class="vr-board" role="group" aria-label="Club summary"><span><small>CLUB</small><b>${clubRating(sl)}</b></span><span><small>PROJECTED</small><b>${w?w+'–'+(162-w):'—'}</b></span><span><small>BADGES</small><b>${S.badges.length} / 8</b></span></div>`;
 }
 function tagHTML(sl,s,xy){
  const m=sl[s],sel=ui.sel?.slot===s,r=m?posOvr(m,s):0,target=ui.sel&&!sel;
  return `<button type="button" class="tag${m?'':' empty'}${sel?' moving':''}${target?' open':''}" data-slot="${s}" data-vrslot="${s}"${xy?` style="left:${xy[0]}%;top:${xy[1]}%"`:''} aria-label="${SLOT_NAME[s]}: ${m?esc(m.name)+', '+r:'open'}${sel?', selected':''}">${m?tok(m,`<span class="pos">${lbl(s)}</span><span class="pr ${ovCls(r)}">${r}</span>`):`<span class="tok"><span class="pos">${lbl(s)}</span></span>`}<span class="nm">${m?esc(m.name):'Open'}</span></button>`;
 }
 function fieldHTML(sl){
  const park=document.querySelector('#field .park')?.outerHTML||'';
  return `<div class="field vrf">${park}${[...FIELD_SLOTS,'SP1'].map(s=>tagHTML(sl,s,POS_XY[s])).join('')}</div>
   <div class="pen vrp" style="grid-template-columns:4fr 2fr"><div class="pengrp rot"><div class="penhead"><b>Rotation</b></div><div class="staff vrs" style="grid-template-columns:repeat(4,minmax(0,1fr))">${['SP2','SP3','SP4','SP5'].map(s=>tagHTML(sl,s)).join('')}</div></div><div class="pengrp bull"><div class="penhead"><b>Bullpen</b></div><div class="staff vrb" style="grid-template-columns:repeat(2,minmax(0,1fr))">${['RP1','RP2'].map(s=>tagHTML(sl,s)).join('')}</div></div></div>`;
 }
 function homeHTML(){
  const sl=slots(),b=bench(),g=nextGym(),cur=clubRating(sl),top=clubRating(best()),canBuy=S.free>0||S.coins>=PACK_PRICE;
  const fresh=!S.badges.length&&!Object.keys(S.record).length;
  const msg=ui.msg;ui.msg='';
  return `${msg?`<p class="vr-msg" role="status">${msg}</p>`:''}
   ${scoreboard(sl)}
   ${g?`<button type="button" class="panel vr-next" data-gym="${g.n}" style="--gc:${TYPE_COLORS[g.types[0]]}">
     <img src="${art(g.ace)}" alt="" class="vr-ace"><span class="vr-next-in"><span class="vr-label">${fresh?'STEP 4 / 4 · ':''}GYM ${g.n} / 8</span><b class="vr-title">${g.town} Gym</b><span class="vr-sub">${esc(g.leader)} · ${types(g)}</span>
     <span class="vr-rew">${COIN}${fmt(g.coins)}${g.item?`<i>+</i>${ITEM_ICON[g.item]?itemImg(ITEM_ICON[g.item]):''}${ITEM_NAME[g.item]}`:''}</span><span class="vr-go">Challenge ›</span></span></button>`
    :`<section class="panel vr-champ"><b class="vr-title">All 8 badges</b><p class="vr-sub">Rematch any gym for coins, and keep building your club.</p></section>`}
   ${fresh?'<p class="vr-note">A rough start on purpose. Packs, training and evolving build it up.</p>':''}
   <section class="vr-sec" aria-labelledby="vrClubH"><div class="vr-sec-h"><h3 id="vrClubH">Your club</h3>${top>cur?`<button type="button" class="btn vr-auto" id="vrAuto">Best lineup · ${top}</button>`:''}</div>
    <p class="vr-tip" aria-live="polite">${ui.sel?ui.sel.slot?`Tap a spot or a bench player to swap with ${esc(sl[ui.sel.slot]?.name||lbl(ui.sel.slot))}.`:'Now tap the spot for this player.':'Tap two players to swap them. Tap a bench player to put him in.'}</p>
    ${fieldHTML(sl)}
    <div class="vr-bench"><h4>Bench · ${b.length}</h4>${b.length?`<div class="vr-bench-row">${b.map(m=>`<button type="button" class="vr-bc${ui.sel?.id===m.id?' on':''}" data-bench="${m.id}" aria-label="${esc(m.name)}, ${m.ovr} ${m.hspot}${ui.sel?.slot?', '+posOvr(m,ui.sel.slot)+' at '+lbl(ui.sel.slot):''}">${tok(m)}<span><b>${esc(m.name)}</b><small>${ui.sel?.slot?`${lbl(ui.sel.slot)} ${posOvr(m,ui.sel.slot)}`:`${m.hspot} ${m.ovr}`}${m.friendship?` · +${m.friendship}`:''}</small></span></button>`).join('')}</div>`:'<p class="vr-tip">No one on the bench. New players from packs land here.</p>'}</div>
   </section>
   <section class="vr-sec" aria-labelledby="vrShopH"><div class="vr-sec-h"><h3 id="vrShopH">Store and bag</h3></div>
    <div class="vr-buy"><img src="pack-foil-v6.webp" alt=""><span><b>Victory Road pack</b><small>5 cards · any region · gold 1 in 20</small></span><button type="button" class="btn primary sm" id="vrBuy"${canBuy?'':' disabled'}>${S.free>0?'Open free pack':`${COIN}${PACK_PRICE}`}</button></div>
    <div class="pk-hud vr-hud" role="group" aria-label="Your items">${hudChip('super-rod',S.rods,'Super Rod')}${hudChip('rare-candy',S.candy,'Rare Candy',S.candy>0&&candyList().length>0)}<span class="chip${S.free?'':' out'}" role="img" aria-label="Free packs, ${S.free}"><span class="ico"><img class="pk" src="pack-foil-v6.webp" alt=""><b>${S.free}</b></span><small>Free packs</small></span></div>
    <p class="vr-tip">Super Rod: swap a pack you just opened. Duplicates train a card (+2, up to +10) or sell: 25 bronze, 75 silver, 250 gold. Draft seasons add a few coins too.</p>
   </section>
   <section class="vr-sec" aria-labelledby="vrRoadH"><div class="vr-sec-h"><h3 id="vrRoadH">Gym road</h3></div>
    <ol class="vr-gyms">${GYMS.map(x=>{const won=S.badges.includes(x.n),open=unlocked(x),rec=S.record[x.n];return `<li><button type="button" data-gym="${x.n}"${open?'':' disabled'} class="${won?'won':open?'next':''}"><span class="vr-gpin" style="--gc:${TYPE_COLORS[x.types[0]]}" aria-hidden="true"><i>${won?'<svg viewBox="0 0 24 24"><path d="m5 12.5 4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>':x.n}</i></span><span><b>${x.town} Gym</b><small>${esc(x.leader)} · ${types(x)}${rec?` · ${rec.w}–${rec.l} in series`:''}</small></span><em>${won?`Rematch · ${fmt(Math.round(x.coins*REMATCH))}`:open?'Next':'Locked'}</em></button></li>`}).join('')}</ol>
   </section>
   <p class="vr-foot">${S.cards.length} cards in your collection · ${fmt(S.earned||0)} coins from draft seasons</p>`;
 }
 const hudChip=(k,n,label,use)=>{const inner=`<span class="ico">${itemImg(k)}<b>${n}</b></span><small>${label}${use?'<i>Tap to use</i>':''}</small>`;return use?`<button type="button" class="use" id="vrCandy" aria-label="Use ${label}, ${n} left">${inner}</button>`:`<span class="chip${n?'':' out'}" role="img" aria-label="${label}, ${n}">${inner}</span>`};
 function gymHTML(g){
  const them=gymSlots(g),me=slots(),ok=full(me),p=ok?seriesOdds(me,them):0,won=S.badges.includes(g.n);
  const top=FULL.map(s=>them[s]).sort((a,b)=>b.ovr-a.ovr).slice(0,4),coins=won?Math.round(g.coins*REMATCH):g.coins;
  const cell='<td></td>'.repeat(5);
  return `<div>${step('GYM',g.n,8)}${dash(8,g.n)}</div>
   <section class="panel vr-gymhero" style="--gc:${TYPE_COLORS[g.types[0]]}"><img src="${art(g.ace)}" alt="" class="vr-ace"><div class="vr-gym-in"><h2 class="vr-title">${g.town} Gym</h2><p class="vr-sub">${esc(g.leader)}'s ${types(g)} club</p><span class="vr-pill">Best of 5</span>
    <p class="vr-label">Top cards</p><p class="vr-tops">${top.map(m=>`${esc(m.name)} ${m.ovr}`).join(' · ')}</p></div></section>
   <div class="vr-score"><table aria-label="Series scoreboard"><thead><tr><th></th>${[1,2,3,4,5].map(i=>`<th scope="col">${i}</th>`).join('')}<th scope="col" class="ovr">OVR</th></tr></thead><tbody><tr><th scope="row">You</th>${cell}<td class="ovr">${clubRating(me)}</td></tr><tr><th scope="row">${esc(g.leader)}</th>${cell}<td class="ovr">${clubRating(them)}</td></tr></tbody></table></div>
   <p class="vr-odds">${ok?`About a ${Math.max(5,Math.min(95,Math.round(p*20)*5))}% chance to win the series`:'Fill all 16 spots to play'}</p>
   <section class="vr-dug" aria-label="${won?'Rematch reward':'First win rewards'}"><h4>${won?'REMATCH':'FIRST WIN'}</h4><div class="vr-dug-in"><span>${COIN}<b>${fmt(coins)}</b><small>COINS</small></span>${!won&&g.item?`<span>${ITEM_ICON[g.item]?itemImg(ITEM_ICON[g.item]):`<img class="pk" src="pack-foil-v6.webp" alt="">`}<b>${ITEM_NAME[g.item]}</b></span>`:''}</div><p>${won?`You have the ${g.badge} Badge. Rematches pay a quarter of the coins.`:`Plus the ${g.badge} Badge. Rematches pay ${fmt(Math.round(g.coins*REMATCH))} coins.`}</p></section>
   <button type="button" class="btn primary vr-cta" id="vrPlay"${ok?'':' disabled'}>Play series</button>
   <button type="button" class="btn quiet vr-back" id="vrHome">Edit lineup</button>`;
 }
 function badgeSVG(g){
  const c=TYPE_COLORS[g.types[0]]||'#968233';
  return `<svg class="vr-badge" viewBox="0 0 170 170" aria-hidden="true"><path d="M85 8L150 46V124L85 162L20 124V46Z" fill="#2b3240"/><path d="M85 18L141 51V119L85 152L29 119V51Z" fill="${c}"/><path d="M85 18L141 51L85 85Z" fill="#fff" opacity=".28"/><path d="M29 51L85 18V85Z" fill="#fff" opacity=".42"/><path d="M141 119L85 152V85Z" fill="#000" opacity=".2"/><path d="M85 152L29 119L85 85Z" fill="#000" opacity=".1"/><path d="M85 58L108 72V100L85 113L62 100V72Z" fill="#14233a" opacity=".75"/><text x="85" y="96" text-anchor="middle" font-family="Oswald,sans-serif" font-weight="700" font-size="30" fill="#fff">${g.n}</text></svg>`;
 }
 function resultHTML(){
  const R=ui.result,g=GYMS[R.n-1],nx=nextGym();
  const games=R.results.map((x,i)=>`<td class="${x.won?'w':'l'}">${x.me}</td>`).join(''),theirs=R.results.map(x=>`<td>${x.opp}</td>`).join('');
  const head=R.results.map((x,i)=>`<th scope="col">${i+1}</th>`).join('');
  const table=`<div class="vr-score"><table aria-label="Series line score"><thead><tr><th></th>${head}<th scope="col" class="ovr">W</th></tr></thead><tbody><tr><th scope="row">You</th>${games}<td class="ovr${R.won?' hi':''}">${R.w}</td></tr><tr><th scope="row">${esc(g.leader)}</th>${theirs}<td class="ovr${R.won?'':' hi'}">${R.l}</td></tr></tbody></table></div>`;
  if(!R.won)return `<p class="vr-banner l"><small>${g.town} Gym · lost ${R.l}–${R.w}</small><b>${esc(g.leader)} wins this one</b></p>${table}
   <section class="panel vr-tips"><p class="vr-label">Build it up</p><ul><li>Open packs in the store: ${PACK_PRICE} coins each.</li><li>Duplicates train a card, up to +10.</li><li>Evolve with the next form or a Rare Candy.</li><li>Check Best lineup after new cards.</li></ul></section>
   <button type="button" class="btn primary vr-cta" id="vrRetry">Try again</button><button type="button" class="btn quiet vr-back" id="vrHome">Back to your club</button>`;
  const rew=[`<span class="vr-tile">${COIN}<b class="vr-cnt wide">+${fmt(R.coins)}</b><small>COINS</small></span>`];
  if(R.item)rew.push(`<span class="vr-tile">${ITEM_ICON[R.item]?itemImg(ITEM_ICON[R.item]):`<img class="pk" src="pack-foil-v6.webp" alt="">`}<b class="vr-cnt">${R.item==='candy2'?2:1}</b><small>${R.item==='candy2'?'RARE CANDY':ITEM_NAME[R.item].toUpperCase()}</small></span>`);
  return `<p class="vr-victory">Victory!</p><p class="vr-label vr-center">${g.town} Gym · won ${R.w}–${R.l}</p>
   ${R.first?`<div class="vr-badgewrap">${badgeSVG(g)}<b class="vr-title">${g.badge} Badge</b></div>`:''}
   ${table}
   <p class="vr-label">You got</p><div class="vr-tiles">${rew.join('')}</div>
   ${nx&&R.first?`<button type="button" class="panel vr-next sm" data-gym="${nx.n}" style="--gc:${TYPE_COLORS[nx.types[0]]}"><span class="vr-next-in"><span class="vr-label">NEXT UP · GYM ${nx.n} / 8</span><b class="vr-title">${nx.town} Gym</b><span class="vr-sub">${esc(nx.leader)}'s ${types(nx)} club · first win ${fmt(nx.coins)} coins + ${ITEM_NAME[nx.item]}</span></span></button>`:''}
   ${!nx&&R.first?'<p class="vr-note">That is all eight badges. Your club is a champion.</p>':''}
   <button type="button" class="btn primary vr-cta" id="vrHome">Back to Victory Road</button>`;
 }
 function candyList(){
  const out=[];for(const m of owned())for(const k of kidsOf(m.num))out.push({m,k,next:evolved(m,k)});
  return out.sort((a,b)=>(b.next.ovr-b.m.ovr)-(a.next.ovr-a.m.ovr));
 }
 function candyHTML(){
  const list=candyList(),pick=ui.candy;
  return `<div class="vr-sec-h"><h3 class="vr-title">Rare Candy</h3><span class="vr-label">${S.candy} left</span></div>
   <p class="vr-sub">Evolve any card one stage. It keeps its training and gets the evolution boost.</p>
   <div class="vr-candies" role="radiogroup" aria-label="Choose a card to evolve">${list.map(x=>{const on=pick&&pick.id===x.m.id&&pick.k===x.k;return `<button type="button" role="radio" aria-checked="${!!on}" class="vr-cd${on?' on':''}" data-cid="${x.m.id}" data-k="${x.k}">${tok(x.m)}<span><b>${esc(x.m.name)} › ${esc(x.next.name)}</b><small>${x.m.hspot} ${x.m.ovr} › ${x.next.hspot} ${x.next.ovr}</small></span><em>+${x.next.ovr-x.m.ovr}</em></button>`}).join('')||'<p class="vr-tip">None of your cards can evolve right now.</p>'}</div>
   <button type="button" class="btn primary vr-cta" id="vrUseCandy"${pick&&S.candy?'':' disabled'}>${pick?`Evolve ${esc(card(pick.id)?.name||'')}`:'Choose a card'}</button>
   <button type="button" class="btn quiet vr-back" id="vrHome">Back</button>`;
 }

 // ---------- actions ----------
 function openPack(kind){
  if(!S.pending){
   if(kind==='store'){if(S.free>0){S.free--;kind='free'}else if(S.coins>=PACK_PRICE)S.coins-=PACK_PRICE;else return}
   S.pending={kind,ids:drawPack(kind)};save();
  }
  const btn=$('vrPack');
  if(btn&&!matchMedia('(prefers-reduced-motion: reduce)').matches){btn.classList.add('tear');setTimeout(()=>reveal(),420)}else reveal();
 }
 function reveal(){if(!S.pending)return;openReveal({ids:S.pending.ids.slice(),vr:{spread}})}
 const ACT={train:'Train +2',family:'Train +1',evolve:'Evolve',sell:'Sell'};
 function spread(el){
  const p=S.pending;if(!p){closeReveal();draw();return}
  p.choices=p.choices||{};
  const paint=()=>{
   const pl=plan(p.ids,p.choices),dupes=pl.filter(x=>x.kind==='dupe');
   const no=STARTER_PACKS-S.starterLeft+1,title=p.kind==='starter'?(S.bonus>0?'Bonus pack':`Pack ${no} of ${STARTER_PACKS}`):p.kind==='free'?'Free pack':'Your pack';
   const flag=x=>x.kind==='new'?'<span class="vr-flag new">New</span>':`<span class="vr-flag ${x.act==='evolve'?'evo':'dupe'}">${x.m.num===x.o.num?'Duplicate':x.act==='evolve'?'Evolves':'Same family'}</span>`;
   const sub=(x,a)=>{if(a==='sell')return `${SELL[tierOf(x.m)]} coins`;const n=nextFor(x.o,a,x.m);return a==='evolve'?`${esc(n.name)} · ${n.ovr}`:`${x.o.ovr} › ${n.ovr}`};
   const why=x=>x.m.num===x.o.num?((x.o.friendship||0)>=10?`Your ${esc(x.o.name)} is maxed at +10`:`You have ${esc(x.o.name)} · +${x.o.friendship||0}`):descends(x.m.num,x.o.num)?`Your ${esc(x.o.name)} can evolve`:`Same family as your ${esc(x.o.name)}`;
   el.innerHTML=`<div class="rv-top"><span class="rv-count">${title}</span><span class="vr-rvcoins">${COIN}${fmt(S.coins)}</span></div>
    <div class="rv-grid">${pl.map(x=>`<div class="rv-mini vr-mini">${cardHTML(x.m,true)}${flag(x)}</div>`).join('')}</div>
    ${dupes.length?`<div class="vr-dupes">${dupes.map(x=>`<div class="vr-dupe"><p class="vr-dupe-h">${tok(x.o)}<span><b>${esc(x.m.name)}</b><small>${why(x)}</small></span></p><div class="vr-dupe-opts" role="radiogroup" aria-label="${esc(x.m.name)}">${x.acts.map(a=>`<button type="button" role="radio" class="btn rv-opt${a===x.act?' armed':''}" aria-checked="${a===x.act}" data-i="${x.i}" data-a="${a}">${ACT[a]}<small>${sub(x,a)}</small></button>`).join('')}</div></div>`).join('')}</div>`:''}
    ${S.rods>0?`<div class="rv-opts vr-rv-opts"><button type="button" class="btn rv-opt" id="vrRod">Super Rod<small>Swap this pack · ${S.rods} left</small></button></div>`:''}
    <button type="button" class="btn primary vr-keep" id="vrKeep">${dupes.length?'Done':'Add to your club'}</button>
    <p class="rv-hint vr-rvhint">${dupes.length?'Choose what each repeat does':'Every card joins your club'}</p>`;
   el.querySelectorAll('.vr-dupe-opts .rv-opt').forEach(b=>b.onclick=()=>{p.choices[b.dataset.i]=b.dataset.a;save();paint()});
   const rod=el.querySelector('#vrRod');if(rod)rod.onclick=()=>{if(!S.rods)return;S.rods--;p.ids=drawPack(p.kind==='free'?'store':p.kind);p.choices={};save();closeReveal();reveal()};
   el.querySelector('#vrKeep').onclick=()=>keep(plan(p.ids,p.choices));
   el.querySelector('#vrKeep').focus({preventScroll:true});
  };
  paint();
 }
 function keep(pl){
  const p=S.pending;if(!p)return;
  applyPlan(pl);S.pending=null;
  const added=pl.filter(x=>x.kind==='new').length,coins=pl.filter(x=>x.act==='sell').reduce((a,x)=>a+SELL[tierOf(x.m)],0);
  if(p.kind==='starter'){
   S.starterLeft=Math.max(0,S.starterLeft-1);
   if(!S.starterLeft&&S.cards.length<16){S.starterLeft=1;S.bonus=(S.bonus||0)+1}
   if(!S.starterLeft){autoFill();ui.msg='Your club is set. Every card is placed in its best spot.'}
  }else ui.msg=`${added} new card${added===1?'':'s'} on your bench${coins?`, ${coins} coins from sales`:''}. Check Best lineup.`;
  save();closeReveal();ui.view=null;draw();sheet.scrollTop=0;
 }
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
 function play(g){
  const me=slots();if(!full(me))return;
  window.playGymSeries?.({team:g.leader,roster:gymRoster(g),myRoster:FULL.map(s=>me[s].id),device:'gym'+g.n},{bestOf:5,home:HOME5,title:`${g.town} Gym · Best of 5`,onEnd:res=>finishSeries(g,res)});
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
  save();ui.result={n:g.n,won:res.won,w:res.w,l:res.l,results:res.results,first,coins,item};ui.view='result';
  sheet.hidden=false;document.documentElement.classList.add('lg-lock');draw();sheet.scrollTop=0;
 }
 function useCandy(){
  const c=ui.candy;if(!c||!S.candy)return;const m=card(c.id);if(!m)return;
  const next=evolved(m,c.k);swapId(m.id,next.id);S.candy--;ui.candy=null;ui.view=null;
  ui.msg=`${esc(m.name)} evolved into ${esc(next.name)}: ${m.ovr} › ${next.ovr}.`;save();draw();sheet.scrollTop=0;
 }
 function wire(){
  const on=(id,f)=>{const e=$(id);if(e)e.onclick=f};
  // The sign-in sheet sits under full-screen pages, so step out of the way and come back after.
  on('vrSignIn',()=>{reopen=true;close();window.Account?.open('in')});
  sheet.querySelectorAll('[data-region]').forEach(b=>b.onclick=()=>{ui.region=+b.dataset.region;ui.pick=null;draw()});
  sheet.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{ui.pick=+b.dataset.st;draw()});
  on('vrChoose',()=>{const u=user();if(!u||!ui.pick)return;S=blank(u.id);S.region=ui.region;S.starter=ui.pick;S.cards=[ui.pick];save();draw();sheet.scrollTop=0});
  on('vrPack',()=>openPack(S.pending?.kind||(S.starterLeft>0?'starter':'store')));
  sheet.querySelectorAll('[data-gym]').forEach(b=>b.onclick=()=>{ui.gym=+b.dataset.gym;ui.view='gym';ui.sel=null;draw();sheet.scrollTop=0});
  sheet.querySelectorAll('[data-vrslot]').forEach(b=>b.onclick=()=>tapSlot(b.dataset.vrslot));
  sheet.querySelectorAll('[data-bench]').forEach(b=>b.onclick=()=>tapBench(+b.dataset.bench));
  on('vrAuto',()=>{autoFill();ui.sel=null;save();draw()});
  on('vrBuy',()=>{if(S.free>0||S.coins>=PACK_PRICE){openPack('store');draw()}});
  on('vrCandy',()=>{ui.view='candy';ui.candy=null;draw();sheet.scrollTop=0});
  sheet.querySelectorAll('[data-cid]').forEach(b=>b.onclick=()=>{ui.candy={id:+b.dataset.cid,k:+b.dataset.k};draw()});
  on('vrUseCandy',useCandy);
  on('vrPlay',()=>play(GYMS[ui.gym-1]));
  on('vrRetry',()=>{ui.view='gym';draw();sheet.scrollTop=0});
  on('vrHome',()=>{ui.view=null;ui.result=null;draw();sheet.scrollTop=0});
 }

 // ---------- coins outside the sheet ----------
 function chip(){
  const s=live();let c=$('vrChip');
  const k=$('vrCoins');if(k)k.innerHTML=s?`${COIN}${fmt(s.coins)}`:'';
  const btn=$('vrBtn');if(btn)btn.textContent=s?`Victory Road · ${fmt(s.coins)}`:'Victory Road';
  if(!s){c?.remove();return}
  if(!c){c=document.createElement('button');c.type='button';c.id='vrChip';c.className='vr-chip';c.onclick=open;document.querySelector('header.top')?.appendChild(c)}
  c.innerHTML=`${COIN}<b>${fmt(s.coins)}</b>`;c.setAttribute('aria-label',`Victory Road, ${s.coins} coins`);
 }
 // Desktop header: a button beside League and Records.
 {const b=document.createElement('button');b.className='btn lbbtn';b.id='vrBtn';b.type='button';b.textContent='Victory Road';b.onclick=open;document.getElementById('settings')?.appendChild(b)}
 function toast(text){const t=document.createElement('p');t.className='vr-toast';t.setAttribute('role','status');t.textContent=text;document.body.appendChild(t);setTimeout(()=>t.remove(),3600)}
 // Every finished draft season pays a few coins to your Victory Road club.
 const fin=finish;
 finish=function(){
  const had=!!run?.result,v=fin.apply(this,arguments);
  try{
   S=load();const s=live();
   if(!had&&run?.result&&!run.vrPaid&&s){const c=5+Math.round((run.result.wins||0)/10);s.coins+=c;s.earned=(s.earned||0)+c;run.vrPaid=true;saveRun();save();toast(`+${c} coins for your Victory Road club`)}
  }catch(e){}
  return v;
 };
 chip();
})();
