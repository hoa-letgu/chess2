import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

function setup(){
  const journal=new Map(),columns=new Map(),world={tiles:new Map(),getChunk:(x,z)=>columns.get(x+','+z),initLight(){},getBlock(x,y,z){return this.getChunk(x>>4,z>>4)?.blocks[(y<<8)|((z&15)<<4)|(x&15)]??0;},setBlock(x,y,z,id,meta){const c=this.getChunk(x>>4,z>>4);if(!c)return false;const i=(y<<8)|((z&15)<<4)|(x&15);c.blocks[i]=id;c.meta[i]=meta;return true;}};
  for(const x of [-1,0,1])for(const z of [-1,0,1])columns.set(x+','+z,{cx:x,cz:z,blocks:new Uint16Array(98304),meta:new Uint8Array(98304),biome:Array(256).fill('plains')});
  const hash=c=>createHash('sha256').update(c.b).update(c.m).update(JSON.stringify(c.bi)).digest('hex');
  const scope={Uint8Array,Uint16Array,Uint32Array,DataView,TextEncoder,structuredClone,Map,Set,setTimeout,performance,crypto:{},BHSHA256:b=>createHash('sha256').update(b).digest('hex'),atob:s=>Buffer.from(s,'base64').toString('binary'),SaveDB:{async save(){}},BHStorage:{mode:'local',saving:0},BLOCKS:[{solid:false,replaceable:true},{solid:true},{solid:true}],BHChunkCodec:{hash,uuid:()=>String(journal.size)},BHImportJournal:{scope:()=> 'test',async put(j){journal.set(j.id,structuredClone(j));},async latest(){return [...journal.values()].at(-1);}}};
  const context=vm.createContext(scope);for(const file of ['core','apply'])vm.runInContext(readFileSync(new URL('../../webcraft/js/importer/'+file+'.js',import.meta.url),'utf8'),context);
  const core=vm.runInContext('BHMapCore',context),apply=vm.runInContext('BHMapApply',context),g={world,player:{pos:{x:0,y:70,z:0},w:.3,h:1.8},settings:{renderDist:4},worldMeta:{id:'test'},async save(){}};
  return{core,apply,g,journal,world};
}
const data=ids=>{const b=Buffer.alloc(ids.length*2);ids.forEach((v,i)=>b.writeUInt16LE(v,i*2));return b.toString('base64');};
const mappings=[{target:{id:1,meta:0},rotation:'fixed'},{target:{id:2,meta:2},rotation:'cardinal'},{target:null},{target:{id:0,meta:0},rotation:'fixed'}];
test('rotation and negative chunk boundaries preserve direction, skip unknown/air, and respect height',()=>{
  const{core}=setup(),asset={size:[3,1,2],data:data([0,1,2,3,0,0]),tiles:[]};
  const plan=core.plan(asset,mappings,[-1,80,-1],1,false);assert.equal(plan.total,4);assert.equal(plan.chunks.length,3);
  const ops=plan.chunks.flatMap(c=>Array.from({length:c.ops.length/3},(_,i)=>[c.cx*16+(c.ops[i*3]&15),c.cz*16+((c.ops[i*3]>>4)&15),c.ops[i*3+1],c.ops[i*3+2]]));
  assert(ops.some(o=>o.join(',')==='0,0,2,3'));assert(!ops.some(o=>o[2]===0));
  assert.throws(()=>core.plan(asset,mappings,[0,384,0],0,false));assert.equal(core.plan(asset,mappings,[0,80,0],0,true).total,5);
  assert.throws(()=>core.metadata({target:{meta:0},rotation:'none'},1));
});
test('placement saves before writing, refuses occupied cells, restores full metadata/containers, guards later edits',async()=>{
  const{core,apply,g,world}=setup(),asset={size:[1,1,1],data:data([0]),tiles:[]},plan=core.plan(asset,mappings,[4,80,0],0,false);
  world.setBlock(4,80,0,2,255);world.tiles.set('4,80,0',{items:[{id:'diamond',n:7}]});
  await assert.rejects(()=>apply.apply(g,plan,false,()=>{}),/occupied/);assert.equal(world.getBlock(4,80,0),2);
  const job=await apply.apply(g,plan,true,()=>{});assert.equal(world.getBlock(4,80,0),1);assert(!world.tiles.has('4,80,0'));assert.equal(job.before[0].m[80<<8|4],255);
  world.tiles.set('4,80,0',{items:[{id:'diamond',n:9}]});await assert.rejects(()=>apply.undo(g),/changedSince/);world.tiles.delete('4,80,0');
  await apply.undo(g);assert.equal(world.getBlock(4,80,0),2);assert.equal(world.getChunk(0,0).meta[80<<8|4],255);assert.equal(world.tiles.get('4,80,0').items[0].n,7);
});
test('cancellation after edits rolls back and never persists a partial checkpoint',async()=>{
  const{apply,g,world}=setup(),ops=[];for(let i=0;i<200;i++)ops.push((80<<8)|i,1,0);
  let saves=0;g.save=async()=>{saves++;};const set=world.setBlock.bind(world);world.setBlock=(...args)=>{const r=set(...args);apply.cancel=true;return r;};
  await assert.rejects(()=>apply.apply(g,{chunks:[{cx:0,cz:0,ops:new Uint32Array(ops)}],total:200,tiles:[]},false,()=>{}),/cancelled/);
  assert.equal(world.getChunk(0,0).blocks.reduce((a,b)=>a+b,0),0);assert.equal(apply.busy,false);assert.equal(saves,2);
});
