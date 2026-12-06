import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import Ajv from 'ajv/dist/2020.js';
import mcData from 'minecraft-data';
import {invalid,jsonTree,LIMITS,dimensions} from '../importer/limits.js';
import {publicText} from './privacy.js';
import {parsePublicJSON} from './json.js';
export {publicText} from './privacy.js';

export const REVISION='0107e601c3dfc03db509b15ee176b67ce6acee63';
const schema=JSON.parse(readFileSync(new URL('../../../webcraft/map-format/bhmap.schema.json',import.meta.url),'utf8'));
const check=new Ajv({strict:true,allErrors:false}).compile(schema);
export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
// BHCanonical v1: recursive ASCII-key order, JSON primitives, UTF-8. Not an authenticity signature.
export function canonical(value){
  if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
  if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
  return JSON.stringify(value);
}
export function seal(doc){const {checksum,...content}=doc;return {...content,checksum:{algorithm:'sha256-bhcanonical-v1',value:sha256(Buffer.from(canonical(content)))}};}
function bytes(chunk){
  const compressed=Buffer.from(chunk.data,'base64');
  if(compressed.toString('base64')!==chunk.data)invalid('bhmap: base64 không chuẩn.');
  const expected=chunk.size.reduce((a,b)=>a*b,1)*2;
  if(expected!==chunk.byteLength||expected>196608)invalid('bhmap: byteLength không khớp kích thước chunk.');
  let raw;
  try{raw=chunk.compression==='gzip'?gunzipSync(compressed,{maxOutputLength:expected}):compressed;}
  catch{invalid('bhmap: chunk gzip hỏng hoặc vượt giới hạn giải nén.',413);}
  if(raw.length!==expected||sha256(raw)!==chunk.sha256)invalid('bhmap: checksum/độ dài chunk không đúng.');
  return raw;
}
export function validateMap(input){
  const buffer=Buffer.isBuffer(input)||ArrayBuffer.isView(input)?Buffer.from(input):null;
  if(buffer&&buffer.length>LIMITS.file)invalid('bhmap vượt 8 MB.',413);
  const doc=buffer?parsePublicJSON(buffer):input;
  jsonTree(doc);
  if(!check(doc))invalid('bhmap schema: '+check.errors[0].instancePath+' '+check.errors[0].message);
  publicText(doc.manifest.title);publicText(doc.manifest.author.name,64);
  if(doc.manifest.minecraftDataVersion!==undefined&&!mcData.versions.pc.some(v=>v.dataVersion===doc.manifest.minecraftDataVersion))invalid('bhmap: Minecraft DataVersion chưa hỗ trợ.');
  const {checksum,...content}=doc;
  if(sha256(Buffer.from(canonical(content)))!==checksum.value)invalid('bhmap: checksum toàn file không đúng.');
  const namespaces=new Set(doc.manifest.namespaces),used=new Set(),entries=new Set();
  for(const p of doc.palette){
    const ns=p.block.split(':')[0];used.add(ns);
    if(!namespaces.has(ns)||entries.has(canonical(p)))invalid('bhmap: namespace chưa khai báo hoặc palette trùng.');entries.add(canonical(p));
    if(ns==='webcraft'){if(!Number.isInteger(p.nativeId)||p.block.includes('['))invalid('bhmap: block WebCraft cần nativeId và metadata riêng.');}
    else if(p.nativeId!==undefined||p.metadata!==0)invalid('bhmap: chỉ namespace WebCraft có nativeId/metadata.');
    if(doc.manifest.kind==='world'&&ns!=='webcraft')invalid('bhmap v1 world cần palette WebCraft.');
    if(/[a-f0-9]{32,}|[A-Za-z0-9_-]{64,}/.test(p.block))invalid('bhmap: tên block có chuỗi không phù hợp dữ liệu công khai.');
  }
  if(used.size!==namespaces.size)invalid('bhmap: namespace thừa.');
  const world=doc.manifest.kind==='world',volume=world?0:dimensions(doc.manifest.size),occupied=world?null:new Uint8Array(volume),keys=new Set(),decoded=[];
  if(world&&doc.chunks.length>LIMITS.chunks)invalid('bhmap world vượt 64 chunk.',413);
  let total=0;
  for(const c of doc.chunks){
    const [x,y,z]=c.origin,[sx,sy,sz]=c.size;
    if(world){
      if(!c.dimension||x%16||z%16||y!==0||sx!==16||sy!==384||sz!==16)invalid('bhmap: world chunk phải 16×384×16, gốc theo lưới 16.');
      const key=c.dimension+':'+x+','+z;if(keys.has(key))invalid('bhmap: chunk trùng.');keys.add(key);
    }else{
      if(c.dimension||c.origin.some((v,i)=>v<0||v%16||v+c.size[i]>doc.manifest.size[i])||c.size.some((v,i)=>v!==Math.min(16,doc.manifest.size[i]-c.origin[i])))invalid('bhmap: chunk công trình không phủ theo lưới 16.');
    }
    total+=c.byteLength;if(total>LIMITS.expanded)invalid('bhmap giải nén tổng vượt 32 MB.',413);
    const raw=bytes(c);decoded.push(raw);
    for(let i=0;i<raw.length/2;i++){
      if(raw.readUInt16LE(i*2)>=doc.palette.length)invalid('bhmap: index ra ngoài palette.');
      if(!world){const index=x+i%sx+(z+Math.floor(i/sx)%sz)*doc.manifest.size[0]+(y+Math.floor(i/(sx*sz)))*doc.manifest.size[0]*doc.manifest.size[2];if(occupied[index])invalid('bhmap: chunk chồng lấp.');occupied[index]=1;}
    }
  }
  if(!world&&occupied.some(v=>!v))invalid('bhmap: công trình thiếu chunk.');
  return {doc,decoded};
}
