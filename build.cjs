const fs=require('node:fs');
const id=process.env.D1_DATABASE_ID?.trim();
if(id&&!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id||''))throw Error('Invalid D1_DATABASE_ID. Copy the UUID from D1.');
fs.mkdirSync('dist',{recursive:true});
for(const file of ['index.html','insights.js','insights.css','players.js','players','modern.js','modern.css','fonts','saves.js','cloud.js','logos']){
 fs.cpSync(file,'dist/'+file,{recursive:true});
}
if(!id){
 console.log('Deploying browser-only mode until D1_DATABASE_ID is configured.');
 const html=fs.readFileSync('index.html','utf8');
 fs.writeFileSync('dist/index.html',html.replace('<button id="cloudStatus"','<button hidden id="cloudStatus"').replace('<script src="cloud.js"></script>',''));
}
fs.writeFileSync('wrangler.json',JSON.stringify({
 name:'sensed-dynasty',main:'worker.mjs',compatibility_date:'2025-09-09',
 assets:{directory:'./dist',binding:'ASSETS',run_worker_first:['/cloud/*']},
 d1_databases:id?[{binding:'DB',database_name:'dynasty-hq',database_id:id}]:[],
 keep_vars:true
},null,2));
