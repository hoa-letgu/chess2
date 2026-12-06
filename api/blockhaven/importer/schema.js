import { LIMITS, dimensions, jsonTree, decode64, invalid } from './limits.js';
import { REGISTRY, REGISTRY_HASH, mapBlock } from './mapping.js';
import { CELLS, checkedMeta } from '../codec.js';
import {publicAttribution} from '../bhmap/privacy.js';

function typedBytes(value, length, width) {
  if(typeof value==='string')return decode64(value,length*width);
  if(!value||typeof value!=='object'||Array.isArray(value)&&value.length!==length||!Array.isArray(value)&&Object.keys(value).length!==length)invalid('Mảng TypedArray WebCraft thiếu dữ liệu.');
  const b=Buffer.alloc(length*width);
  for(let i=0;i<length;i++){const n=value[i];if(!Number.isInteger(n)||n<0||n>(width===2?65535:255))invalid('Giá trị TypedArray WebCraft không hợp lệ.');if(width===2)b.writeUInt16LE(n,i*2);else b[i]=n;}
  return b;
}
export function nativeWorld(input) {
  let meta=input.meta??input.world;
  if(input.worlds){if(!Array.isArray(input.worlds)||input.worlds.length!==1)invalid('Hãy xuất riêng một world trong snapshot IndexedDB.');meta=input.worlds[0];}
  if(!meta||meta.ver!==2)invalid('Chỉ hỗ trợ save WebCraft WORLD_VER=2; file cũ được giữ, không tự chuyển đổi.');
  checkedMeta(meta,meta.id);
  if(input.registry!==undefined&&(!Array.isArray(input.registry)||input.registry.length>65536||input.registry.some(b=>!b||!Number.isInteger(b.id)||b.id<0||b.id>65535||typeof b.name!=='string'||b.name.length>128)||new Set(input.registry.map(b=>b.id)).size!==input.registry.length))invalid('Registry WebCraft không hợp lệ.');
  let chunks=input.chunks;
  if(chunks&&!Array.isArray(chunks))chunks=Object.entries(chunks).map(([k,c])=>({...c,k}));
  if(!Array.isArray(chunks)||chunks.length>LIMITS.chunks)invalid('Snapshot phải có mảng chunks, tối đa 64 chunk.');
  const seen=new Set(), counts=new Map(), sample=[], declared=new Map((input.registry??[]).map(b=>[b.id,b.name]));
  const rows=chunks.map(c=>{
    if(c.w&&c.w!==meta.id)invalid('Chunk thuộc world khác trong snapshot.');
    const k=c.k??(typeof c.key==='string'?c.key.slice(c.key.indexOf('|')+1):null);
    if(typeof k!=='string'||!/^(?:[a-z][a-z0-9_]{0,63}:)?-?\d{1,9},-?\d{1,9}$/.test(k)||seen.has(k))invalid('Khóa chunk trùng hoặc không hợp lệ.');seen.add(k);
    const b=typedBytes(c.b,CELLS,2),m=typedBytes(c.m,CELLS,1);
    if(!Array.isArray(c.bi)||c.bi.length!==256||c.bi.some(v=>v!==null&&(typeof v!=='string'||v.length>128)))invalid('Chunk thiếu 256 tên quần xã.');
    for(let i=0;i<CELLS;i++){const id=b.readUInt16LE(i*2);if(!REGISTRY[id]||input.registry&&declared.get(id)!==REGISTRY[id].name)counts.set(id,(counts.get(id)??0)+1);}
    return{k,b:b.toString('base64'),m:m.toString('base64'),bi:c.bi};
  });
  const warnings=[];if(!input.registry)warnings.push('Không có registry nguồn; dùng registry WebCraft tại mốc đã ghi.');
  const asset={format:'blockhaven.world',version:1,kind:'world',worldVersion:2,meta,chunks:rows,registry:input.registry??REGISTRY.map(({id,name})=>({id,name}))};
  return {asset,summary:{kind:'world',name:meta.name,seed:meta.seed,chunks:rows.length,registryHash:REGISTRY_HASH,unknown:[...counts].map(([id,count])=>({name:'webcraft-id:'+id,count,reason:'ID chưa có hoặc registry nguồn không khớp.'})),unsupported: [...counts.values()].reduce((a,b)=>a+b,0),warnings,sample}};
}
export function structure(input, source={}) {
  const volume=dimensions(input.size);
  if(input.version!==1||!['blockhaven.structure','webcraft.structure'].includes(input.format))invalid('Schema công trình phải là blockhaven.structure phiên bản 1.');
  if(!Array.isArray(input.palette)||input.palette.length<1||input.palette.length>LIMITS.palette)invalid('Palette vượt giới hạn 4.096 mục.');
  const palette=input.palette.map(p=>{
    if(!p||!['webcraft','minecraft'].includes(p.source)||typeof p.name!=='string'||p.name.length>512)invalid('Mục palette không hợp lệ.');
    if(p.id!==undefined&&(!Number.isInteger(p.id)||p.id<0||p.id>65535))invalid('ID palette phải là Uint16.');
    return p.source==='webcraft'?{source:p.source,name:p.name,...(p.id===undefined?{}:{id:p.id}),meta:p.meta??0}:{source:p.source,name:p.name};
  });
  let data;
  if(input.data) data=decode64(input.data,volume*2);
  else if(Array.isArray(input.blocks)&&input.blocks.length===volume){data=Buffer.alloc(volume*2);input.blocks.forEach((v,i)=>{if(!Number.isInteger(v)||v<0||v>=palette.length)invalid('Index palette không hợp lệ.');data.writeUInt16LE(v,i*2);});}
  else invalid('Thiếu dữ liệu block y,z,x.');
  const counts=new Uint32Array(palette.length);
  for(let i=0;i<volume;i++){const p=data.readUInt16LE(i*2);if(p>=palette.length)invalid('Block trỏ ra ngoài palette.');counts[p]++;}
  const mappings=palette.map(mapBlock),unknown=[];let unsupported=0,nonAir=0;
  mappings.forEach((m,i)=>{if(!m.target){unsupported+=counts[i];if(counts[i])unknown.push({name:palette[i].name,count:counts[i],reason:m.reason});}else if(m.target.id)nonAir+=counts[i];});
  const tiles=input.tiles??[];
  if(!Array.isArray(tiles)||tiles.length>4096)invalid('Quá nhiều tile entity.');
  const keys=new Set();for(const t of tiles){if(!Array.isArray(t.pos)||t.pos.length!==3||t.pos.some((n,i)=>!Number.isInteger(n)||n<0||n>=input.size[i])||!t.value||typeof t.value!=='object'||Array.isArray(t.value)||keys.has(t.pos.join(',')))invalid('Tile entity ngoài công trình hoặc bị trùng.');keys.add(t.pos.join(','));}
  if(Buffer.byteLength(JSON.stringify(tiles))>2*1024*1024)invalid('Tile entity vượt 2 MB.');
  const sample=[],stride=Math.max(1,Math.ceil((nonAir+unsupported)/LIMITS.preview));let visited=0;
  for(let i=0;i<volume&&sample.length<LIMITS.preview;i++){const p=data.readUInt16LE(i*2);if(mappings[p].target?.id===0)continue;if(visited++%stride===0)sample.push([i%input.size[0],Math.floor(i/(input.size[0]*input.size[2])),Math.floor(i/input.size[0])%input.size[2],p]);}
  if(input.offset!==undefined&&(!Array.isArray(input.offset)||input.offset.length!==3||input.offset.some(v=>!Number.isInteger(v)||Math.abs(v)>2147483647)))invalid('Offset không hợp lệ.');
  if(input.warnings!==undefined&&!Array.isArray(input.warnings))invalid('Warnings phải là mảng.');
  const warnings=[...(input.warnings??[]).filter(v=>typeof v==='string').slice(0,32)];
  const extras=source.extras??input.extras??{};
  if(extras.entities||extras.blockEntities||extras.biomes)warnings.push('Entity, block entity Minecraft và biome chưa chuyển sang gameplay; giữ nguyên trong file nguồn tải lại được.');
  const asset={format:'blockhaven.structure',version:1,kind:'structure',size:input.size,palette,data:data.toString('base64'),tiles,offset:input.offset??[0,0,0],source,extras,warnings};
  return {asset,summary:{kind:'structure',size:input.size,volume,nonAir,unsupported,unknown,warnings,mappings,registryHash:REGISTRY_HASH,sample,source}};
}
export function parseJSON(raw) {
  let value;try{value=JSON.parse(raw.toString('utf8'));}catch{invalid('JSON không đọc được.');}jsonTree(value);
  if(!value||Array.isArray(value)||typeof value!=='object')invalid('Root JSON phải là object.');
  let result;
  if(value.meta||value.world||value.worlds){if(value.format&&value.format!=='blockhaven.world')invalid('Schema world không được hỗ trợ.');if(value.version!==undefined&&value.version!==1)invalid('Phiên bản envelope world chưa hỗ trợ.');result=nativeWorld(value);}
  else result=structure(value,{format:'WebCraft JSON',...(Number.isInteger(value.source?.dataVersion)?{dataVersion:value.source.dataVersion}:{})});
  if(value.publicMap!==undefined){result.asset.publicMap=publicAttribution(value.publicMap);result.summary.publicMap=result.asset.publicMap;}
  return result;
}
