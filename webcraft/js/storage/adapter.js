'use strict';
const BHStorage = {
  mode: 'local', user: null, cloud: null, saving: 0, queue: Promise.resolve(),
  current() { return this.mode === 'cloud' ? this.cloud : IndexedDBStorage; },
  status(key, detail = '') {
    const element = document.getElementById('bh-save-status');
    if (element) { element.textContent = BH_I18N.t(key); element.title = detail; }
  },
  async auth(action, username, password) {
    const response = await fetch('/api/arena/auth/' + action, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Arena-Request': '1' }, body: JSON.stringify({ username, password }) });
    const result = await response.json(); if (!response.ok) throw Error(result.error);
    this.user = result.user; this.cloud = new BHCloudStorage(result.user); return result.user;
  },
  async session() {
    try {
      const response = await fetch('/api/arena/me', { credentials: 'same-origin' });
      if (!response.ok) return;
      const { user } = await response.json(); this.user = user; this.cloud = new BHCloudStorage(user);
    } catch { /* Standalone local play remains available without a server. */ }
  },
  async retry() {
    if (!this.cloud || this.saving || this.mode !== 'cloud') return;
    for (const h of await BHCache.heads(this.user.id)) if (h.pending) await this.cloud.commit(h.id);
  },
};

// Same interface used by WebCraft. The engine never handles HTTP or SQLite.
const SaveDB = {
  listWorlds: () => BHStorage.current().listWorlds(),
  getWorld: id => BHStorage.current().getWorld(id),
  getChunks: id => BHStorage.current().getChunks(id),
  putWorld: meta => BHStorage.current().putWorld(meta),
  putChunks: (id, chunks) => BHStorage.current().putChunks(id, chunks),
  deleteWorld: id => BHStorage.current().deleteWorld(id),
  save(meta, flushChunks) {
    const adapter = BHStorage.current(), copy = structuredClone(meta);
    const run = BHStorage.queue.then(async () => {
      BHStorage.saving++;
      try {
        await adapter.putWorld(copy); await flushChunks();
        if (adapter.commit) await adapter.commit(copy.id, true);
        else BHStorage.status('storage.localSaved');
      } catch (error) { BHStorage.status('storage.diskError', error.message); throw error; }
      finally { BHStorage.saving--; }
    });
    BHStorage.queue = run.catch(() => {}); return run;
  },
};

window.addEventListener('online', () => void BHStorage.retry().catch(() => {}));
setInterval(() => void BHStorage.retry().catch(() => {}), 15000);
