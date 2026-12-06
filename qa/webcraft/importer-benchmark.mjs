import {performance} from 'node:perf_hooks';
import {cpus} from 'node:os';
import {writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {mapJob} from '../../api/blockhaven/importer/pool.js';
// Deliberately simple synthetic structure at the maximum cell count, not an FPS benchmark.
const input=Buffer.from(JSON.stringify({format:'blockhaven.structure',version:1,size:[64,64,64],palette:[{source:'webcraft',name:'stone',id:1,meta:0}],data:Buffer.alloc(262144*2).toString('base64')}));
const bytes=gzipSync(input),start=performance.now();let ticks=0,last=start,maxGap=0;
const timer=setInterval(()=>{const now=performance.now();ticks++;maxGap=Math.max(maxGap,now-last);last=now;},5);
const result=await mapJob({action:'parse',filename:'max.webcraft',bytes});clearInterval(timer);
const report={node:process.version,platform:process.platform,cpu:cpus()[0].model,synthetic:true,volume:result.summary.volume,previewSamples:result.summary.sample.length,inputBytes:bytes.length,expandedBytes:input.length,elapsedMs:performance.now()-start,eventLoopTicks:ticks,maxTimerGapMs:maxGap,note:'Worker parse including startup; timer is Node responsiveness, not browser FPS or real-world map throughput.'};
writeFileSync(new URL('./importer-benchmark.json',import.meta.url),JSON.stringify(report,null,2));console.log(report);
