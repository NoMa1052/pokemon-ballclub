/* Victory Road mini games.
   Batting: tap where the pitch is going as it gets there. Before each pitch you get a beat to pick a Contact or Power swing.
   Pitching: pick a pitch, drag to aim, tap to stop the meter. Every pitcher throws a fastball plus two pitches from his
   types, at speeds set by his Stuff. Hits off you can turn into outs: dive for balls in the gap, throw out infield hits,
   and throw over to first when a runner leads off too far.
   Steal: tap Go the moment the pitcher starts home, then tap again to slide. Bunt: square the bat where the pitch crosses.
   Home Run Derby: 10 outs of batting practice, distance on every homer.
   Each returns what the ballgame engine needs: K, BB, OUT, 1B, 2B, 3B or HR, or the steal, bunt and pickoff results. */
(() => {
 const rnd=Math.random,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const g01=v=>clamp(((v??55)-40)/59,0,1);
 const smooth=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)};
 const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const logit=p=>Math.log(p/(1-p));
 // v: speed as a share of the fastball. br/drop: break and drop in zone units. cm: how much harder it is to locate.
 const PITCH={
  FB:{name:'Fastball',v:1,br:0,drop:.05,hard:1,cm:1},
  SI:{name:'Sinker',v:.97,br:.22,drop:.34,hard:1,cm:1},
  CT:{name:'Cutter',v:.94,br:-.22,drop:.1,hard:1,cm:1.05},
  SL:{name:'Slider',v:.88,br:-.5,drop:.24,cm:1.15},
  SP:{name:'Splitter',v:.9,br:.04,drop:.58,cm:1.15},
  CH:{name:'Changeup',v:.89,br:.2,drop:.3,cm:1.1},
  CB:{name:'Curveball',v:.81,br:-.34,drop:.66,cm:1.2},
  KN:{name:'Knuckleball',v:.76,br:0,drop:.12,kn:1,cm:1.45}};
 // Two pitches per type, on top of the fastball. A dual type takes the first pitch of each.
 const TYPE_PITCH={normal:['CB','CH'],fire:['SL','CH'],water:['SI','CH'],grass:['CH','CB'],electric:['SP','SL'],ice:['SL','CB'],fighting:['CT','SL'],poison:['SP','CH'],ground:['SI','SL'],flying:['CB','CT'],psychic:['CB','KN'],bug:['CT','CH'],rock:['SI','CT'],ghost:['KN','CH'],dragon:['SL','CB'],dark:['SP','CT'],steel:['CT','SP'],fairy:['CB','CH']};
 const FB_BONUS={fire:3,electric:2,dragon:2,fighting:1,steel:1,ghost:-2,fairy:-1};
 const CALL={'1B':'Single!','2B':'Double!','3B':'Triple!',HR:'Home run!',OUT:'Out',K:'Strikeout',BB:'Walk'};
 const HIT=['1B','2B','3B','HR'];
 const art=m=>ART_URL(m.num,m.shiny);
 const nm=m=>esc(String(m.name).replace(/^Shiny /,''));
 const tool=(m,k,z)=>m?.r?.[k]??(m?.z?.[z]!=null?50+15*m.z[z]:55);
 // A pitcher's three pitches: fastball speed from Stuff (85 to 100 mph, a few more for Fire, Electric and Dragon).
 function arsenal(m){
  const ts=(m?.types?.length?m.types:['normal']).map(t=>String(t).toLowerCase()),stf=g01(tool(m,'spa','stf')),list=t=>TYPE_PITCH[t]||TYPE_PITCH.normal,picks=[];
  for(const t of ts)for(const k of list(t))if(!picks.includes(k)){picks.push(k);break}
  for(const k of list(ts[0]))if(picks.length<2&&!picks.includes(k))picks.push(k);
  if(picks.length<2)picks.push(picks.includes('CH')?'CB':'CH');
  const base=85+15*stf,fb=Math.min(103,Math.round(base+Math.max(...ts.map(t=>FB_BONUS[t]||0))));
  return ['FB',...picks.slice(0,2)].map(k=>{const mph=k==='FB'?fb:Math.round(fb*PITCH[k].v);return {k,name:PITCH[k].name,mph,t:base/mph}});
 }

 // ---------- shared shell ----------
 function shell(o){
  const el=document.createElement('div');el.className='mg '+o.kind;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',o.title);
  const stage=o.stage??`<div class="mg-mound"><img class="mg-p" id="mgP" src="${art(o.pitcher)}" alt=""><span class="mg-tag">${nm(o.pitcher)}</span></div>
    <div class="mg-zone" id="mgZone"><i></i><i></i><i></i><i></i></div>
    <span class="mg-pci" id="mgPci" hidden><i></i></span>
    <span class="mg-bbat" id="mgBBat" hidden></span>
    <span class="mg-aim" id="mgAim" hidden></span>
    <span class="mg-spot" id="mgSpot" hidden></span>
    <div class="mg-timing" id="mgTiming" hidden><span class="mg-tg"></span><span class="mg-tp"></span><b></b><small>Early</small><small>Late</small></div>
    <span class="mg-ball" id="mgBall" hidden></span>
    <div class="mg-bat"><img class="mg-b" id="mgB" src="${art(o.batter)}" alt=""><span class="mg-tag">${nm(o.batter)}</span></div>`;
  el.innerHTML=`<div class="mg-in">
   <header class="mg-top"><span class="mg-kicker">${o.kicker}</span><b class="mg-title">${o.title}</b>${o.sub?`<small class="mg-sub">${o.sub}</small>`:''}</header>
   <div class="mg-count" id="mgCount" aria-live="polite"></div>
   <div class="mg-stage" id="mgStage" data-autofocus tabindex="-1">${stage}
    <span class="mg-radar" id="mgRadar" hidden></span>
    <p class="mg-call" id="mgCall" aria-live="assertive"></p>
   </div>
   <p class="mg-hint" id="mgHint"></p>
   <div class="mg-ctl" id="mgCtl"></div></div>`;
  document.body.appendChild(el);
  const q=id=>el.querySelector('#'+id);
  return {el,q};
 }
 const dots=(n,of,cls)=>Array.from({length:of},(_,i)=>`<i class="${i<n?'on '+cls:''}"></i>`).join('');
 function geo(q){
  const st=q('mgStage').getBoundingClientRect(),z=q('mgZone').getBoundingClientRect(),p=q('mgP').getBoundingClientRect();
  return {st,zx:z.left-st.left+z.width/2,zy:z.top-st.top+z.height/2,zw:z.width,zh:z.height,rx:p.left-st.left+p.width/2,ry:p.top-st.top+p.height*.55};
 }
 // Flight from the mound to (nx, ny) in zone units: the zone is -1..1 both ways, outside is a ball. A knuckleball wobbles.
 function fly(q,pt,T,done){
  const G=geo(q),ball=q('mgBall'),k=PITCH[pt.k],dir=pt.dir||1,ph=pt.ph||0;
  const tx=G.zx+pt.nx*G.zw/2,ty=G.zy+pt.ny*G.zh/2,bx=k.br*dir*G.zw*.5,dy=k.drop*G.zh*.55;
  ball.hidden=false;let raf=0;const t0=pt.t0;
  const frame=now=>{
   const t=(now-t0)/T;
   if(t<0){ball.style.opacity='0';raf=requestAnimationFrame(frame);return}
   const e=Math.pow(Math.min(t,1.3),1.45),sx=smooth(.55,1,t),sy=smooth(.45,1,t),w=k.kn?Math.max(0,t*(1-t))*4:0;
   const x=G.rx+(tx-bx-G.rx)*e+bx*sx+w*Math.sin(t*19+ph)*G.zw*.16,y=G.ry+(ty-dy-G.ry)*e+dy*sy+w*Math.cos(t*14+ph)*G.zh*.12,s=.16+.84*Math.min(1.2,t*t);
   ball.style.opacity=t>1.18?String(Math.max(0,1-(t-1.18)*6)):'1';
   ball.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) scale(${s.toFixed(3)})`;
   if(done(t,now)!==false)raf=requestAnimationFrame(frame);
  };
  raf=requestAnimationFrame(frame);
  return ()=>cancelAnimationFrame(raf);
 }
 // The ball leaving the bat: a liner, a fly, or gone.
 function launch(q,type){
  const ball=q('mgBall'),G=geo(q);ball.hidden=false;
  const ang=(-60+120*rnd())*Math.PI/180,far=type==='HR'?G.st.height*1.4:type==='OUT'?G.st.height*.55:G.st.height*(type==='1B'?.6:.85);
  const x=G.zx+Math.sin(ang)*far*.6,y=G.zy-Math.cos(ang)*far;
  ball.animate([{transform:ball.style.transform,opacity:1},{transform:`translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${type==='HR'?.2:.45})`,opacity:type==='HR'?0:.9}],{duration:reduce()?1:type==='HR'?1100:800,easing:'cubic-bezier(.2,.7,.3,1)',fill:'forwards'});
 }
 function tapAt(q,x,y){const t=document.createElement('span');t.className='mg-tap';t.style.left=x+'px';t.style.top=y+'px';q('mgStage').appendChild(t);setTimeout(()=>t.remove(),reduce()?0:420)}
 function spotAt(q,nx,ny){const G=geo(q),s=q('mgSpot');s.style.left=(G.zx+nx*G.zw/2)+'px';s.style.top=(G.zy+ny*G.zh/2)+'px';s.hidden=false}
 function say(q,text,cls){const c=q('mgCall');c.className='mg-call show '+(cls||'');c.textContent=text}
 // The stadium radar: speed and pitch, after every pitch.
 function radar(q,name,mph){const r=q('mgRadar');if(!r)return;r.innerHTML=`<b>${mph}</b><small>mph</small><em>${name}</em>`;r.hidden=false;r.classList.remove('on');void r.offsetWidth;r.classList.add('on')}
 function close(el,res,val){el.classList.add('out');setTimeout(()=>el.remove(),reduce()?0:180);res(val)}
 const doneBtn=(q,label='Continue')=>{q('mgCtl').innerHTML=`<button type="button" class="btn primary mg-go" id="mgDone" data-autofocus>${label}</button>`;q('mgDone').focus({preventScroll:true});return q('mgDone')};
 const simBtn=o=>o.allowSim?`<button type="button" class="btn quiet mg-sim" id="mgSim">${o.simLbl||'Sim this at-bat'}</button>`:'';
 // A pitch from this pitcher: half fastballs, then his second and third pitch.
 function pickPitch(ars,ctl,balls,strikes,stf,base=760){
  const r=rnd(),a=ars[r<.5?0:r<.8?1:2];
  const sp=clamp(.44+.26*ctl+(balls===3?.25:0)+(balls>=2&&!strikes?.08:0)-(strikes===2?.12:0)-(a.k==='KN'?.08:0),.3,.9);
  let nx,ny;
  if(rnd()<sp){nx=(rnd()*2-1)*.92;ny=(rnd()*2-1)*.92;if(rnd()<ctl*.5)nx=Math.sign(nx||1)*(.6+rnd()*.32)}
  else if(rnd()<.5){nx=Math.sign(rnd()-.5)*(1.18+rnd()*.5);ny=(rnd()*2-1)*1.05}else{ny=Math.sign(rnd()-.5)*(1.18+rnd()*.42);nx=(rnd()*2-1)*1.05}
  return {k:a.k,name:a.name,mph:a.mph+Math.round(rnd()*2-1),nx,ny,dir:rnd()<.5?-1:1,ph:rnd()*6,inZ:Math.abs(nx)<=1&&Math.abs(ny)<=1,T:(base-210*stf)*a.t};
 }
 const arsLine=ars=>`<span class="mg-ars">${ars.map(a=>`${a.name} <b>${a.mph}</b>`).join(' · ')}</span>`;

 // ---------- batting ----------
 // o: {batter, pitcher, kicker, title, sub, abs (at-bats, default 1), allowSim}
 // The gold box is your contact zone. Tap where the pitch is going as it gets there: the box jumps to your tap and you
 // swing. Contact hitters get a bigger box. Contact swing: bigger box, less power. Power swing: smaller box, more homers.
 // Before each pitch there's a beat to pick the swing; tapping one starts the pitch right away.
 function bat(o){return new Promise(res=>{
  const B=o.batter,P=o.pitcher,abs=o.abs||1,ars=arsenal(P);
  const con=g01(tool(B,'spd','con')),pow=g01(tool(B,'atk','pow')),spd=g01(tool(B,'spe','run'));
  const stf=g01(tool(P,'spa','stf')),ctl=g01(tool(P,'ctl','ctl'));
  const PERFECT=34+36*con,GOOD=PERFECT*2.3,FOUL=GOOD+75,SPAN=FOUL+140;
  const HW0=.3+.3*con,SW={normal:1,contact:1.3,power:.72};
  const {el,q}=shell({kind:'mg-batting',kicker:o.kicker||'Batting',title:o.title||'Your at-bat',sub:o.sub,pitcher:P,batter:B});
  let balls=0,strikes=0,ab=0,cur=null,stop=null,locked=true,perfects=0,mode='normal',HW=HW0,beat=null,HH=HW0*.9;const results=[];const pci={x:0,y:0};
  const size=m=>{const k=SW[m];HW=HW0*k;HH=HW0*.9*k};
  const stat=`<span class="mg-stat">CON <b>${Math.round(tool(B,'spd','con'))}</b> · POW <b>${Math.round(tool(B,'atk','pow'))}</b></span>`;
  const count=()=>{q('mgCount').innerHTML=`<span class="mg-bs"><b>B</b>${dots(balls,4,'b')}</span><span class="mg-bs"><b>S</b>${dots(strikes,3,'s')}</span>${abs>1?`<span class="mg-ab">At-bat ${Math.min(ab+1,abs)} of ${abs}</span>`:''}${stat}${arsLine(ars)}`};
  const placePci=()=>{if(!el.isConnected)return;const G=geo(q),p=q('mgPci');p.hidden=false;p.style.width=(HW*G.zw)+'px';p.style.height=(HH*G.zh)+'px';p.style.transform=`translate3d(${(G.zx+pci.x*G.zw/2).toFixed(1)}px,${(G.zy+pci.y*G.zh/2).toFixed(1)}px,0) translate(-50%,-50%)`};
  // Two big swing buttons under the field. Tap the lit one again to go back to a normal swing. The choice carries to the
  // next pitch; during the beat before a pitch a bar runs down, and tapping a button starts the pitch right away.
  const optsUI=()=>{
   q('mgCtl').innerHTML=`<div class="mg-swing" role="group" aria-label="Swing"><button type="button" data-sw="contact" aria-pressed="${mode==='contact'}"><b>Contact</b><small>Bigger box</small></button><button type="button" data-sw="power" aria-pressed="${mode==='power'}"><b>Power</b><small>More homers</small></button><span class="mg-swt" aria-hidden="true"><i></i></span></div>${simBtn(o)}`;
   q('mgCtl').querySelectorAll('[data-sw]').forEach(b=>b.onclick=()=>{const was=mode;mode=mode===b.dataset.sw?'normal':b.dataset.sw;
    q('mgCtl').querySelectorAll('[data-sw]').forEach(x=>x.setAttribute('aria-pressed',String(mode===x.dataset.sw)));
    if(beat){size(mode);placePci();if(was!==mode)beat.go(260)}});
   if(q('mgSim'))q('mgSim').onclick=()=>{stop?.();close(el,res,{type:null,sim:true})};
  };
  const swt=on=>{const t=q('mgCtl').querySelector('.mg-swt');if(!t)return;t.classList.remove('run');if(on){void t.offsetWidth;t.style.setProperty('--d',on+'ms');t.classList.add('run')}};
  function next(){
   if(ab>=abs)return finish();
   count();say(q,'');q('mgSpot').hidden=true;q('mgTiming').hidden=true;q('mgPci').classList.remove('swing','hit','miss');
   cur=pickPitch(ars,ctl,balls,strikes,stf);cur.t0=Infinity;cur.swung=null;locked=false;
   size(mode);placePci();
   q('mgHint').textContent=ab===0&&!balls&&!strikes?'Pick a swing, or wait. Then tap where the pitch is going':'Pick a swing, or wait';
   const B0=reduce()?400:1300;let tm=null;
   const go=ms=>{clearTimeout(tm);tm=setTimeout(pitchNow,ms)};
   beat={go};swt(B0);go(B0);
  }
  function pitchNow(){
   if(!el.isConnected||!beat)return;beat=null;swt(0);
   cur.mode=mode;size(mode);placePci();
   q('mgHint').textContent=ab===0&&!balls&&!strikes?'Tap where the pitch is going, as it gets there':'';
   cur.t0=performance.now()+(reduce()?200:450);
   q('mgP').classList.remove('wind');void q('mgP').offsetWidth;q('mgP').classList.add('wind');
   stop=fly(q,cur,cur.T,t=>{
    if(cur.swung==null&&t>1.22){take();return false}
    if(cur.swung!=null&&t>1.05)return false;
   });
  }
  function take(){
   stop?.();locked=true;q('mgBall').hidden=true;spotAt(q,cur.nx,cur.ny);radar(q,cur.name,cur.mph);
   if(cur.inZ){strikes++;say(q,strikes>=3?'Strike three':'Strike','bad')}else{balls++;say(q,balls>=4?'Ball four':'Ball')}
   q('mgHint').textContent=`${cur.name} · ${cur.mph} mph`;
   after(strikes>=3?'K':balls>=4?'BB':null);
  }
  // Contact swing: fewer homers and extra-base hits, more singles, fewer outs. Power swing: the other way.
  function contact(tier,m){
   const r=rnd(),hrM=m==='power'?1.55:m==='contact'?.35:1,xbM=m==='power'?1.15:m==='contact'?.7:1,oM=m==='power'?1.3:m==='contact'?.65:1;
   if(tier===3){const hr=Math.min(.85,(.12+.42*pow)*hrM),xb=(.43-.17*pow)*xbM,out=.1*oM;
    if(r<hr)return 'HR';if(r<hr+xb)return rnd()<.08+.12*spd?'3B':'2B';return r<1-out?'1B':'OUT'}
   const hr=(.03+.12*pow)*hrM,d2=(.11+.04*pow)*xbM,out=Math.min(.75,(.5-.08*con)*(m==='power'?1.15:m==='contact'?.8:1));
   if(r<hr)return 'HR';if(r<hr+d2)return '2B';if(r<1-out)return '1B';return 'OUT';
  }
  function timing(dt,span){
   const t=q('mgTiming'),x=clamp(dt/span.S,-1,1);t.hidden=false;
   t.querySelector('.mg-tg').style.width=(span.G/span.S*100)+'%';t.querySelector('.mg-tp').style.width=(span.P/span.S*100)+'%';
   t.querySelector('b').style.left=(50+50*x)+'%';
  }
  function swing(tp){
   if(locked||!cur||cur.swung!=null)return;const now=tp||performance.now();if(now<cur.t0)return;
   cur.swung=now;locked=true;const dt=now-(cur.t0+cur.T),a=Math.abs(dt);
   const P1=PERFECT,G1=GOOD,F1=FOUL;
   const pc=q('mgPci');pc.classList.remove('swing');void pc.offsetWidth;pc.classList.add('swing');
   let tier=a<=P1?3:a<=G1?2:a<=F1?1:0;
   const dx=(cur.nx-pci.x)/HW,dy=(cur.ny-pci.y)/HH,d=Math.max(Math.abs(dx),Math.abs(dy));
   tier=Math.min(tier,d<=.45?3:d<=1?2:d<=1.25?1:0);
   if(!cur.inZ){const far=Math.max(Math.abs(cur.nx),Math.abs(cur.ny))-1;tier=Math.max(0,tier-1-(far>.3?1:0))}
   const when=a<=P1?'Perfect timing':dt<0?(a>F1?'Way early':'Early'):(a>F1?'Way late':'Late');
   const where=d<=.45?'on the barrel':d<=1?'in your zone':Math.abs(dy)>=Math.abs(dx)?(dy>0?'swung over it':'swung under it'):(dx>0?'zone too far left':'zone too far right');
   q('mgHint').textContent=`${cur.name} ${cur.mph} · ${when} · ${where}`;
   timing(dt,{P:P1,G:G1,S:F1+140});
   setTimeout(()=>{
    stop?.();spotAt(q,cur.nx,cur.ny);radar(q,cur.name,cur.mph);
    if(tier===0){q('mgBall').hidden=true;pc.classList.add('miss');strikes++;say(q,strikes>=3?'Struck him out':'Swing and a miss','bad');return after(strikes>=3?'K':null)}
    pc.classList.add('hit');
    if(tier===1&&rnd()<.75){if(strikes<2)strikes++;say(q,'Foul ball');return after(null)}
    const type=tier===1?'OUT':contact(tier,cur.mode);if(tier===3)perfects++;
    launch(q,type);say(q,CALL[type],HIT.includes(type)?(type==='HR'?'hr':'good'):'bad');
    after(type);
   },reduce()?0:110);
  }
  function after(type){
   count();
   setTimeout(()=>{
    if(!type){q('mgBall').hidden=true;return next()}
    results.push(type);ab++;balls=0;strikes=0;q('mgBall').getAnimations().forEach(a=>a.cancel());q('mgBall').hidden=true;
    if(ab>=abs)finish();else next();
   },type?(type==='HR'?1500:1300):1100);
  }
  function finish(){
   locked=true;count();
   const last=results[results.length-1],hits=results.filter(t=>HIT.includes(t)).length;
   q('mgHint').textContent='';
   say(q,abs>1?`${hits} for ${results.filter(t=>t!=='BB').length}${results.includes('HR')?` · ${results.filter(t=>t==='HR').length} HR`:''}`:CALL[last],HIT.includes(last)||abs>1&&hits?'good':'');
   doneBtn(q).onclick=()=>close(el,res,{type:last,results,perfects});
  }
  const stg=q('mgStage');
  stg.addEventListener('pointerdown',e=>{
   if(e.button>0)return;const now=performance.now(),G=geo(q),x=e.clientX-G.st.left,y=e.clientY-G.st.top;tapAt(q,x,y);
   if(locked&&cur)return;
   pci.x=clamp((x-G.zx)/(G.zw/2),-1.3,1.3);pci.y=clamp((y-G.zy)/(G.zh/2),-1.3,1.3);placePci();
   swing(now);
  });
  el.addEventListener('keydown',e=>{
   if(e.target.closest('button'))return;
   if(e.key.startsWith('Arrow')){e.preventDefault();const k=.15;pci.x=clamp(pci.x+(e.key==='ArrowLeft'?-k:e.key==='ArrowRight'?k:0),-1.3,1.3);pci.y=clamp(pci.y+(e.key==='ArrowUp'?-k:e.key==='ArrowDown'?k:0),-1.3,1.3);placePci();return}
   if(e.key===' '||e.key==='Enter'){e.preventDefault();swing()}
  });
  addEventListener('resize',placePci);
  optsUI();el.tabIndex=-1;el.focus({preventScroll:true});count();requestAnimationFrame(placePci);setTimeout(next,reduce()?0:500);
 })}

 // ---------- how-to cards ----------
 // The first two times you meet a mini game, a card says what to do and waits for Got it. After that it flashes for a
 // moment and the play starts on its own.
 const HOWTO='pbc-mg-howto';
 function howTo(host,key,title,body){return new Promise(go=>{
  let seen={};try{seen=JSON.parse(localStorage.getItem(HOWTO)||'{}')||{}}catch(_){}
  const n=seen[key]||0,full=n<2;seen[key]=n+1;try{localStorage.setItem(HOWTO,JSON.stringify(seen))}catch(_){}
  const card=document.createElement('div');card.className='mg-howto'+(full?'':' brief');
  card.innerHTML=`<div class="mg-howto-box" role="group" aria-live="polite" aria-label="${title}"><b>${title}</b><p>${body}</p>${full?'<button type="button" class="btn primary mg-go" data-ok>Got it</button>':''}</div>`;
  host.appendChild(card);
  const done=()=>{if(!card.isConnected)return;card.remove();go()};
  if(full){const b=card.querySelector('[data-ok]');b.onclick=done;b.focus({preventScroll:true})}else setTimeout(done,reduce()?500:1300);
 })}
 // One sweep of a meter: the needle crosses once, left to right. Zones are [from, to, class, label] in 0..1.
 const meterHTML=(id,zones)=>`<div class="mg-meter mg-sweep" id="${id}">${zones.map(([a,b,c,l])=>`<span class="mz ${c}" style="left:${(a*100).toFixed(1)}%;width:${((b-a)*100).toFixed(1)}%">${l?`<em>${l}</em>`:''}</span>`).join('')}<i></i></div>`;
 const zoneAt=(zones,v)=>zones.find(([a,b])=>v>=a&&v<=b)?.[2]||'r';

 // ---------- defense (inside the pitching game) ----------
 // Diving catch, the way most baseball games do it: your fielder runs to the ball on his own; you tap DIVE when the
 // needle is in the green. Faster fielders get a bigger green. Yellow is a coin flip; outside it you dive too soon or too late.
 function catchGame(q,f,deep){return new Promise(done=>{
  const st=q('mgStage'),ov=document.createElement('div');ov.className='mg-def mg-of';
  const spd=g01(tool(f,'spe','run')),gw=(.08+.08*spd)*(deep?.85:1),gc=.84,Z=[[0,gc-gw/2-.07,'r',''],[gc-gw/2-.07,gc-gw/2,'y',''],[gc-gw/2,gc+gw/2,'g','Dive'],[gc+gw/2,gc+gw/2+.07,'y',''],[gc+gw/2+.07,1,'r','']];
  ov.innerHTML=`<span class="mg-shadow" id="mgShadow"></span><span class="mg-fball" id="mgFBall"></span>
   <span class="mg-fld" id="mgFld">${f?`<img src="${art(f)}" alt=""><span class="mg-tag">${nm(f)}</span>`:'<i class="mg-glove"></i>'}</span>
   <div class="mg-dbar"><p class="mg-dsay">${deep?'Gapper!':'Sinking liner!'} Tap DIVE in the green</p>${meterHTML('mgDM',Z)}<button type="button" class="btn primary mg-go mg-dact" id="mgDive">Dive</button></div>`;
  st.appendChild(ov);
  const W=ov.clientWidth,H=ov.clientHeight;
  const lx=W*(.22+.56*rnd()),ly=H*(.3+.22*rnd()),side=lx>W/2?-1:1,sx=lx+side*W*(deep?.36:.3),sy=ly+H*(deep?.2:.14);
  const reach=W*.13,ex=lx+(sx-lx)/Math.hypot(sx-lx,sy-ly)*reach,ey=ly+(sy-ly)/Math.hypot(sx-lx,sy-ly)*reach;
  const fld=ov.querySelector('#mgFld'),ball=ov.querySelector('#mgFBall'),sh=ov.querySelector('#mgShadow'),nd=ov.querySelector('#mgDM i');
  const at=(e,x,y,s=1)=>{e.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) scale(${s.toFixed(3)})`};
  fld.classList.toggle('flip',side>0);
  let t0=0,res=null,raf=0;const hang=reduce()?3200:(deep?1900:1600);
  const end=(ok,txt,dive)=>{if(res)return;res={ok,dive};cancelAnimationFrame(raf);ov.querySelector('.mg-dsay').textContent=txt;ov.classList.add(ok?'got':'miss');setTimeout(()=>{ov.remove();done(res)},reduce()?300:1100)};
  const frame=now=>{
   const p=clamp((now-t0)/hang,0,1);nd.style.left=(p*100)+'%';
   // The fielder closes in on his own and gets into diving range right as the green arrives.
   const fp=Math.min(1,p/gc);at(fld,sx+(ex-sx)*fp,sy+(ey-sy)*fp);
   at(ball,lx+(W*.5-lx)*(1-p)*.2,ly-(1-p)*(1-p)*H*.55,.45+.55*p);at(sh,lx,ly,.35+.65*p);
   if(p>=1)return end(false,'It drops in. You didn\'t dive',false);
   raf=requestAnimationFrame(frame);
  };
  const dive=()=>{
   if(res||!t0)return;const p=clamp((performance.now()-t0)/hang,0,1),z=zoneAt(Z,p),ok=z==='g'||z==='y'&&rnd()<.5;
   nd.style.left=(p*100)+'%';ov.querySelector('#mgDM').classList.add('hit-'+z);fld.classList.add('dive');
   const tx=ok?lx:p<gc?ex+(lx-ex)*.45:lx+(lx-ex)*.6,ty=ok?ly:p<gc?ey+(ly-ey)*.45:ly+(ly-ey)*.6;at(fld,tx,ty);
   if(ok){at(ball,lx,ly,1)}
   end(ok,ok?'Diving catch!':p<gc?'Dove too soon':'Too late, it got by',true);
  };
  ov.querySelector('#mgDive').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();dive()});
  ov.addEventListener('pointerdown',e=>{if(!e.target.closest('.mg-howto'))dive()});
  at(fld,sx,sy);at(ball,lx,ly-H*.55,.45);at(sh,lx,ly,.35);nd.style.left='0%';
  howTo(ov,'dive','Diving catch','Your fielder runs to the ball on his own. Tap <b>DIVE</b> when the needle hits the green. Faster fielders get more green.').then(()=>{t0=performance.now();raf=requestAnimationFrame(frame)});
 })}
 // Throw him out (MLB The Show's throw meter): the needle runs as long as the runner takes to reach first. Tap THROW in
 // the green: accurate and in time. Too early is rushed and can sail; past the green he beats it. A strong arm widens the
 // green and lets you wait longer; a fast runner shortens the whole meter.
 function throwGame(q,f,runner){return new Promise(done=>{
  const st=q('mgStage'),ov=document.createElement('div');ov.className='mg-def mg-if';
  const arm=g01(tool(f,'arm','arm')),rs=g01(tool(runner,'spe','run')),Tr=reduce()?3600:1500+600*(1-rs),Tf=520-220*arm;
  const late=1-Tf/Tr,gw=.13+.12*arm,Z=[[0,late-gw-.1,'r','Rushed'],[late-gw-.1,late-gw,'y',''],[late-gw,late,'g','Throw'],[late,1,'r','Late']];
  ov.innerHTML=`<div class="mg-race"><span class="mg-rb a">Home</span><span class="mg-rb b">1st</span><span class="mg-rr" id="mgRR"><img src="${art(runner)}" alt=""></span></div><span class="mg-rt" id="mgRT" hidden></span>
   <span class="mg-fld mg-ifld">${f?`<img src="${art(f)}" alt=""><span class="mg-tag">${nm(f)}</span>`:'<i class="mg-glove"></i>'}</span>
   <div class="mg-dbar"><p class="mg-dsay">Fielded! Tap THROW in the green</p>${meterHTML('mgTM',Z)}<button type="button" class="btn primary mg-go mg-dact" id="mgThrow">Throw</button></div>`;
  st.appendChild(ov);
  const rr=ov.querySelector('#mgRR'),nd=ov.querySelector('#mgTM i'),ball=ov.querySelector('#mgRT');
  const bounds=ov.getBoundingClientRect(),center=s=>{const b=ov.querySelector(s).getBoundingClientRect();return {x:b.left+b.width/2-bounds.left,y:b.top+b.height/2-bounds.top}};
  const origin=center('.mg-ifld'),first=center('.mg-rb.b');
  let t0=0,thrown=null,res=null,raf=0;
  const end=(ok,txt)=>{if(res)return;res={ok};ov.querySelector('.mg-dsay').textContent=txt;ov.classList.add(ok?'got':'miss');setTimeout(()=>{ov.remove();done(res)},reduce()?300:1000)};
  const frame=now=>{
   const p=clamp((now-t0)/Tr,0,1);rr.style.left=(100*p)+'%';rr.style.top=(100*(1-p))+'%';
   if(!thrown)nd.style.left=(p*100)+'%';
   if(thrown){const bp=clamp((now-thrown.t)/Tf,0,1),wx=thrown.wild?36:0;ball.style.left=(origin.x+(first.x+wx-origin.x)*bp)+'px';ball.style.top=(origin.y+(first.y-wx-origin.y)*bp-32*Math.sin(Math.PI*bp))+'px'}
   if(thrown&&now>=thrown.t+Tf&&p>=Math.min(1,(thrown.t+Tf-t0)/Tr)){
    if(thrown.wild)return end(false,'Wild throw! He\'s safe');
    const ok=thrown.t+Tf<=t0+Tr;return end(ok,ok?'Out at first!':'Beat the throw');
   }
   if(!thrown&&p>=1)return end(false,'He beat it out. No throw');
   raf=requestAnimationFrame(frame);
  };
  const go=()=>{
   if(thrown||res||!t0)return;const now=performance.now(),p=clamp((now-t0)/Tr,0,1),z=zoneAt(Z,p);
   nd.style.left=(p*100)+'%';ov.querySelector('#mgTM').classList.add('hit-'+z);
   thrown={t:now,wild:z==='r'&&p<late||z==='y'&&rnd()<.5};ball.hidden=false;
  };
  ov.querySelector('#mgThrow').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();go()});
  ov.addEventListener('pointerdown',e=>{if(!e.target.closest('.mg-howto'))go()});
  rr.style.left='0%';rr.style.top='100%';nd.style.left='0%';
  howTo(ov,'throw','Throw him out','The needle runs while the runner heads to first. Tap <b>THROW</b> in the green. Too early and it can sail; too late and he beats it.').then(()=>{t0=performance.now();raf=requestAnimationFrame(frame)});
 })}

 // ---------- pitching ----------
 // o: {pitcher, batters:[cards], kicker, title, sub, allowSim, fielders:{pos:card}, runner (card on first), count:{balls,strikes}}
 // Faces each batter once. With a runner on first, Throw over picks him off if his lead is too big (two tries a batter).
 function pitch(o){return new Promise(res=>{
  const P=o.pitcher,L=o.batters,ars=arsenal(P),F=o.fielders||{};let bi=0,runner=o.runner||null,throws=0;
  const stf=g01(tool(P,'spa','stf')),ctl=g01(tool(P,'ctl','ctl'));
  const {el,q}=shell({kind:'mg-pitching',kicker:o.kicker||'Pitching',title:o.title||'Your pitch',sub:o.sub,pitcher:P,batter:L[0]});
  let balls=o.count?.balls||0,strikes=o.count?.strikes||0,pi=0,last=null,lastMph=0,phase='aim',meter=.5,raf=0,mT0=0,drag=null,paused=null,lead=.3,leadT=.3,leadNext=0,leadRaf=0;const aim={nx:0,ny:0};const results=[];
  const per=reduce()?1600:1050-250*stf,meterAt=t=>{const x=(((t-mT0)/per)%2+2)%2;return x<1?x:2-x};
  const B=()=>L[bi],con=()=>g01(tool(B(),'spd','con')),pow=()=>g01(tool(B(),'atk','pow')),eye=()=>clamp(((B().z?.eye??0)+2)/4,0,1);
  const ZP=.05+.07*ctl,ZG=ZP+.1+.06*ctl,ZD=ZG+.14;
  const GRADE={perfect:'Perfect!',great:'Great',good:'Good',off:'Off the mark'};
  const count=()=>{q('mgCount').innerHTML=`<span class="mg-bs"><b>B</b>${dots(balls,4,'b')}</span><span class="mg-bs"><b>S</b>${dots(strikes,3,'s')}</span>${L.length>1?`<span class="mg-ab">Batter ${Math.min(bi+1,L.length)} of ${L.length}</span>`:''}`};
  // Runner on first: his lead grows and shrinks. Red means he's too far off.
  if(runner){q('mgStage').insertAdjacentHTML('beforeend',`<div class="mg-lead" id="mgLead"><img src="${art(runner)}" alt=""><span><b>${nm(runner)}</b> on 1st</span><i><em id="mgLeadBar"></em></i></div>`)}
  const rspd=runner?g01(tool(runner,'spe','run')):0;
  function leadLoop(now){
   if(!runner||!el.isConnected)return;
   if(now>leadNext){const r=rnd();leadT=r<.3+.25*rspd?.82+.15*rnd():r<.75?.55+.2*rnd():.2+.25*rnd();leadNext=now+(reduce()?1800:500+800*rnd())}
   lead+=(leadT-lead)*.08;const b=q('mgLeadBar');if(b){b.style.width=(lead*100)+'%';b.className=lead>=.8?'r':lead>=.62?'y':''}
   leadRaf=requestAnimationFrame(leadLoop);
  }
  function pickUI(){
   say(q,'');q('mgSpot').hidden=true;
   q('mgHint').textContent='Drag to aim · tap to throw when the needle is in the green';
   q('mgCtl').innerHTML=`<div class="mg-pitches" role="radiogroup" aria-label="Pitch">${ars.map((a,i)=>`<button type="button" role="radio" aria-checked="${i===pi}" data-pt="${i}" class="${i===pi?'on':''}">${a.name}<small>${a.mph} mph</small></button>`).join('')}</div>
    <div class="mg-meter" id="mgMeter"><span class="mz d" style="width:${ZD*100}%"></span><span class="mz g" style="width:${ZG*100}%"></span><span class="mz p" style="width:${ZP*100}%"></span><i id="mgNeedle"></i></div>
    <div class="mg-mkey" id="mgMKey"><span class="p">Perfect</span><span class="g">Great</span><span class="d">Good</span><span class="o">Off</span></div>
    ${runner||o.allowSim?`<div class="mg-row">${runner&&throws<2?`<button type="button" class="btn quiet mg-po" id="mgPO">Throw over to 1st</button>`:''}${simBtn(o)}</div>`:''}`;
   q('mgCtl').querySelectorAll('[data-pt]').forEach(b=>b.onclick=()=>{pi=+b.dataset.pt;q('mgCtl').querySelectorAll('[data-pt]').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-checked',x===b)})});
   if(q('mgSim'))q('mgSim').onclick=()=>{cancelAnimationFrame(raf);cancelAnimationFrame(leadRaf);close(el,res,{type:null,sim:true})};
   if(q('mgPO'))q('mgPO').onclick=throwOver;
   q('mgCtl').querySelector('[data-pt].on').focus({preventScroll:true});
   placeAim();startMeter();
  }
  const placeAim=()=>{if(!el.isConnected)return;const G=geo(q),a=q('mgAim');a.hidden=false;a.style.transform=`translate3d(${(G.zx+aim.nx*G.zw/2).toFixed(1)}px,${(G.zy+aim.ny*G.zh/2).toFixed(1)}px,0) translate(-50%,-50%)`};
  function startMeter(){phase='aim';paused=null;mT0=performance.now();runMeter()}
  function runMeter(){cancelAnimationFrame(raf);const nd=q('mgNeedle');const f=now=>{meter=meterAt(now);nd.style.left=(meter*100)+'%';raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
  function holdMeter(t){if(phase!=='aim'||paused!=null)return;cancelAnimationFrame(raf);paused=t;meter=meterAt(t);q('mgNeedle').style.left=(meter*100)+'%'}
  function resumeMeter(){if(paused==null||phase!=='aim')return;mT0+=performance.now()-paused;paused=null;runMeter()}
  // Pickoff throw: a big lead (red) gets caught most of the time, a medium one sometimes, a short one never.
  function throwOver(){
   if(phase!=='aim'||!runner)return;phase='po';cancelAnimationFrame(raf);throws++;const l=lead;
   q('mgP').classList.remove('wind','po');void q('mgP').offsetWidth;q('mgP').classList.add('po');q('mgHint').textContent='';
   const ok=rnd()<(l>=.8?.68+.2*(1-rspd):l>=.62?.22:0);
   setTimeout(()=>{
    if(ok){cancelAnimationFrame(leadRaf);say(q,'Picked off!','good');q('mgLead')?.classList.add('out');q('mgAim').hidden=true;
     doneBtn(q).onclick=()=>close(el,res,{type:null,pickoff:true,balls,strikes});return}
    say(q,l<.62?'He was right there':'Safe, he dove back');lead=.15;leadT=.2;leadNext=performance.now()+900;
    setTimeout(pickUI,reduce()?0:800);
   },reduce()?0:500);
  }
  function release(t){
   if(phase!=='aim')return;cancelAnimationFrame(raf);phase='flight';meter=paused!=null?meterAt(paused):meterAt(t||performance.now());paused=null;q('mgNeedle').style.left=(meter*100)+'%';
   const a=ars[pi],k=PITCH[a.k],off=Math.abs(meter-.5)*2,grade=off<=ZP?'perfect':off<=ZG?'great':off<=ZD?'good':'off';
   const miss=(grade==='perfect'?.05*rnd():grade==='great'?.1+.12*rnd():grade==='good'?.28+.22*rnd():(.6+.5*rnd())*(1.2-.5*ctl))*k.cm,ang=rnd()*Math.PI*2;
   const nx=aim.nx+Math.cos(ang)*miss,ny=aim.ny+Math.sin(ang)*miss*1.1,mph=a.mph+(grade==='perfect'?1:grade==='off'?-1:0)+Math.round(rnd()*2-1);
   q('mgMeter').classList.add('hit-'+grade);q('mgMeter').insertAdjacentHTML('beforeend',`<span class="mg-mg ${grade}" style="left:${Math.min(90,Math.max(10,meter*100)).toFixed(1)}%">${{perfect:'Perfect!',great:'Great',good:'Good',off:'Off'}[grade]}</span>`);
   say(q,GRADE[grade],grade==='off'?'bad':grade==='good'?'':'good');
   q('mgHint').textContent=`${a.name} · ${grade==='perfect'?'right on the spot':grade==='great'?'just off the spot':grade==='good'?'missed the spot a little':'way off the spot'}`;
   const T=(700-200*stf)*a.t,cur={k:a.k,nx,ny,dir:rnd()<.5?-1:1,ph:rnd()*6,t0:performance.now()+(reduce()?0:350)};
   q('mgP').classList.remove('wind','po');void q('mgP').offsetWidth;q('mgP').classList.add('wind');
   let stopF=null;stopF=fly(q,cur,T,t=>{if(t>=1){stopF?.();spotAt(q,nx,ny);radar(q,a.name,mph);setTimeout(()=>batterActs(nx,ny,grade,a,mph),reduce()?0:60);return false}});
  }
  function batterActs(nx,ny,grade,a,mph){
   const inZ=Math.abs(nx)<=1&&Math.abs(ny)<=1,edge=Math.max(Math.abs(nx),Math.abs(ny)),k=PITCH[a.k];
   let sw=inZ?.56+.3*(1-edge):Math.max(.05,.38-.32*(edge-1))*(1.15-.6*eye());
   if(strikes===2)sw+=inZ?.18:.12;if(balls===3&&!inZ)sw*=.6;if(!balls&&!strikes&&inZ)sw-=.1;
   // Changing speeds and movement fool hitters; the same pitch twice is easier to time.
   const dv=last?Math.abs(mph-lastMph):0,mv=(Math.abs(k.br)+k.drop)*.05+(k.kn?.05:0),fool=Math.min(.08,Math.max(0,dv-6)*.007)+mv;
   let out=null,def=null;
   if(rnd()>=sw){
    if(inZ){strikes++;say(q,strikes>=3?'Strike three, looking':'Called strike','good');out=strikes>=3?'K':null}
    else{balls++;say(q,balls>=4?'Ball four':'Ball','bad');out=balls>=4?'BB':null}
   }else{
    q('mgStage').classList.remove('swing');void q('mgStage').offsetWidth;q('mgStage').classList.add('swing');
    const c=.54+.32*con()-.3*stf+(inZ?.2*(1-edge):-.3)+(a.k===last?.1:0)-fool-({perfect:.08,great:.04,good:0,off:-.04}[grade]);
    if(rnd()>c){strikes++;say(q,strikes>=3?'Struck him out':'Swing and a miss','good');out=strikes>=3?'K':null}
    else if(rnd()<Math.min(.6,.3+.25*edge)){if(strikes<2)strikes++;say(q,'Foul ball')}
    else{
     const qy=(1-Math.min(1,edge))*.55+pow()*.35+rnd()*.35-stf*.15+(a.k===last?.06:0)-mv*.5;
     out=qy>1.02?'HR':qy>.86?(rnd()<.15?'3B':'2B'):qy>.64?'1B':'OUT';
     // A hit that isn't a homer: your fielders get a chance. Hard ones go to the outfield, soft singles stay in.
     if(out!=='HR'&&HIT.includes(out)&&o.defense!==false)def=out==='1B'&&qy<=.74?'if':'of';
     else{launch(q,out);say(q,CALL[out],HIT.includes(out)?(out==='HR'?'hr bad':'bad'):'good')}
    }
   }
   last=a.k;lastMph=mph;count();
   const tail=out=>{
    count();
    setTimeout(()=>{
     q('mgBall').getAnimations().forEach(x=>x.cancel());q('mgBall').hidden=true;
     q('mgSpot').hidden=true;if(!out)return pickUI();
     results.push(out);bi++;balls=0;strikes=0;
     if(bi>=L.length)return finish();
     q('mgB').src=art(B());q('mgB').nextElementSibling.textContent=String(B().name).replace(/^Shiny /,'');count();pickUI();
    },out?(out==='HR'?1500:1200):900);
   };
   if(!def)return tail(out);
   q('mgBall').hidden=true;q('mgCall').className='mg-call';q('mgHint').textContent='';
   const pick=a=>a[Math.floor(rnd()*a.length)];
   const kicker=el.querySelector('.mg-kicker'),title=el.querySelector('.mg-title');
   const previous=[kicker.textContent,title.textContent];
   kicker.textContent='Ball in play';title.textContent=def==='of'?'Track the fly ball':'Throw to first';
   const go=def==='of'?catchGame(q,F[pick(['LF','CF','RF'])],out!=='1B'):throwGame(q,F[pick(['SS','2B','3B'])],B());
   go.then(r=>{if(!el.isConnected)return;[kicker.textContent,title.textContent]=previous;if(r.ok){out='OUT';say(q,def==='of'?(r.dive?'Diving catch!':'Caught!'):'Out at first!','good')}else say(q,CALL[out],'bad');tail(out)});
  }
  function finish(){
   phase='done';cancelAnimationFrame(leadRaf);count();q('mgHint').textContent='';q('mgAim').hidden=true;
   const outs=results.filter(t=>t==='OUT'||t==='K').length,ks=results.filter(t=>t==='K').length,lastR=results[results.length-1];
   say(q,L.length>1?`${outs} out${outs===1?'':'s'}${ks?` · ${ks} K`:''}`:(lastR==='K'?'Strikeout':CALL[lastR]),lastR==='K'||lastR==='OUT'||L.length>1&&outs>=2?'good':'');
   doneBtn(q).onclick=()=>close(el,res,{type:lastR,results});
  }
  const stg=q('mgStage');
  stg.addEventListener('pointerdown',e=>{
   if(e.button>0||phase!=='aim'||e.target.closest('.mg-def,.mg-howto'))return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,ax:aim.nx,ay:aim.ny,t:performance.now(),moved:false};holdMeter(drag.t);
   try{stg.setPointerCapture(e.pointerId)}catch(_){}
  });
  stg.addEventListener('pointermove',e=>{
   if(!drag||e.pointerId!==drag.id||phase!=='aim')return;const G=geo(q),dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)>8){drag.moved=true;resumeMeter()}
   if(drag.moved){aim.nx=clamp(drag.ax+dx*1.25/(G.zw/2),-1.7,1.7);aim.ny=clamp(drag.ay+dy*1.25/(G.zh/2),-1.7,1.7);placeAim()}
  });
  const up=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;
   if(e.type==='pointerup'&&!d.moved&&performance.now()-d.t<320&&phase==='aim'){const st=stg.getBoundingClientRect();tapAt(q,d.x-st.left,d.y-st.top);release(d.t)}else resumeMeter()};
  stg.addEventListener('pointerup',up);stg.addEventListener('pointercancel',up);
  q('mgCtl').addEventListener('pointerdown',e=>{if(phase==='aim'&&!e.target.closest('button'))release(performance.now())});
  el.addEventListener('keydown',e=>{
   if(e.target.id==='mgDone'||e.target.id==='mgSim'||e.target.id==='mgPO')return;
   if(phase==='aim'&&e.key.startsWith('Arrow')){e.preventDefault();const d=.2;aim.nx=clamp(aim.nx+(e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0),-1.7,1.7);aim.ny=clamp(aim.ny+(e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0),-1.7,1.7);placeAim();return}
   if(e.key===' '||e.key==='Enter'&&!e.target.closest('[data-pt]')){e.preventDefault();release()}
  });
  addEventListener('resize',placeAim);
  count();if(runner){phase='intro';leadRaf=requestAnimationFrame(leadLoop);howTo(q('mgStage'),'pickoff','Runner on 1st','Watch his lead bar (top left). When it turns <b>red</b>, tap <b>Throw over to 1st</b> to pick him off. Otherwise pitch as usual.').then(pickUI)}else pickUI();
 })}

 // ---------- bunt ----------
 // o: {batter, pitcher, kicker, sub, allowSim}. Tap where the pitch will cross to square the bat there (tap again to move it).
 // Let balls go. Ball on the middle of the bat, angled toward a line: a sacrifice. Under the ball: popped up.
 // Off the end: foul. Square to the pitcher: the lead runner might be thrown out.
 function bunt(o){return new Promise(res=>{
  const B=o.batter,P=o.pitcher,ars=arsenal(P);
  const con=g01(tool(B,'spd','con')),spd=g01(tool(B,'spe','run')),stf=g01(tool(P,'spa','stf')),ctl=g01(tool(P,'ctl','ctl'));
  const bw=.45+.3*con,bh=.22;
  const {el,q}=shell({kind:'mg-batting mg-bunt',kicker:o.kicker||'Bunt',title:o.title||`${nm(B)} squares around`,sub:o.sub,pitcher:P,batter:B});
  let balls=0,strikes=0,cur=null,stop=null,done=false;const bt={x:0,y:0,on:false};
  const count=()=>{q('mgCount').innerHTML=`<span class="mg-bs"><b>B</b>${dots(balls,4,'b')}</span><span class="mg-bs"><b>S</b>${dots(strikes,3,'s')}</span><span class="mg-stat">CON <b>${Math.round(tool(B,'spd','con'))}</b> · bigger bat</span>${arsLine(ars)}`};
  const placeBat=()=>{if(!el.isConnected)return;const G=geo(q),b=q('mgBBat');b.hidden=!bt.on;b.style.width=(bw*G.zw)+'px';b.style.height=Math.max(10,bh*G.zh)+'px';b.style.transform=`translate3d(${(G.zx+bt.x*G.zw/2).toFixed(1)}px,${(G.zy+bt.y*G.zh/2).toFixed(1)}px,0) translate(-50%,-50%)`};
  function next(){
   if(done)return;count();say(q,'');q('mgSpot').hidden=true;bt.on=false;placeBat();
   q('mgHint').textContent=!balls&&!strikes?'Tap where the pitch will cross to square the bat. Let balls go.':'';
   cur=pickPitch(ars,ctl,balls,strikes,stf);cur.t0=performance.now()+(reduce()?250:650);cur.over=false;
   q('mgP').classList.remove('wind');void q('mgP').offsetWidth;q('mgP').classList.add('wind');
   stop=fly(q,cur,cur.T,t=>{if(t>=1&&!cur.over){cur.over=true;resolve();return false}});
  }
  function resolve(){
   stop?.();spotAt(q,cur.nx,cur.ny);radar(q,cur.name,cur.mph);
   const strike=txt=>{strikes++;say(q,strikes>=3?'Strike three':txt,'bad');count();if(strikes>=3)return end('K');later()};
   if(!bt.on){q('mgBall').hidden=true;if(cur.inZ)return strike('Strike');balls++;say(q,balls>=4?'Ball four':'Ball');count();return balls>=4?end('BB'):later()}
   const dx=(cur.nx-bt.x)/bw,dy=(cur.ny-bt.y)/bh;
   // Nowhere near it: on a ball you pull the bat back; on a strike it's a miss.
   if(Math.abs(dx)>1||Math.abs(dy)>1.8){q('mgBall').hidden=true;if(!cur.inZ){balls++;say(q,balls>=4?'Ball four':'Ball, you pulled back');count();return balls>=4?end('BB'):later()}return strike('Missed it')}
   if(dy<-.9){launch(q,'OUT');return end('pop')}
   if(Math.abs(dx)>.85){q('mgBall').hidden=true;return strike('Foul bunt')}
   q('mgBall').hidden=true;
   if(dy>.9)return end(rnd()<.45+.2*spd?'sac':'fc');
   if(Math.abs(dx)<.2)return end(rnd()<.6+.25*spd?'sac':'fc');
   end('sac');
  }
  const later=()=>setTimeout(next,reduce()?0:1100);
  function end(r){
   done=true;const T={sac:['Sacrifice! Runners move up','good'],fc:['Right at them. Lead runner out','bad'],pop:['Popped it up','bad'],K:['Struck out bunting','bad'],BB:['Walk','good']}[r];
   say(q,T[0],T[1]);q('mgHint').textContent='';count();
   setTimeout(()=>{doneBtn(q).onclick=()=>close(el,res,{res:r})},reduce()?0:500);
  }
  q('mgStage').addEventListener('pointerdown',e=>{
   if(e.button>0||done||!cur||cur.over)return;const G=geo(q),x=e.clientX-G.st.left,y=e.clientY-G.st.top;tapAt(q,x,y);
   bt.x=clamp((x-G.zx)/(G.zw/2),-1.4,1.4);bt.y=clamp((y-G.zy)/(G.zh/2),-1.4,1.4);bt.on=true;placeBat();
  });
  addEventListener('resize',placeBat);
  q('mgCtl').innerHTML=simBtn({allowSim:o.allowSim,simLbl:'Sim the bunt'});if(q('mgSim'))q('mgSim').onclick=()=>{stop?.();close(el,res,{sim:true})};
  count();howTo(q('mgStage'),'bunt','Bunt','Tap where the pitch will cross to put the bat there; tap again to move it. Leave balls alone: no tap, no bunt.').then(()=>setTimeout(next,reduce()?0:300));
 })}

 // ---------- steal ----------
 // o: {runner, pitcher, base (2 or 3), odds, sub, allowSim}. How baseball games do it: the runner goes when the pitcher
 // starts his pitch. Watch the bubble over the pitcher. When it says PITCHING!, the needle starts across the jump meter:
 // tap GO as early as you can (Great, Good, Slow, Late). Go while he's still set and he picks you off. The race and the
 // slide play out on their own; the odds on the call button are where a good jump lands.
 function steal(o){return new Promise(res=>{
  const R=o.runner,P=o.pitcher,base=o.base===3?3:2,odds=clamp(o.odds||.7,.05,.95),spd=g01(tool(R,'spe','run'));
  const from=base===2?'1st':'2nd',to=base===2?'2nd':'3rd';
  // Coordinates match the close aerial crop of the roster diamond.
  const bags=[[88.7,63.9],[50,42],[11.3,63.9]],start=bags[base-2],end=bags[base-1];
  const LEAD=.12,Dr=(reduce()?2200:1500-350*spd),SW=reduce()?1800:900;
  const point=t=>start.map((v,i)=>v+(end[i]-v)*t),at=([x,y])=>`left:${x}%;top:${y}%`;
  const stage=`<div class="mg-mound mg-stm"><span class="mg-bub" id="mgBub">Set</span><img class="mg-p" id="mgP" src="${art(P)}" alt=""><span class="mg-tag">${nm(P)}</span></div>
   <div class="mg-path" id="mgPath">
    <svg class="mg-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="${start[0]}" y1="${start[1]}" x2="${end[0]}" y2="${end[1]}" stroke="#fff1c3" stroke-width="2" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/></svg>
    <span class="mg-bag a" style="${at(start)}"><b>${from}</b></span><span class="mg-bag b" id="mgBagB" style="${at(end)}"><b>${to}</b></span><span class="mg-run" id="mgRun"><img src="${art(R)}" alt=""></span></div>
   <span class="mg-plate" id="mgPlate"></span><span class="mg-tb" id="mgTB" hidden></span>`;
  const {el,q}=shell({kind:'mg-steal',kicker:'Steal',title:`${nm(R)} steals ${to}`,sub:o.sub,stage});
  q('mgCount').innerHTML=`<span class="mg-stat">SPD <b>${Math.round(tool(R,'spe','run'))}</b> · ${Math.round(odds*100)}% with a good jump</span>`;
  // Jump meter: Wait while he's set, then Great, Good, Slow, Late once he starts home (0.23 s, 0.42 s, 0.7 s, 0.9 s).
  const WZ=.14,zw=t=>WZ+(1-WZ)*t/900,JZ=[[0,WZ,'w','Wait'],[WZ,zw(230),'g','Great'],[zw(230),zw(420),'y','Good'],[zw(420),zw(700),'o','Slow'],[zw(700),1,'r','Late']];
  q('mgCtl').innerHTML=`${meterHTML('mgJM',JZ)}<button type="button" class="btn primary mg-go mg-stgo" id="mgGo">Go</button>${simBtn({allowSim:o.allowSim,simLbl:'Sim the steal'})}`;
  let state='intro',H=0,pickCycle=false,cycles=0,goAt=null,jump='',throwArr=0,runArr=0,raf=0,over=false;
  const run=q('mgRun'),pim=q('mgP'),bub=q('mgBub'),jn=q('mgJM').querySelector('i');
  const setRun=t=>{const [x,y]=point(t);run.style.left=x+'%';run.style.top=y+'%'};
  const hint=t=>{q('mgHint').textContent=t};
  const bubble=(t,c)=>{bub.textContent=t;bub.className='mg-bub '+(c||'')};
  const ballTo=(x0,y0,x1,y1,d)=>{const b=q('mgTB');b.hidden=false;b.getAnimations().forEach(a=>a.cancel());b.animate([{transform:`translate3d(${x0}px,${y0}px,0) translate(-50%,-50%)`},{transform:`translate3d(${x1}px,${y1}px,0) translate(-50%,-50%)`}],{duration:Math.max(60,d),easing:'linear',fill:'forwards'})};
  const pos=id=>{const s=q('mgStage').getBoundingClientRect(),r=q(id).getBoundingClientRect();return [r.left-s.left+r.width/2,r.top-s.top+r.height/2]};
  const bagA=()=>{const s=q('mgStage').getBoundingClientRect(),a=q('mgPath').querySelector('.mg-bag.a').getBoundingClientRect();return [a.left-s.left+a.width/2,a.top-s.top+a.height/2]};
  function setCycle(){
   state='set';goAt=null;const now=performance.now();H=now+(reduce()?1600:1000+1600*rnd());pickCycle=cycles<2&&rnd()<.25;cycles++;
   pim.className='mg-p set';setRun(LEAD);bubble('Set');jn.style.left=(WZ*50)+'%';jn.classList.add('wait');
   hint('Wait for PITCHING! above him, then tap GO');
   const looks=Math.floor(rnd()*3);for(let i=0;i<looks;i++){const t=(H-now-400)*rnd();if(t>250)setTimeout(()=>{if(state==='set'){pim.classList.remove('look');void pim.offsetWidth;pim.classList.add('look');bubble('Looking…');setTimeout(()=>{if(state==='set')bubble('Set')},450)}},t)}
  }
  function picked(){
   state='done';over=true;pim.className='mg-p po';bubble('Throw over!','r');const [px,py]=pos('mgP'),[ax,ay]=bagA();
   ballTo(px,py,ax,ay,380);q('mgJM').classList.add('hit-w');
   setTimeout(()=>{run.classList.add('out');say(q,'Picked off!','bad');hint('You left before he pitched');finish({ok:false,pick:true})},reduce()?0:420);
  }
  function go(now){
   goAt=now;state='run';const r=now-H;jump=r<=230?'Great jump':r<=420?'Good jump':r<=700?'Slow jump':'Late jump';
   jn.classList.remove('wait');jn.style.left=(zw(Math.min(900,r))*100)+'%';q('mgJM').classList.add('hit-'+zoneAt(JZ,zw(Math.min(900,r))));
   // The throw lands where a runner with a good jump (0.33 s) would get there, moved by the odds and a little luck.
   const u=clamp(rnd(),.02,.98);throwArr=Math.max(H+330+Dr+160*(logit(u)+logit(odds)),H+900);runArr=goAt+Dr;
   hint(jump+'!');run.classList.add('go');
  }
  function frame(now){
   if(over)return;
   if(state==='set'&&now>=H){
    const [px,py]=pos('mgP');
    if(pickCycle){pim.className='mg-p po';bubble('Throw over!','r');const [ax,ay]=bagA();ballTo(px,py,ax,ay,380);hint('He threw over. Good thing you waited');state='wait';setTimeout(()=>{q('mgTB').hidden=true;if(!over)setCycle()},reduce()?300:1300)}
    else{state='deliver';pim.className='mg-p kick';bubble('Pitching!','g');const [hx,hy]=pos('mgPlate');ballTo(px,py,hx,hy,450);jn.classList.remove('wait')}
   }
   if(state==='deliver'){
    const r=now-H;jn.style.left=(zw(Math.min(900,r))*100)+'%';
    if(r>SW){state='done';over=true;say(q,'Stayed put');hint('Too late to go. He holds at '+from);q('mgJM').classList.add('hit-r');return finish({held:true})}
   }
   if(state==='run'){
    const p=clamp((now-goAt)/Dr,0,1);setRun(LEAD+(1-LEAD)*p);if(p>.82)run.classList.add('slide');
    const tStart=Math.max(H+450,throwArr-520);
    if(now>=tStart&&!q('mgTB').dataset.thrown){q('mgTB').dataset.thrown='1';const [hx,hy]=pos('mgPlate'),[bx,by]=pos('mgBagB');ballTo(hx,hy,bx,by,throwArr-now)}
    if(now>=Math.max(runArr,throwArr)){
     state='done';over=true;const ok=runArr<throwArr;run.classList.add(ok?'safe':'out');say(q,ok?'SAFE!':'OUT!',ok?'good':'bad');hint(jump+(ok?'. He beat the throw':'. The throw beat him'));
     return finish({ok,jump});
    }
   }
   raf=requestAnimationFrame(frame);
  }
  function finish(r){cancelAnimationFrame(raf);setTimeout(()=>{doneBtn(q).onclick=()=>close(el,res,r)},reduce()?0:700)}
  const tap=()=>{
   const now=performance.now();if(over||state==='intro')return;
   if(state==='set'||state==='wait')return picked();
   if(state==='deliver'&&goAt==null)return go(now);
  };
  q('mgStage').addEventListener('pointerdown',e=>{if(e.button>0||e.target.closest('.mg-howto'))return;tap()});
  el.addEventListener('keydown',e=>{if(e.target.closest('button'))return;if(e.key===' '||e.key==='Enter'){e.preventDefault();tap()}});
  q('mgGo').addEventListener('pointerdown',e=>{e.preventDefault();tap()});
  if(q('mgSim'))q('mgSim').onclick=()=>{over=true;cancelAnimationFrame(raf);close(el,res,{sim:true})};
  el.tabIndex=-1;el.focus({preventScroll:true});setRun(LEAD);jn.style.left=(WZ*50)+'%';
  howTo(q('mgStage'),'steal','Steal',`Wait for <b>PITCHING!</b> over the pitcher, then tap <b>GO</b> right away. The needle shows your jump. Go while he's still set and he picks you off.`).then(()=>{setCycle();raf=requestAnimationFrame(frame)});
 })}

 // ---------- Home Run Derby ----------
 // o: {batter, pitcher}. 10 outs. Batting-practice fastballs over the plate that get quicker as you go. Anything that
 // isn't a homer is an out; taking a pitch costs nothing. Every homer gets a distance.
 function derby(o){return new Promise(res=>{
  const B=o.batter,P=o.pitcher,con=g01(tool(B,'spd','con')),pow=g01(tool(B,'atk','pow'));
  const PERFECT=34+36*con,GOOD=PERFECT*2.3,FOUL=GOOD+75,HW=.3+.3*con,HH=HW*.9,OUTS=10;
  const {el,q}=shell({kind:'mg-batting mg-derby',kicker:'Home Run Derby',title:nm(B),sub:'10 outs. Anything but a homer is an out.',pitcher:P,batter:B});
  let outs=0,hrs=0,longest=0,n=0,cur=null,stop=null,locked=true;const dists=[];const pci={x:0,y:0};
  const count=()=>{q('mgCount').innerHTML=`<span class="mg-bs mg-outs"><b>Outs</b>${dots(outs,OUTS,'s')}</span><span class="mg-ab">HR <b>${hrs}</b></span>${longest?`<span class="mg-ab">Longest <b>${longest} ft</b></span>`:''}<span class="mg-stat">POW <b>${Math.round(tool(B,'atk','pow'))}</b> · CON <b>${Math.round(tool(B,'spd','con'))}</b></span>`};
  const placePci=()=>{if(!el.isConnected)return;const G=geo(q),p=q('mgPci');p.hidden=false;p.style.width=(HW*G.zw)+'px';p.style.height=(HH*G.zh)+'px';p.style.transform=`translate3d(${(G.zx+pci.x*G.zw/2).toFixed(1)}px,${(G.zy+pci.y*G.zh/2).toFixed(1)}px,0) translate(-50%,-50%)`};
  function next(){
   if(outs>=OUTS)return finish();
   count();say(q,'');q('mgSpot').hidden=true;q('mgPci').classList.remove('swing','hit','miss');
   q('mgHint').textContent=!n?'Tap where the pitch is going, as it gets there':'';
   const mph=Math.round(62+Math.min(28,n*1.6)+rnd()*2);n++;
   cur={k:'FB',name:'Batting practice',mph,nx:(rnd()*2-1)*.55,ny:(rnd()*2-1)*.55,dir:rnd()<.5?-1:1,ph:0,inZ:true,T:(reduce()?1.6:1)*655*90/mph};
   cur.t0=performance.now()+(reduce()?250:700);cur.swung=null;locked=false;
   q('mgP').classList.remove('wind');void q('mgP').offsetWidth;q('mgP').classList.add('wind');
   stop=fly(q,cur,cur.T,t=>{if(cur.swung==null&&t>1.22){stop?.();locked=true;q('mgBall').hidden=true;radar(q,'BP',cur.mph);say(q,'Take');setTimeout(next,reduce()?0:700);return false}if(cur.swung!=null&&t>1.05)return false});
  }
  function swing(tp){
   if(locked||!cur||cur.swung!=null)return;const now=tp||performance.now();if(now<cur.t0)return;
   cur.swung=now;locked=true;const dt=now-(cur.t0+cur.T),a=Math.abs(dt);
   const pc=q('mgPci');pc.classList.remove('swing');void pc.offsetWidth;pc.classList.add('swing');
   let tier=a<=PERFECT?3:a<=GOOD?2:a<=FOUL?1:0;
   const dx=(cur.nx-pci.x)/HW,dy=(cur.ny-pci.y)/HH,d=Math.max(Math.abs(dx),Math.abs(dy));
   tier=Math.min(tier,d<=.45?3:d<=1?2:d<=1.25?1:0);
   const when=a<=PERFECT?'Perfect timing':dt<0?'Early':'Late',where=d<=.45?'on the barrel':d<=1?'in your zone':'off the zone';
   setTimeout(()=>{
    stop?.();radar(q,'BP',cur.mph);q('mgHint').textContent=`${when} · ${where}`;
    let hr=false,dist=0;
    if(tier===3&&rnd()<.55+.4*pow){hr=true;dist=Math.round(395+70*pow+35*rnd())}
    else if(tier===2&&rnd()<.15+.45*pow){hr=true;dist=Math.round(362+45*pow+25*rnd())}
    if(hr){hrs++;dists.push(dist);const best=dist>longest;longest=Math.max(longest,dist);pc.classList.add('hit');launch(q,'HR');say(q,`${dist} ft`,'hr');if(best&&hrs>1)q('mgHint').textContent='Longest yet!'}
    else{outs++;if(tier===0){q('mgBall').hidden=true;pc.classList.add('miss');say(q,'Miss · out','bad')}else{pc.classList.add('hit');launch(q,'OUT');say(q,tier===1?'Foul · out':`Fly out · ${Math.round(250+110*rnd())} ft`,'bad')}}
    count();
    setTimeout(()=>{q('mgBall').getAnimations().forEach(x=>x.cancel());q('mgBall').hidden=true;next()},hr?1400:1100);
   },reduce()?0:110);
  }
  function finish(){
   locked=true;count();q('mgHint').textContent=longest?`Longest ${longest} ft`:'';
   say(q,`${hrs} home run${hrs===1?'':'s'}`,hrs?'hr':'');
   doneBtn(q).onclick=()=>close(el,res,{hrs,longest,dists});
  }
  q('mgStage').addEventListener('pointerdown',e=>{
   if(e.button>0)return;const now=performance.now(),G=geo(q),x=e.clientX-G.st.left,y=e.clientY-G.st.top;tapAt(q,x,y);
   if(locked&&cur)return;pci.x=clamp((x-G.zx)/(G.zw/2),-1.3,1.3);pci.y=clamp((y-G.zy)/(G.zh/2),-1.3,1.3);placePci();swing(now);
  });
  el.addEventListener('keydown',e=>{
   if(e.target.closest('button'))return;
   if(e.key.startsWith('Arrow')){e.preventDefault();const k=.15;pci.x=clamp(pci.x+(e.key==='ArrowLeft'?-k:e.key==='ArrowRight'?k:0),-1.3,1.3);pci.y=clamp(pci.y+(e.key==='ArrowUp'?-k:e.key==='ArrowDown'?k:0),-1.3,1.3);placePci();return}
   if(e.key===' '||e.key==='Enter'){e.preventDefault();swing()}
  });
  addEventListener('resize',placePci);
  el.tabIndex=-1;el.focus({preventScroll:true});count();requestAnimationFrame(placePci);setTimeout(next,reduce()?0:500);
 })}

 // Debug only (?vrdebug): run a defense play on its own.
 // Fielding practice: a few plays in a row with your fielder. 'of' is a diving catch, 'if' a throw to first.
 function fielding(o){return new Promise(res=>{
  const F=o.fielder,plays=o.plays||['of','if','of'],runners=o.runners||[];
  const {el,q}=shell({kind:'mg-pitching mg-field',kicker:o.kicker||'Fielding',title:o.title||`${nm(F)} in the field`,sub:o.sub,pitcher:o.pitcher||F,batter:runners[0]||F});
  const out=[];let i=0;
  const step=()=>{
   if(!el.isConnected)return;
   if(i>=plays.length){const n=out.filter(Boolean).length;say(q,`${n} of ${plays.length} outs`,n?'good':'');q('mgHint').textContent='';doneBtn(q).onclick=()=>close(el,res,{results:out});return}
   q('mgHint').textContent=`Play ${i+1} of ${plays.length}`;say(q,'');
   const r=runners[i%Math.max(1,runners.length)]||F;
   (plays[i]==='of'?catchGame(q,F,i%2===1):throwGame(q,F,r)).then(x=>{out.push(!!x.ok);i++;setTimeout(step,reduce()?0:400)});
  };
  q('mgCtl').innerHTML='';setTimeout(step,reduce()?0:450);
 })}
 const defTest=(kind,f,r,P)=>{const {el,q}=shell({kind:'mg-pitching',kicker:'Test',title:'Defense',pitcher:P,batter:r});return (kind==='of'?catchGame(q,f,true):throwGame(q,f,r)).then(x=>{el.remove();return x})};
 window.vrMini={bat,pitch,bunt,steal,derby,arsenal,fielding,...(location.search.includes('vrdebug')?{defTest}:{})};
})();
