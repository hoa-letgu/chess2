import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs';
import {pirateTemplate} from './template.js';
import {encodeMap,decodeMap} from '../bhmap/converter.js';
const out=new URL('../../../webcraft/maps/pirates/',import.meta.url);mkdirSync(out,{recursive:true});
const {asset,info}=pirateTemplate(),bytes=encodeMap(asset,{title:'Quần đảo hải tặc — Pirate Seas',author:'Multiplayer Agent and BLOCK HAVEN',license:'MIT'});decodeMap(bytes);
writeFileSync(new URL('archipelago.bhmap',out),bytes);writeFileSync(new URL('blueprint.json',out),JSON.stringify(info,null,2));copyFileSync(new URL('./LICENSE',import.meta.url),new URL('LICENSE',out));console.log(JSON.stringify({bytes:bytes.length,islands:info.islands.length,chunks:asset.chunks.length,spawn:info.spawn}));
