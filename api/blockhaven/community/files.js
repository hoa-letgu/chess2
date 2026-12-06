import {mkdir,open,rename,lstat,readFile,unlink,realpath} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {LIMITS,invalid} from '../importer/limits.js';
export const fileHash=bytes=>createHash('sha256').update(bytes).digest('hex');
export class MapFiles{
  constructor(root){this.root=resolve(root);}
  path(hash){if(!/^[a-f0-9]{64}$/.test(hash))invalid('Hash file không hợp lệ.');return join(this.root,hash+'.bhmap');}
  async ready(){await mkdir(this.root,{recursive:true,mode:0o700});const actual=await realpath(this.root);if(actual.toLowerCase()!==this.root.toLowerCase())throw Error('Map storage không được là symlink.');}
  async put(bytes){
    if(!bytes.length||bytes.length>LIMITS.file)invalid('Map vượt 8 MiB.',413);await this.ready();const hash=fileHash(bytes),target=this.path(hash);
    try{await this.read(hash);return hash;}catch(e){if(e.code!=='ENOENT')throw e;}
    const temporary=join(this.root,'.upload-'+randomUUID());let handle;
    try{handle=await open(temporary,'wx',0o600);await handle.writeFile(bytes);await handle.sync();await handle.close();handle=null;try{await rename(temporary,target);}catch(error){if(!['EEXIST','EPERM'].includes(error.code))throw error;await this.read(hash);}}
    finally{if(handle)await handle.close();await unlink(temporary).catch(e=>{if(e.code!=='ENOENT')throw e;});}
    return hash;
  }
  async read(hash){const path=this.path(hash),info=await lstat(path);if(!info.isFile()||info.isSymbolicLink()||info.size>LIMITS.file)invalid('File lưu trữ không hợp lệ.',503);const bytes=await readFile(path);if(bytes.length!==info.size||fileHash(bytes)!==hash)invalid('File map bị lỗi checksum trên ổ đĩa.',503);return bytes;}
}
