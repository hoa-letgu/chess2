'use strict';
// Separate DB: never changes or clears the original WebCraft IndexedDB.
const BHCache = {
  db: null,
  async open() {
    if (this.db) return this.db;
    this.db = await new Promise((resolve, reject) => {
      const r = indexedDB.open('blockhaven-cloud-cache', 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore('heads', { keyPath: 'key' }).createIndex('owner', 'owner');
        r.result.createObjectStore('chunks', { keyPath: 'key' }).createIndex('world', 'world');
        r.result.createObjectStore('batches', { keyPath: 'key' });
      };
      r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
    });
    return this.db;
  },
  async request(store, method, ...args) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(store, method === 'get' || method === 'getAll' ? 'readonly' : 'readwrite');
      const r = tx.objectStore(store)[method](...args); let result;
      r.onsuccess = () => { result = r.result; };
      tx.oncomplete = () => resolve(result); tx.onabort = tx.onerror = () => reject(tx.error);
    });
  },
  key(owner, id) { return owner + '|' + id; },
  async indexed(store, index, key) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const r = db.transaction(store).objectStore(store).index(index).getAll(key);
      r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
    });
  },
  async chunks(key) { return this.indexed('chunks', 'world', key); },
  async head(owner, id) { return this.request('heads', 'get', this.key(owner, id)); },
  async heads(owner) { return this.indexed('heads', 'owner', owner); },
  async writeChunks(key, chunks, head, finishBatch = false) {
    if (!chunks.length && !head) return;
    const db = await this.open();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(['chunks', 'heads', 'batches'], 'readwrite'), store = tx.objectStore('chunks');
      for (const c of chunks) store.put({ ...c, world: key, key: key + '|' + c.k });
      if (head) tx.objectStore('heads').put(head);
      if (finishBatch) tx.objectStore('batches').delete(key);
      tx.oncomplete = resolve; tx.onabort = tx.onerror = () => reject(tx.error);
    });
  },
  // Replace a downloaded snapshot only after every page passed the revision check.
  async replace(head, chunks) {
    const db = await this.open();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(['heads', 'chunks'], 'readwrite'), store = tx.objectStore('chunks');
      const r = store.index('world').openCursor(head.key);
      r.onsuccess = () => { const cursor = r.result; if (cursor) { cursor.delete(); cursor.continue(); } else { for (const c of chunks) store.put({ ...c, dirty: false, world: head.key, key: head.key + '|' + c.k }); tx.objectStore('heads').put(head); } };
      tx.oncomplete = resolve; tx.onabort = tx.onerror = () => reject(tx.error);
    });
  },
};
