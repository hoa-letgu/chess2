import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync,rmSync,existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { ArenaStore } from './store.js';
import { createBackupService,restoreCopy } from './backups.js';
test('live WAL backup restores accounts, ledger and rules without overwriting source',async t=>{const dir=mkdtempSync(join(tmpdir(),'arena-backup-'));const store=new ArenaStore(join(dir,'live.sqlite'));const service=createBackupService(store,{directory:join(dir,'backups')});t.after(async()=>{await service.close();store.close();assert.ok(dir.startsWith(join(tmpdir(),'arena-backup-')));rmSync(dir,{recursive:true,force:true});});const user=store.register('backup_user','password123').user;store.topup(user.id,1000,'backup-request-00001');const room=store.create(user.id,{name:'Saved rules',game:'chess',stake:0});const result=await service.create();assert.equal(result.verified,true);assert.throws(()=>service.verify('../live.sqlite'));assert.throws(()=>service.verify('not-a-backup.sqlite'));const restored=join(dir,'restored.sqlite');assert.equal((await restoreCopy(join(dir,'backups',result.file),restored)).users,1);const copy=new ArenaStore(restored);try{assert.equal(copy.login('backup_user','password123').user.balance,1000);assert.deepEqual(copy.match(room.id).rules,room.rules);}finally{copy.close();}await assert.rejects(restoreCopy(join(dir,'backups',result.file),join(dir,'live.sqlite')),/không ghi đè/);assert.ok(existsSync(join(dir,'live.sqlite')));});
