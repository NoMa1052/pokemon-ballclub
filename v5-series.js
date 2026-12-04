/* v5: rival series. A best of 7 against any posted team that you watch and manage:
   pick your starter, see every at-bat on the diamond, and decide when to go to the bullpen. */
(() => {
 const $=id=>document.getElementById(id);
 const KEY='pbc5-rivals',SITE='pokemon-ballclub.vercel.app';
 const ready=()=>run&&run.size===16&&FULL.every(s=>run.slots[s]);
 // Your series team: the 16-player team on screen, or the last one you finished a season with.
 const LAST='pbc5-last16';
 function remember(){if(run?.result&&ready()){store.set(LAST,JSON.stringify(FULL.map(s=>run.slots[s].id)));if(run.submitted?.team)store.set(LAST+'-name',run.submitted.team)}}
 const SERIES_URL=LB_URL.replace(/ballclub_scores$/,'ballclub_series');
 const myName=()=>{remember();return (ready()&&run.submitted?.team)||store.get(LAST+'-name')||''};
 const slotsOf=ids=>{if(!Array.isArray(ids)||ids.length!==16)return null;const o=Object.fromEntries(ids.map((id,i)=>[FULL[i],BYID.get(id)]));return FULL.every(s=>o[s])?o:null};
 function team(){
  if(ready())return run.slots;
  try{const ids=JSON.parse(store.get(LAST)||'null');if(Array.isArray(ids)&&ids.length===16){const o=Object.fromEntries(ids.map((id,i)=>[FULL[i],BYID.get(id)]));if(FULL.every(s=>o[s]))return o}}catch(e){}
  return null;
 }
 const book=()=>{try{return JSON.parse(store.get(KEY)||'{}')||{}}catch(e){return{}}};
 const short=m=>m.name.replace(/^Shiny /,'');
 const ord=n=>n+(n%10===1&&n!==11?'st':n%10===2&&n!==12?'nd':n%10===3&&n!==13?'rd':'th');
 const ip=o=>Math.floor(o/3)+(o%3?'.'+o%3:'');
 const me=()=>deviceId().slice(0,16);
 const opponent=(row,code)=>({...row,league:code&&row.leagues?.includes(code)?code:null});

 window.rivalSeriesButton=(x,exhibition)=>x.device===me()?'':`<button type="button" class="btn rival-btn"${team()?'':' disabled'}>${team()?(exhibition?'Exhibition: play a best of 7':'Play a best of 7 against this club'):'Finish a 16-player season to play this club'}</button>`;
 window.wireRivalSeries=(root,rows,league)=>{const theirs=rows.filter(x=>x.device!==me()).map(x=>opponent(x,league));root.querySelectorAll('.rival-btn').forEach((b,i)=>b.onclick=()=>{if(theirs[i]&&team())start(theirs[i])})};
 window.rivalriesHTML=()=>{
  const list=Object.values(book()).filter(x=>x&&x.team).sort((a,b)=>b.last-a.last).slice(0,8);
  return `<section class="records-rivals"><h3>Rival series</h3>${list.length?`<ul>${list.map(x=>`<li><span>${esc(x.team)}</span><b class="${x.w>x.l?'up':x.w<x.l?'down':''}">${x.w}–${x.l}</b></li>`).join('')}</ul><p class="hint">Series won and lost against each club.</p>`:'<p class="hint">Play any posted club in a best of 7. Your series records show up here.</p>'}<button type="button" class="btn rival-pick" onclick="pickRival()">Pick a rival</button></section>`;
 };

 let S=null,timer=0,seriesFrom=null;
 window.playGymSeries=(rival,opts)=>start(rival,opts);
 const HOME=[true,true,false,false,false,true,true];
 function start(rival,opts){
  stop();
  // Victory Road passes ready-made clubs (with chemistry applied) as slots.
  const them=rival.slots||Object.fromEntries(rival.roster.map((id,i)=>[FULL[i],BYID.get(id)]).filter(x=>x[1]));
  const mineSlots=rival.mySlots||(rival.myRoster?slotsOf(rival.myRoster):team());if(!mineSlots)return;
  S={rival,opts:opts||null,need:opts?.bestOf?Math.ceil(opts.bestOf/2):4,mine:Ballgame.club(mineSlots,'Your club'),theirs:Ballgame.club(them,rival.team),r:rngFrom((Math.random()*2**32)>>>0),no:0,w:0,l:0,results:[],game:null,fast:false,auto:false,asked:'',saved:false};
  // Picking a series back up after a refresh: games already played count, the interrupted game starts over.
  const rs=opts?.resume;
  if(rs){Object.assign(S,{no:rs.no||0,w:rs.w||0,l:rs.l||0,results:(rs.results||[]).slice(),box:rs.box||undefined,engaged:rs.engaged||{},clutch:rs.clutch||[]});
   for(const b of S.mine.order)if(rs.ser?.[b.m.id])Object.assign(b.ser,rs.ser[b.m.id])}
  shell();
  if(S.w>=S.need||S.l>=S.need)return end();
  pre();
 }
 function shell(){
  let el=$('series');
  if(!el){seriesFrom=document.activeElement;el=document.createElement('div');el.id='series';el.className='bg';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Rival series');document.body.appendChild(el);
   el.addEventListener('keydown',e=>{if(e.key==='Escape')leave()})}
  el.innerHTML=`<div class="bg-in"><header class="bg-top"><span>${esc(S?.opts?.title||'Rival series · Best of 7')}</span><button type="button" class="btn" id="bgClose">Leave</button></header><div class="bg-series" id="bgSeries" hidden></div><div class="bg-stage" id="bgStage"></div></div>`;
  $('bgClose').onclick=leave;
  el.classList.toggle('gv',!!S?.opts?.park);
  document.documentElement.classList.add('lg-lock');
  document.querySelectorAll('.sheet').forEach(s=>{if(!s.hidden)s.hidden=true});
 }
 // ---------- choosing a rival ----------
 let pickToken=0;
 window.pickRival=async function(leagueCode,rivalKey){
  if(typeof leagueCode!=='string')leagueCode=null;
  stop();S=null;shell();
  const stage=$('bgStage'),my=++pickToken;
  if(!team()&&!leagueCode){stage.innerHTML='<div class="bg-pre"><h3>Pick a rival</h3><p class="hint">Finish a season with a 16-player team first. That team plays the series.</p></div>';return}
  stage.innerHTML='<div class="bg-pre"><h3>Pick a rival</h3><p class="hint">Loading clubs…</p></div>';
  let leagues=[];try{leagues=(JSON.parse(store.get('pbc5-leagues')||'[]')||[]).filter(x=>x&&window.leagueCodes?.().includes(x.code))}catch(e){}
  if(leagueCode)leagues=leagues.filter(l=>l.code===leagueCode);
  const get=async q=>{const r=await fetch(`${LB_URL}?select=team,wins,grade,roster,device,created_at,week,leagues,league_players&mode=eq.pack&size=eq.16${q}&order=wins.desc,created_at.asc&limit=120`,{headers:lbHead()});if(!r.ok)throw 0;return r.json()};
  const best=(rows,code)=>{const seen=new Set();return rows.filter(x=>{
   const key=x.league_players?.[code]?.key||x.device;
   if((typeof isMyDevice==='function'?isMyDevice(x.device):x.device===me())||!Array.isArray(x.roster)||x.roster.length!==16||seen.has(key))return false;
   seen.add(key);return true;
  })};
  // In a league, your side is your most recent weekly team there, whatever you played since.
  const weeklyMine={};
  const myWeekly=async code=>{try{const r=await fetch(`${LB_URL}?select=team,roster,device,week&mode=eq.pack&size=eq.16&week=not.is.null&leagues=cs.%7B${code}%7D&order=created_at.desc&limit=600`,{headers:lbHead()});if(!r.ok)return null;
   return (await r.json()).find(x=>(typeof isMyDevice==='function'?isMyDevice(x.device):x.device===me())&&slotsOf(x.roster))||null}catch(e){return null}};
  let groups;
  // League rivals play the team they posted for the same week as your league team (the one on that week's
  // standings), not their best team from any week. League mates with no team that week are listed as not played yet.
  const who=(x,code)=>x.league_players?.[code]?.key||x.device;
  try{groups=await Promise.all([...leagues.map(async l=>{const lc='&leagues=cs.%7B'+l.code+'%7D';const [rows,w]=await Promise.all([get('&week=not.is.null'+lc),myWeekly(l.code)]);weeklyMine[l.code]=w;
   if(!w?.week)return [l.name,best(rows,l.code),l.code,[]];
   const pool=best(await get('&week=eq.'+encodeURIComponent(w.week)+lc),l.code),inPool=new Set(pool.map(x=>who(x,l.code)));
   return [l.name,pool,l.code,best(rows,l.code).filter(x=>!inPool.has(who(x,l.code)))]}),...(leagueCode?[]:[(async()=>['Exhibition · top clubs',best(await get('')).slice(0,12),null])()])])}
  catch(e){if(my===pickToken&&$('bgStage'))stage.innerHTML='<div class="bg-pre"><h3>Pick a rival</h3><p class="hint">Couldn\'t reach the leaderboard. Check your connection and try again.</p><button type="button" class="btn" id="bgRetry">Try again</button></div>';const retry=$('bgRetry');if(retry&&my===pickToken)retry.onclick=()=>pickRival(leagueCode);return}
  if(my!==pickToken||!$('bgStage'))return;
  const recs=book(),flat=[],keys=[];
  const html=(leagues.length?'':'<p class="bg-noleague">Join a league to play series that count. <button type="button" class="btn" onclick="document.getElementById(\'bgClose\').click();document.getElementById(\'lgBtn\').click()">Open League</button></p>')+groups.map(([name,rows,code,missing=[]])=>{
   const counts=code&&weeklyMine[code],wk=counts?.week?.match(/W(\d+)/)?.[1];
   const away=missing.length?`<p class="hint bg-away">Not played Week ${+wk} yet: ${missing.map(x=>esc(x.league_players?.[code]?.name||x.team)).join(', ')}</p>`:'';
   if(!rows.length&&code&&missing.length)return `<h4>${esc(name)}</h4><p class="hint">Nobody else has a Week ${+wk} team yet, so there's no one to play this week.</p>${away}`;
   if(!rows.length)return code?`<h4>${esc(name)}</h4><p class="hint">Nobody else in this league has posted a team yet. Send them the code.</p>`:'';
   const note=!code?'<p class="hint">Just for fun. These results are not posted anywhere.</p>':counts?`<p class="bg-you">You play as <b>${esc(counts.team)}</b>, your ${wk?'Week '+(+wk)+' ':''}league team.</p>`:team()?'<p class="bg-exh">You don\'t have a weekly team in this league yet, so these play as exhibitions with your last finished team and won\'t count. Play the weekly challenge to get a league team.</p>':'<p class="bg-exh">Play the weekly challenge to get a league team, then come back for a series.</p>';
   if(code&&!counts&&!team())return `<h4>${esc(name)}</h4>${note}`;
   return `<h4>${esc(name)}</h4>${note}<ul class="bg-rivals">${rows.map(x=>{const i=flat.push(counts?{...opponent(x,code),myTeam:counts.team,myRoster:counts.roster}:opponent(x,null))-1;keys[i]=code?(x.league_players?.[code]?.key||'device:'+x.device):null;const r=recs[x.device+'|'+x.team];return `<li><button type="button" data-i="${i}"><span><b>${esc(x.league_players?.[code]?.name||x.team)}</b><small>${x.league_players?.[code]?.name?esc(x.team)+' · ':''}${x.wins}–${162-x.wins} · ${esc(x.grade)}${r?` · you are ${r.w}–${r.l} in series`:''}</small></span><em>Play</em></button></li>`}).join('')}</ul>${away}`}).join('');
  stage.innerHTML=`<div class="bg-pre bg-choose"><h3>Pick a rival</h3><p class="hint">${leagueCode&&weeklyMine[leagueCode]?'Best of 7 between league teams. The result posts to your league.':'Your last finished team plays a best of 7. League series post to your league; exhibitions don\'t.'}</p>${html||'<p class="hint">No clubs to play yet.</p>'}</div>`;
  stage.querySelectorAll('.bg-rivals button').forEach(b=>b.onclick=()=>start(flat[+b.dataset.i]));
  // Rematch from the league page: start right away against that player's best league team.
  if(rivalKey&&weeklyMine[leagueCode]){const i=keys.indexOf(rivalKey);if(i>=0)start(flat[i])}
 };
 function stop(){clearTimeout(timer);timer=0}
 function leave(){
  stop();pickToken++;$('series')?.remove();S=null;
  // The League underneath still owns the scroll lock.
  const underneath=[...document.querySelectorAll('.bg,.sr')].some(el=>!el.hidden&&getComputedStyle(el).display!=='none');
  document.documentElement.classList.toggle('lg-lock',underneath);
  if(seriesFrom?.isConnected&&!seriesFrom.disabled)seriesFrom.focus({preventScroll:true});
  seriesFrom=null;
 }
 const pips=n=>Array.from({length:S?.need||4},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('');
 function strip(){
  $('bgSeries').innerHTML=`<div class="bg-club me"><b>Your club</b><span class="bg-pips" aria-hidden="true">${pips(S.w)}</span></div><strong aria-label="Series ${S.w} to ${S.l}">${S.w}–${S.l}</strong><div class="bg-club"><b>${esc(S.rival.team)}</b><span class="bg-pips" aria-hidden="true">${pips(S.l)}</span></div>`;
 }
 // Their manager runs a four-man rotation, so you see the ace again in game 5.
 const theirStarter=()=>S.theirs.rot[S.no%4];

 // ---------- before the game ----------
 function pre(){
  stop();$('bgSeries').hidden=false;strip();
  const no=S.no,home=(S.opts?.home||HOME)[no],ts=theirStarter(),avail=S.mine.rot.map(p=>Ballgame.rested(p,no));
  let pick=S.mine.rot.findIndex((p,i)=>avail[i]);
  S.mine.rot.forEach((p,i)=>{if(avail[i]&&posOvr(p.m,'SP1')>posOvr(S.mine.rot[pick].m,'SP1'))pick=i});
  const draw=()=>{
   $('bgStage').innerHTML=`<div class="bg-pre">${S.opts?.park?`<div class="gv-prepark" style="background-image:url(${S.opts.park})" aria-hidden="true"></div>`:''}<h3>Game ${no+1}<small>${home?'At your park':'On the road'}</small></h3>
    <p class="bg-them">They start <b>${esc(short(ts.m))}</b><em>SP ${posOvr(ts.m,'SP1')}</em></p>
    <h4 id="bgPickH">Who gets the ball?</h4>
    <div class="bg-pick" role="radiogroup" aria-labelledby="bgPickH">${S.mine.rot.map((p,i)=>`<button type="button" role="radio" aria-checked="${i===pick}" data-i="${i}"${avail[i]?'':' disabled'}>${tok(p.m)}<b>${esc(short(p.m))}</b><em>${posOvr(p.m,'SP1')}</em><small>${avail[i]?'Rested':'Started game '+(p.lastStart+1)}</small></button>`).join('')}</div>
    <label class="bg-auto"><input type="checkbox" id="bgAuto"${S.auto?' checked':''}> Let my coaches make the pitching changes</label>
    ${S.opts?.clutch?`<p class="bg-bonus">You get at least 2 at-bats and a pitching turn every game, and you can take over any at-bat. Playing it out earns <b>+50% XP</b>.</p>`:''}
    <button type="button" class="btn primary bg-go" id="bgGo">Play ball</button>
    ${no?`<button type="button" class="btn quiet bg-sim" id="bgSim">Sim the rest of the series</button>`:''}</div>`;
   $('bgStage').querySelectorAll('.bg-pick button').forEach(b=>b.onclick=()=>{pick=+b.dataset.i;draw()});
   $('bgAuto').onchange=e=>{S.auto=e.target.checked};
   $('bgGo').onclick=()=>play(pick);
   if($('bgSim'))$('bgSim').onclick=()=>{S.auto=true;while(S.w<S.need&&S.l<S.need){const a=S.mine.rot.map((p,i)=>Ballgame.rested(p,S.no)?i:-1).filter(i=>i>=0);newGame(a[0]);finishGame(true);if(S.w<S.need&&S.l<S.need)S.no++}end()};
  };
  draw();$('bgGo').focus({preventScroll:true});
 }
 function newGame(pick){
  const home=(S.opts?.home||HOME)[S.no],mine=S.mine.rot[pick],theirs=theirStarter();
  S.side=home?1:0;
  // Victory Road: middle relief is a real Pokémon (a rotation arm who isn't starting today), so every pitcher
  // has a face on the mound and in your turns at the plate.
  if(S.opts?.clutch)for(const [T,sp] of [[S.mine,mine],[S.theirs,theirs]]){const alt=(T.rot||[]).filter(a=>a!==sp&&a.m?.num);if(alt.length)T.mid=alt[alt.length-1]}
  S.game=home?Ballgame.create(S.theirs,S.mine,S.r,S.no,[theirs,mine]):Ballgame.create(S.mine,S.theirs,S.r,S.no,[mine,theirs]);
  S.asked='';S.feed=[];S.myStarter=mine;
 }
 function finishGame(silent){
  const g=S.game;
  while(!g.done){Ballgame.autoManage(g,0);Ballgame.autoManage(g,1);Ballgame.step(g)}
  const won=g.winner===S.side;won?S.w++:S.l++;
  S.results.push({won,me:g.score[S.side],opp:g.score[1-S.side]});
  // Victory Road saves the series after every game, so a refresh doesn't lose it (or the fee).
  const snap=()=>{try{S.opts?.onGame?.({no:S.no+1,w:S.w,l:S.l,results:S.results.slice(),box:S.box||null,engaged:S.engaged||{},clutch:S.clutch||[],ser:Object.fromEntries(S.mine.order.map(b=>[b.m.id,{...b.ser}]))})}catch(e){}};
  // Series box score, from your side: index 0 is your club, 1 is theirs.
  try{
   const sides=[S.side,1-S.side],sp=i=>{const p=g.pit[i].used[0];return [p.m?.id||0,p.g.outs,p.g.r,p.g.k]};
   S.box=S.box||{g:[],pit:[{},{}]};
   S.box.g.push({s:sides.map(i=>g.score[i]),h:sides.map(i=>g.hits[i]),sp:sides.map(sp),ln:sides.map(i=>g.line[i].slice(0,15))});
   sides.forEach((i,k)=>g.pit[i].used.forEach((p,n)=>{const id=p.m?.id||0,t=S.box.pit[k][id]=S.box.pit[k][id]||[0,0,0,0,0,0];t[0]+=p.g.outs;t[1]+=p.g.h;t[2]+=p.g.r;t[3]+=p.g.bb;t[4]+=p.g.k;if(!n)t[5]++}));
  }catch(e){}
  snap();
  if(!silent){if(S.vr&&$('gvBoard'))gvFinal();else post()}
 }
 // Victory Road: the game ends on the park. A FINAL banner stays up, the text box says who starred, and one gold
 // button finishes (or starts the next game of a gym series). Box score is still one tap away.
 function gvFinal(){
  stop();const g=S.game,res=S.results[S.results.length-1],over=S.w===S.need||S.l===S.need,star=Ballgame.star(g,S.side);
  gvBoard(null);$('bgPrompt').hidden=true;$('bgPrompt').innerHTML='';$('gvSheet').hidden=true;$('gvRun').innerHTML='';$('gvBatter').innerHTML='';
  const b=$('gvBanner');b.innerHTML=`<small>Final</small>${res.won?'You win!':'You lose'}<em>${res.me}–${res.opp}</em>`;b.classList.remove('on');b.classList.add('end',res.won?'w':'l');
  const hi=Math.max(S.w,S.l),lo=Math.min(S.w,S.l),them=short2(S.rival.team);
  const ser=S.opts.bestOf>1?(over?(S.w>S.l?` You take the series ${hi}–${lo}.`:` ${them} takes the series ${hi}–${lo}.`):S.w>S.l?` You lead the series ${hi}–${lo}.`:S.w<S.l?` You trail the series ${lo}–${hi}.`:` Series tied ${hi}–${lo}.`):'';
  $('bgCall').textContent=`${short(star.m)} went ${star.g.h} for ${star.g.ab}${star.g.hr?` with ${star.g.hr} HR`:''}${star.g.rbi?`, ${star.g.rbi} RBI`:''}.${ser}`;
  const t=$('gvTake'),nx=document.createElement('button');nx.type='button';nx.className='gv-take gv-next';nx.id='bgNext';
  nx.textContent=over?'Continue':`Next game · Game ${S.no+2}`;t.replaceWith(nx);
  $('series').classList.add('gv-over');
  nx.onclick=()=>{$('series').classList.remove('gv-over');if(over)end();else{S.vr=false;S.gvRO?.disconnect();strip();S.no++;pre()}};
  nx.focus({preventScroll:true});
 }

 // Box score: every hitter and pitcher in this game, for either club.
 function boxHTML(){
  const g=S.game;if(!g)return'';
  const side=i=>{const t=g.teams[i],f=g.pit[i],mine=i===S.side;
   return `<div class="bx-team"><h5>${esc(mine?'Your club':S.rival.team)}</h5>
    <table class="bx"><thead><tr><th scope="col">Batting</th><th scope="col">AB</th><th scope="col">R</th><th scope="col">H</th><th scope="col">HR</th><th scope="col">RBI</th><th scope="col">BB</th><th scope="col">K</th></tr></thead><tbody>${t.order.map(b=>`<tr><th scope="row"><small>${esc(lbl(b.pos))}</small>${esc(short(b.m))}</th><td>${b.g.ab}</td><td>${b.g.r}</td><td class="${b.g.h?'hi':''}">${b.g.h}</td><td class="${b.g.hr?'hi':''}">${b.g.hr}</td><td>${b.g.rbi}</td><td>${b.g.bb}</td><td>${b.g.k}</td></tr>`).join('')}</tbody></table>
    <table class="bx"><thead><tr><th scope="col">Pitching</th><th scope="col">IP</th><th scope="col">H</th><th scope="col">R</th><th scope="col">BB</th><th scope="col">K</th></tr></thead><tbody>${f.used.map(p=>`<tr><th scope="row">${esc(p.m.id?short(p.m):'Middle relief')}</th><td>${ip(p.g.outs)}</td><td>${p.g.h}</td><td>${p.g.r}</td><td>${p.g.bb}</td><td class="${p.g.k>=6?'hi':''}">${p.g.k}</td></tr>`).join('')}</tbody></table></div>`};
  return side(S.side)+side(1-S.side);
 }
 const boxBlock=open=>`<details class="bg-box" id="bgBox"${innerWidth>=1000?' open':''}${open?' open':''}><summary>Box score</summary><div id="bgBoxIn">${open?boxHTML():''}</div></details>`;
 function wireBox(){const d=$('bgBox');if(d)d.ontoggle=()=>{S.boxOpen=d.open;if(d.open)$('bgBoxIn').innerHTML=boxHTML()}}

 // ---------- the game ----------
 function play(pick){
  newGame(pick);
  if(S.opts?.park){gvPlay();return}
  const g=S.game,names=[S.side===0?'You':S.rival.team,S.side===1?'You':S.rival.team];
  $('bgStage').innerHTML=`<div class="bg-live">
   <div class="bg-board"><table class="bg-line" id="bgLine" aria-label="Line score"></table></div>
   <div class="bg-field"><div class="bg-diamond" id="bgDiamond" aria-hidden="true"><svg viewBox="0 0 200 150"><path d="M100 140 L20 60 A113 113 0 0 1 180 60 Z" class="grass"/><path d="M100 138 L52 90 L100 42 L148 90 Z" class="dirt"/><path d="M100 124 L66 90 L100 56 L134 90 Z" class="grass"/><circle cx="100" cy="92" r="6" class="dirt"/></svg><span class="base b1" id="bgB1"></span><span class="base b2" id="bgB2"></span><span class="base b3" id="bgB3"></span><span class="base hp" id="bgHP"></span><i class="bg-ball" id="bgBall"></i></div>
    <div class="bg-state"><b id="bgInn"></b><span class="bg-outs" id="bgOuts" aria-hidden="true"></span><small id="bgOutsT"></small><p id="bgMatch"></p></div></div>
   <p class="bg-call" id="bgCall" aria-live="polite"></p>
   <div class="bg-prompt" id="bgPrompt" hidden></div>
   <ol class="bg-feed" id="bgFeed" aria-label="Scoring plays"></ol>
   ${boxBlock(S.boxOpen)}
   <div class="bg-ctl"><button type="button" class="btn" id="bgSpeed" aria-pressed="${S.fast}">${S.fast?'Speed: Fast':'Speed: Normal'}</button><button type="button" class="btn" id="bgSkip">Skip to final</button></div></div>`;
  $('bgSpeed').onclick=()=>{S.fast=!S.fast;$('bgSpeed').textContent=S.fast?'Speed: Fast':'Speed: Normal';$('bgSpeed').setAttribute('aria-pressed',S.fast)};
  $('bgSkip').onclick=()=>{stop();finishGame()};
  S.names=names;wireBox();paint(null);
  timer=setTimeout(tick,700);
 }
 function line(){
  const g=S.game,n=Math.max(9,g.line[0].length),from=Math.max(0,n-9),cols=Array.from({length:9},(_,i)=>from+i);
  const row=i=>`<tr class="${i===S.side?'me':''}"><th scope="row">${esc(S.names[i])}</th>${cols.map(c=>`<td>${g.line[i][c]??''}</td>`).join('')}<td class="tot">${g.score[i]}</td><td class="tot">${g.hits[i]}</td></tr>`;
  $('bgLine').innerHTML=`<thead><tr><th></th>${cols.map(c=>`<th scope="col">${c+1}</th>`).join('')}<th scope="col">R</th><th scope="col">H</th></tr></thead><tbody>${row(0)}${row(1)}</tbody>`;
 }
 function paint(ev){
  if(S.vr)return gvPaint(ev);
  const g=S.game;line();
  if(S.boxOpen&&$('bgBoxIn'))$('bgBoxIn').innerHTML=boxHTML();
  const bases=ev&&!ev.endHalf?ev.bases:g.bases.map(x=>x?x.m:null);
  ['bgB1','bgB2','bgB3'].forEach((id,i)=>{$(id).innerHTML=bases[i]?tok(bases[i]):'';$(id).classList.toggle('on',!!bases[i])});
  $('bgInn').textContent=g.done?'Final':`${g.half?'Bottom':'Top'} ${ord(g.inning)}`;
  const shown=ev&&ev.endHalf?0:g.outs;
  $('bgOuts').innerHTML=[0,1,2].map(i=>`<i class="${i<shown?'on':''}"></i>`).join('');
  $('bgOutsT').textContent=`${shown} out${shown===1?'':'s'}`;
  if(!g.done){const bs=g.half,b=g.teams[bs].order[g.idx[bs]%9],p=g.pit[1-bs].cur;
   $('bgHP').innerHTML=tok(b.m);
   $('bgMatch').innerHTML=`<span>At bat</span> <b>${esc(short(b.m))}</b><br><span>Pitching</span> <b>${esc(p.m.id?short(p.m):'Middle relief')}</b>`}
 }
 function call(ev){
  if(S.vr)return gvCall(ev);
  const mineBat=ev.half===S.side,c=$('bgCall');
  c.textContent=ev.text+(ev.walkoff?'. Walk-off!':'.');
  c.className='bg-call '+(ev.runs?(mineBat?'good':'bad'):ev.type==='K'&&!mineBat?'k':'');
  // The ball leaves the bat on every hit; a homer carries over the wall.
  if(['1B','2B','3B','HR'].includes(ev.type)){
   const ball=$('bgBall'),ang=(-65+130*Math.random())*Math.PI/180,far={'1B':48,'2B':72,'3B':84,HR:120}[ev.type];
   ball.style.setProperty('--dx',(Math.sin(ang)*far).toFixed(0)+'px');ball.style.setProperty('--dy',(-Math.cos(ang)*far).toFixed(0)+'px');
   ball.classList.remove('fly');void ball.offsetWidth;ball.classList.add('fly');
  }
  if(ev.runs){
   S.feed.unshift(`<li class="${mineBat?'good':'bad'}"><small>${ev.half?'Bot':'Top'} ${ev.inning}</small><span>${esc(ev.text)}</span><b>${ev.score[S.side]}–${ev.score[1-S.side]}</b></li>`);
   $('bgFeed').innerHTML=S.feed.slice(0,4).join('');
   const d=$('bgDiamond');d.classList.remove('flash-good','flash-bad');void d.offsetWidth;d.classList.add(mineBat?'flash-good':'flash-bad');
  }
 }
 function nextReliever(g,side){const lead=g.score[side]-g.score[1-side],t=g.teams[side];return g.inning>=9&&lead>=0&&lead<=3?t.cl:g.inning===8&&lead>=-1&&lead<=4?t.su:t.mid}
 function ask(){
  const g=S.game,f=g.pit[S.side],sp=f.sp,next=nextReliever(g,S.side),box=$('bgPrompt');
  const why=sp.g.r>=4&&!Ballgame.tiring(g,S.side)?`has given up ${sp.g.r} runs`:'is tiring';
  box.hidden=false;
  box.innerHTML=`<h4>Your call, skipper</h4><p><b>${esc(short(sp.m))}</b> ${why}: ${ip(sp.g.outs)} innings, ${sp.g.r} run${sp.g.r===1?'':'s'}, ${f.bf} batters faced.</p><div><button type="button" class="btn" id="bgStay">Leave him in</button><button type="button" class="btn primary" id="bgPull">Go to ${esc(next.m.id?short(next.m):'the bullpen')}</button></div>`;
  const go=pull=>{box.hidden=true;box.innerHTML='';if(pull){S.engaged=S.engaged||{};S.engaged[S.no]=1;Ballgame.relief(g,S.side);paint(null)}timer=setTimeout(tick,350)};
  $('bgStay').onclick=()=>go(false);$('bgPull').onclick=()=>go(true);$('bgPull').focus({preventScroll:true});
 }
 function tick(){
  if(!S||!S.game)return;const g=S.game;
  if(g.done){timer=setTimeout(()=>finishGame(),900);return}
  const fs=1-g.half;
  Ballgame.autoManage(g,1-S.side);
  if(fs===S.side){
   const f=g.pit[S.side];
   if(S.auto||f.sp.g.r>=8)Ballgame.autoManage(g,S.side);
   else if(f.cur===f.sp&&g.outs===0&&g.inning>=5&&(Ballgame.tiring(g,S.side)||f.sp.g.r>=4)){
    const k=g.inning+'-'+g.half;if(S.asked!==k){S.asked=k;ask();return}
   }
  }
  if(S.opts?.clutch&&window.vrMini){const c=clutchSpot(g);if(c){S.clutchAsked=S.clutchAsked||{};const k=S.no+':'+c.mode,h=S.no+':'+g.inning+':'+g.half,n=S.clutchAsked[k]||0;if(n<(c.mode==='bat'?3:2)&&!S.clutchAsked[h]){S.clutchAsked[k]=n+1;S.clutchAsked[h]=1;askClutch(c);return}}}
  // Manager calls (Victory Road): late in a close game, a runner on and fewer than two outs, you choose the play.
  if(S.opts?.clutch){const m=callSpot(g);if(m){const k='m'+S.no+':'+g.inning+':'+g.half;S.mgr=S.mgr||{};const n=S.mgr['n'+S.no]||0;if(!S.mgr[k]&&n<3){S.mgr[k]=1;S.mgr['n'+S.no]=n+1;askCall(m);return}}}
  const ev=Ballgame.step(g);paint(ev);call(ev);
  const base=ev.runs?1300:ev.out?260:480,extra=ev.endHalf?250:0;
  timer=setTimeout(tick,(base+extra)*(S.vr?(['1B','2B','3B','HR'].includes(ev.type)?2:1.5):1)/(S.fast?3.2:1));
 }
 // Your turns (Victory Road): you take the at-bat or pitch to the batter yourself. Good spots come from the 3rd inning
 // (runners in scoring position, close game). Every game gives at least 2 at-bats and 1 pitching turn: if the good
 // spots don't come, the next batter is yours late in the game. Up to 3 at-bats and 2 pitching turns are offered.
 function clutchSpot(g){
  if(g.inning<3)return null;
  const bs=g.half,diff=g.score[S.side]-g.score[1-S.side],B=g.bases,risp=!!(B[1]||B[2]),on=B.some(Boolean);
  const b=g.teams[bs].order[g.idx[bs]%9],p=g.pit[1-bs].cur;if(!b?.m?.num||!p?.m?.num&&bs===S.side)return null;
  const A=S.clutchAsked||{},nb=A[S.no+':bat']||0,np=A[S.no+':pitch']||0;
  if(bs===S.side){
   if(nb>=3)return null;
   // Half-innings you're sure to bat in after this one (the home team skips the bottom of the 9th when ahead).
   const left=(S.side?8:9)-g.inning;
   if(nb<2&&2-nb>left)return {mode:'bat',b,p,diff};
   if(diff>=-4&&diff<=2&&(risp||g.inning>=9&&diff<=0))return {mode:'bat',b,p,diff};
  }else{
   if(np>=2||!p.m?.num)return null;
   if(np<1&&g.inning>=7)return {mode:'pitch',b,p,diff};
   if(g.inning>=4&&diff>=-3&&diff<=4&&(risp||g.inning>=9&&on))return {mode:'pitch',b,p,diff};
  }
  return null;
 }
 function spotText(g,diff){
  const B=g.bases.map(Boolean),n=B.filter(Boolean).length,names=['1st','2nd','3rd'].filter((x,i)=>B[i]);
  const bases=n===3?'Bases loaded':n===0?'Bases empty':`Runner${n>1?'s':''} on ${names.join(' and ')}`;
  return `${g.half?'Bot':'Top'} ${ord(g.inning)} · ${g.outs} out${g.outs===1?'':'s'} · ${bases} · ${diff<0?'down '+(-diff):diff>0?'up '+diff:'tied'}`;
 }
 function askClutch(c){
  const g=S.game,box=$('bgPrompt'),bat=c.mode==='bat',who=bat?c.b.m:c.p.m,sub=spotText(g,c.diff);
  if($('gvBoard'))gvPaint(null); // a new half-inning: show who's actually up before asking
  box.hidden=false;
  box.innerHTML=`<h4>${bat?'Your at-bat':'Your pitch'}</h4><p>${esc(sub)}. ${bat?`<b>${esc(short(c.b.m))}</b> is up against ${esc(short(c.p.m))}.`:`<b>${esc(short(c.p.m))}</b> faces ${esc(short(c.b.m))}.`}</p><div><button type="button" class="btn" id="bgCl0">Sim it<small>The game plays it</small></button><button type="button" class="btn primary" id="bgCl1">${bat?'Bat yourself':'Pitch it yourself'}<small>${bat?'Tap to swing':'Aim and throw'} · more XP</small></button></div>`;
  $('bgCl0').onclick=()=>{box.hidden=true;box.innerHTML='';timer=setTimeout(tick,350)};
  $('bgCl1').onclick=()=>{box.hidden=true;box.innerHTML='';playTurn(c,bat?'Your at-bat':'Your pitch')};
  $('bgCl1').focus({preventScroll:true});
 }
 // Plays one at-bat or one batter in the mini game, applies the result and carries on.
 function playTurn(c,kicker,count){
  const g=S.game,bat=c.mode==='bat',who=bat?c.b.m:c.p.m,sub=spotText(g,c.diff);
  const resume=ev=>{if(ev){paint(ev);call(ev)}timer=setTimeout(tick,ev?(ev.runs?1300:600):350)};
  const o={kicker,title:`${short(c.b.m)} vs ${short(c.p.m)}`,sub,allowSim:true};
  // Pitching: your fielders can turn hits into outs, and a runner alone on first can be picked off.
  const fielders=bat?null:Object.fromEntries(g.teams[1-g.half].order.map(h=>[h.pos,h.m])),runner=!bat&&g.bases[0]&&!g.bases[1]?g.bases[0].m:null;
  const run=bat?window.vrMini.bat({...o,batter:c.b.m,pitcher:c.p.m}):window.vrMini.pitch({...o,pitcher:c.p.m,batters:[c.b.m],fielders,runner,count});
  run.then(r=>{
   if(!S||S.game!==g)return;
   if(r?.pickoff){
    S.engaged=S.engaged||{};S.engaged[S.no]=1;const ev=Ballgame.pickoff(g,0);paint(ev);call(ev);
    // Same batter, same count, unless that was the third out.
    if(!ev.endHalf&&!g.done)return setTimeout(()=>{if(S&&S.game===g)playTurn(c,kicker,{balls:r.balls,strikes:r.strikes})},1200);
    return timer=setTimeout(tick,900);
   }
   if(!r?.type)return resume(null);
   S.engaged=S.engaged||{};S.engaged[S.no]=1;
   const ev=Ballgame.step(g,r.type);
   const ok=bat?(['1B','2B','3B','HR','BB'].includes(r.type)||ev.runs>0):(r.type==='K'||r.type==='OUT')&&!ev.runs;
   S.clutch=(S.clutch||[]).concat({id:who.id,ok,mode:c.mode,type:r.type});
   resume(ev);
  });
 }
 // Take over (Victory Road): play the current at-bat, or pitch to the current batter, whenever you want.
 function takeSpot(){
  const g=S?.game;if(!g||g.done)return null;
  const bs=g.half,b=g.teams[bs].order[g.idx[bs]%9],p=g.pit[1-bs].cur;if(!b?.m?.num||!p?.m?.num)return null;
  return {mode:bs===S.side?'bat':'pitch',b,p,diff:g.score[S.side]-g.score[1-S.side]};
 }
 function takeOver(){
  const box=$('bgPrompt');if(!box||!box.hidden)return;const c=takeSpot();if(!c)return;
  stop();S.clutchAsked=S.clutchAsked||{};S.clutchAsked[S.no+':'+S.game.inning+':'+S.game.half]=1;
  playTurn(c,c.mode==='bat'?'Your at-bat':'Your pitch');
 }

 // Your call: steal, bunt or swing away on offense; walk their hitter on purpose on defense.
 function callSpot(g){
  if(g.done||g.inning<4)return null;
  const diff=g.score[S.side]-g.score[1-S.side];if(diff<-3||diff>3)return null;
  const B=g.bases;
  if(g.half===S.side){const st=Ballgame.canSteal(g),bu=Ballgame.canBunt(g);if((st>=0||bu)&&g.outs<2&&(g.inning>=6||B[1]))return {mode:'off',st,bu,diff}}
  else if(!B[0]&&(B[1]||B[2])&&g.outs<2&&g.inning>=6)return {mode:'def',diff};
  return null;
 }
 function askCall(c){
  const g=S.game,box=$('bgPrompt'),bs=g.half,b=g.teams[bs].order[g.idx[bs]%9],sub=spotText(g,c.diff);
  const runner=c.st>=0?g.bases[c.st]:null;
  if($('gvBoard'))gvPaint(null);
  box.hidden=false;
  const pct=v=>Math.round(v*100)+'%',rt=(m,k)=>m?.r?.[k]!=null?` · ${k==='spe'?'SPD':'CON'} ${m.r[k]}`:'';
  box.innerHTML=c.mode==='off'?`<h4>Your call, skipper</h4><p>${esc(sub)}. <b>${esc(short(b.m))}</b> is up.</p><div class="bg-calls"><button type="button" class="btn" id="bgCallGo">Swing away<small>Normal at-bat</small></button>${c.st>=0?`<button type="button" class="btn" id="bgCallSt">Steal ${c.st?'3rd':'2nd'} · ${pct(Ballgame.stealOdds(g))}<small>${esc(short(runner.m))}${rt(runner.m,'spe')}. Tap Go when he pitches</small></button>`:''}${c.bu?`<button type="button" class="btn" id="bgCallBu">Bunt · ${pct(Ballgame.buntOdds(g))}<small>${esc(short(b.m))}${rt(b.m,'spd')}. You square the bat. Runners move up</small></button>`:''}</div>`
   :`<h4>Your call, skipper</h4><p>${esc(sub)}. <b>${esc(short(b.m))}</b> is up and first base is open.</p><div class="bg-calls"><button type="button" class="btn" id="bgCallGo">Face him<small>Normal at-bat</small></button><button type="button" class="btn" id="bgCallBB">Walk him on purpose<small>He takes 1st. Sets up a force or double play</small></button></div>`;
  const done=ev=>{box.hidden=true;box.innerHTML='';if(ev){S.engaged=S.engaged||{};S.engaged[S.no]=1;paint(ev);call(ev)}timer=setTimeout(tick,ev?(ev.runs?1300:800):350)};
  $('bgCallGo').onclick=()=>done(null);
  // Steal and bunt are mini games: you time the jump and the slide, or square the bat. Sim falls back to the odds.
  if($('bgCallSt'))$('bgCallSt').onclick=()=>{
   if(!window.vrMini?.steal)return done(Ballgame.steal(g));
   box.hidden=true;box.innerHTML='';const i=c.st;
   window.vrMini.steal({runner:runner.m,pitcher:g.pit[1-bs].cur.m,base:i+2,odds:Ballgame.stealOdds(g),sub,allowSim:true}).then(r=>{
    if(!S||S.game!==g)return;
    if(r?.held){$('bgCall').textContent=`${short(runner.m)} stays put.`;return done(null)}
    if(!r||r.sim)return done(Ballgame.steal(g));
    done(r.pick?Ballgame.pickoff(g,i):Ballgame.steal(g,r.ok));
   });
  };
  if($('bgCallBu'))$('bgCallBu').onclick=()=>{
   if(!window.vrMini?.bunt)return done(Ballgame.bunt(g));
   box.hidden=true;box.innerHTML='';
   window.vrMini.bunt({batter:b.m,pitcher:g.pit[1-bs].cur.m,sub,allowSim:true}).then(r=>{
    if(!S||S.game!==g)return;
    if(!r||r.sim)return done(Ballgame.bunt(g));
    done(r.res==='K'||r.res==='BB'?Ballgame.step(g,r.res):Ballgame.bunt(g,r.res==='sac'?true:r.res==='pop'?'pop':false));
   });
  };
  if($('bgCallBB'))$('bgCallBB').onclick=()=>{const ev=Ballgame.step(g,'BB');if(ev)ev.text=ev.text.replace(/ walks$/,' is walked on purpose').replace(/ walks,/,' is walked on purpose,');done(ev)};
  $('bgCallGo').focus({preventScroll:true});
 }

 // ---------- Victory Road: the game on a pixel park ----------
 // The leader's own park for a gym: fielders at their spots, the batter and pitcher, runners who run the bases,
 // a ball that flies on hits, battle-style boxes for the matchup and a text box for the play.
 const GV_XY={C:[50,77],SP1:[50,56.4],'1B':[83.5,53],'2B':[63.5,44.6],SS:[36.5,44.6],'3B':[16.5,53],LF:[23,36.6],CF:[50,33],RF:[77,36.6]};
 const GV_BASE=[[76,58.5],[54,45.6],[24,58.5],[50,71.5]],GV_BAT=[56.5,73.5];
 const GV_HIT={'1B':[[31,43],[50,40],[69,43],[40,51],[60,51]],'2B':[[33,33],[67,33],[50,29]],'3B':[[13,37],[87,37]],HR:[[26,10],[50,6],[74,10]]};
 const gvImg=m=>m?.num?`<img data-fit="field" crossorigin="anonymous" src="${SPRITE_URL(m.num,m.shiny)}" alt="">`:'';
 const gvSpr=(m,cls,xy,k)=>`<span class="gv-pl ${cls}" style="left:${xy[0]}%;top:${xy[1]}%"${k!=null?` data-k="${k}"`:''}>${gvImg(m)}</span>`;
 const gvFit=el=>window.vrFitSprites?.(el);
 const gvDur=()=>S.fast?.4:1;
 function gvPlay(){
  S.vr=true;S.gvKey='';S.gvBatKey='';
  const st=$('series');st.style.setProperty('--gvs',gvDur());
  $('bgStage').innerHTML=`<div class="gv-live">
   <div class="gv-board" id="gvBoard"></div>
   <div class="gv-stage" id="gvStage"><div class="gv-park" id="gvPark" style="background-image:url(${S.opts.park})">
     <div id="gvField"></div><div id="gvRun"></div><div id="gvBatter"></div>
     <span class="gv-ball" id="gvBall" aria-hidden="true"><i></i></span><span class="gv-stamp" id="gvStamp" aria-hidden="true"></span></div>
    <div class="gv-hud"><div class="gv-box" id="gvPBox"></div><div class="gv-box" id="gvBBox"></div></div>
    <p class="gv-banner" id="gvBanner" aria-hidden="true"></p></div>
   <div class="gv-text"><p id="bgCall" aria-live="polite">Play ball!</p><i aria-hidden="true">▼</i></div>
   <div class="bg-prompt" id="bgPrompt" hidden></div>
   <button type="button" class="gv-take" id="gvTake">Take over</button>
   <div class="gv-ctl"><button type="button" id="bgSpeed" aria-pressed="${S.fast}">${S.fast?'Fast':'Normal'}</button><button type="button" id="gvBoxBtn">Box score</button><button type="button" id="bgSkip">Skip</button></div>
   <div class="gv-sheet" id="gvSheet" hidden><div class="gv-sheet-in"><div class="gv-sheet-h"><b>Box score</b><button type="button" id="gvSheetX">Close</button></div><div class="bg-board"><table class="bg-line" id="bgLine" aria-label="Line score"></table></div><ol class="bg-feed" id="bgFeed" aria-label="Scoring plays"></ol><div id="gvBoxIn"></div></div></div>
  </div>`;
  $('bgSpeed').onclick=()=>{S.fast=!S.fast;$('bgSpeed').textContent=S.fast?'Fast':'Normal';$('bgSpeed').setAttribute('aria-pressed',S.fast);st.style.setProperty('--gvs',gvDur())};
  $('bgSkip').onclick=()=>{stop();finishGame()};
  $('gvTake').onclick=takeOver;
  $('gvBoxBtn').onclick=()=>{line();$('gvBoxIn').innerHTML=boxHTML();$('bgFeed').innerHTML=(S.feed||[]).join('');$('gvSheet').hidden=false;$('gvSheetX').focus({preventScroll:true})};
  $('gvSheetX').onclick=()=>{$('gvSheet').hidden=true;$('gvBoxBtn').focus({preventScroll:true})};
  S.names=[S.side===0?'You':S.rival.team,S.side===1?'You':S.rival.team];
  $('bgSeries').hidden=true;gvSize();if(window.ResizeObserver){S.gvRO?.disconnect();S.gvRO=new ResizeObserver(gvSize);S.gvRO.observe($('gvStage'))}
  paint(null);timer=setTimeout(tick,1100);
 }
 // Fit the park to the room left: home plate and the catcher always show, the stands show when there's space.
 function gvSize(){const st=$('gvStage'),pk=$('gvPark');if(!st||!pk)return;const W=st.clientWidth,H=W*512/341,h=st.clientHeight;pk.style.height=H+'px';pk.style.top=Math.round(Math.min(0,Math.max(h-H,h-.84*H)))+'px'}
 function gvBoard(ev){
  const g=S.game,outs=ev&&ev.endHalf?3:g.outs,team=i=>`<span class="gv-team${i===S.side?' me':''}"><b>${esc(i===S.side?'You':short2(S.rival.team))}</b><strong>${g.score[i]}</strong><small>${g.hits[i]} H</small></span>`;
  $('gvBoard').innerHTML=`${team(0)}<span class="gv-inn"><span><i>${g.done?'':g.half?'▼':'▲'}</i>${g.done?'Final':ord(g.inning)}</span><span class="gv-outs" aria-label="${outs} outs">${[0,1,2].map(k=>`<b class="${k<outs?'on':''}"></b>`).join('')}</span>${S.opts.bestOf>1?`<small class="gv-ser">Game ${S.no+1} · ${S.w}–${S.l}</small>`:''}</span>${team(1)}`;
 }
 const short2=n=>String(n).replace(/^(Bug Catcher|Youngster|Lass|Hiker|Super Nerd|Camper|Picnicker|Sailor|Swimmer|Gentleman|Beauty|Black Belt|Fisherman|Ace Trainer|Scientist|Psychic|Rocket) /,'');
 function gvBoxes(){
  const g=S.game;if(g.done)return;const bs=g.half,fs=1-bs,f=g.pit[fs],p=f.cur,b=g.teams[bs].order[g.idx[bs]%9];
  const sta=p===f.sp?Math.max(0,1-f.bf/f.limit):Math.max(0,1-(f.reliefOuts||0)/6),hpc=sta>.5?'':sta>.2?' mid':' low';
  const e=(g.teams[0].tm||g.teams[1].tm)&&b.m?.types&&p.m?.types&&typeof typeEdge==='function'?typeEdge(b.m,p.m):0;
  const side=i=>i===S.side?'<em class="gv-mine">Yours</em>':'<em>Theirs</em>';
  const types=m=>m?.types?`<span class="gv-types">${m.types.map(t=>`<i style="background:${TYPE_COLORS[t]||'#777'}">${t.slice(0,3).toUpperCase()}</i>`).join('')}</span>`:'';
  $('gvPBox').innerHTML=`<div class="gv-bh">${side(fs)}<b>${esc(p.m.id?short(p.m):'Middle relief')}</b>${types(p.m)}</div><div class="gv-hp"><small>STA</small><span><i class="${hpc}" style="width:${Math.round(sta*100)}%"></i></span></div><p>${ip(p.g.outs)} IP · ${p.g.k} K · ${p.g.r} R</p>`;
  $('gvBBox').innerHTML=`<div class="gv-bh">${side(bs)}<b>${esc(short(b.m))}</b>${types(b.m)}</div><p class="gv-today">${b.pos||''} · ${b.g.h} for ${b.g.ab}${b.g.hr?` · ${b.g.hr} HR`:''}${b.g.rbi?` · ${b.g.rbi} RBI`:''}</p>${e>=.4?'<p class="gv-edge up">▲ Types help: hits better</p>':e<=-.4?'<p class="gv-edge dn">▼ Types hurt: hits worse</p>':''}`;
 }
 function gvField(){
  const g=S.game;if(g.done)return;const fs=1-g.half,t=g.teams[fs],p=g.pit[fs].cur,key=g.inning+':'+g.half+':'+(p.m?.id||0);
  if(S.gvKey===key)return;S.gvKey=key;
  const box=$('gvField');box.innerHTML=t.order.filter(h=>GV_XY[h.pos]&&h.pos!=='SP1').map(h=>gvSpr(h.m,'fld',GV_XY[h.pos],h.pos)).join('')+gvSpr(p.m,'fld pit',GV_XY.SP1,'P');gvFit(box);
 }
 function gvBatter(){
  const g=S.game,box=$('gvBatter');if(g.done){box.innerHTML='';return}const b=g.teams[g.half].order[g.idx[g.half]%9],k=g.half+':'+(g.idx[g.half]);
  if(S.gvBatKey===k)return;S.gvBatKey=k;box.innerHTML=gvSpr(b.m,'bat in',GV_BAT);gvFit(box);
 }
 // Runners step base to base (never across the grass); anyone who scores runs home, anyone stranded fades.
 function gvRunners(list,ev){
  const box=$('gvRun'),seen=new Set(),step=260*gvDur();
  // A runner who stops on a base stands a step off it toward the next one (his lead), as in SLUGGER.
  const spot=n=>n<3?GV_BASE[n].map((v,j)=>v+(GV_BASE[n+1][j]-v)*(n===2?.09:.13)):GV_BASE[n];
  const go=(el,to)=>{let at=+el.dataset.at;const path=[];while(at<to){at++;path.push(at)}el.dataset.at=to;path.forEach((n,i)=>setTimeout(()=>{const p=i===path.length-1?spot(n):GV_BASE[n];el.style.left=p[0]+'%';el.style.top=p[1]+'%'},i*step))};
  list.forEach((m,i)=>{if(!m)return;const k=String(m.id);seen.add(k);let el=box.querySelector(`[data-k="${k}"]`);
   if(!el){box.insertAdjacentHTML('beforeend',gvSpr(m,'run',GV_BASE[3],k));el=box.lastElementChild;el.dataset.at=-1;gvFit(el);requestAnimationFrame(()=>requestAnimationFrame(()=>go(el,i)))}
   else if(+el.dataset.at!==i)go(el,i)});
  for(const el of [...box.children])if(!seen.has(el.dataset.k)&&!el.classList.contains('gone')&&!el.classList.contains('lap')){
   if(ev&&ev.runs>0&&!ev.endHalf){go(el,3);setTimeout(()=>{el.classList.add('gone');setTimeout(()=>el.remove(),500)},(3-(+el.dataset.at||0))*step+step)}
   else{el.classList.add('gone');setTimeout(()=>el.remove(),500)}}
 }
 function gvPaint(ev){
  const g=S.game;if(!$('gvBoard'))return;gvBoard(ev);
  if(ev&&ev.endHalf){gvRunners(ev.bases,ev);return}
  // A new half-inning: whoever was stranded leaves before the next batter.
  const hk=g.inning+':'+g.half;if(S.gvHalf!==hk){S.gvHalf=hk;for(const el of [...$('gvRun').children]){el.classList.add('gone');setTimeout(()=>el.remove(),400)}
   if(g.inning>9&&g.bases[1]&&!g.done)setTimeout(()=>gvBanner('EXTRA INNINGS',`${short(g.bases[1].m)} starts on second`),300)}
  gvField();gvBatter();gvBoxes();gvRunners(g.bases.map(x=>x?x.m:null),ev);gvTakeLbl();
 }
 function gvTakeLbl(){const t=$('gvTake');if(!t)return;const c=takeSpot();t.disabled=!c;t.textContent=!c?'Take over':c.mode==='bat'?`Bat yourself · ${short(c.b.m)}`:`Pitch it yourself · vs ${short(c.b.m)}`}
 function gvFx(cls,text){const s=$('gvStamp');s.textContent=text;s.className='gv-stamp '+cls;void s.offsetWidth;s.classList.add('on')}
 // Banners say what happened and who did it (SLUGGER style). Only homers and walk-offs shake the park.
 function gvBanner(text,sub,big){const b=$('gvBanner');if(!b||b.classList.contains('end'))return;b.innerHTML=`<b>${esc(text)}</b>${sub?`<small>${esc(sub)}</small>`:''}`;b.classList.toggle('big',!!big);b.classList.remove('on');void b.offsetWidth;b.classList.add('on');if(big){const st=$('gvStage');st.classList.remove('shake');void st.offsetWidth;st.classList.add('shake')}}
 // The hitter's victory lap after a homer: home to first, second, third and home again.
 function gvLap(m){
  const box=$('gvRun');if(!box||!m)return;box.insertAdjacentHTML('beforeend',gvSpr(m,'run lap',GV_BASE[3],'lap'));const el=box.lastElementChild;gvFit(el);
  const b=document.querySelector('#gvBatter .gv-pl');if(b)b.style.visibility='hidden';
  const step=330*gvDur();[0,1,2,3].forEach((n,i)=>setTimeout(()=>{el.style.left=GV_BASE[n][0]+'%';el.style.top=GV_BASE[n][1]+'%'},(i+1)*step));
  setTimeout(()=>{el.classList.add('gone');setTimeout(()=>el.remove(),500)},5*step);
 }
 // The name line under a banner: who, how many in, and what it did to the score.
 function gvSub(ev,who){
  const bs=ev.half,a=ev.score,before=[...a];before[bs]-=ev.runs||0;
  const swing=ev.runs?(a[bs]===a[1-bs]?'ties it':before[bs]<=before[1-bs]&&a[bs]>a[1-bs]?'takes the lead':''):'';
  return [who,ev.runs&&ev.type!=='HR'?`${ev.runs} RBI`:'',swing].filter(Boolean).join(' · ');
 }
 function gvCall(ev){
  const mineBat=ev.half===S.side,c=$('bgCall');if(!c)return;
  c.textContent=ev.text+(ev.walkoff?'. Walk-off!':'.');c.className=ev.runs?(mineBat?'good':'bad'):'';
  const t=ev.type,d=gvDur(),ball=$('gvBall'),bat=document.querySelector('#gvBatter .gv-pl');
  if(t==='SB'||t==='CS'||t==='SAC'||t==='FC'||t==='IBB'||t==='POP'||t==='PO'){gvRest(ev,t,mineBat);return}
  ball.classList.remove('fly','pitch');void ball.offsetWidth;ball.classList.add('pitch');
  if(GV_HIT[t]||t==='OUT'||t==='K')setTimeout(()=>{if(bat){bat.classList.remove('swing');void bat.offsetWidth;bat.classList.add('swing')}},230*d);
  setTimeout(()=>gvRest(ev,t,mineBat),260*d);
 }
 function gvRest(ev,t,mineBat){
  if(!$('gvBall'))return;
  if(GV_HIT[t]||t==='OUT'){
   const fl=[...document.querySelectorAll('#gvField .gv-pl')],ball=$('gvBall');ball.classList.remove('pitch');
   const tx=ev.text,fly=/flies|sacrifice/.test(tx),pop=/pops/.test(tx),liner=/lines/.test(tx);
   let to;if(t==='OUT'){const pool=fl.filter(f=>fly?['LF','CF','RF'].includes(f.dataset.k):['1B','2B','SS','3B','P','C'].includes(f.dataset.k)),f=pool[Math.floor(Math.random()*pool.length)]||fl[0];to=f?[parseFloat(f.style.left),parseFloat(f.style.top)-3]:[50,45]}else{const o=GV_HIT[t];to=o[Math.floor(Math.random()*o.length)]}
   ball.style.setProperty('--x1',to[0]+'%');ball.style.setProperty('--y1',to[1]+'%');ball.style.setProperty('--arc',t==='HR'?'-70px':fly||pop?'-64px':liner?'-14px':t==='OUT'?'-4px':t==='1B'?'-24px':'-48px');
   ball.classList.remove('fly');void ball.offsetWidth;ball.classList.add('fly');
   if(t!=='HR'){let best=null,d=1e9;for(const f of fl){const dx=parseFloat(f.style.left)-to[0],dy=parseFloat(f.style.top)-to[1],q=dx*dx+dy*dy;if(q<d){d=q;best=f}}if(best){best.classList.remove('hop');void best.offsetWidth;setTimeout(()=>best.classList.add('hop'),450*gvDur())}}
  }
  const who=ev.batter?short(ev.batter.m):ev.runner?short(ev.runner):'';
  if(t==='HR'){const gs=ev.text.includes('grand slam');setTimeout(()=>{gvBanner(ev.walkoff?'WALK-OFF HOMER!':gs?'GRAND SLAM!':'HOME RUN!',gvSub(ev,ev.runs>1&&!gs?`${who} · ${ev.runs} runs`:who),true);gvLap(ev.batter?.m)},350*gvDur())}
  else if(ev.walkoff)gvBanner('WALK-OFF!',`${who} wins it`,true);
  else if(t==='3B'||t==='2B')setTimeout(()=>gvBanner(t==='3B'?'TRIPLE!':'DOUBLE!',gvSub(ev,who)),300*gvDur());
  else if(t==='1B'&&ev.runs)setTimeout(()=>gvBanner('RBI SINGLE',gvSub(ev,who)),300*gvDur());
  else if(ev.dp)gvBanner('DOUBLE PLAY',`${short(ev.dp)} out at second`);
  else if(t==='OUT'&&ev.runs)gvBanner('SAC FLY',gvSub(ev,who));
  else if(t==='K')gvFx('k','K');
  else if(t==='BB')gvFx('bb','BB');
  else if(t==='SB')gvBanner('STOLEN BASE',who);
  else if(t==='CS')gvBanner('CAUGHT STEALING',who);
  else if(t==='PO')gvBanner('PICKED OFF',who);
  else if(t==='POP')gvFx('k','OUT!');
  else if(t==='SAC')gvFx('sb','SAC');
  if(t==='K'){const b=document.querySelector('#gvBatter .gv-pl');if(b){b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake')}}
  if(ev.runs){S.feed.unshift(`<li class="${mineBat?'good':'bad'}"><small>${ev.half?'Bot':'Top'} ${ev.inning}</small><span>${esc(ev.text)}</span><b>${ev.score[S.side]}–${ev.score[1-S.side]}</b></li>`);const bd=$('gvBoard');bd.classList.remove('flash-good','flash-bad');void bd.offsetWidth;bd.classList.add(mineBat?'flash-good':'flash-bad')}
 }

 // ---------- after the game ----------
 function post(){
  stop();S.vr=false;S.gvRO?.disconnect();strip();
  const g=S.game,res=S.results[S.results.length-1],star=Ballgame.star(g,S.side),sp=S.myStarter,over=S.w===S.need||S.l===S.need;
  S.names=S.names||['',''];
  $('bgStage').innerHTML=`<div class="bg-post"><p class="bg-final ${res.won?'w':'l'}"><small>Game ${S.no+1} final${g.inning>9?' · '+g.inning+' innings':''}</small><b>${res.won?'You win':'You lose'} ${res.me}–${res.opp}</b></p>
   <div class="bg-board"><table class="bg-line" id="bgLine" aria-label="Line score"></table></div>
   <ul class="bg-notes"><li>${tok(star.m)}<span><b>${esc(short(star.m))}</b> ${star.g.h} for ${star.g.ab}${star.g.hr?', '+star.g.hr+' HR':''}${star.g.rbi?', '+star.g.rbi+' RBI':''}</span></li><li>${tok(sp.m)}<span><b>${esc(short(sp.m))}</b> ${ip(sp.g.outs)} innings, ${sp.g.r} run${sp.g.r===1?'':'s'}, ${sp.g.k} strikeout${sp.g.k===1?'':'s'}</span></li></ul>
   <button type="button" class="btn primary bg-go" id="bgNext">${over?'See the series result':'Next game'}</button>
   ${boxBlock(S.boxOpen)}
   ${S.feed&&S.feed.length?`<details class="bg-plays"><summary>Scoring plays</summary><ol class="bg-feed">${[...S.feed].reverse().join('')}</ol></details>`:''}</div>`;
  line();wireBox();
  $('bgNext').onclick=()=>{if(over)end();else{S.no++;pre()}};$('bgNext').focus({preventScroll:true});
 }
 function end(){
  stop();
  // Gym series (Victory Road) hand the result back instead of showing the rival screen.
  if(S.opts?.onEnd){const cb=S.opts.onEnd,m=S.mine.order.reduce((a,b)=>(b.ser.h+2*b.ser.hr+1.5*b.ser.rbi)>(a.ser.h+2*a.ser.hr+1.5*a.ser.rbi)?b:a);
   const res={won:S.w>S.l,w:S.w,l:S.l,results:S.results.slice(),box:S.box||null,clutch:S.clutch||[],engaged:Object.keys(S.engaged||{}).length,bat:S.mine.order.map(b=>({id:b.m.id,ab:b.ser.ab,h:b.ser.h,hr:b.ser.hr,rbi:b.ser.rbi,r:b.ser.r,bb:b.ser.bb})),mvp:{m:m.m,name:short(m.m),line:`${m.ser.h} for ${m.ser.ab}${m.ser.hr?`, ${m.ser.hr} HR`:''}${m.ser.rbi?`, ${m.ser.rbi} RBI`:''}`}};leave();cb(res);return}
  strip();
  const won=S.w>S.l,key=S.rival.device+'|'+S.rival.team,all=book(),rec=all[key]||{team:S.rival.team,w:0,l:0};
  const fresh=!S.saved;
  if(!S.saved){rec[won?'w':'l']++;rec.team=S.rival.team;rec.last=Date.now();all[key]=rec;store.set(KEY,JSON.stringify(all));S.saved=true}
  const mvp=S.mine.order.reduce((a,b)=>(b.ser.h+2*b.ser.hr+1.5*b.ser.rbi)>(a.ser.h+2*a.ser.hr+1.5*a.ser.rbi)?b:a);
  const games=S.results.map((x,i)=>`<li class="${x.won?'w':'l'}"><small>G${i+1}</small><b>${x.won?'W':'L'}</b><span>${x.me}–${x.opp}</span></li>`).join('');
  $('bgStage').innerHTML=`<div class="bg-end"><p class="bg-banner ${won?'w':'l'}"><small>${won?'Series win':'Series loss'}</small><b>${won?'You beat':'You fell to'} ${esc(S.rival.team)} ${Math.max(S.w,S.l)}–${Math.min(S.w,S.l)}</b></p>
   <ol class="bg-games">${games}</ol>
   <ul class="bg-notes"><li>${tok(mvp.m)}<span><b>${esc(short(mvp.m))}</b> led your club: ${mvp.ser.h} for ${mvp.ser.ab}${mvp.ser.hr?', '+mvp.ser.hr+' HR':''}, ${mvp.ser.rbi} RBI</span></li></ul>
   <p class="hint">All-time against this club: ${rec.w}–${rec.l} in series. Your records are in Records, under My Clubhouse.</p>
   <div class="bg-actions"><button type="button" class="btn primary" id="bgShare">Share result</button><button type="button" class="btn" id="bgAgain">Rematch</button><button type="button" class="btn" id="bgDone">Done</button></div><p class="hint" id="bgMsg" role="status"></p></div>`;
  $('bgAgain').onclick=()=>start(S.rival);$('bgDone').onclick=leave;
  if(fresh)postSeries();
  $('bgShare').onclick=async()=>{
   const mine=myName()||'My club',hi=Math.max(S.w,S.l),lo=Math.min(S.w,S.l);
   const games=S.results.map(x=>`${x.won?'W':'L'} ${x.me}–${x.opp}`).join(', ');
   const link=typeof shareLink==='function'?shareLink():SITE;
   const text=`⚾ ${mine} ${won?'beat':'lost to'} ${S.rival.team} ${hi}–${lo}\n${games}\n⭐ Series MVP ${short(mvp.m)}: ${mvp.ser.h} for ${mvp.ser.ab}${mvp.ser.hr?`, ${mvp.ser.hr} HR`:''}, ${mvp.ser.rbi} RBI\n${won?'Think you can beat us?':'Rematch:'} ${link}`;
   try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({text});return}await navigator.clipboard.writeText(text);$('bgMsg').textContent='Result copied.'}catch(e){if(e?.name!=='AbortError')$('bgMsg').textContent='Could not share from this browser.'}};
  $('bgShare').focus({preventScroll:true});
 }

 // Series results go to your leagues' feeds, under the name of your last posted team.
 function seriesBox(){
  try{
   if(!S.box)return null;
   const bat=c=>c.order.map(b=>[b.m.id,b.pos,b.ser.ab,b.ser.h,b.ser.hr,b.ser.rbi,b.ser.bb,b.ser.k,b.ser.r]);
   const pit=k=>Object.entries(S.box.pit[k]).map(([id,t])=>[+id,...t]);
   return {v:1,g:S.box.g,bat:[bat(S.mine),bat(S.theirs)],pit:[pit(0),pit(1)]};
  }catch(e){return null}
 }
 async function postSeries(){
  const completed=S;
  const msg=$('bgMsg'),codes=S.rival.league&&typeof leagueCodes==='function'&&leagueCodes().includes(S.rival.league)?[S.rival.league]:[];
  // Only series against a league mate post, and only to that league.
  if(!codes.length){if(msg&&S)msg.textContent='Exhibition: not posted anywhere.';return}
  let name=S.rival.myTeam||myName();
  // No name saved on this phone yet: use the name of the last team this device posted.
  if(!name){try{const r=await fetch(`${LB_URL}?select=team&device=eq.${encodeURIComponent(me())}&order=created_at.desc&limit=1`,{headers:lbHead()});if(r.ok){name=((await r.json())[0]||{}).team||'';if(name)store.set(LAST+'-name',name)}}catch(e){}}
  if(S!==completed)return;
  if(!name){if(msg)msg.textContent='Post a team once to give your club a name. Then your series results show in your league.';return}
  const row={device:me(),team:name.slice(0,40),opp_device:S.rival.device||null,opp_team:String(S.rival.team).slice(0,40),w:S.w,l:S.l,games:S.results.map(x=>[x.me,x.opp]),leagues:codes,box:seriesBox()};
  try{const r=await fetch(SERIES_URL,{method:'POST',headers:codes.length&&window.Account?await Account.postHeaders({'Content-Type':'application/json',Prefer:'return=minimal'}):lbHead({'Content-Type':'application/json',Prefer:'return=minimal'}),body:JSON.stringify(row)});if(!r.ok){let m='';try{m=(await r.json()).message||''}catch(e){}if(/league matchup/i.test(m)){if(msg)msg.textContent='Exhibition: only weekly league teams count in the league.';return}throw 0}
   if(msg&&S)msg.textContent='Posted to your league.'}
  catch(e){if(msg&&S)msg.textContent="Couldn't post this series to your league."}
 }
 // Older series stored only a league tag. Verify that the opponent had posted
 // that club in this league when the series was played.
 window.readLeagueSeries=async function(code,limit){
  const leagueFilter='&leagues=cs.'+encodeURIComponent('{'+code+'}');
  const get=async url=>{const response=await fetch(url,{headers:lbHead()});if(!response.ok)throw Error('League results unavailable');return response.json()};
  const series=await get(SERIES_URL+'?select=league_players,team,opp_team,opp_device,w,l,games,box,device,created_at'+leagueFilter+'&order=created_at.desc&limit='+limit);
  if(!series.length)return [];
  const opponents=new Map();
  for(let offset=0;;offset+=500){
   const rows=await get(LB_URL+'?select=device,team,created_at&mode=eq.pack&size=eq.16&week=not.is.null'+leagueFilter+'&order=created_at.asc,device.asc,team.asc&limit=500&offset='+offset);
   for(const row of rows){
    const key=JSON.stringify([row.device,row.team]),time=Date.parse(row.created_at);
    if(!opponents.has(key)||time<opponents.get(key))opponents.set(key,time);
   }
   if(rows.length<500)break;
  }
  // A league series needs both clubs to be weekly league teams; anything else was an exhibition.
  const weekly=(device,team,at)=>opponents.get(JSON.stringify([device,team]))<=at;
  return series.filter(row=>{const at=Date.parse(row.created_at);return weekly(row.opp_device,row.opp_team,at)&&weekly(row.device,row.team,at)&&!reportedExhibition(row)});
 };
 // Two confirmed leaderboard exhibitions from before match source was recorded.
 // Match the historical series, allowing the displayed date to cross UTC midnight.
 function reportedExhibition(row){
  if(row.opp_team!=='Grest')return false;
  const date=String(row.created_at).slice(0,10);
  const games=(row.games||[]).map(([a,b])=>a>b?'W':'L').join('');
  return (row.team==='Gummy Razzoolian'&&games==='WWWLLW'&&['2026-11-19','2026-11-20'].includes(date))||
   (row.team.replace(/’/g,"'")==="Balztoo Da'Wall"&&games==='WLLLL'&&['2026-11-17','2026-11-18'].includes(date));
 }
 window.leagueSeriesFeed=async(code,host)=>{
  if(!host)return;host.innerHTML='';
  let rows;try{rows=await readLeagueSeries(code,12)}catch(e){return}
  if(!host.isConnected)return;
  const day=d=>new Date(d).toLocaleDateString(undefined,{month:'short',day:'numeric'});
  host.innerHTML=`<h3 class="lg-h">Rival series <span>Latest results</span></h3>`+(rows.length?`<ul class="lg-series">${rows.map(x=>{const won=x.w>x.l;return `<li class="${x.device===me()?'me':''}"><span><b>${esc(x.team)}</b> ${won?'beat':'lost to'} <b>${esc(x.opp_team)}</b></span><em>${Math.max(x.w,x.l)}–${Math.min(x.w,x.l)}</em><small>${[(x.games||[]).map(g=>g[0]>g[1]?'W':'L').join(' '),day(x.created_at)].filter(Boolean).join(' · ')}</small></li>`}).join('')}</ul>`:'<p class="hint">No series yet. Open a team above and play it in a best of 7; the result shows here for the whole league.</p>');
 };

 // Results page: a way into the series from the season you just finished.
 function card(){
  document.querySelector('#season .rival-card')?.remove();
  if(!run?.result||run.size!==16)return;
  const after=document.querySelector('#season .season-actions');if(!after)return;
  const c=document.createElement('section');c.className='rival-card';
  c.innerHTML='<div><h3>Rival series</h3><p>Take this team into a best of 7. Series against league mates post to your league.</p></div><button type="button" class="btn" id="rivalPick">Pick a rival</button>';
  after.after(c);$('rivalPick').onclick=()=>pickRival();
 }
 const prevFinish=finish;finish=function(){const v=prevFinish.apply(this,arguments);remember();card();return v};
 if(run?.result){remember();card()}
})();
