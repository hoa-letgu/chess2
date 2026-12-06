import { fileURLToPath } from 'node:url';
import { ArenaStore } from './store.js';
import { createBackupService,restoreCopy } from './backups.js';
const [action,source,target]=process.argv.slice(2);
if(action==='restore'){
  if(!source||!target)throw Error('Dùng: npm run db:restore -- <bản-sao.sqlite> <tệp-mới.sqlite>. Dừng máy chủ trước khi đổi tệp DB đang dùng.');
  console.log(await restoreCopy(source,target));
}else if(action==='create'){
  const store=new ArenaStore(process.env.ARENA_DB_PATH??fileURLToPath(new URL('../data/arena.sqlite',import.meta.url)));
  const service=createBackupService(store);
  try{console.log(await service.create());}finally{await service.close();store.close();}
}else throw Error('Chọn create hoặc restore.');
