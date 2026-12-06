import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {createServer} from 'node:http';
import {readFileSync,mkdtempSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {installArena} from '../arena/server.js';
import {encodeMap} from './bhmap/converter.js';
import {structure,nativeWorld} from './importer/schema.js';
import {REGISTRY} from './importer/mapping.js';
import {CELLS} from './codec.js';
import {MapFiles} from './community/files.js';
import {communityConfig} from './community/config.js';
import {fileURLToPath} from 'node:url';
const fixture=readFileSync(new URL('../../webcraft/map-format/example-structure.bhmap',import.meta.url));

async function setup(t){const dir=mkdtempSync(join(tmpdir(),'bh-community-test-')),app=express(),server=createServer(app),runtime=installArena(app,server,{dbPath:':memory:',blockhaven:{storageDir:dir,origins:['https://client.example'],repositories:[{id:'other',name:'Kho khác',api:'https://maps.example/api/blockhaven/community/v1'}]}});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{await runtime.close();rmSync(dir,{recursive:true,force:true});});const base='http://127.0.0.1:'+server.address().port,api=base+'/api/blockhaven/community/v1';
  async function account(username){const r=await fetch(base+'/api/arena/auth/register',{method:'POST',headers:{'Content-Type':'application/json','X-Arena-Request':'1'},body:JSON.stringify({username,password:'password123'})});const body=await r.json();return{headers:{Cookie:r.headers.get('set-cookie').split(';')[0],'X-Arena-Request':'1'},user:body.user};}
  const a=await account('cm_a'),b=await account('cm_b');
  async function call(path,who=null,body,method){const binary=Buffer.isBuffer(body);return fetch(api+path,{method:method??(body?'POST':'GET'),headers:{...(who?.headers??{}),...(body?{'Content-Type':binary?'application/octet-stream':'application/json'}:{}),...(binary?{'X-Filename':'map.bhmap'}:{})},body:body?(binary?body:JSON.stringify(body)):undefined});}
  async function create(bytes=fixture,visibility='private'){const r=await call('/maps',a,{category:'building',description:'Bản đồ QA',visibility,rightsConfirmed:true});assert.equal(r.status,201);const entry=await r.json(),up=await call('/maps/'+entry.id+'/versions?expectedRevision=1&rightsConfirmed=true',a,bytes,'PUT');assert.equal(up.status,201,await up.clone().text());return up.json();}
  return{dir,base,api,runtime,a,b,call,create};
}
test('private/public catalog, immutable versions, search/category, favorites, rating and owner CAS',async t=>{
  const {a,b,call,create,dir,runtime}=await setup(t),entry=await create();assert.equal((await(await call('/maps')).json()).total,0);assert.equal((await call('/maps/'+entry.id,b)).status,404);
  await call('/maps/'+entry.id+'/favorite',a,{favorite:true},'PUT');assert.equal((await(await call('/maps?scope=favorites',a)).json()).total,1);
  assert.equal((await call('/maps/'+entry.id+'/versions/1/download',b)).status,404);
  let r=await call('/maps/'+entry.id,a,{expectedRevision:2,visibility:'public',rightsConfirmed:true},'PATCH');assert.equal(r.status,200);const published=await r.json();
  const catalog=await(await call('/maps?q=Two&category=building')).json();assert.equal(catalog.total,1);assert(!JSON.stringify(catalog).includes(a.user.id));assert.equal(catalog.maps[0].title,'Two Blocks');
  assert.equal((await call('/maps/'+entry.id,b,{expectedRevision:3,visibility:'private'},'PATCH')).status,404);
  assert.equal((await call('/maps/'+entry.id,a,{expectedRevision:2,visibility:'private'},'PATCH')).status,409);
  assert.equal((await call('/maps/'+entry.id+'/rating',a,{score:5},'PUT')).status,400);
  await call('/maps/'+entry.id+'/rating',b,{score:4},'PUT');await call('/maps/'+entry.id+'/rating',b,{score:5},'PUT');await call('/maps/'+entry.id+'/favorite',b,{favorite:true},'PUT');
  const detail=await(await call('/maps/'+entry.id,b)).json();assert.equal(detail.rating.count,1);assert.equal(detail.rating.average,5);assert.equal((await(await call('/maps?scope=favorites',b)).json()).total,1);
  const changed=encodeMap(structure({format:'blockhaven.structure',version:1,size:[1,1,1],palette:[{source:'webcraft',id:1,name:'stone',meta:0}],blocks:[0]}).asset,{title:'Second Build',author:'QA Alias',license:'CC0-1.0'});
  r=await call('/maps/'+entry.id+'/versions?expectedRevision='+published.revision+'&rightsConfirmed=true&changelog=New',a,changed,'PUT');assert.equal(r.status,201);const latest=await r.json();assert.equal(latest.latestVersion,2);
  assert.deepEqual(Buffer.from(await(await call('/maps/'+entry.id+'/versions/1/download')).arrayBuffer()),fixture);assert.deepEqual(Buffer.from(await(await call('/maps/'+entry.id+'/versions/2/download')).arrayBuffer()),changed);
  assert.equal(readdirSync(dir).filter(f=>f.endsWith('.bhmap')).length,2);assert(!runtime.store.db.prepare('PRAGMA table_info(bhc_versions)').all().some(c=>c.type==='BLOB'));
  r=await call('/maps/'+entry.id,a,{expectedRevision:latest.revision,visibility:'private'},'PATCH');assert.equal(r.status,200);assert.equal((await call('/maps/'+entry.id+'/versions/1/download')).status,404);assert.equal((await(await call('/maps?scope=favorites',b)).json()).total,0);
});
test('bad uploads, rights restrictions, path attempts, disk tampering and owner quotas do not publish files',async t=>{
  const {a,call,create,dir,runtime}=await setup(t),entry=await create();const old=await(await call('/maps/'+entry.id,a)).text();
  for(const bytes of [Buffer.from('<script>alert(1)</script>'),Buffer.from('PK\x03\x04archive'),Buffer.from(fixture.toString().replace('Two Blocks','Tampered'))])assert.equal((await call('/maps/'+entry.id+'/versions?expectedRevision=2&rightsConfirmed=true',a,bytes,'PUT')).status,400);
  assert.equal(await(await call('/maps/'+entry.id,a)).text(),old);assert.equal(readdirSync(dir).filter(f=>f.endsWith('.bhmap')).length,1);
  assert.equal((await call('/maps',a,{rightsConfirmed:false})).status,400);
  const reserved=encodeMap(structure({format:'blockhaven.structure',version:1,size:[1,1,1],palette:[{source:'webcraft',name:'stone',id:1,meta:0}],blocks:[0]}).asset);
  const privateEntry=await create(reserved);assert.equal((await call('/maps/'+privateEntry.id,a,{expectedRevision:2,visibility:'public',rightsConfirmed:true},'PATCH')).status,409);
  const next=await call('/maps/'+privateEntry.id+'/versions?expectedRevision=2&rightsConfirmed=true',a,fixture,'PUT');assert.equal(next.status,201);assert.equal((await call('/maps/'+privateEntry.id,a,{expectedRevision:3,visibility:'public',rightsConfirmed:true},'PATCH')).status,409);
  await assert.rejects(()=>new MapFiles(dir).read('../arena.sqlite'));
  assert.throws(()=>communityConfig(runtime.store,{storageDir:fileURLToPath(new URL('../../webcraft/community/leak/',import.meta.url))}),/static/);
  const hash=runtime.store.db.prepare('SELECT hash FROM bhc_versions WHERE map=?').get(entry.id).hash;writeFileSync(join(dir,hash+'.bhmap'),'corrupt');assert.equal((await call('/maps/'+entry.id+'/versions/1/download',a)).status,503);
  runtime.store.db.prepare('UPDATE bhc_versions SET bytes=268435456 WHERE map=? AND version=1').run(entry.id);assert.equal((await call('/maps/'+entry.id+'/versions?expectedRevision=2&rightsConfirmed=true',a,fixture,'PUT')).status,413);
});
test('scoped bearer token, revocation, CSRF/CORS and multiple repositories',async t=>{
  const {a,call,api}=await setup(t);
  const issued=await call('/tokens',a,{name:'External reader',scopes:['read']});assert.equal(issued.status,201);const token=await issued.json(),bearer={headers:{Authorization:'Bearer '+token.token,Origin:'https://client.example'}};
  const list=await call('/maps',bearer);assert.equal(list.status,200);assert.equal(list.headers.get('access-control-allow-origin'),'https://client.example');assert.equal((await call('/maps',bearer,{rightsConfirmed:true})).status,403);
  assert(!(await(await call('/tokens',a)).text()).includes(token.token));assert.equal((await call('/tokens',bearer,{name:'escalate',scopes:['write']})).status,403);
  assert.equal((await call('/maps',{headers:{...a.headers,Origin:'https://evil.example'}})).status,403);
  const foreignCookie={headers:{...a.headers,Origin:'https://client.example'}};assert.equal((await call('/maps?scope=mine',foreignCookie)).status,401);
  assert.equal((await fetch(api+'/maps',{method:'POST',headers:{Cookie:a.headers.Cookie,'Content-Type':'application/json'},body:'{"rightsConfirmed":true}'})).status,403);
  await call('/tokens/'+token.id,a,undefined,'DELETE');assert.equal((await call('/maps',bearer)).status,401);
  const repos=await(await call('/repositories')).json();assert.equal(repos.repositories.length,2);assert.equal(repos.repositories[1].id,'other');
  const spec=await(await call('/openapi.json')).json();assert.equal(spec.openapi,'3.1.1');assert(spec.paths['/maps/{id}/play']);assert(spec.components.securitySchemes.Bearer);
  const operations=new Set();for(const[path,verbs]of Object.entries(spec.paths))for(const op of Object.values(verbs)){assert(!operations.has(op.operationId));operations.add(op.operationId);for(const name of [...path.matchAll(/\{(\w+)\}/g)].map(m=>m[1]))assert(op.parameters.some(p=>p.in==='path'&&p.name===name&&p.required));assert(op.responses['200']||op.responses['201']);}
});
test('private copyright reports and admin takedown affect every version and public link',async t=>{
  const {a,b,call,create,runtime}=await setup(t),entry=await create(fixture,'public');
  assert.equal((await call('/maps/'+entry.id+'/reports',b,{version:1,reason:'Nguồn công trình có nghi vấn bản quyền, cần đối chiếu.'})).status,201);
  assert.equal((await call('/moderation/reports',a)).status,403);runtime.store.db.prepare('UPDATE users SET is_admin=1 WHERE id=?').run(a.user.id);
  const reports=await(await call('/moderation/reports',a)).json();assert.equal(reports.reports.length,1);assert(!JSON.stringify(reports).includes(b.user.id));
  assert.equal((await call('/moderation/maps/'+entry.id,a,{hidden:true})).status,200);assert.equal((await call('/maps/'+entry.id,b)).status,404);assert.equal((await call('/maps/'+entry.id+'/versions/1/download')).status,404);
  assert.equal((await call('/maps/'+entry.id,a)).status,200);await call('/moderation/maps/'+entry.id,a,{hidden:false});assert.equal((await call('/maps/'+entry.id)).status,200);
});
test('Play creates a recipient world atomically with safe retry and placement, preserving original map/source',async t=>{
  const {a,b,call,create,runtime}=await setup(t),entry=await create(fixture,'public'),requestId=randomUUID();
  let r=await call('/maps/'+entry.id+'/play',b,{version:1,requestId});assert.equal(r.status,200,await r.clone().text());const play=await r.json();assert.equal(play.kind,'structure');
  const again=await(await call('/maps/'+entry.id+'/play',b,{version:1,requestId})).json();assert.equal(again.worldId,play.worldId);const stored=runtime.store.db.prepare('SELECT meta FROM bh_worlds WHERE owner=? AND id=?').get(b.user.id,play.worldId);assert.equal(JSON.parse(stored.meta).player,null);assert(!runtime.store.db.prepare('SELECT id FROM bh_worlds WHERE owner=?').get(a.user.id));
  const placement=await call('/maps/'+entry.id+'/versions/1/placement',b);assert.equal(placement.status,200);assert.equal((await placement.json()).asset.size[0],2);
  const native=nativeWorld({meta:{id:'source',ver:2,name:'Source',seed:123,player:null},chunks:[{k:'-1,0',b:Buffer.alloc(CELLS*2).toString('base64'),m:Buffer.alloc(CELLS).toString('base64'),bi:Array(256).fill('plains')}],registry:REGISTRY.map(({id,name})=>({id,name}))}).asset;
  const world=await create(encodeMap(native,{title:'World Copy',author:'QA Alias',license:'CC0-1.0'}),'public');r=await call('/maps/'+world.id+'/play',b,{version:1,requestId:randomUUID()});assert.equal(r.status,200);const copy=await r.json();assert.equal(runtime.store.db.prepare('SELECT COUNT(*) n FROM bh_chunks WHERE owner=? AND world=?').get(b.user.id,copy.worldId).n,1);
  assert.equal((await call('/maps/'+entry.id+'/play',b,{version:1,requestId:copy.worldId})).status,400);
});
test('concurrent version CAS and concurrent Play retries never replace versions or create duplicate worlds',async t=>{
  const {a,b,call,create,runtime}=await setup(t),entry=await create(fixture,'public');
  const uploads=await Promise.all([call('/maps/'+entry.id+'/versions?expectedRevision=2&rightsConfirmed=true',a,fixture,'PUT'),call('/maps/'+entry.id+'/versions?expectedRevision=2&rightsConfirmed=true',a,fixture,'PUT')]);assert.deepEqual(uploads.map(r=>r.status).sort(),[201,409]);assert.equal(runtime.store.db.prepare('SELECT COUNT(*) n FROM bhc_versions WHERE map=?').get(entry.id).n,2);
  const requestId=randomUUID(),plays=await Promise.all([call('/maps/'+entry.id+'/play',b,{version:1,requestId}),call('/maps/'+entry.id+'/play',b,{version:1,requestId})]);assert(plays.every(r=>r.status===200));const data=await Promise.all(plays.map(r=>r.json()));assert.equal(data[0].worldId,data[1].worldId);
  const other=await create(fixture,'public'),reuse=randomUUID(),cross=await Promise.all([call('/maps/'+entry.id+'/play',b,{version:1,requestId:reuse}),call('/maps/'+other.id+'/play',b,{version:1,requestId:reuse})]);assert.deepEqual(cross.map(r=>r.status).sort(),[200,409]);assert.equal(runtime.store.db.prepare('SELECT COUNT(*) n FROM bh_worlds WHERE owner=?').get(b.user.id).n,2);
});
