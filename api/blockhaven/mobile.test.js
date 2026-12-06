import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {createServer} from 'node:http';
import {io} from 'socket.io-client';
import {installArena} from '../arena/server.js';
import {mobileOrigin,mobileToken} from './mobile-auth.js';
import {REGISTRY_HASH} from './importer/mapping.js';
import {readExploration,writeExploration} from './exploration.js';

test('native transport requires opt-in, exact app origin and HTTPS in production',()=>{
  const before={...process.env};try{
    const req={headers:{origin:'https://localhost'},socket:{remoteAddress:'203.0.113.8'}};
    delete process.env.BH_MOBILE_API;assert.ok(!mobileOrigin(req));process.env.BH_MOBILE_API='1';process.env.NODE_ENV='production';process.env.BH_MOBILE_DEV='1';assert.ok(!mobileOrigin(req));
    req.headers['x-forwarded-proto']='https';assert.ok(!mobileOrigin(req));req.socket.remoteAddress='127.0.0.1';assert.ok(mobileOrigin(req));req.headers.origin='https://evil.example';assert.ok(!mobileOrigin(req));
    assert.equal(mobileToken({headers:{authorization:'Bearer '+'a'.repeat(64)}}),undefined);
  }finally{for(const key of['BH_MOBILE_API','BH_MOBILE_DEV','NODE_ENV'])if(before[key]===undefined)delete process.env[key];else process.env[key]=before[key];}
});

test('same Arena account on native and web; scoped HTTP/socket session, owner checks, exploration isolation and revoke',async t=>{
  const old=[process.env.BH_MOBILE_API,process.env.BH_MOBILE_DEV];process.env.BH_MOBILE_API='1';process.env.BH_MOBILE_DEV='1';
  const app=express(),server=createServer(app),runtime=installArena(app,server,{dbPath:':memory:'});await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port,headers={Origin:'https://localhost','X-Arena-Request':'1','Content-Type':'application/json'},sockets=[];
  t.after(async()=>{for(const s of sockets)s.disconnect();await runtime.close();for(const[i,key]of['BH_MOBILE_API','BH_MOBILE_DEV'].entries())if(old[i]===undefined)delete process.env[key];else process.env[key]=old[i];});
  const request=(path,options={})=>fetch(base+path,{...options,headers:{...headers,...options.headers}});
  const registration=await request('/api/blockhaven/mobile/auth/register',{method:'POST',body:JSON.stringify({username:'native_qa',password:'password123'})});assert.equal(registration.status,200);assert.equal(registration.headers.get('set-cookie'),null);const {token,user}=await registration.json();assert.match(token,/^[a-f0-9]{64}$/);
  const auth={Authorization:'BHSession '+token,'X-BH-Owner':user.id};
  assert.equal((await request('/api/blockhaven/worlds',{headers:auth})).status,200);
  assert.equal((await request('/api/blockhaven/community/v1/tokens',{headers:auth})).status,403,'Native session cannot manage Community API tokens');
  assert.equal((await request('/api/blockhaven/worlds',{headers:{...auth,'X-BH-Owner':'other'}})).status,403);
  assert.ok([401,403].includes((await request('/api/arena/me',{headers:auth})).status),'Native session is not a wallet/admin bearer');
  assert.equal((await request('/api/blockhaven/mobile/auth/me',{headers:{...auth,Origin:'https://evil.example'}})).status,403);
  const preflight=await request('/api/blockhaven/worlds',{method:'OPTIONS'});assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),'https://localhost');assert.equal(preflight.headers.get('access-control-allow-credentials'),null);
  const web=await fetch(base+'/api/arena/auth/login',{method:'POST',headers:{'Content-Type':'application/json','X-Arena-Request':'1'},body:JSON.stringify({username:'native_qa',password:'password123'})});assert.equal(web.status,200);assert.match(web.headers.get('set-cookie'),/arena_session=/);
  const s=io(base+'/blockhaven',{path:'/arena-socket',transports:['websocket'],extraHeaders:{Origin:'https://localhost'},auth:{bhMobileToken:token},reconnection:false,forceNew:true});sockets.push(s);await new Promise((r,j)=>{s.once('connect',r);s.once('connect_error',j);});
  const rpc=(event,input={})=>new Promise((r,j)=>s.timeout(15000).emit(event,input,(e,v)=>e?j(e):r(v)));
  const room=await rpc('mp:create',{name:'Native QA',seed:12345,pvp:false});assert.equal(room.ok,true,JSON.stringify(room));const joined=await rpc('mp:join',{id:room.id,registryHash:REGISTRY_HASH});assert.equal(joined.ok,true,JSON.stringify(joined));assert.deepEqual(joined.exploration,[]);
  const key='overworld:'+(Math.floor(joined.state.pos[0])>>4)+','+(Math.floor(joined.state.pos[2])>>4),pixels=Buffer.alloc(1024,121).toString('base64');
  assert.equal((await rpc('mp:exploration',{tiles:[[key,pixels]]})).saved,1);assert.equal((await rpc('mp:exploration',{tiles:[['overworld:999,999',pixels]]})).code,403);
  assert.deepEqual(readExploration(runtime.store.db,room.id,user.id),[[key,pixels]]);assert.deepEqual(readExploration(runtime.store.db,room.id,'other'),[]);
  assert.throws(()=>writeExploration({db:runtime.store.db,arena:runtime.store},room.id,user.id,[[key,'bad']]),e=>e.status===400);
  await request('/api/blockhaven/mobile/auth/logout',{method:'POST',headers:auth});assert.equal((await request('/api/blockhaven/mobile/auth/me',{headers:auth})).status,401);assert.equal((await rpc('mp:list')).code,401);
});
