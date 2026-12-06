import test from 'node:test';
import assert from 'node:assert/strict';
import nbt from 'prismarine-nbt';
import {gzipSync} from 'node:zlib';
import {parseJSON,structure} from './importer/schema.js';
import {readMinecraft,writeMinecraft} from './importer/minecraft.js';
import {expand,guardNBT} from './importer/nbt-guard.js';
import {mapJob} from './importer/pool.js';
import {mapBlock,REGISTRY,REGISTRY_HASH} from './importer/mapping.js';
import {CELLS} from './codec.js';

const int=v=>({type:'int',value:v}),short=v=>({type:'short',value:v}),bytes=v=>({type:'byteArray',value:v.map(n=>n>127?n-256:n)}),compound=value=>({type:'compound',value});
export function sponge(version=2,states=['minecraft:stone','minecraft:oak_stairs[facing=north,half=bottom,shape=straight]'],indices=[0,1]) {
  const palette=compound(Object.fromEntries(states.map((s,i)=>[s,int(i)]))),data=bytes(indices);
  const value={Version:int(version),DataVersion:int(3700),Width:short(indices.length),Height:short(1),Length:short(1)};
  if(version===3)value.Blocks=compound({Palette:palette,Data:data,BlockEntities:{type:'list',value:{type:'compound',value:[]}}});
  else Object.assign(value,{Palette:palette,PaletteMax:int(states.length),BlockData:data});
  return nbt.writeUncompressed(version===3?{type:'compound',name:'',value:{Schematic:compound(value)}}:{type:'compound',name:'Schematic',value});
}
function native(){return {format:'blockhaven.world',version:1,meta:{id:'w_native',ver:2,name:'Thế giới 世界',seed:123,player:{pos:[0,150,0],inv:[{id:'diamond',n:7,name:'Tên riêng'}]},tiles:[],feat:{future:{keep:true}},dimTiles:{}},registry:REGISTRY.map(({id,name})=>({id,name})),chunks:[{k:'nether:-1,2',b:Buffer.alloc(CELLS*2).toString('base64'),m:Buffer.alloc(CELLS).toString('base64'),bi:Array(256).fill('plains')}]};}
test('WebCraft envelope/native snapshot preserves metadata, typed arrays, negative chunk keys and unknown IDs',()=>{
  const value=native();const b=Buffer.from(value.chunks[0].b,'base64');b.writeUInt16LE(65535,0);value.chunks[0].b=b.toString('base64');
  const result=parseJSON(Buffer.from(JSON.stringify(value)));
  assert.deepEqual(result.asset.meta,value.meta);assert.deepEqual(result.asset.chunks,value.chunks);assert.equal(result.summary.unsupported,1);
  const raw={meta:value.meta,chunks:Object.fromEntries(value.chunks.map(c=>[c.k,{...c,b:Object.fromEntries(new Uint16Array(CELLS).entries()),m:Array(CELLS).fill(0)}]))};
  assert.equal(parseJSON(Buffer.from(JSON.stringify(raw))).asset.chunks.length,1);
  assert.throws(()=>parseJSON(Buffer.from(JSON.stringify({...value,version:9}))));
  assert.throws(()=>parseJSON(Buffer.from(JSON.stringify({...value,meta:{...value.meta,ver:1}}))));
});
test('Sponge v1/v2/v3 read through Prismarine and preserve raw palette instead of fallback air',async()=>{
  for(const version of [1,2,3]){const result=await readMinecraft(sponge(version),'.schem');assert.equal(result.asset.size[0],2);assert.equal(result.summary.mappings[1].target.meta,2);assert.equal(result.asset.source.format,'Sponge v'+version);}
  const unknown=await readMinecraft(sponge(3,['minecraft:stone','custom:moon_crystal']),'.schem');
  assert.equal(unknown.asset.palette[1].name,'custom:moon_crystal');assert.equal(unknown.summary.unsupported,1);assert.equal(Buffer.from(unknown.asset.data,'base64').readUInt16LE(2),1);
});
test('MCEdit Alpha AddBlocks uses correct low/even nibble and reports unknown IDs, never stone fallback',async()=>{
  const raw=nbt.writeUncompressed({type:'compound',name:'Schematic',value:{Materials:{type:'string',value:'Alpha'},Width:short(2),Height:short(1),Length:short(1),Blocks:bytes([1,-1]),Data:bytes([0,15]),AddBlocks:bytes([0xf0])}});
  const result=await readMinecraft(raw,'.schematic');assert.equal(result.summary.unsupported,1);assert.match(result.asset.palette[1].name,/4095/);assert.equal(result.asset.palette[0].name,'minecraft:stone');
});
test('export JSON/WebCraft and Sponge/MCEdit round trip; unsupported export refuses loss',async()=>{
  const asset=structure({format:'blockhaven.structure',version:1,size:[2,1,1],palette:[{source:'webcraft',id:1,name:'stone',meta:0},{source:'minecraft',name:'minecraft:oak_stairs[facing=east,half=bottom,shape=straight]'}],blocks:[0,1],tiles:[]}).asset;
  assert.deepEqual(parseJSON(Buffer.from(JSON.stringify(asset))).asset.palette,asset.palette);
  for(const format of ['schem','schematic']){const file=await writeMinecraft(asset,format),back=await readMinecraft(expand(file),'.'+format);assert.equal(back.summary.unsupported,0);assert.equal(back.asset.size[0],2);}
  for(const name of ['oak_stairs','oak_slab','chest','torch']){
    const native=structure({format:'blockhaven.structure',version:1,size:[1,1,1],palette:[{source:'webcraft',name,meta:0}],blocks:[0]}).asset;
    const back=await readMinecraft(expand(await writeMinecraft(native,'schem')),'.schem');assert.equal(back.summary.unsupported,0,name+' default state lost');assert.equal(back.summary.mappings[0].target.name,name);assert.equal(back.summary.mappings[0].target.meta,0);
  }
  const custom=structure({format:'blockhaven.structure',version:1,size:[1,1,1],palette:[{source:'webcraft',name:'sulfur',meta:0}],blocks:[0]}).asset;
  await assert.rejects(()=>writeMinecraft(custom,'schem'),/Chưa map|không có/);
});
test('strict schemas reject invalid palette, byte lengths, versions, varints and oversized/deep NBT',async()=>{
  await assert.rejects(()=>readMinecraft(sponge(2,['minecraft:stone'],[128]),'.schem'));
  const malformed=nbt.parseUncompressed(sponge());malformed.value.DataVersion=int(99999999);
  await assert.rejects(()=>readMinecraft(nbt.writeUncompressed(malformed),'.schem'),/DataVersion/);
  assert.throws(()=>parseJSON(Buffer.from('{"__proto__":{"polluted":true}}')));
  assert.throws(()=>structure({format:'blockhaven.structure',version:1,size:[513,1,1],palette:[],blocks:[]}));
  assert.throws(()=>expand(gzipSync(Buffer.alloc(32*1024*1024+1))),e=>e.status===413);
  let tag=compound({});for(let i=0;i<34;i++)tag=compound({nested:tag});assert.throws(()=>guardNBT(nbt.writeUncompressed({...tag,name:''})),/độ sâu/);
  const bomb=Buffer.from([10,0,0,7,0,1,65,0x7f,0xff,0xff,0xff,0]);assert.throws(()=>guardNBT(bomb));
});
test('mapping treats unsupported state explicitly and keeps all native block IDs unchanged',()=>{
  assert.equal(mapBlock({source:'minecraft',name:'minecraft:oak_stairs[facing=north,half=top,shape=straight]'}).target,null);
  assert.equal(mapBlock({source:'minecraft',name:'minecraft:oak_log[axis=x]'}).target,null);
  assert.equal(mapBlock({source:'minecraft',name:'minecraft:oak_slab[type=top,waterlogged=false]'}).target.meta,1);
  for(const b of REGISTRY)assert.equal(mapBlock({source:'webcraft',name:b.name,id:b.id,meta:0}).target.id,b.id);
  assert.match(REGISTRY_HASH,/^[a-f0-9]{64}$/);
});
test('worker limits and round-trip payload never change a world while analyzing',async()=>{
  const first=mapJob({action:'parse',filename:'tiny.schem',bytes:gzipSync(sponge())});
  const second=mapJob({action:'parse',filename:'native.webcraft',bytes:gzipSync(Buffer.from(JSON.stringify(native())))});
  assert.throws(()=>mapJob({action:'parse',filename:'third.json',bytes:Buffer.from('{}')}),e=>e.status===429);
  const [a,b]=await Promise.all([first,second]);assert.equal(a.summary.kind,'structure');assert.equal(b.summary.kind,'world');
  await assert.rejects(()=>mapJob({action:'parse',filename:'region.mca',bytes:Buffer.alloc(20)}));
});
