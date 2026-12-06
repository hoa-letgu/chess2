import test from 'node:test';
import assert from 'node:assert/strict';
import { WormWorld,MAX_PLAYERS,SKINS } from './wormzilla-engine.js';
import catalog from '../../ui_chess/src/games/Wormzilla/skins.json' with {type:'json'};
import { installArena } from './server.js';
import express from 'express';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { io as client } from 'socket.io-client';
const random=()=>{let s=17;return()=>((s=(s*1664525+1013904223)>>>0)/4294967296);};
const world=()=>new WormWorld(random());
function place(p,x,y){Object.assign(p,{x,y,angle:0,target:0,age:50,body:Array.from({length:18},(_,i)=>({x:x-i*7,y}))});}

test('worm skins: shared catalog preserves legacy IDs, validates choices and never changes physics or food colors',()=>{
  assert.equal(catalog.length,15);assert.deepEqual(SKINS.slice(0,5),['#a8ff5c','#a18aff','#ff72bb','#54dcff','#ffc76a']);assert.equal(new Set(catalog.map(s=>s.key)).size,15);
  for(const [id,skin]of catalog.entries()){assert.equal(skin.id,id);assert.ok(skin.colors.every(c=>/^#[a-f0-9]{6}$/.test(c)));const w=world(),p=w.spawn('qa','QA',id);assert.equal(p.skinId,id);assert.equal(w.snapshot().players[0].skinId,id);assert.equal(w.snapshot().players[0].skin,skin.colors[0]);place(p,1000,1000);w.food=[];w.step();assert.equal(p.x,1006.75);assert.equal(p.score,20);assert.ok(w.food.every(f=>f.color>=0&&f.color<5));}
  for(const invalid of[-1,9999,NaN,'__proto__',{},1.5]){const w=world();assert.equal(w.spawn('bad','QA',invalid).skinId,0);}
});
test('worm: server rejects malformed input and ignores forged score/coordinates',()=>{const w=world(),p=w.spawn('a','A');assert.equal(w.input('a',{angle:NaN,boost:true}),false);assert.equal(w.input('a',{angle:0,boost:'yes'}),false);assert.equal(w.input('a',{angle:0,boost:false,x:0,score:999999}),true);assert.equal(p.score,20);assert.notEqual(p.x,0);});
test('worm: energy grows body, boost spends score and preserves peak record',()=>{const w=world(),p=w.spawn('a','A');place(p,1000,1000);w.food=[w.pellet({x:1007,y:1000},3)];w.step();assert.equal(p.score,23);w.food=[];p.score=21;p.boost=true;for(let i=0;i<9;i++){w.food=[];w.step();}assert.equal(p.score,20);assert.equal(p.peak,23);assert.ok(p.body.length>=18);place(p,2390,1000);const [event]=w.step();assert.equal(event.peak,23);assert.equal(event.score,20);});
test('worm: boundary death produces food and settles once',()=>{const w=world(),p=w.spawn('a','A');place(p,2390,1000);const events=w.step();assert.equal(events.length,1);assert.equal(events[0].score,20);assert.equal(w.players.size,0);assert.equal(w.step().length,0);});
test('worm: body collision credits the survivor and head-on kills both fairly',()=>{const w=world(),a=w.spawn('a','A'),b=w.spawn('b','B');place(a,1000,1000);place(b,1200,1000);b.body[3]={x:1007,y:1000};let events=w.step();assert.equal(events.length,1);assert.equal(events[0].id,'a');assert.equal(b.kills,1);const c=w.spawn('c','C');place(b,1500,1500);place(c,1500,1500);events=w.step();assert.equal(events.length,2);assert.equal(w.players.size,0);});
test('worm: spawn protection and room cap are enforced',()=>{const w=world(),a=w.spawn('a','A'),b=w.spawn('b','B');place(a,1000,1000);place(b,1000,1000);a.age=0;assert.equal(w.step().length,0);const v=world();for(let i=0;i<MAX_PLAYERS;i++)v.spawn(String(i),String(i));assert.throws(()=>v.spawn('overflow','X'),/16/);});
test('worm: authenticated isolated sockets share live movement, reject duplicate sessions and persist free runs',async t=>{
  const app=express(),http=createServer(app),arena=installArena(app,http,{dbPath:':memory:'}),sockets=[];await new Promise(r=>http.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${http.address().port}`;
  t.after(async()=>{sockets.forEach(s=>s.disconnect());await new Promise(r=>setImmediate(r));await arena.close();if(http.listening)await new Promise(r=>http.close(r));});
  const register=async name=>{const r=await fetch(base+'/api/arena/auth/register',{method:'POST',headers:{'Content-Type':'application/json','X-Arena-Request':'1'},body:JSON.stringify({username:name,password:'Qa_Test_12345'})});return {cookie:r.headers.get('set-cookie').split(';')[0],...(await r.json())};};
  const connect=async cookie=>{const s=client(base,{path:'/arena-socket',forceNew:true,reconnection:false,transports:['websocket'],extraHeaders:{Cookie:cookie??''},auth:{activityOnly:true}});sockets.push(s);if(cookie)await once(s,'connect');else assert.match((await once(s,'connect_error'))[0].message,/đăng nhập/);return s;};
  const ack=(s,payload)=>new Promise((resolve,reject)=>s.timeout(2000).emit('worm:join',payload,(err,data)=>err?reject(err):resolve(data)));
  const state=(s,predicate)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>{s.off('worm:state',listener);reject(Error('Snapshot timeout'));},2500);const listener=data=>{if(predicate(data)){clearTimeout(timer);s.off('worm:state',listener);resolve(data);}};s.on('worm:state',listener);});
  await connect();const a=await register('worm_alpha'),b=await register('worm_beta');const sa=await connect(a.cookie),sb=await connect(b.cookie);
  assert.equal((await ack(sa,{room:'bad room'})).ok,false);
  await new Promise(r=>setTimeout(r,1010));assert.equal((await ack(sa,{room:'QA',skin:11})).ok,true);assert.equal((await ack(sb,{room:'QA',skin:14})).ok,true);
  // Initial join packets may be buffered at different ticks. Compare a common
  // broadcast tick rather than assuming each client's next packet is identical.
  const [va,vb]=await new Promise((resolve,reject)=>{
    const aTicks=new Map(),bTicks=new Map();
    const finish=(a,b)=>{clearTimeout(timer);sa.off('worm:state',onA);sb.off('worm:state',onB);resolve([a,b]);};
    const onA=d=>{if(d.players.length!==2)return;aTicks.set(d.tick,d);if(bTicks.has(d.tick))finish(d,bTicks.get(d.tick));};
    const onB=d=>{if(d.players.length!==2)return;bTicks.set(d.tick,d);if(aTicks.has(d.tick))finish(aTicks.get(d.tick),d);};
    const timer=setTimeout(()=>{sa.off('worm:state',onA);sb.off('worm:state',onB);reject(Error('Common snapshot timeout'));},5000);
    sa.on('worm:state',onA);sb.on('worm:state',onB);
  });assert.deepEqual(va,vb);assert.equal(vb.players.find(p=>p.id===a.user.id).skinId,11);assert.equal(va.players.find(p=>p.id===b.user.id).skinId,14);
  const before=va.players.find(p=>p.id===a.user.id);sa.emit('worm:input',{angle:0,boost:false,score:99999,x:-500});const moved=await state(sb,d=>d.players.some(p=>p.id===a.user.id&&p.x!==before.x));assert.ok(moved.players.find(p=>p.id===a.user.id).score<99999);
  const duplicate=await connect(a.cookie);assert.match((await ack(duplicate,{room:'QA'})).error,/cửa sổ khác/);
  sa.disconnect();await state(sb,d=>!d.players.some(p=>p.id===a.user.id));assert.equal(arena.store.db.prepare('SELECT runs FROM wormzilla_scores WHERE user_id=?').get(a.user.id).runs,1);assert.equal(arena.store.publicUser(a.user.id).balance,0);
  await new Promise(r=>setTimeout(r,1010));assert.equal((await ack(sb,{room:'OTHER'})).ok,true);assert.equal((await state(sb,d=>d.players.length===1)).players[0].id,b.user.id);
  arena.store.db.prepare('INSERT INTO game_maintenance VALUES(?,1,?,0,?)').run('wormzilla','QA',Date.now());await new Promise(r=>setTimeout(r,1010));assert.match((await ack(duplicate,{room:'QA'})).error,/bảo trì/);
});
