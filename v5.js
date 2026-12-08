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
   Pack mode has a bottom bar: League · Scouting · Draft · Records · Clubhouse, and each thing lives in one place.
   Victory Road keeps its own strip, so the bottom bar steps aside there. On desktop the same pieces make one header across
   the top: logo, game switch, the Pack mode tabs and ?. */
(() => {
 const ic={dex:'<path fill-rule="evenodd" d="M5 2.5h11.500A2.500 2.500 0 0 1 19 5v14a2.500 2.500 0 0 1-2.500 2.500H5zM12 7a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zm0 2a1.500 1.500 0 1 1 0 3 1.500 1.500 0 0 1 0-3zM7 16.500v1.500h9v-1.500z"/>',me:'<path d="M12 2.800a4.700 4.700 0 1 1 0 9.400 4.700 4.700 0 0 1 0-9.400zM3.500 21c.6-4.600 4-7.200 8.500-7.200s7.900 2.600 8.500 7.200z"/>',home:'<path d="M12 3.2 2.8 11h2.700v9.300h5V15h3v5.300h5V11h2.700z"/>',road:'<path d="M8.600 3h6.800L19 21H5z" opacity=".55"/><path d="M11.100 5.200h1.800v3.200h-1.800zM10.900 10.600h2.200v3.600h-2.200zM10.600 16.500h2.800V20h-2.800z"/>',draft:'<rect x="4.5" y="5" width="10" height="14" rx="1.6" transform="rotate(-10 9.5 12)" opacity=".55"/><rect x="9.5" y="4.5" width="10" height="14.5" rx="1.6" transform="rotate(8 14.5 12)"/>',league:'<path d="M5 2.5a1 1 0 0 1 1 1V4l14 4.6a.6.6 0 0 1 0 1.1L6 14.5V21a1 1 0 1 1-2 0V3.500a1 1 0 0 1 1-1z"/>',records:'<path d="M7 3h10v2h3v3a4 4 0 0 1-3.6 4A5 5 0 0 1 13 14.900V17h2.500a1.500 1.500 0 0 1 1.500 1.500V21H7v-2.500A1.500 1.500 0 0 1 8.500 17H11v-2.100A5 5 0 0 1 7.600 12 4 4 0 0 1 4 8V5h3zm0 4H6v1a2 2 0 0 0 1 1.700zm10 0v2.700A2 2 0 0 0 18 8V7z"/>',scout:'<path d="M9 2.500h6a1 1 0 0 1 1 1V4h1.500A1.500 1.500 0 0 1 19 5.500v14a1.500 1.500 0 0 1-1.500 1.500h-11A1.500 1.500 0 0 1 5 19.500v-14A1.500 1.500 0 0 1 6.500 4H8v-.500a1 1 0 0 1 1-1zM8 9.250v1.500h8v-1.500zm0 3.500v1.500h8v-1.500zm0 3.500v1.500h5v-1.500z" fill-rule="evenodd"/>',help:'<path fill-rule="evenodd" d="M12 2.500a9.500 9.500 0 1 1 0 19 9.500 9.500 0 0 1 0-19zM6.300 5.900a7.600 7.600 0 0 1 0 12.200l.900 1a9 9 0 0 0 0-14.200zm11.400 0-.900-1a9 9 0 0 0 0 14.200l.900-1a7.600 7.600 0 0 1 0-12.200z"/>'};
 const tabs=[['league','League'],['scout','Scouting'],['home','Draft'],['records','Records'],['me','Clubhouse']];
 const nav=document.createElement('nav');nav.className='tabbar';nav.id='tabbar';nav.setAttribute('aria-label','Pack mode');
 ic.draft='<path fill-rule="evenodd" d="M5.500 2h13v3.200l-1.200 1.300v11l1.200 1.300V22h-13v-3.200l1.200-1.300v-11L5.500 5.200zM12 8.800a3.200 3.200 0 1 0 0 6.400 3.200 3.200 0 0 0 0-6.400zm0 1.900a1.300 1.300 0 1 1 0 2.600 1.300 1.300 0 0 1 0-2.600z"/>';
 nav.innerHTML=tabs.map(([k,l])=>`<button type="button" data-tab="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic[k==='home'?'draft':k]}</svg><span>${l}</span></button>`).join('');
 document.body.appendChild(nav);
 const gb=document.createElement('div');gb.className='gamebar';gb.id='gameBar';
 gb.innerHTML=`<button type="button" class="gb-logo" aria-label="Pokémon Ballclub: back to the draft"><img src="logo.webp" alt="" width="720" height="508"></button><div class="gb-sw" role="group" aria-label="Game"><button type="button" data-game="pack">Pack mode</button><button type="button" data-game="road">Victory Road</button></div><button type="button" class="gb-help" id="gbHelp" aria-label="How to play">?</button>`;
 document.body.appendChild(gb);
 // Desktop: the tabs sit in the header between the game switch and ?. Phones keep them as the bottom bar.
 const deskMQ=matchMedia('(min-width:1000px)');
 const placeNav=()=>{if(deskMQ.matches){if(nav.parentElement!==gb)gb.insertBefore(nav,gb.querySelector('.gb-help'))}else if(nav.parentElement!==document.body)document.body.appendChild(nav)};
 deskMQ.addEventListener?.('change',placeNav);placeNav();
 const pp=document.createElement('div');pp.className='packhome packpage';pp.id='profilePage';pp.setAttribute('role','region');pp.setAttribute('aria-label','Clubhouse');pp.hidden=true;
 document.body.appendChild(pp);
 const closeSheets=()=>{document.querySelectorAll('.sheet').forEach(s=>{if(!s.hidden)s.querySelector('.sheet-top .btn')?.click()});document.getElementById('scClose')?.click();const lg=document.getElementById('lg');if(lg&&!lg.hidden)document.getElementById('lgClose')?.click()};
 // Clubhouse (Dec 4): My Clubhouse and Profile in one page. Your card and records and the full Pokédex; the gear opens your account.
 const GEAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.4 13a6.6 6.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a6.4 6.4 0 0 0-1.7-1L14 3.5h-4l-.4 2.5a6.4 6.4 0 0 0-1.7 1l-2.4-1-2 3.4L5.6 11a6.6 6.6 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a6.4 6.4 0 0 0 1.7 1l.4 2.5h4l.4-2.5a6.4 6.4 0 0 0 1.7-1l2.4 1 2-3.4zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>';
 function profileHTML(){
  const u=window.Account?.user;
  let club='',dex='';try{club=window.clubhouseHTML?.({profile:true})||''}catch(e){}
  try{dex=(window.collectionHTML?.()||'').replace('<details ','<details open ')}catch(e){}
  const acct=u?`<button type="button" class="pf-gear" data-acct="manage" aria-label="Account settings">${GEAR}</button>`:'<button type="button" class="pf-gear pf-in-btn" data-acct="open">Sign in</button>';
  return `<div class="ph-in pf-in"><div class="pf-hd"><h1 class="pf-h">Clubhouse</h1>${acct}</div>${club}${dex?`<section class="pf-dex" aria-label="Pokédex">${dex}</section>`:''}</div>`;
 }
 // The Draft tab is the draft screen itself; the Clubhouse is the one page that sits over it.
 let view=sessionStorage.getItem('pbc-pview')==='me'?'me':'draft';
 const setView=v=>{view=v;try{sessionStorage.setItem('pbc-pview',v)}catch(e){}sync()};
 function showProfile(){window.closeVR?.();closeSheets();pp.innerHTML=profileHTML();setView('me');pp.scrollTop=0}
 // Records: the leaderboard (the Clubhouse has its own tab on phones), opened as a page.
 function showRecords(){window.closeVR?.();closeSheets();if(view==='me')setView('draft');document.getElementById('lbBtn').click()}
 function showDraft(){window.closeVR?.();closeSheets();setView('draft');scrollTo({top:0})}
 const go={home:showDraft,league:()=>{window.closeVR?.();closeSheets();document.getElementById('lgBtn').click()},scout:()=>{window.closeVR?.();closeSheets();openScout()},records:showRecords,me:showProfile};
 nav.onclick=e=>{const b=e.target.closest('button');if(!b)return;window.setGameBarHidden?.(false);go[b.dataset.tab]()};
 gb.addEventListener('click',e=>{const b=e.target.closest('[data-game]');if(!b)return;window.setGameBarHidden?.(false);if(b.dataset.game==='road'){closeSheets();window.openVR?.()}else showDraft()});
  document.getElementById('gbHelp').onclick=()=>document.getElementById('howBtn').click();
 gb.querySelector('.gb-logo').onclick=()=>{window.setGameBarHidden?.(false);showDraft()};
 // Which tab and game are lit, and whether Profile shows: worked out from what's open.
 let raf=0;
 function sync(){cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{
  const vr=document.body.classList.contains('vr-on'),sheet=k=>{const el=document.getElementById(k);return el&&!el.hidden};
  const tab=vr?null:document.getElementById('scout')?'scout':sheet('lg')?'league':sheet('lb')?'records':view==='me'?'me':'home';
  nav.querySelectorAll('button').forEach(b=>{const on=b.dataset.tab===tab;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  gb.querySelectorAll('[data-game]').forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.game==='road')===vr)));
  // Phones: the game bar only lives on each game's home screen (the Draft, and Victory Road's Home). Elsewhere it's gone
  // and the screen starts at the top (body.gb-away).
  const vrHome=vr&&!!document.querySelector('#vr .vr-home')&&!document.querySelector('#vr :is(.vr-ep,.vr-gp,.vr-fs,.vr-cs,.vr-open)');
  const away=vr?!vrHome:tab!=='home';
  if(document.body.classList.contains('gb-away')!==away){if(away)window.setGameBarHidden?.(false);document.body.classList.toggle('gb-away',away)}
  const showPp=!vr&&view==='me';if(pp.hidden===showPp)pp.hidden=!showPp;document.body.classList.toggle('ph-on',showPp);
 })}
 // The game bar slides away while you scroll down and comes back as soon as you scroll up (phones), on every screen:
 // the draft (the page scrolls) and the tabs and Victory Road (each scrolls inside its own panel; body.gb-off lets the
 // panels grow into the bar's space). It always shows near the top of whatever you're looking at, and on a tab switch.
 {let lastY=scrollY,run=0,hold=0,hider=null;const seen=new WeakMap();
  // Screens never change size mid-scroll (that made them lurch). Hiding: the screen jumps to full height but is held 58px
  // down (gb-slide, no transition), then glides up. Showing: it glides back down while still full height, then settles
  // at its normal top. Only translate animates, so scrolling stays smooth.
  let gen=0;
  const B=document.body,settle=()=>{B.classList.add('gb-instant');B.classList.remove('gb-off','gb-slide');void B.offsetHeight;B.classList.remove('gb-instant')};
  const setHidden=on=>{
   if(!on){run=0;hider=null}
   if(on===gb.classList.contains('gb-hide'))return;
   const g=++gen;gb.classList.toggle('gb-hide',on);
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){B.classList.toggle('gb-off',on);B.classList.remove('gb-slide');return}
   if(on){
    if(!B.classList.contains('gb-off')){B.classList.add('gb-instant','gb-off','gb-slide');void B.offsetHeight;B.classList.remove('gb-instant')}
    requestAnimationFrame(()=>{if(g===gen)B.classList.remove('gb-slide')});
   }else{
    B.classList.add('gb-slide');
    setTimeout(()=>{if(g===gen)settle()},240);
   }
  };
  window.setGameBarHidden=setHidden;
  // The game's own scrolls (to the next pack after a pick) line things up under the bar, so it stays out for those.
  window.showGameBar=(ms=900)=>{setHidden(false);hold=performance.now()+ms};
  const step=(d,y,el,end=1e9)=>{
   if(performance.now()<hold||B.classList.contains('gb-away'))return;
   if(y<40){setHidden(false);return}
   if(!d)return;
   if((d>0)!==(run>0))run=0;run+=d;
   if(run>24){if(end>80){setHidden(true);hider=el||null}}else if(run<-24)setHidden(false);
  };
  const phoneUI=()=>matchMedia('(max-width:999px)').matches,inVR=()=>document.body.classList.contains('vr-on');
  addEventListener('scroll',()=>{
   const max=Math.max(0,document.documentElement.scrollHeight-innerHeight),y=Math.min(Math.max(0,scrollY),max),d=y-lastY;lastY=y;
   if(inVR()||!phoneUI()||nav.querySelector('.on')?.dataset.tab!=='home')return;
   step(d,y);
  },{passive:true});
  document.addEventListener('scroll',e=>{
   const el=e.target;if(!(el instanceof Element)||!phoneUI())return;
   // Only whole screens count: not sideways rows (cards, chips) or small boxes that scroll inside a page (the Pokédex grid).
   if(el.clientHeight<innerHeight*.6)return;
   const max=el.scrollHeight-el.clientHeight,y=Math.min(Math.max(0,el.scrollTop),max),prev=seen.has(el)?seen.get(el):y;seen.set(el,y);
   if(y===prev)return;
   // Near the end of a list the bar stays put: growing the screen there would make the list bounce.
   step(y-prev,y,el,max-y);
  },{passive:true,capture:true});
  // A new screen starts at its top, so the bar comes back when the panel that hid it goes away or resets.
  new MutationObserver(()=>{if(hider&&gb.classList.contains('gb-hide')&&(!hider.isConnected||hider.scrollTop<40))setHidden(false)}).observe(document.body,{childList:true,subtree:true});
 }
 new MutationObserver(sync).observe(document.body,{childList:true,attributes:true,attributeFilter:['class']});
 new MutationObserver(()=>{if(document.body.classList.contains('vr-on'))sync()}).observe(document.body,{childList:true,subtree:true});
 new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
 document.addEventListener('ballclub-signed-in',sync);
 // Leaving the draft by any other route (a sheet's Draft links, the season ending) keeps the view honest.
 window.packHome=showDraft;window.packDraft=showDraft;window.packProfile=showProfile;
 // Account changes (sign in, new name or picture) and synced records redraw the Clubhouse.
 document.addEventListener('pbc-vr-synced',()=>{if(view==='me'&&!document.getElementById('acct'))pp.innerHTML=profileHTML()});
 document.addEventListener('ballclub-signed-in',()=>{if(view==='me')pp.innerHTML=profileHTML()});
 new MutationObserver(()=>{if(view==='me'&&!document.getElementById('acct')&&pp.dataset.stale){delete pp.dataset.stale;pp.innerHTML=profileHTML()}}).observe(document.body,{childList:true});
 document.addEventListener('click',e=>{if(e.target.closest?.('#acct'))pp.dataset.stale='1'},true);
 if(view==='me')pp.innerHTML=profileHTML();
 sync();setTimeout(()=>{if(view==='me')pp.innerHTML=profileHTML();sync()},1600);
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
  return label?html.replace(/(<div class="tc-art">[\s\S]*?)(<\/div>)/,`$1<span class="tc-spark${mini?' ico':''}" title="${label}" aria-label="${label}">${window.cardNoteIcon?.('spark')||''}${mini?'':`<b>${label}</b>`}</span>$2`):html;
 };
 mark();
})();
