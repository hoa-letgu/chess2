import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';

test('chunk snapshot in flight keeps newer deltas; duplicate and out-of-order packets cannot roll back blocks',async()=>{
  const applied=[],context=vm.createContext({Map,Set,Promise,Uint8Array,Uint16Array,DataView,Response,Blob,DecompressionStream,performance,setTimeout,clearTimeout,BHMPGame:{install(){},apply(d){applied.push(d);}},BHMPUI:{status(){}}});
  vm.runInContext(readFileSync(new URL('../../webcraft/js/multiplayer/network.js',import.meta.url),'utf8')+';globalThis.client=BHMP;',context);const client=context.client;client.active=true;
  client.chunks.set('0,0',{revision:0,b:new Uint16Array(98304),m:new Uint8Array(98304)});client.pending.set('0,0',{promise:Promise.resolve()});
  const delta={cx:0,cz:0,index:1,id:3,meta:0,revision:3};client.delta(delta);assert.equal(client.deltas.get('0,0').length,1);
  const raw=Buffer.alloc(98304*3);raw.writeUInt16LE(1,0);await client.install({cx:0,cz:0,revision:2,bi:[],bytes:gzipSync(raw)});assert.equal(client.chunks.get('0,0').revision,3);assert.equal(client.chunks.get('0,0').b[1],3);assert.equal(applied.length,1);
  client.delta(delta);await client.install({cx:0,cz:0,revision:1,bi:[],bytes:gzipSync(raw)});assert.equal(client.chunks.get('0,0').revision,3);assert.equal(applied.length,1);
  client.delta({cx:-1,cz:0,index:4,id:5,meta:0,revision:1});await client.install({cx:-1,cz:0,revision:0,bi:[],bytes:gzipSync(raw)});assert.equal(client.chunks.get('-1,0').b[4],5);assert.equal(client.deltas.size,0);
});
