import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {installArena} from '../arena/server.js';
import {decodeMap} from './bhmap/converter.js';

test('public spec/schema; private library import/export and stateless converter preserve accounts/worlds',async t=>{
  const app=express(),server=createServer(app),runtime=installArena(app,server,{dbPath:':memory:'});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>runtime.close());
  const base='http://127.0.0.1:'+server.address().port;
  for(const path of ['MAP_FORMAT_SPEC.md','bhmap.schema.json','example-structure.bhmap'])assert.equal((await fetch(base+'/blockhaven/map-format/'+path)).status,200,path);
  async function account(username){const r=await fetch(base+'/api/arena/auth/register',{method:'POST',headers:{'Content-Type':'application/json','X-Arena-Request':'1'},body:JSON.stringify({username,password:'password123'})});const body=await r.json();return{Cookie:r.headers.get('set-cookie').split(';')[0],'X-BH-Owner':body.user.id,'X-Arena-Request':'1'};}
  const a=await account('bhmap_test_a'),b=await account('bhmap_test_b');
  const call=(path,body,headers=a)=>fetch(base+'/api/blockhaven'+path,{method:body?'POST':'GET',headers:{...headers,...(body?{'Content-Type':'application/octet-stream'}:{})},body});
  const fixture=readFileSync(new URL('../../webcraft/map-format/example-structure.bhmap',import.meta.url));
  const up=await call('/maps/import?filename=example.bhmap',fixture);assert.equal(up.status,200);const {id}=await up.json();
  assert.equal((await call('/maps/'+id,undefined,b)).status,404);
  const bytes=Buffer.from(await(await call('/maps/'+id+'/export?format=bhmap')).arrayBuffer());assert.equal(decodeMap(bytes).asset.publicMap.author,'BLOCK HAVEN Example');
  const count=(await(await call('/maps')).json()).maps.length;
  const source=Buffer.from(JSON.stringify({format:'blockhaven.structure',version:1,size:[1,1,1],palette:[{source:'webcraft',id:1,name:'stone',meta:0}],blocks:[0],tiles:[{pos:[0,0,0],value:{token:'private-token',owner:'qa@example.com'}}]}));
  assert.equal((await call('/maps/convert?filename=x.json',source,{'X-Arena-Request':'1'})).status,401);
  const converted=await call('/maps/convert?filename=x.json&author=Alias&license=CC-BY-4.0',source);assert.equal(converted.status,200);const publicFile=Buffer.from(await converted.arrayBuffer());assert(!publicFile.toString().includes('private-token'));assert(!publicFile.toString().includes('qa@example.com'));assert.equal(decodeMap(publicFile).asset.publicMap.author,'Alias');
  assert.equal((await(await call('/maps')).json()).maps.length,count);
  const broken=JSON.parse(fixture);broken.manifest.title='Tampered';assert.equal((await call('/maps/import?filename=bad.bhmap',Buffer.from(JSON.stringify(broken)))).status,400);
  assert.equal((await(await call('/maps')).json()).maps.length,count);assert.equal((await(await call('/worlds')).json()).worlds.length,0);
});
