/* One game mode: Packs with 16 players. Spin and the 11-player Quick mode were retired on Nov 11, 2026;
   their code stays in place but nothing on screen leads to it. */
store.set('pbc2-size','16');
if(mode!=='pack'||run.size!==16)setMode('pack');

/* v5 phase 1: label for the compact in-run header (mode and size switches are hidden mid-run on phones). */
(() => {
 const label=()=>{const s=document.querySelector('header.top');if(s&&run)s.dataset.run=run.week?'Weekly challenge':run.result?'Season complete':'Draft'};
 const prev=render;render=function(){const v=prev.apply(this,arguments);label();return v};label();
})();

/* Navigation (Dec 4, preview): two games, one frame. On phones a game switch sits at the top (Pack mode / Victory Road,
   your picture, ?). Pack mode has its own home and a bottom bar: Home · League · Scouting · Records. Victory Road keeps
   its own strip, so the bottom bar steps aside there. Desktop keeps the header buttons. */
(() => {
 const ic={dex:'<path fill-rule="evenodd" d="M5 2.5h11.500A2.500 2.500 0 0 1 19 5v14a2.500 2.500 0 0 1-2.500 2.500H5zM12 7a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zm0 2a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3zM7 16.500v1.500h9v-1.500z"/>',me:'<path d="M12 2.800a4.700 4.700 0 1 1 0 9.400 4.700 4.700 0 0 1 0-9.400zM3.500 21c.6-4.600 4-7.200 8.500-7.200s7.900 2.600 8.500 7.200z"/>',home:'<path d="M12 3.2 2.8 11h2.700v9.300h5V15h3v5.300h5V11h2.700z"/>',road:'<path d="M8.600 3h6.800L19 21H5z" opacity=".55"/><path d="M11.100 5.200h1.800v3.200h-1.800zM10.900 10.600h2.200v3.600h-2.200zM10.600 16.500h2.800V20h-2.800z"/>',draft:'<rect x="4.5" y="5" width="10" height="14" rx="1.6" transform="rotate(-10 9.5 12)" opacity=".55"/><rect x="9.5" y="4.5" width="10" height="14.5" rx="1.6" transform="rotate(8 14.5 12)"/>',league:'<path d="M5 2.5a1 1 0 0 1 1 1V4l14 4.6a.6.6 0 0 1 0 1.1L6 14.5V21a1 1 0 1 1-2 0V3.500a1 1 0 0 1 1-1z"/>',records:'<path d="M7 3h10v2h3v3a4 4 0 0 1-3.6 4A5 5 0 0 1 13 14.900V17h2.500a1.500 1.500 0 0 1 1.500 1.500V21H7v-2.500A1.500 1.500 0 0 1 8.500 17H11v-2.100A5 5 0 0 1 7.600 12 4 4 0 0 1 4 8V5h3zm0 4H6v1a2 2 0 0 0 1 1.700zm10 0v2.700A2 2 0 0 0 18 8V7z"/>',scout:'<path d="M9 2.500h6a1 1 0 0 1 1 1V4h1.500A1.500 1.500 0 0 1 19 5.500v14a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 5 19.500v-14A1.500 1.500 0 0 1 6.500 4H8v-.500a1 1 0 0 1 1-1zM8 9.250v1.500h8v-1.500zm0 3.500v1.500h8v-1.500zm0 3.500v1.500h5v-1.500z" fill-rule="evenodd"/>',help:'<path fill-rule="evenodd" d="M12 2.500a9.500 9.500 0 1 1 0 19 9.500 9.500 0 0 1 0-19zM6.300 5.900a7.600 7.600 0 0 1 0 12.200l.900 1a9 9 0 0 0 0-14.200zm11.400 0-.900-1a9 9 0 0 0 0 14.200l.900-1a7.600 7.600 0 0 1 0-12.200z"/>'};
 const tabs=[['home','Home'],['league','League'],['dex','Pokédex'],['me','Profile']];
 const nav=document.createElement('nav');nav.className='tabbar';nav.id='tabbar';nav.setAttribute('aria-label','Pack mode');
 nav.innerHTML=tabs.map(([k,l])=>`<button type="button" data-tab="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic[k]}</svg><span>${l}</span></button>`).join('');
 document.body.appendChild(nav);
 const gb=document.createElement('div');gb.className='gamebar';gb.id='gameBar';
 gb.innerHTML=`<div class="gb-sw" role="group" aria-label="Game"><button type="button" data-game="pack">Pack mode</button><button type="button" data-game="road">Victory Road</button></div><button type="button" class="gb-me" id="gbMe" aria-label="Your profile"></button><button type="button" class="gb-help" id="gbHelp" aria-label="How to play">?</button>`;
 document.body.appendChild(gb);
 const ph=document.createElement('div');ph.className='packhome';ph.id='packHome';ph.setAttribute('role','region');ph.setAttribute('aria-label','Pack mode home');ph.hidden=true;
 document.body.appendChild(ph);
 const pp=document.createElement('div');pp.className='packhome packpage';pp.id='profilePage';pp.setAttribute('role','region');pp.setAttribute('aria-label','Profile');pp.hidden=true;
 document.body.appendChild(pp);
 const closeSheets=()=>{document.querySelectorAll('.sheet').forEach(s=>{if(!s.hidden)s.querySelector('.sheet-top .btn')?.click()});document.getElementById('scClose')?.click();const lg=document.getElementById('lg');if(lg&&!lg.hidden)document.getElementById('lgClose')?.click()};
 const phone=()=>matchMedia('(max-width:999px)').matches;
 const json=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
 const escH=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 function homeHTML(){
  const picks=run?Object.keys(run.slots||{}).length:0,size=run?.size||16,done=!!run?.result,weekly=!!run?.week;
  const due=document.querySelector('#tabbar [data-tab=league]')?.classList.contains('due');
  let best=null;try{best=Clubhouse.read().boards?.['pack-16']}catch(e){}
  const leagues=json('pbc5-leagues',[]);
  const draftTitle=done?(weekly?'Weekly challenge done':'Season complete'):picks?(weekly?`Weekly challenge · pick ${picks + 1} of ${size}`:`Pick ${Math.min(picks+1,size)} of ${size}`):'Start a draft';
  const draftSub=done?'See how it went, or start a new draft.':picks?'Pick up where you left off.':'Open packs, keep one each time, fill all 16 spots. Then sim the season.';
  const draftBtn=done?'<button type="button" class="ph-cta" data-ph="results">See results</button><button type="button" class="ph-cta alt" data-ph="new">New draft</button>':`<button type="button" class="ph-cta" data-ph="draft">${picks?'Continue draft':'Start drafting'}</button>`;
  return `<div class="ph-in">
   <img class="ph-logo" src="logo.webp" alt="Pokémon Ballclub" width="720" height="508">
   <section class="ph-card ph-draft"><small>Pack draft · ${size} picks</small><b>${draftTitle}</b><span>${draftSub}</span><div class="ph-btns">${draftBtn}</div></section>
   <button type="button" class="ph-row${due?' due':''}" data-ph="league"><span><small>${due?'Weekly challenge · due':'Weekly challenge · played'}</small><b>Same packs for everyone. One try.</b></span><i aria-hidden="true">›</i></button>
   <button type="button" class="ph-row" data-ph="rivals"><span><small>Rival series</small><b>Best of 7 against a league mate</b></span><i aria-hidden="true">›</i></button>
   <button type="button" class="ph-row" data-ph="board"><span><small>Leaderboard</small><b>${best?.bestWins?`Your best: ${best.bestWins}–${162-best.bestWins}. See the top teams`:'See the top teams'}</b></span><i aria-hidden="true">›</i></button>
   <div class="ph-tiles">
    <button type="button" class="ph-tile" data-ph="league"><small>Leagues</small><b>${leagues.length||'Join one'}</b><span>${leagues.length?escH(leagues[0]?.name||'Your leagues'):'Play friends each week'}</span></button>
    <button type="button" class="ph-tile" data-ph="me"><small>Best season</small><b>${best?.bestWins?`${best.bestWins}–${162-best.bestWins}`:'—'}</b><span>${best?.seasons?`${best.seasons} season${best.seasons>1?'s':''} played`:'Finish a season'}</span></button>
   </div>
  </div>`;
 }
 // Profile: who you are, your records, then account settings. The Clubhouse moved here from Records.
 function profileHTML(){
  const A=window.Account,u=A?.user;
  const row=(lab,attr,sub='')=>`<button type="button" class="pf-row" ${attr}><span><b>${lab}</b>${sub?`<small>${sub}</small>`:''}</span><i aria-hidden="true">›</i></button>`;
  let club='';try{club=window.clubhouseHTML?.()||''}catch(e){}
  return `<div class="ph-in pf-in"><h1 class="pf-h">Profile</h1>${club}
   <button type="button" class="ph-row" data-pf="board"><span><small>Leaderboard</small><b>See where your best season ranks</b></span><i aria-hidden="true">›</i></button>
   <section class="pf-acct" aria-labelledby="pfAcctH"><h2 id="pfAcctH">Account</h2>${u?
    row('Profile Pokémon','data-acct="manage"','Pick the picture on your card')+row('Screen name','data-acct="name"',escH(u.name||''))+row('Password','data-pf="pass"')+row('Devices and sign out','data-acct="manage"','Your account screen')+`<button type="button" class="pf-row out" data-acct="out"><span><b>Sign out</b></span></button>`
    :row('Sign in','data-acct="open"','Keep your records on every device')+row('Create an account','data-pf="up"')}</section></div>`;
 }
 let view=sessionStorage.getItem('pbc-pview')||'home';
 const setView=v=>{view=v;try{sessionStorage.setItem('pbc-pview',v)}catch(e){}sync()};
 function showHome(){window.closeVR?.();closeSheets();ph.innerHTML=homeHTML();setView('home');ph.scrollTop=0}
 function showProfile(){window.closeVR?.();closeSheets();pp.innerHTML=profileHTML();setView('me');pp.scrollTop=0}
 function showBoard(){window.closeVR?.();document.getElementById('lbBtn').click();setTimeout(()=>{document.getElementById('recordsPublicTab')?.click();if(phone()){const t=document.getElementById('lbTitle');if(t)t.textContent='Leaderboard'}},0)}
 function showRivals(){document.getElementById('lgBtn').click();setTimeout(()=>document.querySelector('#lg [data-tab=rivals]')?.click(),60)}
 function showDraft(){window.closeVR?.();closeSheets();setView('draft');scrollTo({top:0})}
 ph.addEventListener('click',e=>{const b=e.target.closest('[data-ph]');if(!b)return;const k=b.dataset.ph;
  if(k==='draft'||k==='results')showDraft();
  else if(k==='new'){if(typeof newRun==='function')newRun();showDraft()}
  else if(k==='league')document.getElementById('lgBtn').click();
  else if(k==='me')showProfile();
  else if(k==='rivals')showRivals();
  else if(k==='board')showBoard()});
 pp.addEventListener('click',e=>{const t=e.target.closest('[data-ctile=dex]');if(t){e.stopPropagation();e.preventDefault();go.dex();return}
  const b=e.target.closest('[data-pf]');if(!b)return;const k=b.dataset.pf,A=window.Account;
  if(k==='board')showBoard();else if(k==='pass')A?.open('pass');else if(k==='up')A?.open('up')},true);
 const go={home:showHome,league:()=>{window.closeVR?.();closeSheets();document.getElementById('lgBtn').click()},dex:()=>{window.closeVR?.();closeSheets();openScout()},me:showProfile};
 nav.onclick=e=>{const b=e.target.closest('button');if(!b)return;go[b.dataset.tab]()};
 gb.addEventListener('click',e=>{const b=e.target.closest('[data-game]');if(!b)return;if(b.dataset.game==='road')window.openVR?.();else showHome()});
 document.getElementById('gbMe').onclick=()=>showProfile();
 document.getElementById('gbHelp').onclick=()=>document.getElementById('howBtn').click();
 // Which tab and game are lit, and whether the home page shows: worked out from what's open.
 let raf=0;
 function sync(){cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{
  const vr=document.body.classList.contains('vr-on'),sheet=k=>{const el=document.getElementById(k);return el&&!el.hidden};
  const tab=vr?null:document.getElementById('scout')?'dex':sheet('lg')?'league':sheet('lb')?(view==='me'?'me':'home'):view==='home'?'home':view==='me'?'me':null;
  nav.querySelectorAll('button').forEach(b=>{const on=b.dataset.tab===tab;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  gb.querySelectorAll('[data-game]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.game==='road')===vr)));
  const showPh=!vr&&view==='home',showPp=!vr&&view==='me';if(ph.hidden===showPh)ph.hidden=!showPh;if(pp.hidden===showPp)pp.hidden=!showPp;document.body.classList.toggle('ph-on',showPh||showPp);
  const A=window.Account,n=A?.avatar?.()||(typeof favoriteMon==='function'?favoriteMon():null)||25,me=document.getElementById('gbMe'),want=A?.user?`<img src="${SPRITE_URL(n)}" alt="">`:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>';
  if(me.dataset.k!==want){me.innerHTML=want;me.dataset.k=want}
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
 if(view==='home'){ph.innerHTML=homeHTML()}else if(view==='me'){pp.innerHTML=profileHTML()}
 sync();setTimeout(()=>{if(view==='home')ph.innerHTML=homeHTML();else if(view==='me')pp.innerHTML=profileHTML();sync()},1600);
 // While drafting, the bar stays out of the way behind a menu button in the header.
 const menu=document.createElement('button');menu.type='button';menu.className='btn menu-btn';menu.id='menuBtn';menu.setAttribute('aria-label','Menu');menu.setAttribute('aria-expanded','false');
 menu.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
 document.querySelector('header.top').appendChild(menu);
 menu.onclick=()=>{const on=document.body.classList.toggle('nav-open');menu.setAttribute('aria-expanded',on)};
 document.addEventListener('click',e=>{if(document.body.classList.contains('nav-open')&&!e.target.closest('#menuBtn')){document.body.classList.remove('nav-open');menu.setAttribute('aria-expanded','false')}});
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
