import {decodeMap} from '../bhmap/converter.js';
import {REGISTRY} from '../importer/mapping.js';
import {packChunk} from '../codec.js';
import {invalid} from '../importer/limits.js';
export function prepareCommunityPlay(bytes){
  const {asset,summary}=decodeMap(bytes);if(asset.kind==='world'&&summary.unsupported)invalid('World chứa ID chưa tương thích.',409);
  const meta=asset.kind==='world'?asset.meta:{id:'bhmap-import',ver:2,name:asset.publicMap.title,seed:0,player:null,tiles:[],dimTiles:{},feat:{},bhmapPublic:asset.publicMap};
  return {meta,chunks:asset.kind==='world'?asset.chunks.map(packChunk):[],kind:asset.kind};
}
export function analyzeCommunity(bytes){
  const {asset,summary}=decodeMap(bytes);let preview=[];
  if(asset.kind==='structure')preview=summary.sample.slice(0,2048).map(([x,y,z,i])=>({at:[x,y,z],block:asset.palette[i].name,supported:!!summary.mappings[i].target}));
  else{
    const chosen=asset.chunks.filter(c=>!c.k.includes(':'));const chunks=chosen.length?chosen:asset.chunks.filter(c=>c.k.split(':')[0]===asset.chunks[0]?.k.split(':')[0]);
    const stride=Math.max(1,Math.ceil(chunks.length*98304/2048));let seen=0;
    for(const c of chunks){const [cx,cz]=c.k.slice(c.k.indexOf(':')+1).split(',').map(Number),b=Buffer.from(c.b,'base64');for(let i=0;i<b.length/2&&preview.length<2048;i++){const id=b.readUInt16LE(i*2);if(id&&seen++%stride===0)preview.push({at:[cx*16+(i&15),i>>8,cz*16+((i>>4)&15)],block:REGISTRY[id]?.name??'unknown',supported:!!REGISTRY[id]});}}
  }
  return {manifest:asset.publicMap,summary:{kind:summary.kind,size:summary.size??null,chunks:summary.chunks??null,unsupported:summary.unsupported,unknown:summary.unknown.slice(0,64),warnings:summary.warnings,preview}};
}
