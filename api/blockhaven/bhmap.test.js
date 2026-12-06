import test from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {encodeMap,decodeMap} from './bhmap/converter.js';
import {validateMap,seal,sha256,canonical} from './bhmap/validation.js';
import {structure,nativeWorld,parseJSON} from './importer/schema.js';
import {writeMinecraft,readMinecraft} from './importer/minecraft.js';
import {expand} from './importer/nbt-guard.js';
import {mapJob} from './importer/pool.js';
import {REGISTRY} from './importer/mapping.js';
import {readFileSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {CELLS} from './codec.js';

function building(size=[19,2,17]){
  return structure({format:'blockhaven.structure',version:1,size,palette:[{source:'webcraft',id:1,name:'stone',meta:0},{source:'minecraft',name:'minecraft:oak_stairs[facing=east,half=bottom,shape=straight]'},{source:'minecraft',name:'custom:moon_crystal'}],blocks:Array.from({length:size.reduce((a,b)=>a*b,1)},(_,i)=>i%3),tiles:[{pos:[0,0,0],value:{privateName:'qa@example.com',token:'do-not-copy',items:[]}}]}).asset;
}
function world(){const b=Buffer.alloc(CELLS*2),m=Buffer.alloc(CELLS);b.writeUInt16LE(1,0);m[0]=255;return nativeWorld({meta:{id:'private_user_world',ver:2,seed:123,name:'private name qa@example.com',player:{pos:[4,100,4],inv:[{id:'diamond',n:7}],token:'do-not-copy'},auth:{cookie:'secret-cookie'},feat:{name:'Private custom plugin',token:'do-not-copy'},tiles:[['0,0,0',{privateName:'private user'}]],dimTiles:{},chat:['private message']},chunks:[{k:'nether:-1,2',b:b.toString('base64'),m:m.toString('base64'),bi:Array(256).fill('plains')}],registry:REGISTRY.map(({id,name})=>({id,name}))}).asset;}
const opts={author:'Map Builder',title:'Test Island',license:'CC-BY-4.0'};

test('bhmap gzip/none, chunk edges, namespaces, unknown states and attribution round-trip',()=>{
  for(const compression of ['gzip','none']){
    const asset=building(),old=JSON.stringify(asset),bytes=encodeMap(asset,{...opts,compression}),{doc}=validateMap(bytes),back=decodeMap(bytes);
    assert.equal(doc.chunks.length,4);assert.equal(doc.manifest.author.name,opts.author);assert.equal(doc.manifest.license,opts.license);assert.deepEqual(back.asset.size,asset.size);assert.equal(back.asset.data,asset.data);assert.equal(back.summary.unsupported,Math.floor(asset.size.reduce((a,b)=>a*b,1)/3));
    assert(!bytes.toString().includes('do-not-copy'));assert(!bytes.toString().includes('qa@example.com'));assert.deepEqual(back.asset.tiles,[]);assert.equal(JSON.stringify(asset),old);
    assert.deepEqual(parseJSON(Buffer.from(JSON.stringify(back.asset))).asset.publicMap,back.asset.publicMap);
  }
});
test('public world shares native IDs/metadata/seed/dimension while removing private data; source remains identical',()=>{
  const asset=world(),old=JSON.stringify(asset),bytes=encodeMap(asset,opts),result=decodeMap(bytes),chunk=result.asset.chunks[0];
  for(const secret of ['private_user_world','qa@example.com','do-not-copy','secret-cookie','Private custom plugin','private message','diamond'])assert(!bytes.toString().includes(secret),secret);
  assert.equal(result.asset.meta.seed,123);assert.equal(result.asset.meta.player,null);assert.equal(chunk.k,'nether:-1,2');assert.equal(chunk.b,asset.chunks[0].b);assert.equal(chunk.m,asset.chunks[0].m);assert.equal(JSON.stringify(asset),old);assert.deepEqual(result.asset.meta.bhmapPublic,opts);
  assert.equal(JSON.parse(encodeMap(result.asset)).manifest.author.name,opts.author);
});
test('schema/version/privacy/checksum, palette bounds, holes/overlap and gzip bombs are rejected',()=>{
  const source=JSON.parse(encodeMap(building(),opts));
  const bad=(fn,reseal=true)=>{const d=structuredClone(source);fn(d);assert.throws(()=>validateMap(reseal?seal(d):d));};
  bad(d=>d.formatVersion=2);bad(d=>d.token='forbidden');bad(d=>d.manifest.author.email='qa@example.com');bad(d=>d.manifest.author.name='qa@example.com');bad(d=>d.manifest.title='Bearer '+ 'a'.repeat(64));bad(d=>d.manifest.license='https://private');
  bad(d=>d.chunks.pop());bad(d=>d.chunks.push(d.chunks[0]));bad(d=>d.palette[0].metadata=256);bad(d=>d.manifest.namespaces=['webcraft']);
  bad(d=>d.manifest.title='Changed',false);bad(d=>d.chunks[0].sha256='0'.repeat(64));
  bad(d=>{d.chunks[0].data=gzipSync(Buffer.alloc(4*1024*1024)).toString('base64');});
  bad(d=>{const c=d.chunks[0],raw=Buffer.alloc(c.byteLength);raw.writeUInt16LE(65535,0);c.compression='none';c.data=raw.toString('base64');c.sha256=sha256(raw);});
  assert.throws(()=>validateMap(Buffer.from('{"__proto__":{"polluted":true}}')));
  assert.throws(()=>validateMap(Buffer.from('{"title":"secret","ti\\u0074le":"safe"}')),/lặp/);
  assert.throws(()=>validateMap(Buffer.from([0x7b,0x22,0xff,0x22,0x3a,0x31,0x7d])),/UTF-8/);
  bad(d=>d.manifest.title='\ud800');
  assert.equal(canonical({z:1,a:[2,{b:'x',a:3}]}),'{"a":[2,{"a":3,"b":"x"}],"z":1}');
});
test('Minecraft converters retain geometry/states and explicit public attribution in both supported formats',async()=>{
  const a=structure({format:'blockhaven.structure',version:1,size:[2,1,1],palette:[{source:'minecraft',name:'minecraft:stone'},{source:'minecraft',name:'minecraft:oak_stairs[facing=east,half=bottom,shape=straight]'}],blocks:[0,1]}).asset;
  const decoded=decodeMap(encodeMap(a,opts));
  for(const ext of ['schem','schematic']){const back=await readMinecraft(expand(await writeMinecraft(decoded.asset,ext)),'.'+ext);assert.equal(back.summary.unsupported,0);assert.deepEqual(back.asset.publicMap,opts);assert.deepEqual(back.asset.size,[2,1,1]);assert.equal(back.asset.palette[1].name.includes('facing=east'),true);}
  a.source.dataVersion=3953;
  const newer=decodeMap(encodeMap(a,opts));assert.equal(newer.asset.source.dataVersion,3953);
  const json=parseJSON(Buffer.from(JSON.stringify(newer.asset)));assert.equal(json.asset.source.dataVersion,3953);
  const back=await readMinecraft(expand(await writeMinecraft(json.asset,'schem')),'.schem');assert.equal(back.asset.source.dataVersion,3953);
});
test('worker parse/export/convert use bhmap without storing source account fields',async()=>{
  const original=Buffer.from(JSON.stringify(world())),converted=await mapJob({action:'convert',filename:'world.json',bytes:original,options:opts});
  const parsed=await mapJob({action:'parse',filename:'world.bhmap',bytes:converted.bytes});assert.equal(parsed.summary.kind,'world');assert.equal(parsed.summary.publicMap.author,opts.author);
  const out=await mapJob({action:'export',format:'bhmap',data:parsed.data});assert.deepEqual(decodeMap(out.bytes).asset.publicMap,opts);
});
test('public example fixes canonical hash and local converter validates, round-trips, and refuses overwrites',()=>{
  const fixture=readFileSync(new URL('../../webcraft/map-format/example-structure.bhmap',import.meta.url)),{doc}=validateMap(fixture);
  assert.equal(doc.checksum.value,'1a7c63ccd43153a267764a1066c9a550748bb8782c8d3ae786c0b7882bf53d6a');
  const dir=mkdtempSync(join(tmpdir(),'bhmap-cli-')),input=join(dir,'input.bhmap'),json=join(dir,'map.json'),back=join(dir,'back.bhmap'),cli=new URL('./bhmap/cli.mjs',import.meta.url);
  const run=(...args)=>spawnSync(process.execPath,[cli.pathname.replace(/^\/(?=[A-Za-z]:)/,''),...args],{encoding:'utf8'});
  try{
    writeFileSync(input,fixture);assert.equal(run('validate',input).status,0);assert.equal(run('convert',input,json).status,0);assert.equal(run('convert',json,back).status,0);
    assert.equal(decodeMap(readFileSync(back)).asset.publicMap.author,'BLOCK HAVEN Example');
    const old=readFileSync(json);assert.equal(run('convert',input,json).status,1);assert.deepEqual(readFileSync(json),old);assert.deepEqual(readFileSync(input),fixture);
    const bad=join(dir,'bad.bhmap');writeFileSync(bad,'{}');assert.equal(run('validate',bad).status,1);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
