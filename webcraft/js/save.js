'use strict';
const WORLD_VER = 2;
// ---------- 存档（IndexedDB）：世界元数据 + 修改过的区块 ----------

const IndexedDBStorage = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      let req;
      try { req = indexedDB.open('webcraft', 1); } catch (e) { rej(e); return; }
      req.onupgradeneeded = () => {
        const db = req.result;
        db.createObjectStore('worlds', { keyPath: 'id' });
        const cs = db.createObjectStore('chunks', { keyPath: 'key' });
        cs.createIndex('w', 'w');
      };
      req.onsuccess = () => { this.db = req.result; res(this.db); };
      req.onerror = () => rej(req.error);
    });
  },
  async tx(stores, mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const t = db.transaction(stores, mode);
      let out;
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
      out = fn(t);
    });
  },
  async listWorlds() {
    try {
      const db = await this.open();
      const all = await new Promise((res, rej) => {
        const r = db.transaction('worlds').objectStore('worlds').getAll();
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      });
      // Keep legacy worlds intact; only compatible worlds are offered to this engine.
      return all.filter(w => (w.ver || 1) >= WORLD_VER).sort((a, b) => b.lastPlayed - a.lastPlayed);
    } catch (e) { console.warn(BH_I18N.t("IndexedDB 不可用"), e); throw e; }
  },
  async getWorld(id) {
    const db = await this.open();
    return new Promise((res, rej) => { const r = db.transaction('worlds').objectStore('worlds').get(id); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  },
  async putWorld(meta) {
    try { await this.tx(['worlds'], 'readwrite', t => t.objectStore('worlds').put(meta)); } catch (e) { console.warn(BH_I18N.t("保存世界失败"), e); throw e; }
  },
  async putChunks(wid, list) {
    if (!list.length) return;
    try {
      await this.tx(['chunks'], 'readwrite', t => {
        const s = t.objectStore('chunks');
        for (const c of list) s.put({ key: wid + '|' + c.k, w: wid, k: c.k, b: c.b, m: c.m, bi: c.bi });
      });
    } catch (e) { console.warn(BH_I18N.t("保存区块失败"), e); throw e; }
  },
  async getChunks(wid) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const map = new Map();
      const r = db.transaction('chunks').objectStore('chunks').index('w').openCursor(IDBKeyRange.only(wid));
      r.onsuccess = () => { const c = r.result; if (c) { map.set(c.value.k, { b: c.value.b, m: c.value.m, bi: c.value.bi }); c.continue(); } else res(map); };
      r.onerror = () => rej(r.error);
    });
  },
  async deleteWorld(wid) {
    await this.tx(['worlds', 'chunks'], 'readwrite', t => {
      t.objectStore('worlds').delete(wid);
      const r = t.objectStore('chunks').index('w').openCursor(IDBKeyRange.only(wid));
      r.onsuccess = () => { const c = r.result; if (c) { c.delete(); c.continue(); } };
    });
  },
};
