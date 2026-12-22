const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const src=html.split('<script>')[1].split('</script>')[0];
const storage=new Map(),key='dynastyHQ_v2',lib='dynastyHQ_library32';
let full=false;
function boot(){
 const ctx=vm.createContext({structuredClone,crypto:require('node:crypto'),document:{getElementById:()=>({addEventListener(){},getAttribute:()=>''}),body:{}},window:{},localStorage:{getItem:k=>storage.get(k)??null,setItem(k,v){if(full)throw Error('full');storage.set(k,v)}},alert(){},confirm:()=>true,location:{reload(){}}});
 const run=code=>vm.runInContext(code,ctx,{displayErrors:false});
 run(fs.readFileSync('saves.js','utf8'));
 run(src.slice(0,src.lastIndexOf("document.getElementById('exportBtn')")).split("document.querySelectorAll('#nav button').forEach(b=>b.onclick")[0]);
 run('applyTheme=render=toast3=backup309=()=>{};download32=x=>globalThis.output=JSON.stringify(x)');
 return run;
}
const sample=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2])):JSON.parse(boot()('JSON.stringify(db)'));
storage.clear();storage.set(key,JSON.stringify(sample));
let run=boot();
const data=()=>JSON.parse(run('JSON.stringify(db)'));
assert.deepEqual(data(),sample);
const results=run('JSON.stringify([record(db.games.filter(played)),db.seasons.map(s=>seasonOffense(s.year))])');
run('exportData()');assert.deepEqual(JSON.parse(run('output')),sample);
run('append32([{name:"Other",data:blank()}])');
run=boot();assert.equal(data().games.length,0);
run('db.settings.coach="test";persist();restore3()');
run=boot();assert.equal(data().settings.coach,'My Coach');
run('action32(0,1)');run=boot();assert.deepEqual(data(),sample);
run('exportLibrary()');const collection=run('output');
assert.equal(JSON.parse(collection).saves.length,2);
storage.clear();run=boot();run('append32(parse32('+JSON.stringify(collection)+'))');
run=boot();assert.deepEqual(data(),sample);
assert.equal(run('JSON.stringify([record(db.games.filter(played)),db.seasons.map(s=>seasonOffense(s.year))])'),results);
const prior=storage.get(lib);
assert.throws(()=>run('parse32("{}")'));
full=true;assert.equal(run('db.games=[];persist()'),false);full=false;
assert.equal(storage.get(lib),prior);assert.deepEqual(data(),sample);
const other=boot();run('db.settings.coach="other";persist()');assert.equal(other('persist()'),false);
assert.equal(JSON.parse(storage.get(lib)).saves[1].data.settings.coach,'other');
// Regressions use a synthetic career. modal() is replaced so each form's save callback runs directly.
storage.clear();run=boot();
run(`statsMode='all';statsGroup='Kicking';db.seasons=[{id:'s1',year:2030,school:'Ohio State',role:'OC',conference:'Big Ten'}];
db.players=[{id:'k',name:'Kicker',pos:'K'},{id:'h',name:'Mover',pos:'QB'}];
db.seasonPlayers=[{id:'k1',playerId:'k',season:2030,stats:{'Longest FG':50,'FG made':10}},{id:'k2',playerId:'k',season:2031,stats:{'Longest FG':47,'FG made':12}},{id:'h1',playerId:'h',season:2030,stats:{'Rush yards':90,'Receiving yards':321}}];
modal=(title,fields,save)=>{globalThis.form={fields,save}};`);
assert.match(run('statsPage()'),/<td>22<\/td><td>50<\/td>/);
run("editSeasonPlayer('h1');form.save({classYear:'Junior',participation:'Played',notes:'','stat_Rush yards':'95','stat_Receiving yards':'321'})");
assert.equal(run("db.seasonPlayers[2].stats['Receiving yards']"),321);
assert.equal(run("db.seasonPlayers[2].stats['Rush yards']"),95);
run('createSeason()');assert.match(run('form.fields'),/name="year" type="number" value="2031"/);
run('confirm=()=>false');
assert.equal(run("form.save({year:'2030',school:'Akron',role:'HC',conference:'SEC'})"),false);
assert.equal(run('db.seasons[0].school'),'Ohio State');
run("form.save({year:'2031',school:'Akron',role:'HC',conference:'SEC'})");
assert.equal(run('db.seasons.length'),2);
// Stat entry grid: only edited cells change, and a failed save keeps the unsaved entries.
run('document.querySelectorAll=()=>[];db.seasonPlayers[0].didNotPlay=true;persist()');
const priorRows=data().seasonPlayers;
run("statDrafts.set('h1',{stats:{'Rush yards':-4}});statDrafts.set('k1',{dnp:false,stats:{}})");
full=true;run('saveStatGrid()');full=false;
assert.equal(run('statDrafts.size'),2);assert.deepEqual(data().seasonPlayers,priorRows);
run('saveStatGrid()');assert.equal(run('statDrafts.size'),0);
priorRows[2].stats['Rush yards']=-4;priorRows[0].didNotPlay=false;
assert.deepEqual(data().seasonPlayers,priorRows);
console.log('Passed migration, export, switching, recovery, collection round trip, records, invalid input, full storage, stale tab and stat grid tests.');


