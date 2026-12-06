import {resolve,dirname,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
export const CATEGORIES=['building','adventure','survival','parkour','puzzle','minigame','other'];
export const API_PATH='/api/blockhaven/community/v1';
export function communityConfig(arena,options={}){
  const storageDir=resolve(options.storageDir??process.env.BH_MAP_STORAGE_DIR??(arena.databasePath===':memory:'?resolve(tmpdir(),'bh-community-'+randomUUID()):resolve(dirname(arena.databasePath),'blockhaven-maps')));
  for(const name of ['webcraft','ui_chess/public','ui_chess/dist','api/public']){const root=fileURLToPath(new URL('../../../'+name+'/',import.meta.url)),rel=relative(root,storageDir);if(!rel||!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep))throw Error('BH_MAP_STORAGE_DIR phải nằm ngoài static/web root.');}
  const source=options.repositories??JSON.parse(process.env.BH_MAP_REPOSITORIES_FILE?readFileSync(process.env.BH_MAP_REPOSITORIES_FILE,'utf8'):process.env.BH_MAP_REPOSITORIES??'[]');
  if(!Array.isArray(source)||source.length>20)throw Error('BH_MAP_REPOSITORIES phải là danh sách tối đa 20 kho.');
  const repositories=[{id:'local',name:'Kho máy chủ này',api:API_PATH}],ids=new Set(['local']);
  for(const r of source){const url=new URL(r.api);if(!/^[a-z][a-z0-9_-]{0,31}$/.test(r.id)||ids.has(r.id)||typeof r.name!=='string'||r.name.length>80||!['https:','http:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw Error('Cấu hình kho map không hợp lệ.');ids.add(r.id);repositories.push({id:r.id,name:r.name,api:url.href.replace(/\/$/,'')});}
  const origins=options.origins??(process.env.BH_MAP_CORS_ORIGINS??'').split(',').filter(Boolean);
  for(const origin of origins)if(new URL(origin).origin!==origin)throw Error('BH_MAP_CORS_ORIGINS chỉ chứa origin đầy đủ.');
  return {storageDir,repositories,origins:new Set(origins),maxOwnerBytes:256*1024*1024,maxMaps:200,maxVersions:50};
}
