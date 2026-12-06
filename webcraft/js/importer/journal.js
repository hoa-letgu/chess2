'use strict';
const BHImportJournal = {
  async open(){return new Promise((resolve,reject)=>{const r=indexedDB.open('blockhaven-import-journal',2);r.onupgradeneeded=()=>{const store=r.result.objectStoreNames.contains('jobs')?r.transaction.objectStore('jobs'):r.result.createObjectStore('jobs',{keyPath:'id'});if(!store.indexNames.contains('scope'))store.createIndex('scope','scope');if(!store.indexNames.contains('created'))store.createIndex('created',['scope','created']);};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});},
  scope(g){return (BHStorage.mode==='cloud'?BHStorage.user.id:'local')+'|'+g.worldMeta.id+'|'+g.world.dim;},
  async put(job){const db=await this.open();try{await new Promise((resolve,reject)=>{const tx=db.transaction('jobs','readwrite');tx.objectStore('jobs').put(job);tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error);});}finally{db.close();}},
  async latest(scope){const db=await this.open();try{return await new Promise((resolve,reject)=>{const r=db.transaction('jobs').objectStore('jobs').index('created').openCursor(IDBKeyRange.bound([scope,0],[scope,Number.MAX_SAFE_INTEGER]),'prev');r.onsuccess=()=>resolve(r.result?.value??null);r.onerror=()=>reject(r.error);});}finally{db.close();}},
};
