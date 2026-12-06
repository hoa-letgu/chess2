import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {makeIslands,mulberry32,outline} from './pirates/islands.js';
import {decodeMap} from './bhmap/converter.js';
import {validateMap} from './bhmap/validation.js';
import {REGISTRY} from './importer/mapping.js';
import {mapJob} from './importer/pool.js';

test('MIT island port matches pinned upstream generator exactly; source attribution is retained',()=>{
  const source=readFileSync(new URL('./pirates/upstream-islands.fixture.js',import.meta.url),'utf8'),prng=source.match(/function mulberry32\(a\).*\r?\n/)[0],islands=source.slice(source.indexOf('function makeIslands(seed)'),source.length);
  // Only the two audited pure functions are evaluated, never the HTML/network/game entrypoint.
  const context=vm.createContext({CONFIG:{world:100,islands:11},TAU:Math.PI*2});vm.runInContext(prng+'\n'+islands,context);for(const seed of[0,7319,12345,-100])assert.deepEqual(JSON.parse(JSON.stringify(vm.runInContext('makeIslands('+seed+')',context))),makeIslands(seed));
  assert.equal(mulberry32(42)(),mulberry32(42)());assert(Number.isFinite(outline(makeIslands(42)[0],1.2)));const license=readFileSync(new URL('../../webcraft/maps/pirates/LICENSE',import.meta.url),'utf8');assert(license.includes('Copyright (c) 2026 Multiplayer Agent'));assert(license.includes('MIT License'));
});
test('bundled pirate world validates and importer preserves geometry, IDs, source privacy and spawn landing',async()=>{
  const bytes=readFileSync(new URL('../../webcraft/maps/pirates/archipelago.bhmap',import.meta.url)),doc=validateMap(bytes);assert.equal(doc.doc.manifest.license,'MIT');const result=decodeMap(bytes),asset=result.asset;assert.equal(asset.chunks.length,64);assert.equal(asset.meta.seed,12345);assert.equal(asset.meta.player,null);assert.equal(asset.meta.feat&&Object.keys(asset.meta.feat).length,0);
  const blueprint=JSON.parse(readFileSync(new URL('../../webcraft/maps/pirates/blueprint.json',import.meta.url)));assert(blueprint.islands.length>=4);const ids=Object.fromEntries(REGISTRY.map(b=>[b.name,b.id]));const get=(x,y,z)=>{const c=asset.chunks.find(c=>c.k===(x>>4)+','+(z>>4));return Buffer.from(c.b,'base64').readUInt16LE(((y<<8)|((z&15)<<4)|(x&15))*2);};assert.equal(get(8,blueprint.spawn[1]-1,0),ids.grass_block);assert.equal(get(8,blueprint.spawn[1],0),ids.air);assert.equal(get(27,140,2),ids.oak_log);assert.equal(get(-63,127,-63),ids.water);
  for(const c of asset.chunks){const b=Buffer.from(c.b,'base64');for(let i=0;i<b.length;i+=2)assert(REGISTRY[b.readUInt16LE(i)]);}
  const parsed=await mapJob({action:'parse',filename:'archipelago.bhmap',bytes});assert.equal(parsed.summary.kind,'world');assert.equal(parsed.summary.unsupported,0);assert(!JSON.stringify(JSON.parse(bytes)).includes('inventory'));assert(!JSON.stringify(JSON.parse(bytes)).includes('token'));
});
