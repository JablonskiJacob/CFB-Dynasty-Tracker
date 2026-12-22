import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {runInNewContext} from 'node:vm';
import worker,{api,ensureTables} from './worker.mjs';
const origin='https://dynasty.sensed.fyi';
const source=file=>readFileSync(file,'utf8');
async function dbMock(){
 const db=new DatabaseSync(':memory:');

 const adapter={batch:async statements=>statements.map(s=>s.run()),prepare(sql){
  const st=db.prepare(sql);
  const methods=(...params)=>({
   all:()=>({results:st.all(...params)}),
   first:()=>st.get(...params),
   run:()=>({meta:st.run(...params)})
  });
  return {bind:methods,...methods()};
 }};
 await ensureTables(adapter);return adapter;
}
function makeReq(path,body,from=origin){
 return new Request(origin+'/cloud/'+path,body?{method:'POST',headers:{Origin:from,'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
}
const protocol=runInNewContext(source('saves.js')+'\n'+source('cloud.js').split('const modeKey=')[0]+'\n;({reconcileCloud,markCloudChanges,slot})',{crypto,structuredClone});
const sample=()=>({settings:{coach:'A'},lists:{Teams:[],Conferences:[],Stadiums:[],'Bowl Games':[]},games:[],seasons:[],players:[],seasonPlayers:[]});
const entry=()=>protocol.slot('First',sample());
function client(db){
 return async(path,body)=>{
  const res=await api(makeReq(path,body),db);
  assert.equal(res.status,200);
  return res.json();
 };
}
function edit(lib,name){
 const next=structuredClone(lib);
 next.saves[0].data.settings.coach=name;
 protocol.markCloudChanges(lib,next);
 return next;
}
test('cloud paths deny unsigned requests and alternate hosts',async()=>{
 for(const path of ['play','save','list','history']){
  assert.equal((await worker.fetch(makeReq(path),{})).status,403);
  assert.equal((await worker.fetch(new Request('https://other.example/cloud/'+path),{})).status,404);
 }
});
test('reject cross-origin writes, invalid data, oversized and stale saves',async()=>{
 const db=await dbMock(),a=entry(),path='save?id='+a.id,write={base:0,value:a};
 assert.equal((await api(makeReq(path,write,'https://other.example'),db)).status,403);
 assert.equal((await api(makeReq(path,{base:0,value:{}}),db)).status,400);
 assert.equal((await api(makeReq(path,{...write,padding:'x'.repeat(1800000)}),db)).status,413);
 assert.equal((await api(makeReq(path,write),db)).status,200);
 assert.equal((await api(makeReq(path,write),db)).status,409);
});
test('two devices, retry, concurrent edits, history and deletion',async()=>{
 const db=await dbMock(),request=client(db);
 const sync=lib=>protocol.reconcileCloud(lib,request);
 const a=entry(),blank={saves:[],active:a.id};
 const local=edit({...blank,saves:[a]},'Original');
 const pc=(await sync(local)).next;
 const retry=(await sync(local)).next;
 assert.equal(retry.saves[0].rev,1);
 const phone=(await sync(blank)).next;
 assert.deepEqual(phone.saves[0].data,pc.saves[0].data);
 const updated=(await sync(edit(pc,'PC edit'))).next;
 const conflict=await sync(edit(phone,'Offline edit'));
 assert.equal(conflict.conflicts,1);
 assert.equal(conflict.next.saves.length,2);
 assert.equal(conflict.next.saves.find(b=>b.id===a.id).data.settings.coach,'PC edit');
 let both=(await sync(updated)).next;
 assert.equal(both.saves.length,2);
 for(let n=0;n<8;n++)both=(await sync(edit(both,'Season '+n))).next;
 const history=await request('history?id='+a.id);
 assert.equal(history.length,6);
 assert.equal((await request('save?id='+a.id+'&rev='+history[1].rev)).data.settings.coach,'Season 6');
 const remove=structuredClone(both);remove.saves.pop();
 protocol.markCloudChanges(both,remove);
 const final=(await sync(remove)).next;
 assert.equal(final.saves.length,1);
 assert.equal((await sync(both)).next.saves.length,1);
});

test('edits or deletion made during an upload are not treated as another device',async()=>{
 const db=await dbMock(),request=client(db),sent=new Map(),a=entry();
 const sync=lib=>protocol.reconcileCloud(lib,request,sent);
 const first=(await sync(edit({saves:[a],active:a.id},'One'))).next;
 // The upload succeeds, but the browser discards that pass because a newer edit exists.
 const uploading=edit(first,'Two');
 const newer=edit(uploading,'Three');
 await sync(uploading);
 const result=await sync(newer);
 assert.equal(result.conflicts,0);
 assert.equal(result.next.saves.length,1);
 assert.equal(result.next.saves[0].data.settings.coach,'Three');
 assert.equal(result.next.saves[0].rev,3);
 // A real edit from another device must still be kept separately.
 await protocol.reconcileCloud(edit(result.next,'Phone'),request);
 const real=await sync(edit(result.next,'PC'));
 assert.equal(real.conflicts,1);
 assert.equal(real.next.saves.length,2);
 const b=entry(),both=(await sync(edit({saves:[b],active:b.id},'B'))).next;
 const mid=structuredClone(both);mid.saves.find(s=>s.id===b.id).data.settings.coach='B2';protocol.markCloudChanges(both,mid);
 await sync(mid);
 const gone=structuredClone(mid);gone.saves=gone.saves.filter(s=>s.id!==b.id);gone.active=gone.saves[0].id;protocol.markCloudChanges(mid,gone);
 const deleted=await sync(gone);
 assert.equal(deleted.conflicts,0);
 assert.ok(!deleted.next.saves.some(s=>s.id===b.id));
});
