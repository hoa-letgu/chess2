import { Worker } from 'node:worker_threads';
import { invalid } from './limits.js';
let active=0;
export function mapJob(input) {
  if(active>=2)invalid('Bộ xử lý map đang bận. Hãy thử lại sau.',429);
  active++;
  return new Promise((resolve,reject)=>{
    let worker;
    try{worker=new Worker(new URL('./worker.js',import.meta.url),{workerData:input,execArgv:process.execArgv.filter(v=>!v.startsWith('--input-type')),resourceLimits:{maxOldGenerationSizeMb:256,maxYoungGenerationSizeMb:32,stackSizeMb:4}});}
    catch{active--;reject(Object.assign(Error('Không khởi tạo được worker map.'),{status:503}));return;}
    let done=false;
    const finish=(error,result)=>{if(done)return;done=true;clearTimeout(timer);active--;void worker.terminate();if(error)reject(error);else resolve(result);};
    const timer=setTimeout(()=>finish(Object.assign(Error('Xử lý map vượt 20 giây; thế giới chưa bị thay đổi.'),{status:408})),20000);
    worker.once('message',m=>finish(m.ok?null:Object.assign(Error(m.error),{status:m.status}),m.result));
    worker.once('error',()=>finish(Object.assign(Error('Map vượt giới hạn bộ nhớ hoặc parser không xử lý được.'),{status:413})));
    worker.once('exit',code=>{if(!done)finish(Object.assign(Error('Worker kết thúc trước khi hoàn tất.'),{status:400}));});
  });
}
