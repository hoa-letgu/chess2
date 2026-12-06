import {Worker} from 'node:worker_threads';
import {invalid} from '../importer/limits.js';
export class ChunkGenerator{
  constructor(){this.worker=null;this.queue=[];this.current=null;this.next=1;}
  start(){if(this.worker)return;const worker=this.worker=new Worker(new URL('./generator-worker.js',import.meta.url),{execArgv:process.execArgv.filter(s=>!s.startsWith('--input-type')),resourceLimits:{maxOldGenerationSizeMb:128}});worker.unref();worker.on('message',m=>{const pending=this.current;if(!pending||pending.id!==m.id)return;clearTimeout(pending.timer);this.current=null;m.ok?pending.resolve(m):pending.reject(Error(m.error));this.pump();});worker.on('error',()=>this.fail());worker.on('exit',()=>{if(this.worker===worker)this.fail();});}
  fail(){this.worker=null;if(this.current){clearTimeout(this.current.timer);this.current.reject(Error('Worker chunk bị gián đoạn.'));this.current=null;}for(const j of this.queue)j.reject(Error('Worker chunk bị gián đoạn.'));this.queue=[];}
  generate(seed,cx,cz){if(this.queue.length>64)invalid('Hàng đợi chunk đang đầy.',429);this.start();return new Promise((resolve,reject)=>{this.queue.push({id:this.next++,seed,cx,cz,resolve,reject});this.pump();});}
  pump(){if(this.current||!this.queue.length||!this.worker)return;const job=this.current=this.queue.shift();job.timer=setTimeout(()=>{const w=this.worker;this.fail();void w?.terminate();},8000);this.worker.postMessage({id:job.id,seed:job.seed,cx:job.cx,cz:job.cz});}
  close(){const worker=this.worker;this.fail();void worker?.terminate();}
}
