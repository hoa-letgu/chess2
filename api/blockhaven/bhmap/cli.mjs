import {readFile,writeFile,stat} from 'node:fs/promises';
import {extname} from 'node:path';
import {gzipSync} from 'node:zlib';
import {decodeMap,encodeMap} from './converter.js';
import {validateMap} from './validation.js';
import {parseJSON} from '../importer/schema.js';
import {expand} from '../importer/nbt-guard.js';
import {readMinecraft,writeMinecraft} from '../importer/minecraft.js';
import {LIMITS} from '../importer/limits.js';

async function run(){
  const [action,input,output,...args]=process.argv.slice(2);
  if(!['validate','convert'].includes(action)||!input||action==='convert'&&!output)throw Error('Dùng: node api/blockhaven/bhmap/cli.mjs validate map.bhmap | convert input output [--author Alias] [--license CC-BY-4.0] [--title Name]');
  if((await stat(input)).size>LIMITS.file)throw Error('File vượt 8 MB.');
  const raw=await readFile(input);if(raw.length>LIMITS.file)throw Error('File vượt 8 MB.');
  if(action==='validate'){const {doc}=validateMap(raw);console.log(JSON.stringify({valid:true,formatVersion:doc.formatVersion,kind:doc.manifest.kind,chunks:doc.chunks.length}));return;}
  const options={};for(let i=0;i<args.length;i+=2){const key=args[i]?.replace(/^--/,'');if(!['author','title','license','compression'].includes(key)||!args[i+1])throw Error('Tùy chọn converter không hợp lệ.');options[key]=args[i+1];}
  const ext=extname(input).toLowerCase(),out=extname(output).toLowerCase();
  const result=ext==='.bhmap'?decodeMap(raw):['.json','.webcraft'].includes(ext)?parseJSON(expand(raw)):['.schem','.schematic'].includes(ext)?await readMinecraft(expand(raw),ext):null;
  if(!result)throw Error('Định dạng nguồn chưa hỗ trợ.');
  let bytes;const asset=result.asset;
  if(out==='.bhmap')bytes=encodeMap(asset,{...asset.publicMap,...options});
  else if(out==='.json')bytes=Buffer.from(JSON.stringify(asset));
  else if(out==='.webcraft')bytes=gzipSync(Buffer.from(JSON.stringify(asset)));
  else if(['.schem','.schematic'].includes(out))bytes=await writeMinecraft(asset,out.slice(1));
  else throw Error('Định dạng đích chưa hỗ trợ.');
  if(bytes.length>LIMITS.file)throw Error('File xuất vượt 8 MB.');
  await writeFile(output,bytes,{flag:'wx'});console.log(JSON.stringify({converted:true,bytes:bytes.length,unsupported:result.summary.unsupported,output}));
}
run().catch(e=>{console.error(e.message);process.exitCode=1;});
