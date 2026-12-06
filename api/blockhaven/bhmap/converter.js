import {gzipSync} from 'node:zlib';
import {REGISTRY} from '../importer/mapping.js';
import {nativeWorld,structure} from '../importer/schema.js';
import {LIMITS,invalid} from '../importer/limits.js';
import {publicText,REVISION,seal,sha256,validateMap} from './validation.js';
import {publicAttribution} from './privacy.js';

export const PRIVACY_WARNING='bhmap chỉ chia sẻ hình học: không kèm nhân vật, tài khoản, túi đồ, tile/container, plugin, chat, biome hoặc file nguồn. Bản lưu gốc không bị thay đổi.';
function pack(origin,size,raw,compression,dimension){
  return {origin,size,...(dimension?{dimension}:{}),compression,encoding:'base64-u16le',byteLength:raw.length,sha256:sha256(raw),data:(compression==='gzip'?gzipSync(raw,{level:1}):raw).toString('base64')};
}
export function encodeMap(asset,options={}){
  const attribution=asset.publicMap??asset.meta?.bhmapPublic;
  const {title='BLOCK HAVEN Map',author='Anonymous',license='LicenseRef-All-Rights-Reserved',compression='gzip'}={...(attribution?publicAttribution(attribution):{}),...options};
  if(!['gzip','none'].includes(compression))invalid('bhmap: compression không hỗ trợ.');
  const palette=[],chunks=[],byEntry=new Map();
  const entry=(block,metadata=0,nativeId)=>{
    const p={block,metadata,...(nativeId===undefined?{}:{nativeId})},key=JSON.stringify(p);
    if(!byEntry.has(key)){if(palette.length>=LIMITS.palette)invalid('bhmap: palette vượt 4096.',413);byEntry.set(key,palette.length);palette.push(p);}return byEntry.get(key);
  };
  if(asset.kind==='structure'){
    const indices=Buffer.from(asset.data,'base64'),map=asset.palette.map(p=>entry(p.source==='webcraft'?'webcraft:'+p.name:p.name,p.source==='webcraft'?p.meta:0,p.source==='webcraft'?(p.id??REGISTRY.find(b=>b.name===p.name)?.id):undefined));
    const [sx,sy,sz]=asset.size;
    for(let y=0;y<sy;y+=16)for(let z=0;z<sz;z+=16)for(let x=0;x<sx;x+=16){
      const size=[Math.min(16,sx-x),Math.min(16,sy-y),Math.min(16,sz-z)],raw=Buffer.alloc(size[0]*size[1]*size[2]*2);let i=0;
      for(let yy=0;yy<size[1];yy++)for(let zz=0;zz<size[2];zz++)for(let xx=0;xx<size[0];xx++)raw.writeUInt16LE(map[indices.readUInt16LE(((x+xx)+(z+zz)*sx+(y+yy)*sx*sz)*2)],i++*2);
      chunks.push(pack([x,y,z],size,raw,compression));
    }
  }else if(asset.kind==='world'){
    const registry=new Map(asset.registry.map(p=>[p.id,p.name]));
    for(const c of asset.chunks){
      const colon=c.k.indexOf(':'),dimension=colon<0?'overworld':c.k.slice(0,colon),[cx,cz]=c.k.slice(colon+1).split(',').map(Number),b=Buffer.from(c.b,'base64'),m=Buffer.from(c.m,'base64'),raw=Buffer.alloc(m.length*2);
      for(let i=0;i<m.length;i++){const id=b.readUInt16LE(i*2);raw.writeUInt16LE(entry('webcraft:'+(registry.get(id)??'unknown_'+id),m[i],id),i*2);}
      chunks.push(pack([cx*16,0,cz*16],[16,384,16],raw,compression,dimension));
    }
    // Even a seed-only world has a declared palette namespace.
    if(!palette.length)entry('webcraft:air',0,0);
  }else invalid('bhmap: loại map không hỗ trợ.');
  const manifest={kind:asset.kind,title:publicText(title),author:{name:publicText(author,64)},license,namespaces:[...new Set(palette.map(p=>p.block.split(':')[0]))].sort(),privacy:'geometry-only',...(asset.kind==='structure'?{size:asset.size,...(Number.isInteger(asset.source?.dataVersion)?{minecraftDataVersion:asset.source.dataVersion}:{})}:{generator:{id:'webcraft',revision:REVISION,seed:asset.meta.seed}})};
  const doc=seal({format:'blockhaven.bhmap',formatVersion:1,manifest,palette,chunks});
  const bytes=Buffer.from(JSON.stringify(doc));if(bytes.length>LIMITS.file)invalid('bhmap vượt 8 MB; chọn vùng nhỏ hơn.',413);
  validateMap(bytes);return bytes;
}
export function decodeMap(bytes){
  const {doc,decoded}=validateMap(bytes),{manifest,palette}=doc;
  let result;
  if(manifest.kind==='structure'){
    const [sx,sy,sz]=manifest.size,data=Buffer.alloc(sx*sy*sz*2);
    doc.chunks.forEach((c,k)=>{const [x,y,z]=c.origin,[cx,cy,cz]=c.size,raw=decoded[k];let i=0;for(let yy=0;yy<cy;yy++)for(let zz=0;zz<cz;zz++)for(let xx=0;xx<cx;xx++)data.writeUInt16LE(raw.readUInt16LE(i++*2),((x+xx)+(z+zz)*sx+(y+yy)*sx*sz)*2);});
    result=structure({format:'blockhaven.structure',version:1,size:manifest.size,palette:palette.map(p=>p.block.startsWith('webcraft:')?{source:'webcraft',name:p.block.slice(9),id:p.nativeId,meta:p.metadata}:{source:'minecraft',name:p.block}),data:data.toString('base64'),warnings:[PRIVACY_WARNING]}, {format:'bhmap v1',...(manifest.minecraftDataVersion===undefined?{}:{dataVersion:manifest.minecraftDataVersion})});
  }else{
    const registry=new Map();for(const p of palette){const name=p.block.slice(9);if(registry.has(p.nativeId)&&registry.get(p.nativeId)!==name)invalid('bhmap: một native ID có nhiều tên.');registry.set(p.nativeId,name);}
    const chunks=doc.chunks.map((c,k)=>{const raw=decoded[k],b=Buffer.alloc(raw.length),m=Buffer.alloc(raw.length/2);for(let i=0;i<m.length;i++){const p=palette[raw.readUInt16LE(i*2)];b.writeUInt16LE(p.nativeId,i*2);m[i]=p.metadata;}const [x,,z]=c.origin;return{k:(c.dimension==='overworld'?'':c.dimension+':')+(x/16)+','+(z/16),b:b.toString('base64'),m:m.toString('base64'),bi:Array(256).fill(null)};});
    result=nativeWorld({meta:{id:'bhmap-import',ver:2,seed:manifest.generator.seed,name:manifest.title,player:null,tiles:[],dimTiles:{},feat:{}},chunks,registry:[...registry].map(([id,name])=>({id,name}))});result.summary.warnings.push(PRIVACY_WARNING);
  }
  // Public attribution survives conversions; it never comes from the owner or source player metadata.
  result.asset.publicMap={title:manifest.title,author:manifest.author.name,license:manifest.license};
  if(result.asset.kind==='world')result.asset.meta.bhmapPublic=result.asset.publicMap;
  result.summary.publicMap=result.asset.publicMap;
  return result;
}
