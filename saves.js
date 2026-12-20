const cloudMode=typeof location!=='undefined'&&location.origin==='https://dynasty.sensed.fyi'&&location.pathname==='/cloud/play';
const browserKey='dynastyHQ_library32';
const LIB=cloudMode?'dynastyHQ_cloudCache1':browserKey;

const recordObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function validateSave(x){
 const fail=msg=>{throw Error(msg)};
 if(!recordObject(x)||!recordObject(x.settings)||!recordObject(x.lists))fail('Missing settings or lists.');
 for(const k of ['Teams','Conferences','Stadiums','Bowl Games','Awards']){
  if(k==='Awards'&&x.lists[k]==null)continue;
  if(!Array.isArray(x.lists[k])||!x.lists[k].every(t=>typeof t==='string'))fail('Invalid list: '+k);
 }
 for(const k of ['seasons','games','players','seasonPlayers','accolades','hallOfFame','summaries']){
  if(!['seasons','games','players','seasonPlayers'].includes(k)&&x[k]==null)continue;
  if(!Array.isArray(x[k])||!x[k].every(recordObject))fail('Invalid '+k);
 }
 for(const k of ['logos','conferenceTables','playoffs','yearbook','milestones'])if(x[k]!=null&&!recordObject(x[k]))fail('Invalid '+k);
 const ids=new Set();
 for(const p of x.players){
  if(!p.id||ids.has(p.id)||typeof p.name!=='string')fail('Missing or duplicate player ID, or invalid name.');
  ids.add(p.id);
 }
 if(x.seasonPlayers.some(p=>!ids.has(p.playerId)))fail('Missing player link in season roster.');
 if(x.seasons.some(y=>!Number.isFinite(Number(y.year))||typeof y.school!=='string'))fail('Invalid season.');
 return x;
}
function slot(name,data){
 return {id:crypto.randomUUID(),name,data,history:[],exported:null};
}
let raw32,library,locked32=false;
function openLibrary(){
 raw32=localStorage.getItem(LIB);
 if(raw32!==null){
  const lib=JSON.parse(raw32);
  if(lib.version!==1||!lib.saves.some(a=>a.id===lib.active))throw Error('Invalid library');
  return lib;
 }
 if(cloudMode){
  const first=slot('New dynasty',blank());
  first.placeholder=true;
  return {version:1,active:first.id,saves:[first]};
 }
 const old=localStorage.getItem(KEY);
 const first=slot('Main dynasty',old===null?blank():validateSave(JSON.parse(old)));
 first.exported=localStorage.getItem(KEY+'_backup309');
 const previous=localStorage.getItem(KEY+'_recovery');
 if(previous)try{first.history.push({at:null,data:validateSave(JSON.parse(previous))})}catch{}
 return {version:1,active:first.id,saves:[first]};
}
const currentSlot=()=>library.saves.find(a=>a.id===library.active);
function load(){
 try{
  library=openLibrary();
  const copy=structuredClone(validateSave(currentSlot().data));
  if(raw32===null){
   try{commit32(library)}catch(e){
    locked32=true;
    alert('Read-only mode. Could not create the save library. Export your current dynasty, check browser space and reload.');
   }
  }
  return copy;
 }catch(e){
  locked32=true;
  document.body.innerHTML='<main><h1>Cannot open dynasty storage</h1><p>Existing data has been left untouched. Check browser storage and reopen the tracker.</p></main>';
  throw e;
 }
}
function commit32(next,fromSync=false){
 if(cloudMode&&!fromSync&&raw32!==null)markCloudChanges(library,next);
 const encoded=JSON.stringify(next);
 if(locked32)throw Error("Storage is read-only. Export your current dynasty and reload.");
 if(localStorage.getItem(LIB)!==raw32)throw Error('The save library changed in another tab. Reload before editing.');
 localStorage.setItem(LIB,encoded);
 raw32=encoded;library=next;
 if(cloudMode&&!fromSync&&typeof queueCloud==="function")queueCloud();
}
function change32(update){
 try{
  const next=structuredClone(library);
  update(next,next.saves.find(a=>a.id===next.active));
  commit32(next);
  return true;
 }catch(e){
  alert(e.name==='QuotaExceededError'?'Storage full. Nothing was saved. Export a backup before freeing browser space.':'Nothing was saved. '+e.message);
  return false;
 }
}
function persist(){
 const saved=change32((lib,a)=>{
  if(JSON.stringify(a.data)===JSON.stringify(db))return;
  validateSave(db);
  a.history.unshift({at:Date.now(),data:a.data});
  a.history.length=Math.min(2,a.history.length);
  a.data=structuredClone(db);
 });
 if(!saved)db=structuredClone(currentSlot().data);
 applyTheme();render();if(saved)toast3();
 return saved;
}
function download32(value,file){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
 a.download=file+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function exportData(){
 download32(db,'dynasty-hq-'+currentSeason()+'-backup');
 change32((lib,a)=>{a.exported=new Date().toISOString()});backup309();
}
function exportLibrary(){
 download32({format:'dynasty-hq-library',version:1,saves:library.saves.map(({name,data})=>({name,data,active:data===currentSlot().data}))},'dynasty-hq-all-'+new Date().toISOString().slice(0,10));
 change32(lib=>lib.saves.forEach(a=>a.exported=new Date().toISOString()));backup309();
}
function uniqueName(name,items){
 const base=String(name||'Imported dynasty').trim().slice(0,48)||'Imported dynasty';
 let n=base,i=2;
 while(items.some(a=>a.name.toLowerCase()===n.toLowerCase()))n=base+' ('+(i++)+')';
 return n;
}
function parse32(text){
 const x=JSON.parse(text);
 if(x?.format==='dynasty-hq-library'){
  if(x.version!==1||!Array.isArray(x.saves)||!x.saves.length)throw Error('Invalid dynasty collection.');
  for(const a of x.saves){validateSave(a.data);if(typeof a.name!=='string')throw Error('Missing dynasty name.')}
  return x.saves;
 }
 return [{name:'Imported '+(x?.settings?.season||'dynasty'),data:validateSave(x)}];
}
function append32(items){
 return change32(lib=>{
  const added=items.map(item=>{
   const a=slot(uniqueName(item.name,lib.saves),item.data);
   lib.saves.push(a);return a;
  });
  lib.active=added[Math.max(0,items.findIndex(x=>x.active))].id;
 });
}
async function importData(file){
 try{
  const items=parse32(await file.text());
  if(!confirm('Open '+items.length+' imported dynasty save(s) as new copies? Existing dynasties will be kept.'))return;
  if(append32(items))location.reload();
 }catch(e){alert('Cannot import backup. '+e.message)}
}
function resetData(){
 if(!confirm('Reset only '+currentSlot().name+'? Export a backup first.'))return;
 db=blank();if(persist())location.reload();
}
function restore3(index=0){
 const snap=currentSlot().history[index];
 if(!snap)return alert('No recovery snapshot.');
 if(!confirm('Restore '+currentSlot().name+' to this earlier save?'))return;
 try{db=structuredClone(validateSave(snap.data));if(persist())location.reload()}catch(e){alert(e.message)}
}
function manage32(){
 const dlg=document.getElementById('manager32');
 const active=currentSlot();
 dlg.innerHTML='<div class="actions"><h2>Dynasty manager</h2><button onclick="this.closest(&quot;dialog&quot;).close()">Close</button></div><p class="muted">' + (cloudMode?'Cloud library. Changes sync automatically.':'Saved in this browser.') + ' Import adds new copies. Switching discards unfinished form edits.</p><div class="actions"><button class="primary" onclick="action32(-1,0)">New dynasty</button><button onclick="exportLibrary()">Export all dynasties</button><button onclick="document.getElementById(&quot;importFile&quot;).click()">Import backup</button></div>'+
 library.saves.map((a,i)=>{
  const d=a.data,y=d.seasons.find(x=>Number(x.year)===Number(d.settings.season));
  const controls=['','Open','Rename','Duplicate','Delete'].map((label,j)=>!j||((j===1||j===4)&&a===active)?'':'<button class="'+(j===4?'danger':'')+'" onclick="action32('+i+','+j+')">'+label+'</button>').join('');
  return '<section class="panel"><h3>'+esc(a.name)+(a===active?' · Active':'')+'</h3><p>'+esc(y?y.school+' · '+y.year:'No season selected')+' · '+d.seasons.length+' seasons · '+d.games.length+' games · '+d.players.length+' players</p><div class="actions">'+controls+'</div></section>';
 }).join('');
 if(!dlg.open)dlg.showModal();
}
function action32(i,action){
 const a=library.saves[i];
 if(action===0||action===3){
  const name=prompt('Dynasty name',a?a.name+' copy':'New dynasty')?.trim();
  if(name&&append32([{name,data:a?structuredClone(a.data):blank()}]))location.reload();
 }else if(action===1){
  if(change32(lib=>lib.active=a.id))location.reload();
 }else if(action===2){
  const name=prompt('Dynasty name',a.name)?.trim();
  if(name&&change32(lib=>lib.saves[i].name=uniqueName(name,lib.saves.filter(b=>b.id!==a.id)))){
   document.getElementById('switch32').textContent=currentSlot().name;manage32();
  }
 }else if(action===4&&a!==currentSlot()&&confirm('Permanently delete '+a.name+' and its recovery history? Export all first if needed.')){
  if(change32(lib=>lib.saves.splice(i,1)))manage32();
 }
}
