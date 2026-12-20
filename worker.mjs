import {createRemoteJWKSet,jwtVerify} from 'jose';

const origin='https://dynasty.sensed.fyi';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const json=(data,status=200)=>Response.json(data,{status,headers});
let jwks,issuer;
async function authorized(req,env){
 const iss=env.ACCESS_ISSUER?.trim().replace(/\/$/,'');
 const token=req.headers.get('Cf-Access-Jwt-Assertion');
 if(!token||!env.ACCESS_AUD||!env.OWNER_EMAIL||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(iss))return false;
 if(issuer!==iss){
  jwks=createRemoteJWKSet(new URL(iss+'/cdn-cgi/access/certs'));
  issuer=iss;
 }
 try{
  const {payload}=await jwtVerify(token,jwks,{issuer:iss,audience:env.ACCESS_AUD.trim(),algorithms:['RS256'],requiredClaims:['exp','email','sub']});
  return payload.type==='app'&&typeof payload.email==='string'&&payload.email.toLowerCase()===env.OWNER_EMAIL.trim().toLowerCase();
 }catch{return false}
}

// Bootstrap the private database on the first authorized request per isolate.
let initialized;
export async function ensureTables(db){
 if(initialized===db)return;
 await db.prepare(`CREATE TABLE IF NOT EXISTS revisions (
 id TEXT NOT NULL,
 rev INTEGER NOT NULL,
 saved INTEGER NOT NULL,
 payload TEXT,
 PRIMARY KEY (id,rev)
)`).run();
 await db.prepare(`CREATE TRIGGER IF NOT EXISTS prune_revisions AFTER INSERT ON revisions
BEGIN
 DELETE FROM revisions WHERE id=NEW.id AND (rev<=NEW.rev-6 OR (NEW.payload IS NULL AND rev<NEW.rev));
END;`).run();
 initialized=db;
}

const validId=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/i.test(id);
const latest='SELECT id,MAX(rev) AS rev FROM revisions GROUP BY id';
export async function api(req,db){
 const {pathname,searchParams}=new URL(req.url);
 const id=searchParams.get('id');
 if(req.method==='GET'){
  if(pathname==='/cloud/list'){
   const {results}=await db.prepare('SELECT r.id,r.rev,r.saved,r.payload IS NULL AS deleted FROM revisions r JOIN ('+latest+') USING(id,rev)').all();
   return json(results);
  }
  if(!validId(id))return json({},400);
  if(pathname==='/cloud/history'){
   const {results}=await db.prepare('SELECT rev,saved FROM revisions WHERE id=? AND payload IS NOT NULL ORDER BY rev DESC').bind(id).all();
   return json(results);
  }
  if(pathname==='/cloud/save'){
   const row=await db.prepare('SELECT payload FROM revisions WHERE id=? AND rev=?').bind(id,Number(searchParams.get('rev'))).first();
   return row?.payload?new Response(row.payload,{headers:{...headers,'Content-Type':'application/json'}}):json({},404);
  }
 }
 if(req.method!=='POST'||pathname!=='/cloud/save')return json({},405);
 if(req.headers.get('Origin')!==origin||req.headers.get('Content-Type')!=='application/json')return json({},403);
 if(!validId(id))return json({},400);
 const limit=1800000;
 if(Number(req.headers.get('content-length'))>limit)return json({},413);
 const body=await req.text();
 if(new TextEncoder().encode(body).length>limit)return json({},413);
 let input;
 try{input=JSON.parse(body)}catch{return json({},400)}
 const {base,value}=input||{};
 if(!Number.isSafeInteger(base)||base<0)return json({},400);
 if(value!==null){
  const d=value?.data;
  if(!d?.settings||!d.lists||typeof value.name!=='string'||!['games','seasons','players','seasonPlayers'].every(k=>Array.isArray(d[k])))return json({},400);
 }else if(!base)return json({},400);
 // One conditional insert. A stale device cannot replace a newer revision.
 const result=await db.prepare('INSERT INTO revisions (id,rev,saved,payload) SELECT ?,?,?,? WHERE COALESCE((SELECT MAX(rev) FROM revisions WHERE id=?),0)=?')
 .bind(id,base+1,Date.now(),value===null?null:JSON.stringify(value),id,base).run();
 return result.meta.changes?json({rev:base+1}):json({},409);
}

export default {
 async fetch(req,env){
  const url=new URL(req.url);
  if(url.origin!==origin||!url.pathname.startsWith('/cloud/'))return json({},404);
  if(!await authorized(req,env))return json({error:'Sign in with the authorized Cloudflare account.'},403);
  if(!env.DB)return json({error:'Cloud database is not yet connected.'},503);
  try{
   if(req.method==='GET'&&url.pathname==='/cloud/play'){
    const page=await env.ASSETS.fetch(new URL('/',url).href);
    if(!page.ok)throw Error('Missing dashboard');
    return new Response((await page.text()).replace('<head>','<head><base href="/">'),{headers:{...headers,'Content-Type':'text/html; charset=utf-8','X-Frame-Options':'DENY'}});
   }
   await ensureTables(env.DB);
   return await api(req,env.DB);
  }catch{return json({error:'Cloud storage unavailable'},503)}
 }
};
