/* Victory Road mini games: take an at-bat or pitch to a batter yourself.
   Batting: the pitch comes in and you tap to swing. Contact widens the timing window, Power sends it farther.
   Pitching: pick a pitch, tap where to throw it, then stop the meter. Control widens the sweet spot, Stuff makes it harder to hit.
   Both return a plate-appearance result the ballgame engine understands: K, BB, OUT, 1B, 2B, 3B or HR. */
(() => {
 const rnd=Math.random,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const g01=v=>clamp(((v??55)-40)/59,0,1);
 const smooth=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)};
 const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const PITCH={FB:{name:'Fastball',t:1,br:0,drop:.05},CB:{name:'Curveball',t:1.22,br:.45,drop:.6},CH:{name:'Changeup',t:1.34,br:.12,drop:.28}};
 const CALL={'1B':'Single!','2B':'Double!','3B':'Triple!',HR:'Home run!',OUT:'Out',K:'Strikeout',BB:'Walk'};
 const HIT=['1B','2B','3B','HR'];
 const art=m=>ART_URL(m.num,m.shiny);
 const nm=m=>esc(String(m.name).replace(/^Shiny /,''));
 const tool=(m,k,z)=>m?.r?.[k]??(m?.z?.[z]!=null?50+15*m.z[z]:55);

 // ---------- shared shell ----------
 function shell(o){
  const el=document.createElement('div');el.className='mg '+o.kind;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',o.title);
  el.innerHTML=`<div class="mg-in">
   <header class="mg-top"><span class="mg-kicker">${o.kicker}</span><b class="mg-title">${o.title}</b>${o.sub?`<small class="mg-sub">${o.sub}</small>`:''}</header>
   <div class="mg-count" id="mgCount" aria-live="polite"></div>
   <div class="mg-stage" id="mgStage">
    <div class="mg-mound"><img class="mg-p" id="mgP" src="${art(o.pitcher)}" alt=""><span class="mg-tag">${nm(o.pitcher)}</span></div>
    <div class="mg-zone" id="mgZone"><i></i><i></i><i></i><i></i></div>
    <span class="mg-pci" id="mgPci" hidden><i></i></span>
    <span class="mg-aim" id="mgAim" hidden></span>
    <span class="mg-spot" id="mgSpot" hidden></span>
    <div class="mg-timing" id="mgTiming" hidden><span class="mg-tg"></span><span class="mg-tp"></span><b></b><small>Early</small><small>Late</small></div>
    <span class="mg-ball" id="mgBall" hidden></span>
    <div class="mg-bat"><img class="mg-b" id="mgB" src="${art(o.batter)}" alt=""><span class="mg-tag">${nm(o.batter)}</span></div>
    <p class="mg-call" id="mgCall" aria-live="assertive"></p>
    <p class="mg-hint" id="mgHint"></p>
   </div>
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
 // Flight from the mound to (nx, ny) in zone units: the zone is -1..1 both ways, outside is a ball.
 function fly(q,pt,T,done){
  const G=geo(q),ball=q('mgBall'),k=PITCH[pt.k],dir=pt.dir||1;
  const tx=G.zx+pt.nx*G.zw/2,ty=G.zy+pt.ny*G.zh/2,bx=k.br*dir*G.zw*.5,dy=k.drop*G.zh*.55;
  ball.hidden=false;let raf=0;const t0=pt.t0;
  const frame=now=>{
   const t=(now-t0)/T;
   if(t<0){ball.style.opacity='0';raf=requestAnimationFrame(frame);return}
   const e=Math.pow(Math.min(t,1.3),1.45),sx=smooth(.55,1,t),sy=smooth(.45,1,t);
   const x=G.rx+(tx-bx-G.rx)*e+bx*sx,y=G.ry+(ty-dy-G.ry)*e+dy*sy,s=.16+.84*Math.min(1.2,t*t);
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
 // Where your finger went down: a small pixel ring.
 function tapAt(q,x,y){const t=document.createElement('span');t.className='mg-tap';t.style.left=x+'px';t.style.top=y+'px';q('mgStage').appendChild(t);setTimeout(()=>t.remove(),reduce()?0:420)}
 // Where the pitch crossed the plate.
 function spotAt(q,nx,ny){const G=geo(q),s=q('mgSpot');s.style.left=(G.zx+nx*G.zw/2)+'px';s.style.top=(G.zy+ny*G.zh/2)+'px';s.hidden=false}
 function say(q,text,cls){const c=q('mgCall');c.className='mg-call show '+(cls||'');c.textContent=text}
 function close(el,res,val){el.classList.add('out');setTimeout(()=>el.remove(),reduce()?0:180);res(val)}

 // ---------- batting ----------
 // o: {batter, pitcher, kicker, title, sub, abs (at-bats, default 1), allowSim}
 // The gold box is your contact zone. Tap where the pitch is going as it gets there: the box jumps to your tap and you
 // swing. Contact hitters get a bigger box, so a tap that's a little off still connects. Taps before the pitch just
 // place the box. Timing and whether the ball is in the box decide the hit.
 function bat(o){return new Promise(res=>{
  const B=o.batter,P=o.pitcher,abs=o.abs||1;
  const con=g01(tool(B,'spd','con')),pow=g01(tool(B,'atk','pow')),spd=g01(tool(B,'spe','run'));
  const stf=g01(tool(P,'spa','stf')),ctl=g01(tool(P,'ctl','ctl'));
  const PERFECT=34+36*con,GOOD=PERFECT*2.3,FOUL=GOOD+75,SPAN=FOUL+140;
  const HW=.3+.3*con,HH=HW*.9;
  const {el,q}=shell({kind:'mg-batting',kicker:o.kicker||'Batting',title:o.title||'Your at-bat',sub:o.sub,pitcher:P,batter:B});
  let balls=0,strikes=0,ab=0,cur=null,stop=null,locked=true,perfects=0;const results=[];const pci={x:0,y:0};
  const stat=`<span class="mg-stat">CON <b>${Math.round(tool(B,'spd','con'))}</b> · POW <b>${Math.round(tool(B,'atk','pow'))}</b></span>`;
  const count=()=>{q('mgCount').innerHTML=`<span class="mg-bs"><b>B</b>${dots(balls,4,'b')}</span><span class="mg-bs"><b>S</b>${dots(strikes,3,'s')}</span>${abs>1?`<span class="mg-ab">At-bat ${Math.min(ab+1,abs)} of ${abs}</span>`:''}${stat}`};
  const placePci=()=>{if(!el.isConnected)return;const G=geo(q),p=q('mgPci');p.hidden=false;p.style.width=(HW*G.zw)+'px';p.style.height=(HH*G.zh)+'px';p.style.transform=`translate3d(${(G.zx+pci.x*G.zw/2).toFixed(1)}px,${(G.zy+pci.y*G.zh/2).toFixed(1)}px,0) translate(-50%,-50%)`};
  // No Swing button: you swing by tapping where the pitch is going. Keyboard: arrows move the box, Space swings.
  const ctl0=()=>{q('mgCtl').innerHTML=o.allowSim?`<button type="button" class="btn quiet mg-sim" id="mgSim">${o.simLbl||'Sim this at-bat'}</button>`:'';
   if(q('mgSim'))q('mgSim').onclick=()=>{stop?.();close(el,res,{type:null,sim:true})};el.tabIndex=-1;el.focus({preventScroll:true})};
  function choose(){
   const r=rnd(),k=r<.5?'FB':r<.75?'CB':'CH';
   const sp=clamp(.44+.26*ctl+(balls===3?.25:0)+(balls>=2&&!strikes?.08:0)-(strikes===2?.12:0),.3,.9);
   let nx,ny;
   if(rnd()<sp){nx=(rnd()*2-1)*.92;ny=(rnd()*2-1)*.92;if(rnd()<ctl*.5)nx=Math.sign(nx||1)*(.6+rnd()*.32)}
   else if(rnd()<.5){nx=Math.sign(rnd()-.5)*(1.18+rnd()*.5);ny=(rnd()*2-1)*1.05}else{ny=Math.sign(rnd()-.5)*(1.18+rnd()*.42);nx=(rnd()*2-1)*1.05}
   return {k,nx,ny,dir:rnd()<.5?-1:1,inZ:Math.abs(nx)<=1&&Math.abs(ny)<=1,T:(760-210*stf)*PITCH[k].t};
  }
  function next(){
   if(ab>=abs)return finish();
   count();say(q,'');q('mgSpot').hidden=true;q('mgTiming').hidden=true;q('mgPci').classList.remove('swing','hit','miss');
   q('mgHint').textContent=ab===0&&!balls&&!strikes?'Tap where the pitch is going, as it gets there':'';
   cur=choose();cur.t0=performance.now()+(reduce()?250:650);cur.swung=null;locked=false;
   q('mgP').classList.remove('wind');void q('mgP').offsetWidth;q('mgP').classList.add('wind');
   stop=fly(q,cur,cur.T,t=>{
    if(cur.swung==null&&t>1.22){take();return false}
    if(cur.swung!=null&&t>1.05)return false;
   });
  }
  function take(){
   stop?.();locked=true;q('mgBall').hidden=true;spotAt(q,cur.nx,cur.ny);
   if(cur.inZ){strikes++;say(q,strikes>=3?'Strike three':'Strike','bad')}else{balls++;say(q,balls>=4?'Ball four':'Ball')}
   q('mgHint').textContent=PITCH[cur.k].name;
   after(strikes>=3?'K':balls>=4?'BB':null);
  }
  function contact(tier){
   const r=rnd();
   if(tier===3){if(r<.12+.42*pow)return 'HR';if(r<.55+.25*pow)return rnd()<.08+.12*spd?'3B':'2B';return r<.9?'1B':'OUT'}
   if(r<.03+.12*pow)return 'HR';if(r<.14+.16*pow)return '2B';if(r<.5+.08*con)return '1B';return 'OUT';
  }
  // Early or late: a strip under the zone, the perfect window green in the middle, good timing yellow around it.
  function timing(dt){
   const t=q('mgTiming'),x=clamp(dt/SPAN,-1,1);t.hidden=false;
   t.querySelector('.mg-tg').style.width=(GOOD/SPAN*100)+'%';t.querySelector('.mg-tp').style.width=(PERFECT/SPAN*100)+'%';
   t.querySelector('b').style.left=(50+50*x)+'%';
  }
  function swing(tp){
   if(locked||!cur||cur.swung!=null)return;const now=tp||performance.now();if(now<cur.t0)return;
   cur.swung=now;locked=true;const dt=now-(cur.t0+cur.T),a=Math.abs(dt);
   const pc=q('mgPci');pc.classList.remove('swing');void pc.offsetWidth;pc.classList.add('swing');
   let tier=a<=PERFECT?3:a<=GOOD?2:a<=FOUL?1:0;
   const dx=(cur.nx-pci.x)/HW,dy=(cur.ny-pci.y)/HH,d=Math.max(Math.abs(dx),Math.abs(dy));
   tier=Math.min(tier,d<=.45?3:d<=1?2:d<=1.25?1:0);
   if(!cur.inZ){const far=Math.max(Math.abs(cur.nx),Math.abs(cur.ny))-1;tier=Math.max(0,tier-1-(far>.3?1:0))}
   const when=a<=PERFECT?'Perfect timing':dt<0?(a>FOUL?'Way early':'Early'):(a>FOUL?'Way late':'Late');
   const where=d<=.45?'on the barrel':d<=1?'in your zone':Math.abs(dy)>=Math.abs(dx)?(dy>0?'swung over it':'swung under it'):(dx>0?'zone too far left':'zone too far right');
   q('mgHint').textContent=`${PITCH[cur.k].name} · ${when} · ${where}`;
   timing(dt);
   setTimeout(()=>{
    stop?.();spotAt(q,cur.nx,cur.ny);
    if(tier===0){q('mgBall').hidden=true;pc.classList.add('miss');strikes++;say(q,strikes>=3?'Struck him out':'Swing and a miss','bad');return after(strikes>=3?'K':null)}
    pc.classList.add('hit');
    if(tier===1&&rnd()<.75){if(strikes<2)strikes++;say(q,'Foul ball');return after(null)}
    const type=tier===1?'OUT':contact(tier);if(tier===3)perfects++;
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
   q('mgCtl').innerHTML='<button type="button" class="btn primary mg-go" id="mgDone" data-autofocus>Continue</button>';
   q('mgDone').onclick=()=>close(el,res,{type:last,results,perfects});q('mgDone').focus({preventScroll:true});
  }
  // A tap puts the box where you tapped and swings (taps before the pitch only place it).
  const stg=q('mgStage');
  stg.addEventListener('pointerdown',e=>{
   if(e.button>0)return;const now=performance.now(),G=geo(q),x=e.clientX-G.st.left,y=e.clientY-G.st.top;tapAt(q,x,y);
   if(locked&&cur)return;
   pci.x=clamp((x-G.zx)/(G.zw/2),-1.3,1.3);pci.y=clamp((y-G.zy)/(G.zh/2),-1.3,1.3);placePci();
   swing(now);
  });
  el.addEventListener('keydown',e=>{
   if(e.target.id==='mgDone'||e.target.id==='mgSim')return;
   if(e.key.startsWith('Arrow')){e.preventDefault();const k=.15;pci.x=clamp(pci.x+(e.key==='ArrowLeft'?-k:e.key==='ArrowRight'?k:0),-1.3,1.3);pci.y=clamp(pci.y+(e.key==='ArrowUp'?-k:e.key==='ArrowDown'?k:0),-1.3,1.3);placePci();return}
   if(e.key===' '||e.key==='Enter'){e.preventDefault();swing()}
  });
  addEventListener('resize',placePci);
  ctl0();count();requestAnimationFrame(placePci);setTimeout(next,reduce()?0:500);
 })}

 // ---------- pitching ----------
 // o: {pitcher, batters:[cards], kicker, title, sub, allowSim}. Faces each batter once.
 function pitch(o){return new Promise(res=>{
  const P=o.pitcher,L=o.batters;let bi=0;
  const stf=g01(tool(P,'spa','stf')),ctl=g01(tool(P,'ctl','ctl'));
  const {el,q}=shell({kind:'mg-pitching',kicker:o.kicker||'Pitching',title:o.title||'Your pitch',sub:o.sub,pitcher:P,batter:L[0]});
  let balls=0,strikes=0,pt='FB',last=null,phase='aim',meter=.5,raf=0,mT0=0,drag=null,paused=null;const aim={nx:0,ny:0};const results=[];
  const per=reduce()?1600:1050-250*stf,meterAt=t=>{const x=(((t-mT0)/per)%2+2)%2;return x<1?x:2-x};
  const B=()=>L[bi],con=()=>g01(tool(B(),'spd','con')),pow=()=>g01(tool(B(),'atk','pow')),eye=()=>clamp(((B().z?.eye??0)+2)/4,0,1);
  // Meter bands, as a share of the bar centered on the middle (Perfect green, Great yellow, Good cream, Off red). Control widens all of them.
  const ZP=.05+.07*ctl,ZG=ZP+.1+.06*ctl,ZD=ZG+.14;
  const GRADE={perfect:'Perfect!',great:'Great',good:'Good',off:'Off the mark'};
  const count=()=>{q('mgCount').innerHTML=`<span class="mg-bs"><b>B</b>${dots(balls,4,'b')}</span><span class="mg-bs"><b>S</b>${dots(strikes,3,'s')}</span>${L.length>1?`<span class="mg-ab">Batter ${Math.min(bi+1,L.length)} of ${L.length}</span>`:''}`};
  // Each pitch: the meter is already running. Drag anywhere on the field to move the aim; tap to throw.
  function pickUI(){
   say(q,'');q('mgSpot').hidden=true;
   q('mgHint').textContent='Drag to aim · tap to throw when the needle is in the green';
   q('mgCtl').innerHTML=`<div class="mg-pitches" role="radiogroup" aria-label="Pitch">${Object.entries(PITCH).map(([k,v])=>`<button type="button" role="radio" aria-checked="${k===pt}" data-pt="${k}" class="${k===pt?'on':''}">${v.name}</button>`).join('')}</div>
    <div class="mg-meter" id="mgMeter"><span class="mz d" style="width:${ZD*100}%"></span><span class="mz g" style="width:${ZG*100}%"></span><span class="mz p" style="width:${ZP*100}%"></span><i id="mgNeedle"></i></div>
    <div class="mg-mkey" id="mgMKey"><span class="p">Perfect</span><span class="g">Great</span><span class="d">Good</span><span class="o">Off</span></div>
    ${o.allowSim?`<button type="button" class="btn quiet mg-sim" id="mgSim">${o.simLbl||'Sim this at-bat'}</button>`:''}`;
   q('mgCtl').querySelectorAll('[data-pt]').forEach(b=>b.onclick=()=>{pt=b.dataset.pt;q('mgCtl').querySelectorAll('[data-pt]').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-checked',x===b)})});
   if(q('mgSim'))q('mgSim').onclick=()=>{cancelAnimationFrame(raf);close(el,res,{type:null,sim:true})};
   q('mgCtl').querySelector('[data-pt].on').focus({preventScroll:true});
   placeAim();startMeter();
  }
  const placeAim=()=>{if(!el.isConnected)return;const G=geo(q),a=q('mgAim');a.hidden=false;a.style.transform=`translate3d(${(G.zx+aim.nx*G.zw/2).toFixed(1)}px,${(G.zy+aim.ny*G.zh/2).toFixed(1)}px,0) translate(-50%,-50%)`};
  function startMeter(){
   phase='aim';paused=null;mT0=performance.now();runMeter();
  }
  function runMeter(){cancelAnimationFrame(raf);const nd=q('mgNeedle');const f=now=>{meter=meterAt(now);nd.style.left=(meter*100)+'%';raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
  // The needle stops the moment a finger lands, so a tap throws exactly where it shows. If the touch turns into a drag
  // (or a long press), the needle picks up from where it stopped instead of jumping ahead.
  function holdMeter(t){if(phase!=='aim'||paused!=null)return;cancelAnimationFrame(raf);paused=t;meter=meterAt(t);q('mgNeedle').style.left=(meter*100)+'%'}
  function resumeMeter(){if(paused==null||phase!=='aim')return;mT0+=performance.now()-paused;paused=null;runMeter()}
  // The needle is read at the moment your finger went down.
  function release(t){
   if(phase!=='aim')return;cancelAnimationFrame(raf);phase='flight';meter=paused!=null?meterAt(paused):meterAt(t||performance.now());paused=null;q('mgNeedle').style.left=(meter*100)+'%';
   const off=Math.abs(meter-.5)*2,grade=off<=ZP?'perfect':off<=ZG?'great':off<=ZD?'good':'off';
   const miss=grade==='perfect'?.05*rnd():grade==='great'?.1+.12*rnd():grade==='good'?.28+.22*rnd():(.6+.5*rnd())*(1.2-.5*ctl),ang=rnd()*Math.PI*2;
   const nx=aim.nx+Math.cos(ang)*miss,ny=aim.ny+Math.sin(ang)*miss*1.1;
   q('mgMeter').classList.add('hit-'+grade);q('mgMeter').insertAdjacentHTML('beforeend',`<span class="mg-mg ${grade}" style="left:${Math.min(90,Math.max(10,meter*100)).toFixed(1)}%">${{perfect:'Perfect!',great:'Great',good:'Good',off:'Off'}[grade]}</span>`);
   say(q,GRADE[grade],grade==='off'?'bad':grade==='good'?'':'good');
   q('mgHint').textContent=`${PITCH[pt].name} · ${grade==='perfect'?'right on the spot':grade==='great'?'just off the spot':grade==='good'?'missed the spot a little':'way off the spot'}`;
   const T=(700-200*stf)*PITCH[pt].t,cur={k:pt,nx,ny,dir:rnd()<.5?-1:1,t0:performance.now()+(reduce()?0:350)};
   q('mgP').classList.remove('wind');void q('mgP').offsetWidth;q('mgP').classList.add('wind');
   let stopF=null;stopF=fly(q,cur,T,t=>{if(t>=1){stopF?.();spotAt(q,nx,ny);setTimeout(()=>batterActs(nx,ny,grade),reduce()?0:60);return false}});
  }
  function batterActs(nx,ny,grade){
   const inZ=Math.abs(nx)<=1&&Math.abs(ny)<=1,edge=Math.max(Math.abs(nx),Math.abs(ny));
   let sw=inZ?.56+.3*(1-edge):Math.max(.05,.38-.32*(edge-1))*(1.15-.6*eye());
   if(strikes===2)sw+=inZ?.18:.12;if(balls===3&&!inZ)sw*=.6;if(!balls&&!strikes&&inZ)sw-=.1;
   const type=pt;let out=null;
   if(rnd()>=sw){
    if(inZ){strikes++;say(q,strikes>=3?'Strike three, looking':'Called strike','good');out=strikes>=3?'K':null}
    else{balls++;say(q,balls>=4?'Ball four':'Ball','bad');out=balls>=4?'BB':null}
   }else{
    q('mgStage').classList.remove('swing');void q('mgStage').offsetWidth;q('mgStage').classList.add('swing');
    const c=.5+.32*con()-.3*stf+(inZ?.2*(1-edge):-.3)+(type===last?.1:0)-(type==='CH'&&last==='FB'?.1:0)-(type==='CB'&&last==='FB'?.05:0)-({perfect:.08,great:.04,good:0,off:-.04}[grade]);
    if(rnd()>c){strikes++;say(q,strikes>=3?'Struck him out':'Swing and a miss','good');out=strikes>=3?'K':null}
    else if(rnd()<Math.min(.6,.3+.25*edge)){if(strikes<2)strikes++;say(q,'Foul ball')}
    else{
     const qy=(1-Math.min(1,edge))*.55+pow()*.35+rnd()*.35-stf*.15+(type===last?.06:0);
     out=qy>1.02?'HR':qy>.86?(rnd()<.15?'3B':'2B'):qy>.64?'1B':'OUT';
     launch(q,out);say(q,CALL[out],HIT.includes(out)?(out==='HR'?'hr bad':'bad'):'good');
    }
   }
   last=type;count();
   setTimeout(()=>{
    q('mgBall').getAnimations().forEach(a=>a.cancel());q('mgBall').hidden=true;
    q('mgSpot').hidden=true;if(!out)return pickUI();
    results.push(out);bi++;balls=0;strikes=0;
    if(bi>=L.length)return finish();
    q('mgB').src=art(B());q('mgB').nextElementSibling.textContent=String(B().name).replace(/^Shiny /,'');count();pickUI();
   },out?(out==='HR'?1500:1200):900);
  }
  function finish(){
   phase='done';count();q('mgHint').textContent='';q('mgAim').hidden=true;
   const outs=results.filter(t=>t==='OUT'||t==='K').length,ks=results.filter(t=>t==='K').length,lastR=results[results.length-1];
   say(q,L.length>1?`${outs} out${outs===1?'':'s'}${ks?` · ${ks} K`:''}`:(lastR==='K'?'Strikeout':CALL[lastR]),lastR==='K'||lastR==='OUT'||L.length>1&&outs>=2?'good':'');
   q('mgCtl').innerHTML='<button type="button" class="btn primary mg-go" id="mgDone" data-autofocus>Continue</button>';
   q('mgDone').onclick=()=>close(el,res,{type:lastR,results});q('mgDone').focus({preventScroll:true});
  }
  const stg=q('mgStage');
  stg.addEventListener('pointerdown',e=>{
   if(e.button>0||phase!=='aim')return;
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
  // Tapping the meter (or anywhere below the field that isn't a button) throws too.
  q('mgCtl').addEventListener('pointerdown',e=>{if(phase==='aim'&&!e.target.closest('button'))release(performance.now())});
  el.addEventListener('keydown',e=>{
   if(e.target.id==='mgDone'||e.target.id==='mgSim')return;
   if(phase==='aim'&&e.key.startsWith('Arrow')){e.preventDefault();const d=.2;aim.nx=clamp(aim.nx+(e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0),-1.7,1.7);aim.ny=clamp(aim.ny+(e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0),-1.7,1.7);placeAim();return}
   if(e.key===' '||e.key==='Enter'&&!e.target.closest('[data-pt]')){e.preventDefault();release()}
  });
  addEventListener('resize',placeAim);
  count();pickUI();
 })}
 window.vrMini={bat,pitch};
})();
