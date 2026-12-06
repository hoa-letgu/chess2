import {parentPort} from 'node:worker_threads';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {REGISTRY} from '../importer/mapping.js';
// Reuse the pinned WebCraft core generator, not a second voxel engine or client-provided terrain.
const context=vm.createContext({Uint8Array,Uint16Array,Uint32Array,Map,Set,registry:REGISTRY});
for(const name of ['util','world'])vm.runInContext(readFileSync(new URL('../../../webcraft/js/'+name+'.js',import.meta.url),'utf8'),context,{filename:name+'.js'});
vm.runInContext(`const BLOCKS=registry.map(b=>({...b,opaque:b.solid,emit:0,atten:0}));const B=Object.fromEntries(BLOCKS.map(b=>[b.name,b.id]));World.prototype.initLight=function(){};`,context);
parentPort.on('message',job=>{try{context.job=job;const c=vm.runInContext('new World(job.seed).generateChunk(job.cx,job.cz)',context,{timeout:5000});parentPort.postMessage({ok:true,id:job.id,b:c.blocks,m:c.meta,bi:c.biome},[c.blocks.buffer,c.meta.buffer]);}catch(e){parentPort.postMessage({ok:false,id:job.id,error:'Không sinh được chunk trên server.'});}});
