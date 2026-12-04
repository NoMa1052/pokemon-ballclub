/* One game mode: Packs with 16 players. Spin and the 11-player Quick mode were retired on Nov 11, 2026;
   their code stays in place but nothing on screen leads to it. */
store.set('pbc2-size','16');
if(mode!=='pack'||run.size!==16)setMode('pack');

/* v5 phase 1: label for the compact in-run header (mode and size switches are hidden mid-run on phones). */
(() => {
 const label=()=>{const s=document.querySelector('header.top');if(s&&run)s.dataset.run=run.week?'Weekly challenge':run.result?'Season complete':'Draft'};
 const prev=render;render=function(){const v=prev.apply(this,arguments);label();return v};label();
})();

/* Navigation (Dec 4, preview): two games, one frame. On phones a game switch sits at the top (Pack mode / Victory Road, ?).
   Pack mode has a bottom bar: Home (the pack) · League · Pokédex · Profile, and each thing lives in one place.
   Victory Road keeps its own strip, so the bottom bar steps aside there. Desktop keeps the header buttons. */
(() => {
 const ic={dex:'<path fill-rule="evenodd" d="M5 2.5h11.500A2.500 2.500 0 0 1 19 5v14a2.500 2.500 0 0 1-2.500 2.500H5zM12 7a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zm0 2a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3zM7 16.500v1.500h9v-1.500z"/>',me:'<path d="M12 2.800a4.700 4.700 0 1 1 0 9.400 4.700 4.700 0 0 1 0-9.400zM3.500 21c.6-4.600 4-7.200 8.500-7.200s7.900 2.600 8.500 7.200z"/>',home:'<path d="M12 3.2 2.8 11h2.700v9.300h5V15h3v5.300h5V11h2.700z"/>',road:'<path d="M8.600 3h6.800L19 21H5z" opacity=".55"/><path d="M11.100 5.200h1.800v3.200h-1.800zM10.900 10.600h2.200v3.600h-2.200zM10.600 16.500h2.800V20h-2.800z"/>',draft:'<rect x="4.5" y="5" width="10" height="14" rx="1.6" transform="rotate(-10 9.5 12)" opacity=".55"/><rect x="9.5" y="4.5" width="10" height="14.5" rx="1.6" transform="rotate(8 14.5 12)"/>',league:'<path d="M5 2.5a1 1 0 0 1 1 1V4l14 4.6a.6.6 0 0 1 0 1.1L6 14.5V21a1 1 0 1 1-2 0V3.500a1 1 0 0 1 1-1z"/>',records:'<path d="M7 3h10v2h3v3a4 4 0 0 1-3.6 4A5 5 0 0 1 13 14.900V17h2.500a1.500 1.500 0 0 1 1.500 1.500V21H7v-2.500A1.500 1.500 0 0 1 8.500 17H11v-2.100A5 5 0 0 1 7.600 12 4 4 0 0 1 4 8V5h3zm0 4H6v1a2 2 0 0 0 1 1.700zm10 0v2.700A2 2 0 0 0 18 8V7z"/>',scout:'<path d="M9 2.500h6a1 1 0 0 1 1 1V4h1.500A1.500 1.500 0 0 1 19 5.500v14a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 5 19.500v-14A1.500 1.500 0 0 1 6.500 4H8v-.500a1 1 0 0 1 1-1zM8 9.250v1.500h8v-1.500zm0 3.500v1.500h8v-1.500zm0 3.500v1.500h5v-1.500z" fill-rule="evenodd"/>',help:'<path fill-rule="evenodd" d="M12 2.500a9.500 9.500 0 1 1 0 19 9.500 9.500 0 0 1 0-19zM6.300 5.900a7.600 7.600 0 0 1 0 12.200l.900 1a9 9 0 0 0 0-14.200zm11.400 0-.900-1a9 9 0 0 0 0 14.200l.900-1a7.600 7.600 0 0 1 0-12.200z"/>'};
 const tabs=[['home','Home'],['league','League'],['dex','Pokédex'],['me','Profile']];
 const nav=document.createElement('nav');nav.className='tabbar';nav.id='tabbar';nav.setAttribute('aria-label','Pack mode');
 nav.innerHTML=tabs.map(([k,l])=>`<button type="button" data-tab="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic[k]}</svg><span>${l}</span></button>`).join('');
 document.body.appendChild(nav);
 const gb=document.createElement('div');gb.className='gamebar';gb.id='gameBar';
 gb.innerHTML=`<div class="gb-sw" role="group" aria-label="Game"><button type="button" data-game="pack">Pack mode</button><button type="button" data-game="road">Victory Road</button></div><button type="button" class="gb-help" id="gbHelp" aria-label="How to play">?</button>`;
 document.body.appendChild(gb);
 const ph=document.createElement('div');ph.className='packhome';ph.id='packHome';ph.setAttribute('role','region');ph.setAttribute('aria-label','Pack mode home');ph.hidden=true;
 document.body.appendChild(ph);
 const pp=document.createElement('div');pp.className='packhome packpage';pp.id='profilePage';pp.setAttribute('role','region');pp.setAttribute('aria-label','Profile');pp.hidden=true;
 document.body.appendChild(pp);
 const closeSheets=()=>{document.querySelectorAll('.sheet').forEach(s=>{if(!s.hidden)s.querySelector('.sheet-top .btn')?.click()});document.getElementById('scClose')?.click();const lg=document.getElementById('lg');if(lg&&!lg.hidden)document.getElementById('lgClose')?.click()};
 const phone=()=>matchMedia('(max-width:999px)').matches;
 const escH=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 // Home (Dec 4): the pack is the game. It rips right here, then the draft takes over for keeping and placing the card.
 function homeHTML(){
  const size=run?.size||16,picks=run?Object.keys(run.slots||{}).length:0,done=!!run?.result,weekly=!!run?.week;
  const open=!done&&!!(run?.spin&&!run.unrevealed),full=!done&&!open&&picks>=size;
  const state=done?'new':full?'full':open?'open':'rip',cnt=Math.min(picks+(state==='rip'||open?1:0),size);
  const bar=`<div class="ph-bar" aria-hidden="true">${Array.from({length:size},(_,i)=>`<i class="${i<picks?'on':''}"></i>`).join('')}</div>`;
  const art=`<img class="ph-pk${open?' torn':''}" src="pack-foil-v6.webp" alt="" width="922" height="1706">`;
  const pack=lab=>`<div class="ph-packwrap"><button type="button" class="pack ph-pack" id="phPack" data-state="${state}" aria-label="${lab}">${state==='rip'?'':art}</button></div>`;
  let head,body,cue,btns='';
  if(done){const w=run.result.wins;
   head=`<small>${weekly?'Weekly challenge done':'Season complete'}</small><b class="ph-big">${w}–${162-w}${run.result.grade?` <em>${escH(run.result.grade)}</em>`:''}</b>`;
   body=pack('Start a new draft');cue='Tap the pack to start a new draft.';btns='<button type="button" class="ph-cta" data-ph="results">See results</button>'}
  else if(full){head=`<small>${weekly?'Weekly challenge':'Pack draft'}</small><b class="ph-big">Team set</b>`;
   body=bar+pack('Your team');cue=`All ${size} spots filled. Play it out.`;btns='<button type="button" class="ph-cta" data-ph="play">Play the season</button><button type="button" class="ph-cta alt" data-ph="draft">Your team</button>'}
  else if(open){head=`<small>${weekly?'Weekly challenge':'Pack draft'}</small><b class="ph-big">Pick ${cnt} <em>/ ${size}</em></b>`;
   body=bar+pack('Back to your open pack');cue='Your pack is open. Keep one card.';btns='<button type="button" class="ph-cta" data-ph="draft">Back to your pack</button>'}
  else{head=`<small>${weekly?'Weekly challenge':'Pack draft'}</small><b class="ph-big">Pick ${cnt} <em>/ ${size}</em></b>`;
   body=bar+pack(`Rip pack for pick ${cnt}`);cue='Tap or swipe to rip. Keep 1 of 5.';btns=picks?'<button type="button" class="ph-cta alt" data-ph="draft">Your team</button>':''}
  return `<div class="ph-in ph-home"><div class="ph-head">${head}</div>${body}<p class="ph-cue">${cue}</p>${btns?`<div class="ph-btns">${btns}</div>`:''}</div>`;
 }
 // The open pack is the same draw the draft would make: once picked, it's saved as unrevealed until the reveal shows it.
 function prep(){
  if(!(run.spin&&run.unrevealed)){run.spin=drawNext();run.unrevealed=true;run.selected=null;saveRun()}
  return run.spin;
 }
 // After a finished season, the pack starts a new draft first (with the usual "Start a new run?" check), then a fresh pack is ready to rip.
 const redrawHome=()=>{if(view==='home'&&!run.result){ph.innerHTML=homeHTML();wirePack()}};
 document.addEventListener('click',e=>{if(e.target.closest?.('#restartRun'))setTimeout(redrawHome,0)});
 function wirePack(){
  const pk=document.getElementById('phPack');if(!pk)return;const st=pk.dataset.state;
  if(st==='rip'&&window.vrTearPack&&typeof isPack==='function'&&isPack()){
   vrTearPack(pk,'pack-foil-v6.webp',{spin:prep,ids:()=>prep().ids,open:()=>{showDraft();doSpin()}});return}
  if(st==='new'){pk.onclick=()=>{newRun();redrawHome()};return}
  pk.onclick=()=>{showDraft();if(st==='open')setTimeout(()=>document.querySelector('#draft .cardrow')?.scrollIntoView({block:'center'}),80)};
 }
 // Profile: your card and records, the leaderboard, then the account itself (no second Account screen on phones).
 function profileHTML(){
  const A=window.Account,u=A?.user;
  let club='';try{club=window.clubhouseHTML?.({profile:true})||''}catch(e){}
  let best=null;try{best=Clubhouse.read().boards?.['pack-16']}catch(e){}
  const r=(lab,val,act)=>`<div class="pf-r"><span><small>${lab}</small><b>${val}</b></span>${act?`<button type="button" class="pf-chg" ${act}>Change</button>`:''}</div>`;
  let acct;
  if(u){const sy=A.synced?.()||{devices:1,leagues:0},av=A.avatar?.(),mon=BYID.get(av||(typeof favoriteMon==='function'?favoriteMon():null)||25);
   acct=r('Screen name',escH(u.name||'Not set'),'data-acct="name"')+r('Profile Pokémon',`${escH(mon?.name||'None')}${av?'':' <em>most drafted</em>'}`,'data-acct="pic"')+r('Password','••••••••','data-acct="pass"')
    +r('Synced',`${sy.devices} device${sy.devices===1?'':'s'} · ${sy.leagues} league${sy.leagues===1?'':'s'}`)+`<button type="button" class="pf-out" data-acct="out">Sign out</button><p class="pf-fine">Signed in as ${escH(u.email||u.name||'')}</p>`}
  else acct=`<p class="pf-sub">Keep your seasons, badges, Pokédex and leagues on every device.</p><div class="ph-btns"><button type="button" class="ph-cta" data-acct="open">Sign in</button><button type="button" class="ph-cta alt" data-acct="up">Create an account</button></div>`;
  return `<div class="ph-in pf-in"><h1 class="pf-h">Profile</h1>${club}
   <button type="button" class="ph-row" data-pf="board"><span><small>Leaderboard</small><b>${best?.bestWins?`Your best: ${best.bestWins}–${162-best.bestWins}. See where it ranks`:'See the top teams'}</b></span><i aria-hidden="true">›</i></button>
   <section class="pf-acct" aria-labelledby="pfAcctH"><h2 id="pfAcctH">Account</h2>${acct}</section></div>`;
 }
 let view=sessionStorage.getItem('pbc-pview')||'home';
 const setView=v=>{view=v;try{sessionStorage.setItem('pbc-pview',v)}catch(e){}sync()};
 function showHome(){window.closeVR?.();closeSheets();ph.innerHTML=homeHTML();wirePack();setView('home');ph.scrollTop=0}
 function showProfile(){window.closeVR?.();closeSheets();pp.innerHTML=profileHTML();setView('me');pp.scrollTop=0}
 function showBoard(){window.closeVR?.();document.getElementById('lbBtn').click();setTimeout(()=>{document.getElementById('recordsPublicTab')?.click();if(phone()){const t=document.getElementById('lbTitle');if(t)t.textContent='Leaderboard'}},0)}
 function showDraft(){window.closeVR?.();closeSheets();setView('draft');scrollTo({top:0})}
 ph.addEventListener('click',e=>{const b=e.target.closest('[data-ph]');if(!b)return;const k=b.dataset.ph;
  if(k==='draft'||k==='results')showDraft();
  else if(k==='play'){showDraft();setTimeout(()=>document.getElementById('playBtn')?.click(),60)}});
 pp.addEventListener('click',e=>{if(e.target.closest('[data-pf=board]'))showBoard()});
 const go={home:showHome,league:()=>{window.closeVR?.();closeSheets();document.getElementById('lgBtn').click()},dex:()=>{window.closeVR?.();closeSheets();openScout()},me:showProfile};
 nav.onclick=e=>{const b=e.target.closest('button');if(!b)return;go[b.dataset.tab]()};
 gb.addEventListener('click',e=>{const b=e.target.closest('[data-game]');if(!b)return;if(b.dataset.game==='road'){closeSheets();window.openVR?.()}else showHome()});
  document.getElementById('gbHelp').onclick=()=>document.getElementById('howBtn').click();
 // Which tab and game are lit, and whether the home page shows: worked out from what's open.
 let raf=0;
 function sync(){cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{
  const vr=document.body.classList.contains('vr-on'),sheet=k=>{const el=document.getElementById(k);return el&&!el.hidden};
  const tab=vr?null:document.getElementById('scout')?'dex':sheet('lg')?'league':sheet('lb')?'me':view==='me'?'me':'home';
  nav.querySelectorAll('button').forEach(b=>{const on=b.dataset.tab===tab;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  gb.querySelectorAll('[data-game]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.game==='road')===vr)));
  const showPh=!vr&&view==='home',showPp=!vr&&view==='me';if(ph.hidden===showPh)ph.hidden=!showPh;if(pp.hidden===showPp)pp.hidden=!showPp;document.body.classList.toggle('ph-on',showPh||showPp);
 })}
 new MutationObserver(sync).observe(document.body,{childList:true,attributes:true,attributeFilter:['class']});
 new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
 document.addEventListener('ballclub-signed-in',sync);
 // Leaving the draft by any other route (a sheet's Draft links, the season ending) keeps the view honest.
 window.packHome=showHome;window.packDraft=showDraft;window.packProfile=showProfile;
 // Account changes (sign in, new name or picture) redraw the profile.
 document.addEventListener('ballclub-signed-in',()=>{if(view==='me')pp.innerHTML=profileHTML()});
 new MutationObserver(()=>{if(view==='me'&&!document.getElementById('acct')&&pp.dataset.stale){delete pp.dataset.stale;pp.innerHTML=profileHTML()}}).observe(document.body,{childList:true});
 document.addEventListener('click',e=>{if(e.target.closest?.('#acct'))pp.dataset.stale='1'},true);
 if(view==='home'){ph.innerHTML=homeHTML();wirePack()}else if(view==='me'){pp.innerHTML=profileHTML()}
 sync();setTimeout(()=>{if(view==='home'&&!document.querySelector('#phPack.dragging,#phPack.rip-complete')){ph.innerHTML=homeHTML();wirePack()}else if(view==='me')pp.innerHTML=profileHTML();sync()},1600);
 // Desktop header: add Scouting beside Records and League, and spell out the help button.
 const sc=document.createElement('button');sc.className='btn lbbtn';sc.id='scBtn';sc.textContent='Scouting';sc.onclick=()=>openScout();
 document.getElementById('settings').appendChild(sc);
 const how=document.getElementById('howBtn');if(how){how.textContent='How to play';how.setAttribute('aria-label','How to play')}
})();

/* Shiny spark: mark linked teammates on the field, explain the link, and flag cards that would link. */
(() => {
 const list=()=>run.size===16?FULL:STD;
 const baseRuns=(m,s)=>s.startsWith('RP')?m.rpR:slotRuns(m,s);
 const shinies=()=>list().filter(s=>run.slots[s]?.shiny).map(s=>run.slots[s]);
 function mark(){
  if(!run)return;
  const sp=sparkRuns(run.slots,list());
  document.querySelectorAll('#field .tag[data-slot],#pen .tag[data-slot]').forEach(t=>{
   const s=t.dataset.slot,m=run.slots[s],on=!!m&&sp.linked.includes(s);
   t.classList.toggle('spark',on);t.querySelector('.spark-pip')?.remove();
   if(!on)return;
   const gain=ovr99(baseRuns(m,s)+sp.each)-ovr99(baseRuns(m,s));
   const pip=document.createElement('i');pip.className='spark-pip';pip.textContent=gain>0?'+'+gain:'+';
   (t.querySelector('.tok')||t).appendChild(pip);t.setAttribute('aria-label',(t.getAttribute('aria-label')||'')+', shiny spark'+(gain>0?' plus '+gain:''));
  });
  let line=document.getElementById('sparkLine');const sh=shinies();
  if(!sh.length||run.result){line?.remove();return}
  if(!line){line=document.createElement('p');line.id='sparkLine';line.className='spark-line';document.getElementById('board').after(line)}
  const n=sp.linked.length,types=[...new Set(sh.flatMap(m=>m.types))].map(t=>t[0].toUpperCase()+t.slice(1)).join(' or ');
  line.innerHTML=`<b>Shiny spark</b> ${Math.min(n,SPARK_CAP)} of ${SPARK_CAP} links. `+(n>=SPARK_CAP?'Fully linked.':`Draft ${types} types to link more.`);
 }
 const prev=render;render=function(){const v=prev.apply(this,arguments);mark();return v};
 const card=tcardHTML;
 tcardHTML=function(m,mini){
  let html=card(m,mini);
  if(window.vrRendering||!run||run.result||Object.values(run.slots).some(x=>x.id===m.id))return html;
  let label='';
  if(m.shiny){const n=Object.values(run.slots).filter(x=>sparkLink(m,x)).length;label=n?`Spark: links ${Math.min(n,SPARK_CAP)} teammate${n===1?'':'s'}`:'Spark: lifts teammates that share its type'}
  else{const s=shinies().find(x=>sparkLink(x,m));if(s)label='Spark link with '+s.name.replace(/^Shiny /,'')}
  return label?html.replace(/(<div class="tc-art">[\s\S]*?<\/div>)/,`$1<div class="tc-spark">${label}</div>`):html;
 };
 mark();
})();
