/* New look. Runs after each render and only rearranges what is on screen.
   It never writes to the dynasty save. Turn it off in Settings > Look. */
const LOOK_KEY='dynastyHQ_look';
let look4=(()=>{try{return localStorage.getItem(LOOK_KEY)!=='classic'}catch{return true}})();
let dashTab4='Overview';
const roles4={HC:'Head coach',OC:'Offensive coordinator',DC:'Defensive coordinator'};
const nice4=d=>{const t=/^\d{4}-\d\d-\d\d$/.test(d||'')&&new Date(d+'T12:00:00');return t?t.toLocaleDateString('en-US',{month:'short',day:'numeric'}):''};

function setLook4(on){
 look4=on;
 try{localStorage.setItem(LOOK_KEY,on?'new':'classic')}catch{}
 const sheet=document.getElementById('modernSheet');
 if(sheet)sheet.disabled=!on;
 document.getElementById('tabs4').hidden=!on;
 render();
}

function byDate4(games){
 const list=games.slice();
 if(list.every(g=>g.date))list.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 return list;
}

/* Scoreboard for one game: your team on top, opponent below. */
function scorebug4(g,school){
 const line=(team,rank,score,won)=>`<div class="bugLine4 ${won?'won4':''}">${logoMark(team)}<span class="bugTeam4">${num(rank)>0?`<small>#${num(rank)}</small> `:''}${esc(team)}</span><b>${score}</b></div>`;
 const done=played(g);
 return `<div class="bug4">${line(school,g.myRank,done?num(g.ptsFor):'',g.result==='W')}${line(g.opponent,g.opponentRank,done?num(g.ptsAgainst):'',g.result==='L')}</div>`;
}

function hero4(s){
 const games=byDate4(gamesFor()),done=games.filter(played);
 const last=done.at(-1),next=games.find(g=>!played(g)&&!g.result);
 const about=g=>[g.bowl||(g.stage!=='Regular season'?g.stage:g.week?'Week '+g.week:''),nice4(g.date)].filter(Boolean).map(esc).join(', ');
 const nextBox=next?`<div class="game4"><p>Up next${about(next)?' · '+about(next):''}</p>${scorebug4(next,s.school)}<button onclick="newGame('${esc(next.id)}')">Enter result</button></div>`:'';
 const lastBox=last?`<div class="game4"><p>Last game${about(last)?' · '+about(last):''}</p>${scorebug4(last,s.school)}</div>`:'';
 return `<div class="hero4"><div class="heroTop4"><p>${[currentSeason()+' season',s.conference,roles4[s.role]||s.role].filter(Boolean).map(esc).join(' · ')}</p></div>
 <div class="heroMain4"><div class="heroName4"><h2>${esc(s.school)}</h2><div class="heroRecord4">${done.length?record(done).replaceAll('-','–'):'0–0'}</div></div>
 <div class="heroGames4">${lastBox}${nextBox||(last?'':'<div class="game4"><p>No games yet</p><button onclick="newGame()">Add game</button></div>')}</div></div></div>`;
}

/* What sits under the tabs on Overview, and which header style is on. */
let stripPick4='front',bannerPick4='night';

/* Lead story from the latest game, with the season's other news beside it. */
function front4(games,s,root){
 const done=games.filter(played),last=done.at(-1);
 if(!last)return '';
 const over=done.length===games.length,m=margin4(last),big=Math.abs(m)>=21,close=Math.abs(m)<=3;
 const verb=last.result==='W'?(close?'holds off':big?'rolls past':'beats'):last.result==='L'?(close?'comes up just short against':big?'gets run over by':'falls to'):'ties';
 const where=last.bowl||(last.stage!=='Regular season'?last.stage:''),rec=record(done).replaceAll('-','–');
 const foe=(num(last.opponentRank)>0?'No. '+num(last.opponentRank)+' ':'')+last.opponent;
 const items=[];
 for(const x of db.accolades.filter(x=>x.type==='Awards'&&+x.year===currentSeason()))items.push(['Awards',`${db.players.find(p=>p.id===x.playerId)?.name||s.school} wins the ${x.award}`,'Awards & draft']);
 for(const r of [...root.querySelectorAll('.broken33 tbody tr')].slice(0,2)){const t=[...r.cells].map(c=>c.textContent);items.push(['Record book',`${t[2]} sets the ${t[0].toLowerCase()} record for ${t[1].toLowerCase().replace(/tds$/,'touchdowns')}: ${t[4]}`,'New records'])}
 const drafted=db.accolades.filter(x=>x.type==='Drafted'&&+x.year===currentSeason()).length;
 if(drafted)items.push(['NFL draft',`${drafted} ${s.school} player${drafted>1?'s':''} drafted`,'Awards & draft']);
 const upset=done.filter(g=>g.result==='W'&&num(g.opponentRank)>0).sort((a,b)=>num(a.opponentRank)-num(b.opponentRank))[0];
 if(upset&&upset!==last)items.push(['Best win',`No. ${num(upset.opponentRank)} ${upset.opponent} goes down ${num(upset.ptsFor)}–${num(upset.ptsAgainst)}`,'Schedule']);
 let run=1,top=0;done.forEach((g,i)=>{run=g.result==='W'?(i&&done[i-1].result==='W'?run+1:1):0;top=Math.max(top,run)});
 if(top>2)items.push(['Streak',`${s.school} won ${top} in a row this season`,'Schedule']);
 const next=games.find(g=>!played(g));
 if(next)items.unshift(['Up next',`${next.opponent}${nice4(next.date)?', '+nice4(next.date):''}`,'Schedule']);
 const foeColor=tileColor4(last.opponent);
 return `<section class="front4"><button class="story4" onclick="newGame('${esc(last.id)}')"><span class="versus4" style="--foe:${foeColor}">${logoMark(s.school)}<b class="${last.result==='W'?'won4':''}">${num(last.ptsFor)}</b><b class="${last.result==='L'?'won4':''}">${num(last.ptsAgainst)}</b>${logoMark(last.opponent)}</span><strong>${esc(s.school)} ${verb} ${esc(foe)}${where?` in the ${esc(where)}`:''}</strong><span>${over?`The season ends at ${rec}.`:`The record moves to ${rec}.`} ${num(last.ptsFor)} points scored, ${num(last.ptsAgainst)} allowed${nice4(last.date)?' on '+nice4(last.date):''}.</span></button><div class="news4"><h3>Around the program</h3>${items.slice(0,5).map(([k,t,tab])=>`<button onclick="openTab4('${esc(tab)}')"><small>${k}</small><strong>${esc(t)}</strong></button>`).join('')||'<p class="muted">Awards, records and big wins show up here.</p>'}</div></section>`;
}

/* Your stars as jersey backs in the school's colors. */
function jerseys4(games,s){
 const rows=db.seasonPlayers.filter(sp=>+sp.season===currentSeason()&&!sp.didNotPlay),used=new Set();
 const pair=colors34[s.school]||['#4a4f57','#ffffff'],lum=h=>h.slice(1).match(/../g).reduce((t,x,i)=>t+parseInt(x,16)*[.3,.59,.11][i],0);
 const ink=Math.abs(lum(pair[0])-lum(pair[1]))>70?pair[1]:contrast(pair[0])==='#ffffff'?'#ffffff':'#0b0d10';
 const cards=[['Passing yards','Passing TDs','TD'],['Rush yards','Rush TDs','TD'],['Receiving yards','Receiving TDs','TD'],['Tackles','Sacks','sacks'],['Sacks','TFL','TFL'],['Interceptions caught','Tackles','tackles']].map(([k,k2,u])=>{
  const top=rows.filter(r=>!used.has(r.playerId)).sort((a,b)=>statVal(b,k)-statVal(a,k))[0];
  if(!top||!statVal(top,k))return '';
  used.add(top.playerId);
  const p=db.players.find(p=>p.id===top.playerId)||{},last=String(p.name||'').replace(/ (jr\.?|sr\.?|i{2,3}|iv)$/i,'').split(' ').slice(1).join(' ').toUpperCase()||String(p.name||'').toUpperCase();
  const won=db.accolades.filter(a=>a.playerId===p.id&&+a.year===currentSeason()&&a.type!=='Drafted').map(a=>a.type==='Awards'?a.award:a.type.replace('All ','All-'));
  return `<button class="jersey4" onclick="playerProfile('${esc(p.id)}')"><svg viewBox="0 0 220 210" aria-hidden="true"><path d="M78 12Q110 30 142 12L176 26 214 84 180 106 168 88V210H52V88L40 106 6 84 44 26Z" fill="${pair[0]}"/><path d="M168 88V210H140Q158 140 150 20L176 26 214 84 180 106Z" fill="#0002"/><path d="M13 88 35 102 41 93 19 78ZM207 88 185 102 179 93 201 78Z" fill="${ink}"/><path d="M78 12Q110 30 142 12L146 14Q110 42 74 14Z" fill="${ink}"/><text x="110" y="66" text-anchor="middle" font-size="${last.length>9?17:21}" font-weight="750" letter-spacing="1" fill="${ink}" ${last.length>12?'textLength="108" lengthAdjust="spacingAndGlyphs"':''}>${esc(last)}</text><text x="110" y="172" text-anchor="middle" font-size="118" font-weight="850" style="font-stretch:75%" fill="${ink}">${esc(p.number??'')}</text></svg><span><strong>${esc(p.name)}</strong><small>${esc(p.pos)} · ${esc(top.classYear||'')}</small><b>${statVal(top,k).toLocaleString()}</b><small>${esc(k.replace('Rush ','Rushing ').toLowerCase())}, ${statVal(top,k2)} ${u}</small>${won.length?`<em>${esc(won.join(', '))}</em>`:''}</span></button>`;
 }).filter(Boolean).slice(0,4);
 return `<section class="strip4"><h3>Your stars</h3>${cards.length?`<div class="jerseys4">${cards.join('')}</div>`:empty('Stars appear once season stats are entered.')}</section>`;
}

/* Six goals every season chases, lit as they are met. */
function goals4(games,s){
 const done=games.filter(played),over=done.length>0&&done.length===games.length,wins=done.filter(g=>g.result==='W');
 const post=g=>g.stage==='Bowl game'||g.stage==='Playoff'||g.stage==='National championship'||!!g.bowl;
 const t=titles34(s),seeded=!!db.playoffs?.[String(s.year)]?.seeds?.includes(s.school);
 const best=wins.filter(g=>num(g.opponentRank)>0).sort((a,b)=>num(a.opponentRank)-num(b.opponentRank))[0],bowlWin=wins.find(post);
 const list=[
  ['Win 10 games',wins.length>=10,`${wins.length} of 10`,Math.min(1,wins.length/10)],
  ['Beat a ranked team',!!best,best?`#${num(best.opponentRank)} ${best.opponent}`:'None yet'],
  ['Win the conference',t.conference,s.conference||''],
  ['Make the playoff',seeded||games.some(g=>g.stage==='Playoff'),seeded?`Seed ${db.playoffs[String(s.year)].seeds.indexOf(s.school)+1}`:'12-team field'],
  ['Win in the postseason',!!bowlWin,bowlWin?`Beat ${bowlWin.opponent}`:'Bowl or playoff'],
  ['Win it all',t.national,'National championship']
 ];
 const met=list.filter(x=>x[1]).length;
 return `<section class="strip4"><div class="goalHead4"><h3>Season goals</h3><p>${met} of ${list.length} met</p></div><div class="goals4">${list.map(([name,ok,note,part])=>`<div class="goal4 ${ok?'met4':over?'miss4':''}"><svg viewBox="0 0 48 54" aria-hidden="true"><path d="M24 2 45 10V27C45 40 34 48 24 52 14 48 3 40 3 27V10Z"/>${ok?'<path class="tick4" d="M14 27 21 34 35 19"/>':over?'<path class="tick4" d="M17 20 31 34M31 20 17 34"/>':''}</svg><strong>${name}</strong><small>${esc(ok?note:over?(part!=null?note:'Missed'):note)}</small></div>`).join('')}</div></section>`;
}

/* Wins piling up game by game, against your other seasons. */
function pace4(games,s){
 const phone=innerWidth<700,W=phone?358:1080,H=phone?250:290,R=phone?88:150,B=26;
 const lines=db.seasons.map(x=>{let w=0;const g=byDate4(gamesFor(x.year)).filter(played);return {y:+x.year,school:x.school,pts:[0,...g.map(g=>w+=g.result==='W'?1:0)],rec:record(g)}}).filter(l=>l.pts.length>1);
 const me=lines.find(l=>l.y===currentSeason());
 if(!me)return '';
 const maxX=Math.max(...lines.map(l=>l.pts.length-1)),maxY=Math.max(...lines.flatMap(l=>l.pts));
 const X=i=>10+i/maxX*(W-R-10),Y=v=>H-B-v/maxY*(H-B-14);
 const tags=lines.map(l=>({l,y:Y(l.pts.at(-1))})).sort((a,b)=>a.y-b.y);
 for(let i=1;i<tags.length;i++)tags[i].y=Math.max(tags[i].y,tags[i-1].y+19);
 const spill=tags.at(-1).y-(H-B);if(spill>0)for(const t of tags)t.y-=spill;
 const path=l=>l.pts.map((v,i)=>`${i?'L':'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
 const others=lines.filter(l=>l!==me),n=me.pts.length-1,ahead=others.filter(l=>l.pts.length>n&&l.pts[n]>me.pts[n]).length,same=others.filter(l=>l.pts.length>n&&l.pts[n]===me.pts[n]).length;
 const title=!others.length?'Win pace':ahead===0?(same?`Tied for your best start through ${n} games`:`Your best pace yet through ${n} games`):`${ahead} of your other seasons had more wins through ${n} games`;
 return `<section class="strip4"><h3>${title}</h3><svg class="pace4" viewBox="0 0 ${W} ${H}" role="img" aria-label="Wins by game for each season">${[0,5,10].filter(v=>v<=maxY).map(v=>`<path d="M10 ${Y(v)}H${W-R}" stroke="var(--line)"/>${v?`<text x="10" y="${Y(v)-6}" class="axis4">${v} wins</text>`:''}`).join('')}<text x="10" y="${H-6}" class="axis4">Game 1</text><text x="${W-R}" y="${H-6}" text-anchor="end" class="axis4">Game ${maxX}</text>${[...others,me].map(l=>`<path d="${path(l)}" class="${l===me?'now4':'was4'}"/>`).join('')}<circle cx="${X(n)}" cy="${Y(me.pts[n])}" r="6" class="dot4"/>${tags.map(({l,y})=>`<text x="${W-R+12}" y="${y+5}" class="${l===me?'nowTag4':'tag4'}" onclick="jumpSeason3(${l.y})">${l.y}  ${l.rec}</text>`).join('')}</svg></section>`;
}

const margin4=g=>num(g.ptsFor)-num(g.ptsAgainst);
/* Black teams use their second color, so they still stand out on the dark page. */
function tileColor4(team){
 const [main,trim]=colors34[team]||['#4a4f57','#ffffff'];
 const light=hex=>hex.slice(1).match(/../g).reduce((t,x)=>t+parseInt(x,16),0)/3;
 return light(main)>=22?main:light(trim)<235?trim:'#4a4f57';
}

function strip4(s,root){
 const games=byDate4(gamesFor());
 if(!games.length)return '';
 return {front:front4,jerseys:jerseys4,goals:goals4,pace:pace4}[stripPick4]?.(games,s,root)||'';
}

/* A real star for each school. Schools without one show their logo instead. */
const stars4={
 'North Carolina':{name:'Drake Maye',file:'players/north-carolina'},
 'Charlotte':{name:'Alex Highsmith',file:'players/charlotte'}
};
const starFiles4={};
const starSrc4=(star,kind)=>starFiles4[star.file+kind]||star.file+kind+'.png';
function star4(team){
 const star=stars4[team];
 if(!star)return '';
 const img=(kind,cls)=>`<img class="${cls}" src="${starSrc4(star,kind)}" alt="" onerror="this.closest('.star4')?.remove()">`;
 const art={night:img('','face4'),poster:img('-gray','face4')+`<i class="tint4" style="--cut:url('${starSrc4(star,'')}')"></i>`,sticker:img('','face4'),comic:`<i class="echo4" style="--cut:url('${starSrc4(star,'')}')"></i><i class="echo4 two4" style="--cut:url('${starSrc4(star,'')}')"></i><i class="paper4" style="--cut:url('${starSrc4(star,'')}')"></i>`+img('-dots','face4')}[bannerPick4];
 return `<div class="star4" role="img" aria-label="${esc(star.name)}">${art}</div>`;
}

/* Scene behind the player. */
function banner4(){
 if(bannerPick4==='night'){
  let crowd='';
  for(let r=0;r<9;r++)for(let i=0;i<100;i++){const k=(i*37+r*61)%17;if(k<11)crowd+=`<circle cx="${i*12+(r%2)*6}" cy="${212+r*13+Math.pow((i-50)/50,2)*-46}" r="${2.6+r*.2}" fill="${k<4?'var(--trim)':k<8?'var(--school)':'#fff'}" opacity="${(.22+k*.035).toFixed(2)}"/>`}
  const tower=x=>`<g class="tower4"><path d="M${x-3} 80h6V250h-6z" fill="#0008"/><rect x="${x-44}" y="42" width="88" height="42" rx="3" fill="#0009"/>${[0,1,2,3,4].map(i=>[0,1].map(j=>`<circle cx="${x-34+i*17}" cy="${54+j*18}" r="6" fill="#fff"/>`).join('')).join('')}<circle cx="${x}" cy="62" r="230" fill="url(#glow4)"/></g>`;
  return `<svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMax slice"><defs><radialGradient id="glow4"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".25" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>${tower(630)}${tower(1130)}<path d="M0 165Q600 250 1200 165V400H0z" fill="#0005"/>${crowd}<path d="M0 330H1200V400H0z" fill="var(--school)"/><path d="M0 330H1200V400H0z" fill="#0008"/><path d="M0 330H1200v5H0z" fill="#fff" opacity=".8"/>${Array.from({length:25},(_,i)=>`<path d="M${600+(i-12)*52} 335L${600+(i-12)*84} 400" stroke="#fff" stroke-width="2.5" opacity=".4"/>`).join('')}</svg>`;
 }
 return '';
}

function leaders4(){
 const rows=db.seasonPlayers.filter(sp=>+sp.season===currentSeason()&&!sp.didNotPlay);
 const cats=[['Passing yards','Passing yards','Passing TDs','TD'],['Rushing yards','Rush yards','Rush TDs','TD'],['Receiving yards','Receiving yards','Receiving TDs','TD'],['Tackles','Tackles','Sacks','sacks']];
 const list=cats.map(([title,key,second,unit])=>{
  const top=rows.slice().sort((a,b)=>statVal(b,key)-statVal(a,key))[0];
  if(!top||!statVal(top,key))return '';
  const p=db.players.find(p=>p.id===top.playerId)||{};
  return `<button class="lead4" onclick="playerProfile('${esc(p.id)}')"><span>${title}</span><strong>${esc(p.name)}</strong><small>${esc(p.pos)} · #${esc(p.number??'—')}</small><b>${statVal(top,key).toLocaleString()}</b><small>${statVal(top,second)} ${unit}</small></button>`;
 }).join('');
 return `<section class="panel"><div class="panel-head"><h3>Team leaders</h3><button onclick="openTab4('Season stats')">All stats</button></div>${list?`<div class="leaders4">${list}</div>`:empty('Leaders appear once season stats are entered.')}</section>`;
}

function table4(s){
 const pct=r=>num(r.cw)/(num(r.cw)+num(r.cl)||1);
 const rows=(db.conferenceTables?.[String(s.year)]||[]).slice().sort((a,b)=>pct(b)-pct(a)||num(b.cw)-num(a.cw)||String(a.team).localeCompare(String(b.team)));
 if(!rows.length)return '';
 const mine=rows.findIndex(r=>r.team===s.school);
 const show=rows.map((r,i)=>[r,i]).filter(([,i])=>i<(mine>5?5:6)||i===mine);
 return `<section class="panel"><div class="panel-head"><h3>${esc(s.conference||'Conference')} standings</h3><button onclick="openTab4('Standings')">Full table</button></div><table><thead><tr><th></th><th>Team</th><th>Conf</th><th>Overall</th></tr></thead><tbody>${show.map(([r,i])=>`<tr class="${i===mine?'own309':''}"><td>${i+1}</td><td>${logoLabel(r.team)}</td><td>${num(r.cw)}-${num(r.cl)}</td><td>${num(r.w)}-${num(r.l)}</td></tr>`).join('')}</tbody></table></section>`;
}

function bracket4(s){
 const p=playoffData(s.year);
 if(!p.seeds.some(Boolean))return '';
 const rounds=[...new Set(PLAYOFF_GAMES.map(g=>g.round))];
 const seed=t=>{const i=p.seeds.indexOf(t);return i<0?'':i+1};
 return `<div class="bracket4">${rounds.map(round=>`<div class="round4"><h4>${round}</h4><div class="matches4">${PLAYOFF_GAMES.filter(g=>g.round===round).map(g=>{
  const win=p.winners[g.id]||'',teams=[playoffParticipant(p,g.a),playoffParticipant(p,g.b)];
  return `<div class="match4">${teams.map(t=>t?`<button data-game="${g.id}" data-team="${esc(t)}" aria-pressed="${t===win}" class="${win?(t===win?'won4':'out4'):''} ${t===s.school?'mine4':''}" ${teams.includes('')?'disabled':''}><small>${seed(t)}</small>${logoMark(t)}<span>${esc(t)}</span></button>`:'<button disabled><small></small><span>To be decided</span></button>').join('')}</div>`}).join('')}</div></div>`).join('')}</div>`;
}

function openTab4(name){dashTab4=name;render();document.querySelector('.dashboard-nav303')?.scrollIntoView({block:'nearest'})}

function dashboard4(root){
 const s=db.seasons.find(x=>+x.year===currentSeason()),bar=root.querySelector('.dashboard-nav303');
 const old=root.querySelector('.hero33');
 if(!s||!bar||!old)return;
 const head=root.querySelector('.page-head'),controls=head.querySelector('.season301');
 old.remove();
 head.outerHTML=hero4(s);
 root.querySelector('.heroTop4').append(controls);
 const panels=[...root.querySelectorAll(':scope > section.panel')],buttons=[...bar.children];
 const summary=root.querySelector('.season-record-summary');
 const home=document.createElement('div');
 home.className='home4';
 home.innerHTML=strip4(s,root)+'<div class="split4">'+(stripPick4==='jerseys'?'':leaders4())+table4(s)+'</div>';
 home.querySelector('.split4').before(summary);
 bar.after(home);
 const label=b=>/Standings$/.test(b.textContent)?'Standings':b.textContent.trim();
 const names=buttons.map(label);
 if(!names.includes(dashTab4))dashTab4='Overview';
 panels.forEach((p,i)=>{
  p.querySelectorAll(':scope > .v3hidden').forEach(x=>x.classList.remove('v3hidden'));
  p.classList.toggle('off4',i===0||names[i]!==dashTab4);
 });
 home.classList.toggle('off4',dashTab4!=='Overview');
 root.querySelector('.hero4').classList.toggle('slim4',dashTab4!=='Overview');
 buttons.forEach((b,i)=>{
  if(names[i]==='Standings')b.textContent='Standings';
  b.setAttribute('aria-current',String(names[i]===dashTab4));
  b.onclick=()=>openTab4(names[i]);
 });
 const on=buttons[names.indexOf(dashTab4)];
 bar.scrollLeft=on.offsetLeft-bar.offsetLeft-60;
 const cfp=root.querySelector('.bracket-grid'),pick=bracket4(s);
 if(cfp&&pick){
  cfp.insertAdjacentHTML('beforebegin',pick);
  cfp.remove();
  const note=root.querySelector('#playoff-seeds')?.previousElementSibling;
  if(note)note.textContent='Click a team to send it through. Click the winner again to undo.';
  root.querySelector('.bracket4').onclick=e=>{
   const b=e.target.closest('button[data-game]');
   if(b)playoffSetWinner(b.dataset.game,b.getAttribute('aria-pressed')==='true'?'':b.dataset.team);
  };
 }
 const sched=panels[names.indexOf('Schedule')]?.querySelector('table');
 if(sched){
  sched.classList.add('sched4');
  for(const tr of sched.tBodies[0].rows){
   const cell=tr.cells[0],week=cell.querySelector('.muted')?.textContent,raw=cell.firstChild;
   if(nice4(raw.nodeValue))raw.nodeValue=nice4(raw.nodeValue);
   if(/^\d+$/.test(week||''))cell.querySelector('.muted').textContent='Week '+week;
  }
 }
}

/* Right-align columns that only hold numbers. */
function numbers4(root){
 for(const t of root.querySelectorAll('table:not(.nums4)')){
  t.classList.add('nums4');
  const rows=[...t.querySelectorAll('tbody tr')].slice(0,12);
  const heads=t.tHead?.rows[0]?.cells;
  if(!heads||!rows.length)continue;
  for(let i=0;i<heads.length;i++){
   const text=rows.map(r=>r.cells[i]?.textContent.trim()||'');
   if(/^(year|season|jersey|date)/i.test(heads[i].textContent)||!text.some(x=>/\d/.test(x))||!text.every(x=>/^[-+−–—\d.,%\s]*$/.test(x)))continue;
   heads[i].classList.add('num4');
   for(const r of t.querySelectorAll('tbody tr'))r.cells[i]?.classList.add('num4');
  }
 }
}

function polish4(){
 const root=document.getElementById('content');
 document.body.dataset.page=page;
 if(page==='settings'&&!root.querySelector('#look4')){
  const first=root.querySelector('.grid2 .panel');
  first?.insertAdjacentHTML('afterend','<section class="panel" id="look4"><div class="panel-head"><h3>Look</h3><button onclick="setLook4(!look4)">'+(look4?'Use the classic look':'Use the new look')+'</button></div><p class="muted">Changes only how the tracker is drawn on this device. Your saves stay the same.</p></section>');
 }
 if(!look4)return;
 if(page==='dashboard'&&root.querySelector('.hero33'))dashboard4(root);
 const head=root.querySelector(':scope > .page-head');
 // A player opened from a team page keeps your own school's band.
 const onTeam=page==='teamprofile'&&head?.querySelector('h2')?.textContent.trim().endsWith(team3);
 if(head&&!head.dataset.done4){
  head.dataset.done4=1;
  const pair=onTeam&&colors34[team3];
  if(pair){head.style.setProperty('--school',pair[0]);head.style.setProperty('--trim',pair[1])}
 }
 for(const el of root.querySelectorAll('.hero4,:scope > .page-head')){
  const css=getComputedStyle(el),hex=css.getPropertyValue('--school').trim();
  if(el.classList.contains('hero4'))root.style.setProperty('--goalInk',contrast(hex)==='#ffffff'?'#fff':'#0b0d10');
  el.style.setProperty('--onSchool',contrast(hex)==='#ffffff'||bannerPick4==='night'?'#fff':'#0b0d10');
  el.dataset.art=bannerPick4;
  if(!el.querySelector('.art4'))el.insertAdjacentHTML('afterbegin','<div class="art4" aria-hidden="true">'+banner4()+'</div>');
  if(!el.querySelector('.ghost4,.star4')){
   const team=onTeam?team3:seasonObj().school,star=el.classList.contains('hero4')?star4(team):'';
   const mark=document.createElement('div');
   mark.className='ghost4';mark.setAttribute('aria-hidden','true');
   mark.innerHTML=logoMark(team);
   if(mark.querySelector('img'))el.prepend(mark);
   if(star){
    el.classList.add('hasStar4');
    el.querySelector('.heroName4').insertAdjacentHTML('beforeend',star);
    el.querySelector('.heroTop4 p').insertAdjacentHTML('beforeend',`<small>Pictured: ${esc(stars4[team].name)}</small>`);
   }
  }
 }
 for(const el of root.querySelectorAll('.stat .label,.recap34 small,.highlights34 small,.cup33 small'))
  if(/[A-Z]{3}/.test(el.textContent)&&el.textContent===el.textContent.toUpperCase())el.textContent=el.textContent.toLowerCase().replace(/[a-z]/,c=>c.toUpperCase()).replace(/\bcfp\b/gi,'CFP');
 numbers4(root);
 document.querySelectorAll('#tabs4 button[data-go]').forEach(b=>b.setAttribute('aria-current',String(b.dataset.go===page)));
}

document.querySelector('.sidebar').insertAdjacentHTML('beforeend',`<div id="tabs4">${[['dashboard','Season'],['roster','Roster'],['stats','Stats'],['career','Career']].map(([p,name])=>`<button type="button" data-go="${p}" onclick="go('${p}')">${document.querySelector(`#nav button[data-page="${p}"] svg`)?.outerHTML||''}<span>${name}</span></button>`).join('')}<button type="button" onclick="menu36()"><svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>More</span></button></div>`);
const watch4=new MutationObserver(()=>{polish4();watch4.takeRecords()});
watch4.observe(document.getElementById('content'),{childList:true,subtree:true});
document.getElementById('tabs4').hidden=!look4;
document.getElementById('modernSheet').disabled=!look4;
polish4();watch4.takeRecords();
