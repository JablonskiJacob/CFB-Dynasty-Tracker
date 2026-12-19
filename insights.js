/* Read-only views. All controls stay outside the dynasty save. */
let metric33=0,school33='',shelf33='All';
function dashboard33(){
 const y=currentSeason(),season=db.seasons.find(s=>+s.year===y);
 if(!season)return dash();
 const base=dash();
 const wrap=document.createElement('div');
 wrap.innerHTML=base;
 const games=gamesFor(),ordered=games.slice();
 if(games.every(g=>g.date))ordered.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 const done=ordered.filter(played);
 const last=done.at(-1),next=ordered.find(g=>!played(g)&&!g.result);
 const form=done.slice(-5).map(g=>`<span class="form33 ${g.result}" title="${esc(g.opponent)}">${g.result}</span>`).join('');
 const prior=next?db.games.filter(g=>played(g)&&+g.season<=y&&g.opponent===next.opponent&&seasonObj(g.season).school===season.school):[];
 const rank=next&&num(next.opponentRank)>0?'#'+num(next.opponentRank)+' ':'';
 const score=last?`${num(last.ptsFor)}–${num(last.ptsAgainst)}`:'';
 const headline=last?({W:'Win over',L:'Loss to',T:'Tie with'}[last.result]+' '+esc(last.opponent)+', '+score):'Season opener';
 const recap=last?[last.bowl||last.stage,last.stadium].filter(Boolean).map(esc).join(' · '):esc(season.school);
 const match=next?`<small>UP NEXT · ${esc(next.date||next.week||next.stage)}</small><h2>${rank}${logoLabel(next.opponent)}</h2><p>${esc(next.stadium||'Venue pending')}</p><p>${prior.length?'Series under you · '+record(prior):'First recorded meeting at this school'}</p><button onclick="newGame(gamesFor()[${games.indexOf(next)}].id)">Enter result</button>`:'<small>SCHEDULE</small><h2>No upcoming game</h2><button onclick="newGame()">Add game</button>';
 wrap.querySelector('.notice').outerHTML=`<div class="hero33"><div><small>${last?'LAST RESULT':'SEASON PREVIEW'} · ${y}</small><h2>${headline}</h2><p>${recap}</p><div class="formline33">${form}${done.length?'<span>Last '+Math.min(5,done.length)+'</span>':''}</div></div><div>${match}</div></div>`;
 const summary=wrap.querySelector('.season-record-summary');
 const roster=db.seasonPlayers.filter(p=>+p.season===y&&!p.didNotPlay);
 const has=k=>roster.some(p=>p.stats?.[k]!=null&&p.stats[k]!=='');
 const pass=has('Passing yards'),rush=has('Rush yards');
 const tiles=summary.querySelectorAll('.overview-metrics > *');
 [pass&&rush,pass,rush].forEach((present,i)=>{if(!present&&tiles[i+2])tiles[i+2].outerHTML=stat(['TOTAL OFFENSE / GAME','PASS YARDS / GAME','RUSH YARDS / GAME'][i],'—','Awaiting season stats')});

 return wrap.innerHTML;
}
let careerTab33=0;
const metrics33=['Win %','Points / game','Allowed / game','Margin / game'];
function trends33(){
 const seasons=db.seasons.slice().sort((a,b)=>a.year-b.year);
 const schools=[...new Set(seasons.map(s=>s.school))];
 if(!schools.includes(school33))school33='';
 const rows=seasons.filter(s=>!school33||s.school===school33).map(s=>{
  const games=gamesFor(s.year).filter(played),n=games.length;
  const avg=k=>games.reduce((t,g)=>t+num(g[k]),0)/n;
  const pf=avg('ptsFor'),pa=avg('ptsAgainst');
  return {s,games,n,value:n?[parseFloat(winpct(games)),pf,pa,pf-pa][metric33]:null};
 });
 const scale=metric33===0?100:Math.max(1,...rows.map(r=>Math.abs(r.value)));
 const split=metric33===3;
 const underdogs=rows.flatMap(r=>r.games).filter(rankedMatch34);
 return panel('Career trends',`<div class="tools33"><select aria-label="School" onchange="school33=this.value;render()"><option value="">All schools</option>${schools.map(s=>`<option ${s===school33?'selected':''}>${esc(s)}</option>`).join('')}</select>${metrics33.map((m,i)=>`<button aria-pressed="${metric33===i}" onclick="metric33=${i};render()">${m}</button>`).join('')}</div>
 ${rows.map(({s,n,value,games})=>`<button class="trend33" onclick="jumpSeason3(${Number(s.year)})"><b>${Number(s.year)}</b><span>${logoLabel(s.school)}</span><span class="track33 ${split?'split33':''}"><i style="width:${Math.abs(value)/scale*(split?50:100)}%;${value<0?'right:50%;background:var(--danger)':split?'left:50%':''}"></i></span><strong>${n?(split&&value>0?'+':'')+value.toFixed(1)+(metric33===0?'%':''):'—'}</strong><span>${n?record(games):'—'}</span></button>`).join('')||empty('Create a season to see trends.')}
 <p class="muted">Select a season to open it. Includes games played so far.</p><p><b>Against higher-ranked teams · ${underdogs.length?record(underdogs):'—'}</b> · ${underdogs.length} games with both teams in the top 25 and your team ranked lower.</p>`);
}
function trophies33(){
 const items=[];
 for(const s of db.seasons){
  const gs=gamesFor(s.year).filter(g=>g.result==='W');
  const add=(type,name,detail)=>items.push({type,name,detail,s});
  if(gs.some(g=>g.stage==='National championship')||db.playoffs?.[s.year]?.winners?.final===s.school)add('National','National champions',s.school);
  for(const g of gs){
   const detail='vs '+g.opponent+' · '+g.ptsFor+'–'+g.ptsAgainst;
   if(g.stage==='Conference championship')add('Conference',(s.conference||'Conference')+' champions',detail);
   else if(g.stage==='Bowl game'||(g.bowl&&g.stage!=='National championship'))add('Bowls',g.bowl||'Bowl victory',detail);
  }
  for(const a of db.accolades.filter(a=>a.type==='Awards'&&+a.year===+s.year))add('Awards',a.award||'Player award',db.players.find(p=>p.id===a.playerId)?.name||s.school);
 }
 const filters=['All','National','Conference','Bowls','Awards'];
 const visible=items.filter(t=>shelf33==='All'||t.type===shelf33).sort((a,b)=>b.s.year-a.s.year);
 return panel('Trophy room',`<div class="tools33">${filters.map((f,i)=>`<button aria-pressed="${shelf33===f}" onclick="shelf33='${f}';render()">${f} · ${items.filter(t=>!i||t.type===f).length}</button>`).join('')}</div><div class="cards33">${visible.map(t=>`<button class="cup33" onclick="jumpSeason3(${Number(t.s.year)})"><small>${Number(t.s.year)} · ${t.type.toUpperCase()}</small>${trophy34(t.type)}<strong>${esc(t.name)}</strong><span>${esc(t.detail)}</span>${logoLabel(t.s.school)}</button>`).join('')||empty('No matching honors recorded yet.')}</div>`);
}

function broken33(year){
 const rows=[];
 for(const mode of ['season','career']){
  const before=legacyRows(mode,'',year-1);
  const now=legacyRows(mode,'',year).filter(r=>[...r.years].some(y=>Number(y)===year));
  if(!before.length||!now.length)continue;
  for(const def of Object.values(legacyDefs).flat()){
   const value=r=>legacyValue(r,def)??0;
   const prior=Math.max(0,...before.map(value));
   const best=Math.max(0,...now.map(value));
   if(!prior||best<=prior)continue;
   const format=v=>def.length===1?v.toLocaleString():v.toFixed(1)+(def[4]===100?'%':'');
   const names=now.filter(r=>value(r)===best).map(r=>esc(r.p.name)).join(', ');
   rows.push([mode==='season'?'Single season':'Career',esc(def[0]),names,format(prior),'<b>'+format(best)+'</b>']);
  }
 }
 if(!rows.length)return '';
 return panel('Records broken in '+year,table3(['Scope','Stat','Player','Previous','New'],rows)+
  '<p class="footer-note">Player records across all schools, based on totals entered through this season.</p>').replace('class="panel"','class="panel broken33"');
}

// ESPN college football team colors, bundled for offline use.
const colors34={"Air Force":["#003594","#ffffff"],"Akron":["#041e42","#c5b783"],"Alabama":["#9e1b32","#ffffff"],"Appalachian State":["#000000","#ffcd00"],"Arizona":["#cc0033","#003366"],"Arizona State":["#ffc627","#8c1d40"],"Arkansas":["#a32136","#ffffff"],"Arkansas State":["#cc092f","#000000"],"Army":["#000000","#d3bc8d"],"Auburn":["#002b5c","#f26522"],"Ball State":["#ba0c2f","#ffffff"],"Baylor":["#154734","#ffb81c"],"Boise State":["#0033a0","#d64309"],"Boston College":["#8c2232","#dbcca6"],"Bowling Green":["#fd5000","#4f2c1d"],"Buffalo":["#005bbb","#ffffff"],"BYU":["#0047ba","#002e5d"],"California":["#041e42","#ffc72c"],"Central Michigan":["#4c0027","#fbab18"],"Charlotte":["#005035","#a49665"],"Cincinnati":["#000000","#e00122"],"Clemson":["#f56600","#ffffff"],"Coastal Carolina":["#006f71","#a27752"],"Colorado":["#cfb87c","#000000"],"Colorado State":["#004c23","#c8c372"],"Duke":["#00539b","#ffffff"],"East Carolina":["#582c83","#ffc72c"],"Eastern Michigan":["#006938","#ffffff"],"Florida":["#0021a5","#fa4616"],"Florida Atlantic":["#003366","#cc0000"],"Florida International":["#091f3f","#c3993f"],"Florida State":["#782f40","#ceb888"],"Fresno State":["#b1102b","#13284c"],"Georgia":["#ba0c2f","#2c2a29"],"Georgia Southern":["#041e42","#a3aaae"],"Georgia State":["#0039a6","#ffffff"],"Georgia Tech":["#b3a369","#ffffff"],"Hawaii":["#005737","#000000"],"Houston":["#c8102e","#ffffff"],"Illinois":["#ff5f05","#13294b"],"Indiana":["#970310","#ffffff"],"Iowa":["#231f20","#fcd116"],"Iowa State":["#ae192d","#ffc72a"],"Jacksonville State":["#cc0000","#000000"],"James Madison":["#450084","#cbb677"],"Kansas":["#0051ba","#e8000d"],"Kansas State":["#330a57","#e2e3e4"],"Kennesaw State":["#fdbb30","#0b1315"],"Kent State":["#002664","#eaab00"],"Kentucky":["#0033a0","#ffffff"],"Liberty":["#0a254e","#b72025"],"Louisiana":["#ce181e","#000000"],"Louisiana-Monroe":["#840029","#fdb913"],"Louisiana Tech":["#003087","#cb333b"],"Louisville":["#c9001f","#ffffff"],"LSU":["#461d76","#fdd023"],"Marshall":["#00b140","#000000"],"Maryland":["#ce1126","#ffffff"],"Memphis":["#004991","#8e908f"],"Miami (FL)":["#f47423","#035131"],"Miami (OH)":["#c41230","#ffffff"],"Michigan":["#00274c","#ffcb05"],"Michigan State":["#173f35","#ffffff"],"Middle Tennessee":["#036eb7","#ffffff"],"Minnesota":["#5e0a2f","#fab41c"],"Mississippi State":["#5d1725","#c1c6c8"],"Missouri":["#f1b82d","#000000"],"Navy":["#00225b","#b5a67c"],"NC State":["#cc0000","#ffffff"],"Nebraska":["#e31937","#ffffff"],"Nevada":["#041e42","#8a8d8f"],"New Mexico":["#ba0c2f","#a7a8aa"],"New Mexico State":["#7e141b","#231f20"],"North Carolina":["#7bafd4","#13294b"],"North Texas":["#068f33","#ffffff"],"Northern Illinois":["#c8102e","#000000"],"Northwestern":["#492f92","#ffffff"],"Notre Dame":["#062340","#c99700"],"Ohio":["#154734","#ffffff"],"Ohio State":["#ba0c2f","#a8adb4"],"Oklahoma":["#990000","#ffffff"],"Oklahoma State":["#fe5c00","#000000"],"Old Dominion":["#003768","#a1d2f1"],"Ole Miss":["#13294b","#cf142b"],"Oregon":["#00934b","#fff41b"],"Oregon State":["#dc4405","#000000"],"Penn State":["#061440","#ffffff"],"Pittsburgh":["#003594","#ffb81c"],"Purdue":["#ceb888","#000000"],"Rice":["#00205b","#c1c6c8"],"Rutgers":["#ce0e2d","#ffffff"],"Sam Houston":["#f56423","#ffffff"],"San Diego State":["#a6192e","#000000"],"San Jose State":["#0038a8","#ffb81a"],"SMU":["#a80000","#0033a1"],"South Alabama":["#00205b","#bf0d3e"],"South Carolina":["#73000a","#000000"],"South Florida":["#006747","#cfc493"],"Southern Miss":["#ffc72c","#231f20"],"Stanford":["#8c1515","#ffffff"],"Syracuse":["#000e54","#ff431b"],"TCU":["#4d1979","#ffffff"],"Temple":["#a41e35","#ffffff"],"Tennessee":["#ff8200","#ffffff"],"Texas":["#af5c37","#ffffff"],"Texas A&M":["#500000","#ffffff"],"Texas State":["#501214","#6a5638"],"Texas Tech":["#da291c","#000000"],"Toledo":["#0b2240","#ffcd00"],"Troy":["#862633","#b1b1b1"],"Tulane":["#006747","#418fde"],"Tulsa":["#003595","#d0b787"],"UAB":["#1a5632","#fdb913"],"UCF":["#000000","#b4a169"],"UCLA":["#2774ae","#f2a900"],"UConn":["#0c2340","#a2aaad"],"UMass":["#881c1c","#ffffff"],"UNLV":["#cf0a2c","#cac8c8"],"USC":["#9d2235","#ffc72c"],"UTEP":["#ff8200","#041e42"],"UTSA":["#0c2340","#f15a22"],"Utah":["#be0000","#ffffff"],"Utah State":["#0f2439","#ffffff"],"Vanderbilt":["#000000","#cfae70"],"Virginia":["#232d4b","#f84c1e"],"Virginia Tech":["#6a2c3e","#cf4520"],"Wake Forest":["#ceb888","#2c2a29"],"Washington":["#33006f","#e8d3a2"],"Washington State":["#a60f2d","#4d4d4d"],"West Virginia":["#eaaa00","#002855"],"Western Kentucky":["#e13a3e","#ffffff"],"Western Michigan":["#532e1f","#f1c500"],"Wisconsin":["#a00000","#ffffff"],"Wyoming":["#492f24","#ffc425"],"Delaware":["#00539f","#ffd200"],"Missouri State":["#5e0009","#ffffff"],"Sacramento State":["#00573C","#cdb97d"],"North Dakota State":["#01402A","#ffffff"]};
function accent34(){
 const manual=db.settings.accent||'#75e2bd';
 const pair=colors34[seasonObj().school];
 const root=document.documentElement.style;
 const auto=db.settings.themeMode!=='Manual'&&Array.isArray(pair);
 root.setProperty('--school',auto?pair[0]:manual);
 root.setProperty('--trim',auto?pair[1]:manual);
 if(!auto)return manual;
 const rgb=pair[0].slice(1).match(/../g).map(x=>parseInt(x,16));
 while(rgb[0]*.299+rgb[1]*.587+rgb[2]*.114<152)
  for(let i=0;i<3;i++)rgb[i]=Math.round(rgb[i]*.88+255*.12);
 return '#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('');
}
function titles34(s){
 const wins=gamesFor(s.year).filter(g=>g.result==='W');
 return {national:wins.some(g=>g.stage==='National championship')||db.playoffs?.[s.year]?.winners?.final===s.school,
 conference:wins.some(g=>g.stage==='Conference championship')};
}
function recap34(s){
 const games=gamesFor(s.year).filter(played);
 if(!games.length)return '';
 if(games.every(g=>g.date))games.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 const margin=g=>num(g.ptsFor)-num(g.ptsAgainst);
 const diff=games.reduce((n,g)=>n+margin(g),0);
 const close=games.filter(g=>Math.abs(margin(g))<=8);
 const ranked=games.filter(rank3);
 const honors=db.accolades.filter(a=>+a.year===+s.year&&a.type==='Awards');
 const titles=titles34(s);
 const run=streak3(games)[1];
 const facts=[close.length?record(close)+' in one-score games':'',ranked.length?record(ranked)+' against ranked teams':'',run>1?'Longest win streak of '+run:'',honors.length?honors.length+' player award'+(honors.length===1?'':'s'):''].filter(Boolean);
 const heading=titles.national?'National champions':titles.conference?esc(s.conference||'Conference')+' champions':esc(s.school)+' · '+record(games);
 return `<div class="recap34"><div>${logoMark(s.school,'teams',true)}</div><div><small>${+s.year} / ${games.length} GAMES PLAYED</small><h2>${heading}</h2><p>${diff===0?'Even on points':(diff>0?'Outscored opponents by ':'Outscored by ')+Math.abs(diff)+' points'}${facts.length?' · '+facts.join(' · '):''}</p></div></div>`;
}
function profile34(player,entries){
 const rows=entries.filter(e=>!e.didNotPlay);
 const defs=Object.values(legacyDefs).flat().filter(d=>d.length===1&&rows.some(e=>num(e.stats?.[d[0]])>0));
 if(!defs.length)return '';
 const careers=legacyRows('career','');
 const peaks=legacyRows('season','');
 const order=['Passing yards','Rush yards','Receiving yards','Tackles','FG made','Punt yards'];
 const preferred=player.pos==='QB'?0:['HB','RB','FB'].includes(player.pos)?1:['WR','TE'].includes(player.pos)?2:3;
 const priority=d=>d[0]===order[preferred]?-1:order.includes(d[0])?order.indexOf(d[0]):99;
 defs.sort((a,b)=>priority(a)-priority(b));
 return panel('Player progression',`<select aria-label="Player statistic" class="metric34" onchange="this.parentNode.querySelectorAll('.graph34').forEach((g,i)=>g.hidden=i!==this.selectedIndex)">${defs.map(([k])=>'<option>'+esc(k)+'</option>').join('')}</select>`+defs.map(([k],i)=>{
  const value=r=>num(r.stats[k]);
  const best=Math.max(...rows.map(value));
  const high=Math.max(...peaks.map(value));
  const total=value(careers.find(r=>r.p.id===player.id));
  const rank=1+careers.filter(r=>value(r)>total).length;
  return `<div class="graph34" ${i?'hidden':''}><div class="facts34"><b>${k==='Longest FG'?'Career best':'Career'} · ${total.toLocaleString()}</b><b>${rank===1?'Career record':'#'+rank+' all-time'}</b><b>${high===best?'Single-season record':'Personal best'} · ${best.toLocaleString()} (${rows.filter(e=>value(e)===best).map(e=>+e.season).join(', ')})</b></div>${entries.map(e=>{
   const v=value(e),missing=e.stats?.[k]==null||e.stats[k]==='';
   return `<div class="bar34"><span>${+e.season}</span><span class="track33"><i style="left:0;width:${e.didNotPlay||missing?0:Math.max(0,100*v/best)}%"></i></span><b>${e.didNotPlay?'DNP':missing?'—':v.toLocaleString()}</b></div>`;
  }).join('')}<p class="muted">Ranked across all schools in this dynasty. Ties share a rank.</p></div>`;
 }).join(''));
}
function impact34(){
 const stops=[];
 for(const s of db.seasons.slice().sort((a,b)=>a.year-b.year)){
  const last=stops.at(-1);
  if(!last||last[0].school!==s.school||last[0].role!==s.role||+last.at(-1).year+1!==+s.year)stops.push([s]);
  else last.push(s);
 }
 return panel('Program impact',stops.length?table3(['School','Job','Years','Record','Win %','Margin / game','Conf. titles','National titles','Draft picks'],stops.map(stop=>{
  const games=stop.flatMap(s=>gamesFor(s.year)).filter(played),titles=stop.map(titles34);
  const diff=games.reduce((n,g)=>n+num(g.ptsFor)-num(g.ptsAgainst),0);
  return [logoLabel(stop[0].school),esc(stop[0].role),stop.length===1?+stop[0].year:+stop[0].year+'–'+(+stop.at(-1).year),record(games),winpct(games),games.length?(diff>0?'+':'')+(diff/games.length).toFixed(1):'—',titles.filter(t=>t.conference).length,titles.filter(t=>t.national).length,db.accolades.filter(a=>a.type==='Drafted'&&stop.some(s=>+s.year===+a.year)).length];
 }))+ '<p class="muted">Draft picks use the recorded draft year. Titles use championship results and playoff brackets.</p>':empty('Add a season to compare your coaching stops.'));
}
function highlights34(gs){
 if(!gs.length)return '';
 const wins=gs.filter(g=>g.result==='W'),margin=g=>num(g.ptsFor)-num(g.ptsAgainst);

 function tile(title,pool,score,caption){
  const g=pool.slice().sort((a,b)=>score(b)-score(a))[0];
  return `<div><small>${title}</small>${g?`<h3>${logoLabel(g.opponent)}</h3><b>${esc(g.result)} · ${num(g.ptsFor)}–${num(g.ptsAgainst)}</b><p>${+g.season} · ${esc(school3(g))}</p><span>${caption(g)}</span>`:'<p>No qualifying result</p>'}</div>`;
 }
 return '<div class="cards33 highlights34">'+tile('BIGGEST TOP 25 UPSET',wins.filter(upset35),g=>-num(g.opponentRank),g=>(num(g.myRank)?'#'+num(g.myRank):'Unranked*')+' over #'+num(g.opponentRank))+tile('CLOSEST FINISH',gs,g=>-Math.abs(margin(g)),g=>Math.abs(margin(g))+' point margin')+tile('LARGEST WIN',wins,margin,g=>'+'+margin(g)+' points')+'</div>';
}
function trophy34(type){
 const paths={
  National:'M24 2 37 15 24 34 11 15ZM20 34H28V39H20ZM12 40H36V45H12Z',
  Conference:'M5 8 16 16 24 4 32 16 43 8 38 32H10ZM10 35H38V41H10Z',
  Bowls:'M3 14H45Q43 31 27 33V38H36V43H12V38H21V33Q5 31 3 14ZM6 8H42V11H6Z',
  Awards:'M9 3H20L26 14 17 18ZM28 3H39L31 18 22 14ZM24 15A15 15 0 1 0 24 45A15 15 0 1 0 24 15'
 };
 return `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="currentColor" d="${paths[type]}"/><path fill="#453415" transform="translate(0 ${type==='Awards'?10:type==='National'?-4:1})" d="m24 14 2 4 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1Z"/></svg>`;
}

function rankedMatch34(g){return [g.myRank,g.opponentRank].every(n=>Number.isInteger(+n)&&+n>=1&&+n<=25)&&+g.myRank>+g.opponentRank}
function upset35(g){
 return rankedMatch34(g)||(!String(g.myRank??'').trim()&&rank3(g)&&Number.isInteger(num(g.opponentRank)));
}
function historyChoices35(){
 return {school:schools3(),opponent:uniq3(sorted3().map(g=>g.opponent)),venue:['Home','Away','Neutral / other','Unknown']};
}
function historyPage(){
 const picks=historyChoices35();
 const fields={school:'School',opponent:'Opponent',result:'Result',stage:'Stage',rank:'Ranked',venue:'Venue'};
 const menus={result:['W','L','T'],stage:uniq3(sorted3().map(g=>g.stage)),rank:['Top 25']};
 const filters=Object.entries(fields).map(([key,label])=>{
  const id='hist35'+key;
  const control=picks[key]?pickerMarkup302(id,hist3[key],'All '+label.toLowerCase()+'s'):
   `<select id="${id}Input" onchange="hist3['${key}']=this.value;render()"><option value="">All</option>${menus[key].map(v=>`<option ${v===hist3[key]?'selected':''}>${esc(v)}</option>`).join('')}</select>`;
  return `<div><label for="${id}Input">${label}</label>${control}</div>`;
 }).join('');
 return pageHead('Game history','Filter every recorded game.',`<button onclick="Object.keys(hist3).forEach(k=>hist3[k]='');render()">Clear filters</button>`)+
  '<div class="history35">'+filters+'</div><div id="results35">'+results35()+'</div>';
}
function results35(key,query){
 const match=(k,v)=>key===k?String(v).toLowerCase().includes(query):!hist3[k]||v===hist3[k];
 const filtered=sorted3().filter(g=>match('school',school3(g))&&match('opponent',g.opponent)&&(!hist3.result||g.result===hist3.result)&&(!hist3.stage||g.stage===hist3.stage)&&(!hist3.rank||rank3(g))&&match('venue',venue3(g)));
 const note=filtered.some(g=>g.result==='W'&&upset35(g))?'<p class="footer-note">Upsets are ordered by opponent rank. * A blank school rank is treated as unranked.</p>':'';
 return highlights34(filtered)+note+panel(record(filtered)+' · '+filtered.length+' games',gameTable3(filtered));
}
function bindHistory35(){
 for(const [key,list] of Object.entries(historyChoices35())){
  const id='hist35'+key,input=document.getElementById(id+'Input');
  const options=()=>['',...list.filter(Boolean)].map(v=>({id:v,label:v||input.placeholder,search:v.toLowerCase()}));
  const apply=v=>{hist3[key]=v;input.value=v;document.getElementById('results35').innerHTML=results35();saveFilters309()};
  bindPicker302(id,options,hist3[key],apply);
  input.value=hist3[key]||'';
  input.addEventListener('input',()=>{const q=input.value.trim().toLowerCase();if(!q)apply('');else document.getElementById('results35').innerHTML=results35(key,q)});
  input.addEventListener('keydown',e=>{if(e.key==='Escape')apply(hist3[key]||'')});
  input.parentNode.addEventListener('focusout',e=>{if(!input.parentNode.contains(e.relatedTarget)&&input.value!==(hist3[key]||'')){input.value=hist3[key]||'';document.getElementById('results35').innerHTML=results35()}});
 }
}

// Close history menus even when the outside target does not take focus.
document.addEventListener('pointerdown',event=>{
 for(const menu of document.querySelectorAll('.history35 .drop302:not([hidden])')){
  const picker=menu.parentElement;
  if(picker.contains(event.target))continue;
  menu.hidden=true;
  picker.querySelector('input').setAttribute('aria-expanded','false');
 }
},true);
