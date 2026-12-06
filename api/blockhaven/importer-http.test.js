import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {createServer} from 'node:http';
import {installArena} from '../arena/server.js';
import {CELLS} from './codec.js';

test('private map library, exact source, exports, native new-world restore and failures preserve existing worlds',async t=>{
  const app=express(),server=createServer(app),runtime=installArena(app,server,{dbPath:':memory:'});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>runtime.close());
  const base='http://127.0.0.1:'+server.address().port;
  async function account(username){const r=await fetch(base+'/api/arena/auth/register',{method:'POST',headers:{'Content-Type':'application/json','X-Arena-Request':'1'},body:JSON.stringify({username,password:'password123'})});const body=await r.json();return{Cookie:r.headers.get('set-cookie').split(';')[0],'X-BH-Owner':body.user.id,'X-Arena-Request':'1'};}
  const a=await account('map_test_a'),b=await account('map_test_b');
  const call=(path,headers=a,body)=>fetch(base+'/api/blockhaven'+path,{headers:{...headers,...(body?{'Content-Type':'application/octet-stream'}:{})},method:body?'POST':'GET',body});
  const input=Buffer.from(JSON.stringify({format:'webcraft.structure',version:1,size:[2,1,1],palette:[{source:'webcraft',name:'stone',id:1,meta:0}],blocks:[0,0]}));
  assert.equal((await call('/maps',{})).status,401);
  const up=await call('/maps/import?filename=tiny.json',a,input);assert.equal(up.status,200);const s=await up.json();
  assert.equal((await call('/maps/'+s.id,b)).status,404);
  assert.deepEqual(Buffer.from(await(await call('/maps/'+s.id+'/source')).arrayBuffer()),input);
  assert.equal((await(await call('/maps/'+s.id)).json()).filename,'tiny.json');
  assert.equal((await(await call('/maps/'+s.id+'/data')).json()).size[0],2);
  const schem=await call('/maps/'+s.id+'/export?format=schem');assert.equal(schem.status,200);
  assert.equal((await call('/maps/import?filename=roundtrip.schem',a,Buffer.from(await schem.arrayBuffer()))).status,200);
  const meta={id:'original',ver:2,seed:123,name:'Giữ nguyên',player:{pos:[0,150,0],inv:[{id:'diamond',n:7}]},feat:{future:{unchanged:true}}};
  const native=Buffer.from(JSON.stringify({meta,chunks:[{k:'-1,0',b:Buffer.alloc(CELLS*2).toString('base64'),m:Buffer.alloc(CELLS).toString('base64'),bi:Array(256).fill('plains')}]}));
  const nativeSummary=await(await call('/maps/import?filename=world.json',a,native)).json();
  const restored=await call('/maps/'+nativeSummary.id+'/create-world',{'Content-Type':'application/json',...a},'{}');assert.equal(restored.status,200);const {id}=await restored.json();assert.notEqual(id,meta.id);
  const head=await(await call('/worlds/'+id)).json();assert.deepEqual(head.meta.feat,meta.feat);
  const worldFile=await call('/worlds/'+id+'/export');assert.equal(worldFile.status,200);
  assert.equal((await call('/maps/import?filename=export.webcraft',a,Buffer.from(await worldFile.arrayBuffer()))).status,200);
  const before=await(await call('/worlds/'+id)).text(),count=(await(await call('/maps')).json()).maps.length;
  for(const [name,bytes]of [['bad.schem',Buffer.from([10,0,0,7,0,1,65,127,255,255,255,0])],['later.mca',Buffer.alloc(1)],['bad.json',Buffer.from('{"__proto__":{}}')]])assert.equal((await call('/maps/import?filename='+name,a,bytes)).status,400);
  assert.equal((await(await call('/maps')).json()).maps.length,count);assert.equal(await(await call('/worlds/'+id)).text(),before);
});
