import {performance} from 'node:perf_hooks';
import {cpus} from 'node:os';
import {writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {mapJob} from '../../api/blockhaven/importer/pool.js';
import {validateMap} from '../../api/blockhaven/bhmap/validation.js';

const volume=262144,raw=Buffer.alloc(volume*2);for(let i=0;i<volume;i++)raw.writeUInt16LE(i%2,i*2);
const input=Buffer.from(JSON.stringify({format:'blockhaven.structure',version:1,size:[64,64,64],palette:[{source:'webcraft',name:'stone',id:1,meta:0},{source:'webcraft',name:'oak_stairs',id:100,meta:2}],data:raw.toString('base64')}));
const bytes=gzipSync(input),start=performance.now();let ticks=0,last=start,maxGap=0;
const timer=setInterval(()=>{const now=performance.now();ticks++;maxGap=Math.max(maxGap,now-last);last=now;},5);
const result=await mapJob({action:'convert',filename:'benchmark.webcraft',bytes,options:{title:'Synthetic Benchmark',author:'QA',license:'CC0-1.0'}});clearInterval(timer);
const elapsedMs=performance.now()-start,doc=validateMap(result.bytes).doc;
const report={node:process.version,platform:process.platform,cpu:cpus()[0].model,synthetic:true,volume,sourceJsonBytes:input.length,inputGzipBytes:bytes.length,bhmapBytes:result.bytes.length,chunks:doc.chunks.length,elapsedMs,eventLoopTicks:ticks,maxTimerGapMs:maxGap,note:'Node worker convert including startup, schema/checksum/compression. Excludes source fixture preparation and final main-thread verification. Not browser FPS, real-world map throughput or mobile performance.'};
writeFileSync(new URL('./bhmap-benchmark.json',import.meta.url),JSON.stringify(report,null,2));console.log(report);
