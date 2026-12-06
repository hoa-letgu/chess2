import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {createServer} from 'node:http';
import {io as connect} from 'socket.io-client';
import {gunzipSync} from 'node:zlib';
import {installArena} from '../arena/server.js';
import {REGISTRY_HASH} from './importer/mapping.js';
import {randomUUID} from 'node:crypto';
import {ArenaStore} from '../arena/store.js';
import {MultiplayerStore} from './multiplayer/store.js';
import {RoomWorld} from './multiplayer/world.js';
import {ChunkGenerator} from './multiplayer/generator.js';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('authoritative room: auth, permissions, binary chunks, CAS, movement, chat, PvP, reconnect and persistent edits',async t=>{
  const app=express(),server=createServer(app),runtime=installArena(app,server,{dbPath:':memory:'});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,sockets=[];t.after(()=>{for(const s of sockets)s.disconnect();runtime.close();});
  async function account(name){const response=await fetch(base+'/api/arena/auth/register',{method:'POST',headers:{'Content-Type':'application/json','X-Arena-Request':'1'},body:JSON.stringify({username:name,password:'password123'})});return response.headers.get('set-cookie').split(';')[0];}
  async function socket(cookie){const s=connect(base+'/blockhaven',{path:'/arena-socket',transports:['websocket'],extraHeaders:{Cookie:cookie},forceNew:true,reconnection:false});sockets.push(s);await new Promise((resolve,reject)=>{s.once('connect',resolve);s.once('connect_error',reject);});return s;}
  const call=(s,event,input={})=>new Promise((resolve,reject)=>s.timeout(15000).emit(event,input,(e,r)=>e?reject(e):resolve(r)));
  const ca=await account('mp_owner'),cb=await account('mp_friend'),a=await socket(ca),b=await socket(cb);
  const create=await call(a,'mp:create',{name:'QA co-op',seed:12345,pvp:true});assert.equal(create.ok,true,JSON.stringify(create));const ja=await call(a,'mp:join',{id:create.id,registryHash:REGISTRY_HASH});assert.equal(ja.ok,true,JSON.stringify(ja));
  assert.equal((await call(a,'mp:join',{id:create.id,registryHash:'forged'})).code,409);
  assert.equal((await call(b,'mp:join',{id:create.id,registryHash:REGISTRY_HASH})).code,403);await call(b,'mp:invite',{code:create.code});const jb=await call(b,'mp:join',{id:create.id,registryHash:REGISTRY_HASH});assert.equal(jb.role,'viewer');
  const [px,py,pz]=ja.state.pos,cx=Math.floor(px)>>4,cz=Math.floor(pz)>>4;const chunks=await call(a,'mp:chunks',{keys:[[cx,cz]]});assert.equal(chunks.ok,true);const chunk=chunks.chunks[0],raw=gunzipSync(chunk.bytes);assert.equal(raw.length,98304*3);
  // A cell at eye level two blocks away, clear of spawn collision.
  let target;for(const[dx,dz]of [[2,0],[-2,0],[0,2],[0,-2]]){const x=Math.floor(px)+dx,z=Math.floor(pz)+dz,y=Math.floor(py)+1;if((x>>4)!==cx||(z>>4)!==cz)continue;const idx=(y<<8)|((z&15)<<4)|(x&15);if(!raw.readUInt16LE(idx*2)){target={x,y,z,id:1,expected:0,revision:chunk.revision,request:randomUUID()};break;}}
  assert(target,'No suitable placement cell');assert.equal((await call(b,'mp:edit',target)).code,403);assert.equal((await call(a,'mp:role',{pid:jb.pid,role:'builder'})).ok,true);
  const results=await Promise.all([call(a,'mp:edit',target),call(b,'mp:edit',{...target,request:randomUUID()})]);assert.equal(results.filter(r=>r.ok&&!r.conflict).length,1,JSON.stringify({results,target,spawn:ja.state.pos}));assert.equal(results.filter(r=>r.conflict).length,1);
  const winner=results.find(r=>r.ok&&!r.conflict);assert.equal(winner.id,1);assert.equal(runtime.store.db.prepare('SELECT COUNT(*) n FROM bhmp_edits WHERE room=?').get(create.id).n,1);
  assert.equal((await call(a,'mp:edit',{...target,id:65535,request:randomUUID()})).code,403);
  assert.equal((await call(a,'mp:move',{pos:[px+200,py,pz],yaw:0,pitch:0})).accepted,false);
  assert.equal((await call(a,'mp:chunks',{keys:[[30,30]]})).code,403);assert.equal((await call(a,'mp:chat',{message:'<script>bad</script>'})).ok,false);assert.equal((await call(a,'mp:chat',{message:'Xin chào bạn!'})).ok,true);
  assert.equal((await call(a,'mp:hit',{pid:jb.pid,damage:999999})).hp,16);assert.equal((await call(a,'mp:hit',{pid:jb.pid})).code,429);
  b.disconnect();await new Promise(r=>setTimeout(r,100));const reconnect=await socket(cb),again=await call(reconnect,'mp:join',{id:create.id,registryHash:REGISTRY_HASH});assert.equal(again.pid,jb.pid);assert.equal(again.state.hp,16);assert.equal(again.role,'builder');
  const snapshot=await call(reconnect,'mp:chunks',{keys:[[cx,cz]]});assert.equal(snapshot.chunks[0].revision,winner.revision);const data=gunzipSync(snapshot.chunks[0].bytes),idx=(target.y<<8)|((target.z&15)<<4)|(target.x&15);assert.equal(data.readUInt16LE(idx*2),1);
  assert.equal((await call(reconnect,'mp:role',{pid:ja.pid,role:'viewer'})).code,403);await call(a,'mp:role',{pid:jb.pid,role:'blocked'});assert.equal((await call(reconnect,'mp:edit',{...target,id:0,expected:1,revision:1,request:randomUUID()})).ok,false);
  runtime.store.logout(ca.slice('arena_session='.length));assert.equal((await call(a,'mp:chat',{message:'revoked'})).code,401);
});

test('SQLite restart preserves terrain, edits, receipts, avatar, roles and chat; cell CAS permits independent edits and rejects ABA',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'bhmp-persist-')),path=join(dir,'qa.sqlite'),generator=new ChunkGenerator();let arena=new ArenaStore(path);
  try{
    let store=new MultiplayerStore(arena);const owner=arena.register('mp_restart','password123').user,friend=arena.register('mp_restart_friend','password123').user;
    const started=performance.now(),generated=await generator.generate(12345,0,0);let y=380;while(!generated.b[(y<<8)|(8<<4)|8])y--;const spawn=[8.5,y+1,8.5],created=store.create(owner,{name:'Persistent QA',seed:12345,pvp:true},spawn);store.join(friend,created.code);
    let world=new RoomWorld(store,generator,store.room(created.id)),c=await world.chunk(0,0);const base=c.b.slice(),member=store.member(created.id,owner.id),p={...member,user:owner.id,lastEdit:0};world.players.set(p.pid,p);
    const cell=(dx,dz)=>({x:8+dx,y:spawn[1]+1,z:8+dz,id:1,expected:0,revision:0,request:randomUUID()});const first=cell(2,0),second=cell(-2,0);
    assert.equal(world.edit(p,first).revision,1);p.lastEdit=0;assert.equal(world.edit(p,second).revision,2,'Distinct cells with old chunk revision are safe');
    p.lastEdit=0;const remove={...first,id:0,expected:1,revision:2,request:randomUUID()};assert.equal(world.edit(p,remove).revision,3);p.lastEdit=0;assert.equal(world.edit(p,{...first,request:randomUUID()}).conflict,true,'ABA must not bypass per-cell revision');assert.equal(world.edit(p,first).revision,1,'Same UUID returns original receipt');assert.equal(c.revision,3);
    assert.throws(()=>world.edit(p,{...cell(0,0),id:65535}),e=>e.status===403);assert.throws(()=>world.edit(p,{...cell(7,0),revision:3}),e=>e.status===403);assert.throws(()=>world.edit(p,{...cell(0,0),revision:3}),/chồng/);
    const packet=await world.packet(c);assert(packet.bytes.length<98304*3/4,'Chunk compression ineffective');assert.strictEqual(await world.packet(c),packet,'Stable revision reuses compressed snapshot');
    p.lastEdit=0;const oldPacket=packet;world.edit(p,{...second,id:0,expected:1,revision:3,request:randomUUID()});const changed=await world.packet(c);assert.notStrictEqual(changed,oldPacket);assert.equal(changed.revision,4);const oldBytes=gunzipSync(oldPacket.bytes),newBytes=gunzipSync(changed.bytes),editedIndex=(second.y<<8)|(second.z<<4)|second.x;assert.equal(oldBytes.readUInt16LE(editedIndex*2),1);assert.equal(newBytes.readUInt16LE(editedIndex*2),0);
    p.lastEdit=0;world.edit(p,{...second,revision:4,request:randomUUID()});
    p.state.hp=12;p.state.yaw=1.2;store.state(created.id,owner.id,p.state);store.db.prepare('UPDATE bhmp_members SET role=? WHERE room=? AND user=?').run('builder',created.id,friend.id);store.db.prepare('INSERT INTO bhmp_chat VALUES(?,?,?,?,?,?)').run(created.id,randomUUID(),p.pid,'QA','Persisted chat',Date.now());
    arena.close();arena=new ArenaStore(path);store=new MultiplayerStore(arena);world=new RoomWorld(store,generator,store.room(created.id));c=await world.chunk(0,0);
    assert.equal(c.revision,5);assert.equal(c.b[(second.y<<8)|(second.z<<4)|second.x],1);assert.equal(c.b[(first.y<<8)|(first.z<<4)|first.x],0);assert.equal(store.member(created.id,owner.id).state.hp,12);assert.equal(store.member(created.id,owner.id).state.yaw,1.2);assert.equal(store.member(created.id,friend.id).role,'builder');assert.equal(store.db.prepare('SELECT message FROM bhmp_chat').get().message,'Persisted chat');assert.equal(store.db.prepare('SELECT COUNT(*) n FROM bhmp_receipts').get().n,5);
    const untouched=await world.chunk(-1,0),again=await generator.generate(12345,-1,0);assert.deepEqual(untouched.b,again.b);assert.deepEqual(untouched.m,again.m);assert.equal(c.b[100],base[100]);
    writeFileSync(new URL('../../qa/webcraft/multiplayer-measurements.json',import.meta.url),JSON.stringify({runtime:process.version,device:'Windows Node worker; not a GPU/FPS benchmark',seed:12345,cellsPerColumn:98304,rawBytes:98304*3,gzipBytes:packet.bytes.length,reductionPercent:Math.round((1-packet.bytes.length/(98304*3))*10000)/100,scenarioMs:Math.round(performance.now()-started),terrain:'pinned WebCraft core, negative-coordinate determinism'},null,2));
  }finally{generator.close();arena.close();rmSync(dir,{recursive:true,force:true});}
});
