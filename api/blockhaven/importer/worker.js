import { parentPort, workerData } from 'node:worker_threads';
import { extname } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { expand } from './nbt-guard.js';
import { LIMITS, invalid } from './limits.js';
import { parseJSON, nativeWorld, structure } from './schema.js';
import { readMinecraft, writeMinecraft } from './minecraft.js';
import { unpackChunk } from '../codec.js';
import { REGISTRY } from './mapping.js';
import {decodeMap,encodeMap} from '../bhmap/converter.js';
import {analyzeCommunity,prepareCommunityPlay} from '../community/analyze.js';

function load(bytes) {const raw=gunzipSync(Buffer.from(bytes),{maxOutputLength:LIMITS.expanded});return JSON.parse(raw.toString('utf8'));}
async function run(job) {
  if(job.action==='community')return analyzeCommunity(Buffer.from(job.bytes));
  if(job.action==='communityPlay')return prepareCommunityPlay(Buffer.from(job.bytes));
  if(job.action==='parse'||job.action==='convert') {
    const ext=extname(job.filename).toLowerCase();
    if(!['.bhmap','.json','.webcraft','.schem','.schematic'].includes(ext))invalid('Chỉ nhận .bhmap, .webcraft, .json, .schem và .schematic; .nbt/.mca/.mcworld chưa mở.');
    const raw=ext==='.bhmap'?Buffer.from(job.bytes):expand(job.bytes);
    const result=ext==='.bhmap'?decodeMap(raw):['.json','.webcraft'].includes(ext)?parseJSON(raw):await readMinecraft(raw,ext);
    if(job.action==='convert')return {bytes:encodeMap(result.asset,job.options),extension:'.bhmap'};
    const json=Buffer.from(JSON.stringify(result.asset));if(json.length>LIMITS.expanded)invalid('Asset chuẩn hóa vượt 32 MB.',413);
    return {summary:result.summary,data:gzipSync(json,{level:1})};
  }
  if(job.action==='exportWorld') {
    const chunks=job.chunks.map(unpackChunk),result=nativeWorld({meta:job.meta,chunks,registry:REGISTRY.map(({id,name})=>({id,name}))});
    const json=Buffer.from(JSON.stringify(result.asset));if(json.length>LIMITS.expanded)invalid('Snapshot vượt 32 MB.',413);
    const bytes=job.format==='bhmap'?encodeMap(result.asset,job.options):gzipSync(json,{level:1});if(bytes.length>LIMITS.file)invalid('Snapshot vượt 8 MB sau nén; hãy xuất vùng nhỏ hơn.',413);
    return {bytes,extension:job.format==='bhmap'?'.bhmap':'.webcraft'};
  }
  const asset=load(job.data);
  if(job.action==='data') {if(asset.kind!=='structure')invalid('World chỉ được khôi phục thành thế giới mới.');return {asset};}
  if(job.action==='restore') {if(asset.kind!=='world')invalid('Đây không phải world.');return {asset};}
  if(job.action==='export') {
    let bytes,extension;
    if(job.format==='bhmap'){bytes=encodeMap(asset,job.options);extension='.bhmap';}
    else if(job.format==='schem'||job.format==='schematic'){bytes=await writeMinecraft(asset,job.format,job.acceptLoss);extension='.'+job.format;}
    else if(job.format==='webcraft'){bytes=gzipSync(Buffer.from(JSON.stringify(asset)),{level:1});extension='.webcraft';}
    else if(job.format==='json'){bytes=Buffer.from(JSON.stringify(asset));extension='.json';if(bytes.length>LIMITS.file)invalid('JSON vượt 8 MB; hãy xuất .webcraft nén.',413);}
    else invalid('Định dạng export không hỗ trợ.');
    if(bytes.length>LIMITS.file)invalid('File export vượt 8 MB.',413);
    return {bytes,extension};
  }
  invalid('Worker action không hợp lệ.');
}
try {parentPort.postMessage({ok:true,result:await run(workerData)});}
catch(error){parentPort.postMessage({ok:false,error:error.status?error.message:'Không đọc được cấu trúc file. File gốc và thế giới hiện tại không thay đổi.',status:error.status??400});}
