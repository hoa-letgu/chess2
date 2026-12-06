import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=p=>readFileSync('webcraft/js/'+p,'utf8');
test('native fetch routes only local BLOCK HAVEN API, preserves binary requests, keeps session in RAM and enforces HTTPS',async()=>{
  const calls=[],context=vm.createContext({URL,Headers,Request,Response,location:{href:'https://localhost/index.html',origin:'https://localhost'},document:{currentScript:{src:'https://localhost/js/platform/runtime.js'}},Capacitor:{isNativePlatform:()=>true},BH_APP_CONFIG:{backend:'https://api.example'},window:{fetch:async(...args)=>{calls.push(args);return new Response(JSON.stringify({token:'a'.repeat(64),user:{id:'qa'}}),{headers:{'Content-Type':'application/json'}});}}});
  vm.runInContext(source('locales/mobile-vi.js')+source('platform/runtime.js')+';globalThis.platform=BHPlatform;',context);
  await context.window.fetch('/api/arena/auth/login',{method:'POST',body:'{}'});assert.equal(calls[0][0],'https://api.example/api/blockhaven/mobile/auth/login');assert.equal(context.platform.token,'a'.repeat(64));
  await context.window.fetch(new Request('https://localhost/api/blockhaven/maps',{method:'POST',body:new Uint8Array([0,255,4])}));assert.deepEqual([...new Uint8Array(calls[1][1].body)],[0,255,4]);assert.equal(calls[1][1].headers.get('Authorization'),'BHSession '+'a'.repeat(64));assert.equal(calls[1][1].credentials,'omit');assert.equal(calls[1][1].redirect,'error');
  await context.window.fetch('https://repository.example/map');assert.equal(calls[2][0],'https://repository.example/map');assert.equal(calls[2][1].headers,undefined);
  vm.runInContext("BH_APP_CONFIG.backend='http://api.example'",context);assert.throws(()=>context.platform.backend());
  vm.runInContext("BH_APP_CONFIG.backend='https://user:secret@api.example'",context);assert.throws(()=>context.platform.backend());
  vm.runInContext("BH_APP_CONFIG.backend='https://api.example';location.href='capacitor://localhost/index.html';location.origin='null'",context);await context.window.fetch('/api/arena/me');assert.equal(calls.at(-1)[0],'https://api.example/api/blockhaven/mobile/auth/me');assert.equal(calls.at(-1)[1].headers.get('X-BH-App-Origin'),'capacitor://localhost');
});
test('exploration keeps versioned unknown metadata, bounds tiles and retains edits pending an older ACK',async()=>{
  let ack;const context=vm.createContext({Map,Uint8Array,atob,btoa,FEATURES:[],BHMP:{active:true,ready:true,rpc:()=>new Promise(r=>ack=r)},BHStorage:{mode:'local',user:{id:'qa'}},drawBigMap(){}});
  vm.runInContext(source('platform/exploration.js')+';globalThis.exploration=BHExploration;',context);const e=context.exploration,pixels=Buffer.alloc(1024).toString('base64'),changed=Buffer.alloc(1024,7).toString('base64');
  e.merge([['overworld:0,0',pixels],['../bad',pixels],['overworld:1,1','bad']]);assert.equal(e.tiles.size,1);e.merge([['overworld:0,0',pixels]],true);const pending=e.flushOnline();e.merge([['overworld:0,0',changed]],true);ack();await pending;assert.equal(e.pending.get('overworld:0,0'),changed);
  for(let i=0;i<300;i++)e.merge([['overworld:'+i+',0',pixels]]);assert.equal(e.tiles.size,256);
  e.raw={version:99,future:{unchanged:true}};assert.equal(e.snapshot().version,99);
});
test('background save queues immediately, releases controls, awaits durable cache; online never writes singleplayer state',async()=>{
  const order=[],handlers={},context=vm.createContext({game:{worldMeta:{id:'qa'},state:'playing',pause(){order.push('pause');this.state='paused';},save(){order.push('save');return Promise.resolve();},ui:{chat(){}}},BHTouch:{release(){order.push('release');}},BHExploration:{persist:async()=>order.push('cache'),flushOnline:async()=>order.push('map-sync')},BHStorage:{queue:Promise.resolve(),retry(){}},BHMP:{active:false},document:{pointerLockElement:'canvas',exitPointerLock(){order.push('unlock');this.pointerLockElement=null;},addEventListener:(name,fn)=>handlers[name]=fn},addEventListener:(name,fn)=>handlers[name]=fn,setInterval(){},BH_MOBILE_VI:{failed:'failed'}});
  vm.runInContext(source('platform/lifecycle.js')+';globalThis.life=BHMobileLife;',context);assert.equal(await context.life.flush(),true);assert.deepEqual(order,['release','unlock','pause','cache']);
  order.length=0;context.BHMP.active=true;context.game.state='playing';assert.equal(await context.life.flush(),true);assert.deepEqual(order,['release','pause','cache','map-sync']);
  context.BHExploration.persist=async()=>{throw Error('quota');};assert.equal(await context.life.flush(),false);assert.ok(handlers.pagehide&&handlers.offline);
});
