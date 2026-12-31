// Only the authenticated /cloud/play page uses the cloud cache.
// The local library and exported files do not contain sync metadata.
const saveValue=a=>({name:a.name,data:a.data});
function markCloudChanges(old,next){
 next.removed??=[];
 for(const a of next.saves){
  const prior=old.saves.find(b=>b.id===a.id);
  if(!prior||JSON.stringify(saveValue(a))!==JSON.stringify(saveValue(prior))){
   delete a.placeholder;
   a.dirty=true; a.edit=crypto.randomUUID();
  }
 }
 for(const a of old.saves){
  if(!a.placeholder&&!next.saves.some(b=>b.id===a.id))next.removed.push({id:a.id,rev:a.rev||0});
 }
}
const hasPending=lib=>!!(lib.removed?.length||lib.saves.some(a=>a.dirty));
async function cloudRequest(path,body){
 const options={cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(18000)};
 if(body)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const response=await fetch('/cloud/'+path,options);
 if(response.status===409)throw Error('Another device just saved. Sync again to compare versions.');
 if(response.status===413)throw Error('Save too large. Export a backup and reduce custom logos.');
 if(response.type==='opaqueredirect'||[401,403].includes(response.status)||!response.headers.get('Content-Type')?.includes('application/json'))throw Error('Sign in again to resume sync.');
 if(!response.ok)throw Error('Cloud unavailable. Retry sync.');
 return response.json();
}
async function readVersion(id,rev,request=cloudRequest){
 const value=await request('save?id='+encodeURIComponent(id)+'&rev='+rev);
 if(typeof value.name!=='string')throw Error('Invalid cloud name');
 validateSave(value.data);
 return value;
}
// Work on a snapshot. The caller commits only if no browser edit raced this pass.
// sent holds this tab's last upload per dynasty, so edits made mid-upload are not mistaken for another device's.
async function reconcileCloud(source,request=cloudRequest,sent=new Map()){
 const next=structuredClone(source),remote=await request('list');
 let conflicts=0;
 const byId=new Map(remote.map(r=>[r.id,r]));
 for(const a of [...next.saves]){
  if(a.placeholder)continue;
  const r=byId.get(a.id);
  if((a.rev||0)===(r?.rev||0))continue;
  if(!r||r.rev<(a.rev||0))throw Error('Cloud history changed. Export a backup before continuing.');
  const incoming=r.deleted?null:await readVersion(r.id,r.rev,request);
  if(a.dirty&&incoming&&JSON.stringify(incoming)===sent.get(a.id)){
   a.rev=r.rev;
  }else if(a.dirty&&JSON.stringify(incoming)!==JSON.stringify(saveValue(a))){
   // Keep the local edit under its own identity. Never overwrite the remote winner.
   a.id=a.edit||crypto.randomUUID();
   a.name=uniqueName(a.name+' (conflict copy)',next.saves);
   a.rev=0;
   if(next.active===r.id)next.active=a.id;
   conflicts++;
  }else if(!incoming){
   next.saves.splice(next.saves.indexOf(a),1);
  }else{
   Object.assign(a,incoming,{rev:r.rev,dirty:false,history:[]});
  }
 }
 for(const a of next.removed||[]){
  const r=byId.get(a.id);
  if(!r||r.deleted)continue;
  if(r.rev!==a.rev&&(!sent.has(a.id)||JSON.stringify(await readVersion(a.id,r.rev,request))!==sent.get(a.id))){conflicts++;continue}
  await request('save?id='+a.id,{base:r.rev,value:null});
  r.deleted=true;
 }
 next.removed=[];
 for(const r of remote){
  if(r.deleted||next.saves.some(a=>a.id===r.id))continue;
  const v=await readVersion(r.id,r.rev,request);
  next.saves.push({...slot(v.name,v.data),id:r.id,rev:r.rev});
 }
 if(next.saves.some(a=>!a.placeholder))next.saves=next.saves.filter(a=>!a.placeholder);
 if(!next.saves.length)throw Error('No cloud careers found. Keep your browser backup.');
 if(!next.saves.some(a=>a.id===next.active))next.active=next.saves[0].id;
 for(const a of next.saves.filter(x=>x.dirty)){
  sent.set(a.id,JSON.stringify(saveValue(a)));
  const result=await request('save?id='+a.id,{base:a.rev||0,value:saveValue(a)});
  a.rev=result.rev;
  delete a.dirty;delete a.edit;
 }
 return {next,conflicts};
}

const modeKey='dynastyHQ_mode4',choice=document.getElementById('accessChoice');
const syncButton=document.getElementById('cloudStatus');
const uploads=new Map();
let syncTimer,syncRunning=false,syncMessage='',initialSync=true;
function statusCloud(text){
 syncMessage=text;
 syncButton.textContent=text;
 const label=document.getElementById('syncLabel');
 if(label)label.textContent=text;
}
function queueCloud(){
 clearTimeout(syncTimer);
 if(!cloudMode)return;
 statusCloud('Cloud · Pending');
 syncTimer=setTimeout(()=>syncCloud(),700);
}
async function syncCloud(force=false){
 if(!cloudMode||locked32)return;
 if(syncRunning){if(hasPending(library))queueCloud();return}
 if(localStorage.getItem(LIB)!==raw32){statusCloud('Reload · Another tab changed');return}
 syncRunning=true;
 statusCloud('Syncing…');
 const start=raw32;
 try{
  const {next,conflicts}=await reconcileCloud(library,cloudRequest,uploads);
  if(start!==raw32){queueCloud();return}
  const active=next.saves.find(a=>a.id===next.active);
  const changed=library.active!==next.active||JSON.stringify(saveValue(active))!==JSON.stringify(saveValue(currentSlot()));
  if(changed&&!initialSync&&!force&&!conflicts){
   statusCloud('New version · Review');
   return;
  }
  if(JSON.stringify(next)!==raw32)commit32(next,true);
  if(conflicts)alert('Another device changed this dynasty. Newer cloud data was kept. Check the manager for conflict copies or a canceled deletion.');
  if(changed){location.reload();return}
  statusCloud(currentSlot().placeholder?'Cloud · No saves yet':'Cloud · Synced');
  if(initialSync&&currentSlot().placeholder)saveOptions();
  else if(initialSync&&choice.open)choice.close();
  if(!initialSync&&force&&choice.open)saveOptions();
 }catch(err){
  statusCloud(err.name==='QuotaExceededError'?'Browser storage full · Export a backup':navigator.onLine?err.message:'Offline · Saved on device');
  if(initialSync)saveOptions();
 }finally{syncRunning=false;initialSync=false}
}
function chooseMode(mode){
 localStorage.setItem(modeKey,mode);
 if(mode==='cloud')location.assign('/cloud/play');
 else if(cloudMode)location.assign('/');
 else choice.close();
}
function showChoice(title,body){
 choice.innerHTML='<div class="choiceHead"><span>CFB DYNASTY TRACKER</span><h2 id="accessTitle">'+title+'</h2></div>'+body;
 if(!choice.open)choice.showModal();
}
function saveOptions(){
 if(!cloudMode){
  const supported=location.origin==='https://dynasty.sensed.fyi';
  showChoice('Where do you want to save?',`
   <button class="primary" onclick="chooseMode('cloud')" ${supported?'':'disabled'}>Sign in with Cloudflare</button>
   <p>Private sync for the owner’s phone and PC. Sign in by email on a trusted device. A copy stays in this browser.</p>
   ${supported?'':'<p>Cloud saves require the configured custom domain.</p>'}
   <button onclick="chooseMode('local')">Use browser saves</button>
   <p>Keep playing on this browser without signing in. Existing saves stay here unless you choose to copy them.</p>
   <small>Change this anytime in the sidebar.</small>`);
  return;
 }
 showChoice('Cloud saves',`
  <p id="syncLabel" role="status"></p>
  <button class="primary" onclick="syncCloud(true)">Sync now · Load latest</button>
  <p>Finish edits first. Sync may reopen the current dynasty. Leave this tab open until synced.</p>
  <button onclick="copyBrowser()">Copy browser saves to cloud</button>
  <p>Use once on the device with your progress. Existing cloud saves stay separate.</p>
  <button onclick="cloudHistory()">Previous cloud versions</button>
  <button onclick="location.reload()">Sign in again / Reload</button>
  <button onclick="chooseMode('local')">Switch to browser saves</button>
  <button onclick="signOutCloud()">Sign out and clear cloud cache</button>
  <p>Switching modes leaves a copy on this device. Sign out to remove it.</p>
  <button onclick="choice.close()">Continue playing</button>`);
 statusCloud(syncMessage);
}
function copyBrowser(){
 const local=JSON.parse(localStorage.getItem(browserKey)||'null');
 if(!local?.saves?.length)return alert('No browser saves on this device. Import a backup from Dynasty Manager instead.');
 const real=local.saves.filter(a=>a.data.seasons.length||a.data.players.length||a.data.games.length||a.data.accolades?.length||a.name!=='Main dynasty');
 if(!real.length)return alert('No played dynasties here. Import your backup into Dynasty Manager or start a new season.');
 if(!confirm('Upload separate copies of '+real.map(a=>a.name).join(', ')+'? Browser originals stay unchanged.'))return;
 try{
  for(const a of real)validateSave(a.data);
  if(append32(real.map(a=>({...saveValue(a),active:a.id===local.active}))))location.reload();
 }catch(e){alert(e.message)}
}
async function cloudHistory(){
 const a=currentSlot();
 if(!a.rev)return alert('Sync this dynasty first.');
 try{
  const rows=await cloudRequest('history?id='+a.id);
  showChoice('Cloud versions','<p>Restore as a new dynasty. The original stays unchanged.</p><div id="versionList"></div><button onclick="saveOptions()">Back</button>');
  for(const row of rows){
   const btn=document.createElement('button');
   btn.textContent='Copy v'+row.rev+' · '+new Date(row.saved).toLocaleString();
   btn.onclick=async()=>{
    try{
     const v=await readVersion(a.id,row.rev);
     if(append32([{name:v.name+' (restored)',data:v.data}]))location.reload();
    }catch(e){alert(e.message)}
   };
   document.getElementById('versionList').append(btn);
  }
 }catch(e){alert(e.message)}
}
function signOutCloud(){
 if(syncRunning||hasPending(library)||localStorage.getItem(LIB)!==raw32)return alert('Finish syncing or reload before signing out to avoid losing changes.');
 if(!confirm('Remove this device’s cloud cache and sign out? Browser-only saves stay here.'))return;
 locked32=true;
 for(const k of Object.keys(localStorage))if(k===LIB||k.startsWith(LIB+'_'))localStorage.removeItem(k);
 localStorage.removeItem(modeKey);
 location.replace('/cdn-cgi/access/logout');
}
if(cloudMode){
 localStorage.setItem(modeKey,'cloud');
 document.getElementById('storageNote').textContent='Private cloud · Keep regular JSON backups.';
 showChoice('Opening cloud saves…','<p>Checking for updates from your other devices.</p>');
 choice.oncancel=e=>{if(initialSync)e.preventDefault()};
 syncCloud();
 window.addEventListener('online',()=>syncCloud());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncCloud()});
 window.addEventListener('storage',e=>{if(e.key===LIB&&e.newValue!==raw32)statusCloud('Reload · Another tab changed')});
}else{
 const pref=localStorage.getItem(modeKey);
 if(pref!=='local'&&(location.protocol==='file:'||location.origin==='https://dynasty.sensed.fyi')){
  choice.oncancel=()=>localStorage.setItem(modeKey,'local');
  saveOptions();
 }
}
