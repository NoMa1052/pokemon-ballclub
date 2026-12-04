/* v5: How to play as a short start card plus tap-to-open topics, written for Packs with 16 players. */
(() => {
 const topic=(title,body)=>`<details class="help-topic"><summary>${title}</summary><div class="help-body">${body}</div></details>`;
 const list=items=>`<ul>${items.map(x=>`<li>${x}</li>`).join('')}</ul>`;
 const art=k=>`<img class="help-ico" src="${ITEM_ART[k]}" alt="">`;
 const item=(icon,name,per,text)=>`<div class="help-item">${icon}<div><b>${name}</b><small>${per}</small><p>${text}</p></div></div>`;
 const pick=n=>BYID.get(n);
 const byName=n=>MONS.find(m=>m.name===n&&!m.shiny);
 const pic=inner=>`<div class="help-pic" aria-hidden="true">${inner}</div>`;
 const evoPic=()=>{const c=['Charmander','Charmeleon','Charizard'].map(byName);if(c.some(x=>!x))return '';return pic(`<figure>${tok(c[0])}<figcaption>On your team</figcaption></figure><i>›</i><figure>${tok(c[1])}<figcaption>Pull this<b>+5</b></figcaption></figure><i>›</i><figure>${tok(c[2])}<figcaption>Then this<b>+8</b></figcaption></figure>`)};
 const movePic=()=>{const a=byName('Machamp'),b=byName('Pikachu');if(!a||!b)return '';return pic(`<figure>${tok(a)}<figcaption>1B</figcaption></figure><i>⇄</i><figure>${tok(b)}<figcaption>3B</figcaption></figure>`)};
 const seasonPic=()=>pic(`<div class="hp-rec"><span>1</span><span>0</span><span>4</span><i>–</i><span>5</span><span>8</span></div><span class="ch-stamp"><b>A</b><small>GRADE</small></span>`);
 const leaguePic=()=>pic(`<div class="hp-rows">${[['m1','1','You','104–58'],['m2','2','Your friend','97–65'],['m3','3','Their friend','91–71']].map(([c,n,t,r])=>`<div><span class="rk ${c}">${n}</span><b>${t}</b><em>${r}</em></div>`).join('')}</div>`);
 // Worked example for Reading a card: the sample's bat and glove, in runs, at its best fielding spot.
 const mathBox=m=>{setOverall(m);const s=FIELD_SLOTS.find(x=>x!=='DH'&&lbl(x)===m.hspot);if(!s)return '';
  const b=Math.round(m.batR),g=Math.round(m.fldR[s]),sg=n=>(n>=0?'+':'')+n;
  return `<div class="help-math"><b>${esc(m.name)} at ${lbl(s)}</b><span>Bat</span><em>${sg(b)} runs</em><span>Glove</span><em>${sg(g)} runs</em><span class="t">Total</span><em class="t">${sg(b+g)} runs = ${posOvr(m,s)}</em></div>`};
 const seriesPic=()=>pic(`<div class="hp-series"><b>Best of 7</b>${['w','l','w','w','w'].map(x=>`<span class="${x}">${x.toUpperCase()}</span>`).join('')}<em>4–1</em></div>`);
 howHTML=function(){
  const sample=pick(461)||pick(143)||BASE[0],leg=pick(150),shiny=BYID.get(SHINY_ID+212)||BYID.get(SHINY_ID+6);
  return `<div class="help">
  <div class="help-flow" role="img" aria-label="Open a pack, keep one card, give it a spot"><figure><img class="pack" src="pack-foil-v6.webp" alt=""><figcaption><b>1. Open a pack</b>5 random Pokémon</figcaption></figure><i aria-hidden="true">›</i><figure><div class="help-mini">${tcardHTML(sample,true)}</div><figcaption><b>2. Keep one</b>Tap a card for its ratings</figcaption></figure><i aria-hidden="true">›</i><figure><div><span class="spot" aria-hidden="true"><em>SS</em><strong>${posOvr(sample,'SS')}</strong></span></div><figcaption><b>3. Give it a spot</b>Each spot shows its rating</figcaption></figure></div>
  <p class="help-goal">Fill all 16 spots, then play a 162-game season. The dream is 162–0.</p><span id="quickPlay" hidden></span>
  <h3 class="help-more">Want more? Tap a topic.</h3>
  ${topic('Your items',
   item(art('super-rod'),'Super Rod','2 per run','Don\'t like the pack? Cast again for a new one before you pick.')+
   item(art('master-ball'),'Master Ball','1 per run','Keep two cards from one pack.')+
   item(art('rare-candy'),'Rare Candy','1 per run','Evolve or boost one teammate. It does not use a pick.')+
   item(`<span class="help-ico">${tok(sample)}</span>`,'Release','1 per run','Tap a player on your roster to let him go and draft a replacement.'))}
  ${topic('Reading a card',`<div class="help-card">${tcardHTML(sample)}</div><p>The big number is the card's best rating and the spot where it gets it. Ratings run 40 to 99.</p><p>The frame shows the tier: <b>bronze</b> under 65, <b>silver</b> 65 to 89, <b>gold</b> 90 and up.</p>${list([
   '<b>OFF</b>: hitting only. This is its rating as a DH.',
   '<b>DEF</b>: its glove alone, at its best fielding spot.',
   '<b>SP / RP</b>: pitching as a starter or reliever.'])}
   <h4>Why the big number is higher</h4><p>A fielder's rating adds up what his bat and his glove are each worth, in runs above an average player at that spot. Great at both beats either one alone.</p>${mathBox(sample)}
   <p>OFF and DEF each show one half, so both can sit below the big number. When you place a player, go by the rating on the spot.</p><p class="help-note">If the big number says SP or RP, it matches the pitching box.</p>
   <h4>The eight bars</h4><div class="keygrid">${KEY.map(([k,,orig,g,desc])=>`<div><b style="color:var(--${g})">${k}</b><span>${desc}</span><i>From ${orig}</i></div>`).join("")}</div>`)}
  ${topic('Evolve and train',evoPic()+list([
   'Pull the <b>next evolution</b> of a player you own to evolve him: +5 to his ratings, +8 after a second evolution.',
   'Pull a <b>duplicate</b> to train him: +2 each time, up to +10.',
   'Either one uses that pack\'s pick, and you still need to fill every spot.',
   'Tap a card marked Evolve or Train to preview the change first.']))}
  ${topic('Moving players around',movePic()+list([
   'Tap a player on the field to pick him up, then tap a spot.',
   'Tap an occupied spot to swap the two.',
   'Undo reverses your last move.',
   'Your roster locks when the season starts. Your best starter pitches first and your best reliever closes.']))}
  ${topic('Legendaries and shinies',`<div class="help-duo">${leg?`<figure>${tok(leg)}<figcaption>Legendary</figcaption></figure>`:''}${shiny?`<figure class="sh">${tok(shiny)}<figcaption>Shiny</figcaption></figure>`:''}</div>`+list([
   '<b>Legendary</b>: a pack can hold a rare sixth card. One on your roster adds +1 team rating. More do not stack.',
   '<b>Shiny</b>: a rare version with boosted stats.',
   '<b>Shiny spark</b>: a shiny lifts up to 5 teammates that share one of its types by a few points each, marked with a gold +.',
   '<b>God pack</b>: about 1 pack in 750 is all legends and top shinies.']))}
  ${topic('The season and your results',seasonPic()+list([
   'The season plays out month by month, then October if you make it.',
   'Results show your record, grade, MVP, best pitcher and your <b>weak link</b>: the spot that cost you the most wins.',
   '<b>Post</b> puts your team on the leaderboard, and on your league for a weekly team. <b>Share image</b> makes a picture of your team to send. <b>Play again</b> starts a new draft.',
   'Records is the leaderboard. Your Clubhouse has your best season, badge case, season log, rival record and your Pokédex of every Pokémon you have caught; its gear opens your account (on a computer, the Clubhouse is a tab in Records). Scouting rates every Pokémon at every spot.']))}
  ${topic('League and weekly challenge',leaguePic()+list([
   'Tap <b>League</b> to start a league or join one with a 5-character code.',
   '<b>Weekly challenge</b>: everyone opens the same pack at each pick and gets one attempt.',
   'Your league is ranked on that week\'s result. A new challenge starts every Monday at midnight Eastern.']))}
  ${topic('Rival series',seriesPic()+list([
   'After a season, tap <b>Pick a rival</b> to play a league mate in a best of 7. You can also play top clubs from the leaderboard as an exhibition.',
   'You choose each game\'s starter and decide when to go to the bullpen.',
   'Watch the at-bats, open the box score, or skip ahead.',
   'League series post to your league. Exhibitions are not posted.']))}
  ${topic('What each position needs',`<div class="needs">${[...FIELD_SLOTS,"SP","RP"].map(s=>`<div><b>${s==="RP"?"CL / SU":s}</b><span>${NEEDS[s]}</span></div>`).join("")}</div><p class="help-note">C catcher · SS shortstop · LF, CF, RF outfield · DH hitter only · SP starter · CL closer · SU setup. Defense matters most at C, SS and CF.</p>`)}
  ${topic('Body and type perks',`${list([
   'Few or no arms hurts throwing and pitching.',
   'Heavy Pokémon hit for power but lose infield range.',
   'Fliers cover more outfield.'])}<p>Types give small boosts that are already in the ratings:</p><div class="guide-perks">${Object.entries(PERKS).map(([type,benefit])=>`<div style="--perk-color:${TYPE_COLORS[type]}"><b>${cap(type)}</b><span>${benefit}</span></div>`).join("")}</div>`)}
  </div>`;
 };
})();

/* Victory Road guide (Dec 4): the ? in Victory Road opens its own How to play, laid out like Pack mode's. */
(() => {
 const topic=(title,body)=>`<details class="help-topic"><summary>${title}</summary><div class="help-body">${body}</div></details>`;
 const list=items=>`<ul>${items.map(x=>`<li>${x}</li>`).join('')}</ul>`;
 const pic=inner=>`<div class="help-pic vrh-pic" aria-hidden="true">${inner}</div>`;
 const badges=()=>pic(Array.from({length:8},(_,i)=>`<img src="vr-badge-${i+1}.png" alt="">`).join(''));
 const four=()=>pic(['lorelei','bruno','agatha','lance','blue'].map((k,i)=>`<figure><img class="vrh-face" src="vr-leader-${k}.png" alt=""><figcaption>${i<4?i+1:'Champ'}</figcaption></figure>`).join(''));
 const hp=()=>pic(`<div class="vrh-hp"><span><i style="width:100%"></i></span><em>Fresh</em></div><div class="vrh-hp"><span><i class="mid" style="width:45%"></i></span><em>Tired</em></div><div class="vrh-hp"><span><i class="lo" style="width:6%"></i></span><em>Faints at 0</em></div>`);
 function vrHowHTML(){
  const starter=BYID.get(4)||BYID.get(1)||BASE[0];
  return `<div class="help">
  <div class="help-flow" role="img" aria-label="Open packs, level up your club, win badges"><figure><img class="pack" src="vr-pack-kanto.webp" alt=""><figcaption><b>1. Open packs</b>Keep cards for your club</figcaption></figure><i aria-hidden="true">›</i><figure><div class="help-mini">${tcardHTML(starter,true)}</div><figcaption><b>2. Level them up</b>Every game earns XP</figcaption></figure><i aria-hidden="true">›</i><figure><div><img class="vrh-badge" src="vr-badge-1.png" alt=""></div><figcaption><b>3. Win badges</b>Beat the 8 Kanto gyms</figcaption></figure></div>
  <p class="help-goal">Build a club from packs, beat all 8 gyms, then take down the Elite Four and Blue.</p>
  <h3 class="help-more">Want more? Tap a topic.</h3>
  ${topic('Getting started',list([
   'Sign in first. Your club saves to your account.',
   'Pick a region and a starter, then open 4 starter packs. You keep every card from those.',
   'Home, Club, Shop, Gyms and Earn run along the top of Victory Road.']))}
  ${topic('Packs and the Shop',list([
   'A region pack costs 150 coins. Keep 1 card; the other 4 sell for coins (bronze 3, silver 10, gold 30).',
   'A repeat of a Pokémon you own is XP for that Pokémon instead.',
   '<b>Super Rod</b>: swap a pack you just opened for a new one.',
   '<b>Poké Mart</b>: Luck Incense triples the gold odds on your next pack, a Big Nugget makes one card in it gold, a Master Ball keeps 2 cards from one pack, and Rare Candy is +1 level for anyone.',
   'Gold cards get likelier as you earn badges.']))}
  ${topic('Your club',list([
   '<b>Club</b> holds your lineup, rotation, bullpen and batting order.',
   'The bench holds 6. Opening packs can push you over; you have until your next game to release someone, and releasing pays coins.',
   '<b>Chemistry</b>: teammates who share a type or a region boost each other, up to +6 each.']))}
  ${topic('Levels, evolution and TMs',list([
   'Every game gives XP to the Pokémon who played, more for hits, homers and strikeouts.',
   'Each level is +1 to every rating, up to Lv 10. Basic forms evolve at Lv 5, middle forms at Lv 9.',
   '<b>TMs</b>: a hitter unlocks one after 10 hits and another after 5 home runs. A pitcher unlocks one after 15 strikeouts and another after 45. You pick the stat it improves.']))}
  ${topic('Route trainers and gyms',badges()+list([
   'Beat the 3 route trainers on the way to a gym before you can challenge it.',
   'A gym charges a fee to play. Lose and the fee is gone. Rematches after you win cost half as much.',
   'Gym series are best of 5. Win for coins, an item and the badge, and your first win lets you take any one of the leader\'s Pokémon.',
   '<b>Type matchups</b>: a hitter whose type beats the pitcher\'s hits him better (▲), and one the pitcher\'s type beats hits worse (▼). Each gym throws its own types, so bat your ▲ hitters higher.']))}
  ${topic('Elite Four',four()+list([
   'Opens once you have all 8 badges. Entry is 300 coins.',
   'Lorelei, Bruno, Agatha and Lance back to back, then Blue for the title. Best of 5 each.',
   'No Pokémon Center during a run, and HP carries over. Lose a series and the run starts over from Lorelei.']))}
  ${topic('HP and the Pokémon Center',hp()+list([
   'Games wear players down. Sitting out heals them, and so does time.',
   'At 0 HP a Pokémon faints. Your club can\'t play until he\'s healed or swapped out.',
   'The Pokémon Center on Home heals everyone for coins.']))}
  ${topic('Playing a game',list([
   'Every game gives you at least 2 at-bats and a pitching turn, plus manager calls late in close games: steal, bunt, or walk him on purpose.',
   'Tap <b>Take over</b> to play any at-bat or pitch yourself, or let the rest sim.',
   'Games you play out earn 50% more XP than simmed ones.']))}
  ${topic('Mini games',list([
   '<b>At bat</b>: you get a beat before each pitch to pick a Contact or Power swing.',
   '<b>On the mound</b>: every pitcher throws a fastball plus two pitches from his types, with the mph on the radar.',
   '<b>In the field</b>: your fielder runs on his own. Tap Dive or Throw when the needle hits the green.',
   '<b>On the bases</b>: to steal, tap Go the moment the pitcher starts his pitch. Throw over when the lead bar turns red. A bunt call is yours to square.']))}
  ${topic('Earning coins',list([
   '<b>Daily pack</b>: claim one every day. Day 7 adds a Super Rod.',
   '<b>Today\'s jobs</b>: three a day, 40 coins each, and a Rare Candy for finishing all three.',
   '<b>Exhibitions</b>: 5 a day, 25 coins for a win and 5 for a loss.',
   '<b>Practice</b>: 3 a day. XP for anyone, bench included.',
   '<b>Home Run Derby</b>: once a day, 10 outs, 5 coins a homer and 25 more for 10 or more.',
   '<b>Missions</b> pay coins and items once each, like opening 5 packs or earning your first badge. Finishing a draft season in Pack mode counts too.']))}
  </div>`;
 }
 const how=document.getElementById('how'),title=document.getElementById('howTitle');
 window.openVRHow=function(){
  if(!how)return;
  title.textContent='Victory Road';document.getElementById('howBody').innerHTML=vrHowHTML();how.hidden=false;
  how.querySelector('.sheet-body')?.scrollTo?.(0,0);
 };
 // The help button opens whichever guide fits the game you're in.
 document.getElementById('howBtn')?.addEventListener('click',e=>{
  if(document.body.classList.contains('vr-on')){e.stopImmediatePropagation();e.preventDefault();openVRHow();return}
  if(title)title.textContent='How to play';
 },true);
})();
