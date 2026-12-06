import { backup,DatabaseSync } from 'node:sqlite';
import { mkdirSync,readdirSync,statSync,unlinkSync,existsSync,chmodSync,renameSync,lstatSync } from 'node:fs';
import { resolve,dirname,basename,join } from 'node:path';
import { randomUUID } from 'node:crypto';

const validName=/^arena-\d{8}T\d{9}Z-[a-f0-9-]{36}\.sqlite$/;
export function verifyDatabase(file){
  const db=new DatabaseSync(file,{readOnly:true});
  try{const check=db.prepare('PRAGMA quick_check').all();if(check.length!==1||check[0].quick_check!=='ok')throw Error('Bản sao lưu không vượt qua kiểm tra SQLite.');if(db.prepare('PRAGMA foreign_key_check').all().length)throw Error('Bản sao lưu có liên kết dữ liệu không hợp lệ.');return {ok:true,users:db.prepare('SELECT COUNT(*) n FROM users').get().n,matches:db.prepare('SELECT COUNT(*) n FROM matches').get().n};}finally{db.close();}
}
export async function restoreCopy(source,target){
  if(resolve(source)===resolve(target)||existsSync(target))throw Error('Đích khôi phục phải là tệp mới, không ghi đè dữ liệu đang dùng.');
  verifyDatabase(source);mkdirSync(dirname(resolve(target)),{recursive:true});
  const db=new DatabaseSync(source,{readOnly:true});
  try{await backup(db,resolve(target));chmodSync(resolve(target),0o600);return verifyDatabase(target);}catch(error){if(existsSync(target))unlinkSync(target);throw error;}finally{db.close();}
}
export function createBackupService(store,options={}){
  const env=options.env??process.env;
  const enabled=store.databasePath!==':memory:'&&env.ARENA_BACKUP_ENABLED!=='0';
  const directory=resolve(options.directory??env.ARENA_BACKUP_DIR??join(dirname(store.databasePath),'backups'));
  const interval=options.interval??Number(env.ARENA_BACKUP_INTERVAL_HOURS??24)*3600000;
  const retention=options.retention??Number(env.ARENA_BACKUP_KEEP??7);
  if(!Number.isFinite(interval)||interval<900000||!Number.isInteger(retention)||retention<2||retention>100)throw Error('Cấu hình sao lưu không hợp lệ (tối thiểu 15 phút, giữ 2–100 bản).');
  if(enabled)mkdirSync(directory,{recursive:true,mode:0o700});
  const files=()=>!enabled?[]:readdirSync(directory).filter(file=>validName.test(file)&&lstatSync(join(directory,file)).isFile()&&!lstatSync(join(directory,file)).isSymbolicLink()).map(file=>({file,size:statSync(join(directory,file)).size,created:statSync(join(directory,file)).mtimeMs})).sort((a,b)=>b.created-a.created);
  let busy=null,closed=false,error='',verifiedAt=null;
  let nextDue=files()[0]?.created+interval||Date.now()+60000;
  const checkedPath=file=>{if(typeof file!=='string'||!validName.test(file)||basename(file)!==file)throw Error('Tên bản sao lưu không hợp lệ.');const target=resolve(directory,file);if(dirname(target)!==directory||(existsSync(target)&&lstatSync(target).isSymbolicLink()))throw Error('Đường dẫn không hợp lệ.');return target;};
  async function create(){
    if(!enabled)throw Error('Sao lưu đang tắt hoặc máy chủ đang dùng dữ liệu thử trong bộ nhớ.');
    if(closed||busy)throw Error('Một bản sao lưu đang được xử lý.');
    const name=`arena-${new Date().toISOString().replace(/[-:.]/g,'')}-${randomUUID()}.sqlite`;
    const target=checkedPath(name),temporary=target+'.partial';
    busy=(async()=>{try{await backup(store.db,temporary);chmodSync(temporary,0o600);verifyDatabase(temporary);renameSync(temporary,target);verifiedAt=Date.now();error='';nextDue=Date.now()+interval;for(const old of files().slice(retention))unlinkSync(checkedPath(old.file));return {file:name,size:statSync(target).size,verified:true};}catch(e){error=e.message;nextDue=Date.now()+300000;if(existsSync(temporary))unlinkSync(temporary);throw e;}finally{busy=null;}})();
    return busy;
  }
  const timer=setInterval(()=>{if(enabled&&!closed&&!busy&&Date.now()>=nextDue)void create().catch(e=>console.error('Arena backup failed:',e.message));},60000);timer.unref();
  return {create,status:()=>({enabled,busy:!!busy,intervalHours:interval/3600000,retention,nextDue:enabled?nextDue:null,verifiedAt,error,files:files()}),verify:file=>verifyDatabase(checkedPath(file)),close:()=>{closed=true;clearInterval(timer);return busy;}};
}
