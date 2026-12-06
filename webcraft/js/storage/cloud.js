'use strict';
class BHCloudStorage {
  constructor(user) { this.user = user; this.writes = Promise.resolve(); this.syncing = new Map(); }
  serial(fn) { const next = this.writes.then(fn); this.writes = next.catch(() => {}); return next; }
  async api(path, body) {
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch('/api/blockhaven' + path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', signal: controller.signal, headers: { 'Content-Type': 'application/json', 'X-Arena-Request': '1', 'X-BH-Owner': this.user.id }, body: body ? JSON.stringify(body) : undefined });
      const result = await res.json();
      if (!res.ok) throw Object.assign(Error(result.error), { status: res.status });
      return result;
    } finally { clearTimeout(timer); }
  }
  async listWorlds() {
    let worlds;
    try { worlds = (await this.api('/worlds')).worlds.map(w => w.meta); }
    catch (error) {
      if (error.status === 401 || error.status === 403) throw error;
      BHStorage.status('storage.offline', error.message); worlds = [];
    }
    const ids = new Set(worlds.map(w => w.id));
    // Also expose unpublished drafts so users can retry or copy them to local play.
    for (const head of await BHCache.heads(this.user.id)) {
      if (!ids.has(head.id)) worlds.push({ ...head.meta, name: head.meta.name + ' ' + BH_I18N.t('storage.cacheSuffix') });
    }
    return worlds;
  }
  async getWorld(id) {
    await this.writes;
    const old = await BHCache.head(this.user.id, id);
    if (old?.pending || await BHCache.request('batches', 'get', BHCache.key(this.user.id, id))) {
      await this.commit(id);
      if ((await BHCache.head(this.user.id, id))?.pending) throw Error(BH_I18N.t('storage.pendingOpen'));
    }
    const snapshot = await this.api('/worlds/' + id), chunks = []; let after = '';
    do {
      const page = await this.api('/worlds/' + id + '/chunks?revision=' + snapshot.revision + '&after=' + encodeURIComponent(after));
      chunks.push(...page.chunks.map(c => BHChunkCodec.decode(c))); after = page.next;
    } while (after);
    // Re-check: a metadata-only save may have landed after the final page.
    const latest = await this.api('/worlds/' + id);
    if (latest.revision !== snapshot.revision) throw Error(BH_I18N.t('storage.reload'));
    await BHCache.replace({ key: BHCache.key(this.user.id, id), owner: this.user.id, id, meta: snapshot.meta, revision: snapshot.revision, generation: 0, pending: false }, chunks);
    BHStorage.status('storage.synced'); return snapshot.meta;
  }
  async getChunks(id) {
    const rows = await BHCache.chunks(BHCache.key(this.user.id, id));
    return new Map(rows.map(c => [c.k, { b: c.b, m: c.m, bi: c.bi }]));
  }
  putWorld(meta) {
    const copy = structuredClone(meta);
    return this.serial(async () => {
      const head = await BHCache.head(this.user.id, copy.id) || { key: BHCache.key(this.user.id, copy.id), owner: this.user.id, id: copy.id, revision: 0, generation: 0 };
      await BHCache.request('heads', 'put', { ...head, meta: copy, generation: head.generation + 1, pending: true, collecting: true });
      BHStorage.status('storage.cached');
    });
  }
  putChunks(id, list) {
    const copy = structuredClone(list);
    return this.serial(async () => {
      const key = BHCache.key(this.user.id, id), changed = [];
      for (const c of copy) {
        const hash = await BHChunkCodec.hash(c), old = await BHCache.request('chunks', 'get', key + '|' + c.k);
        if (old?.hash !== hash) changed.push({ ...c, hash, dirty: true });
      }
      if (changed.length) {
        const head = await BHCache.head(this.user.id, id);
        if (!head) throw Error(BH_I18N.t('storage.noCache'));
        await BHCache.writeChunks(key, changed, { ...head, generation: head.generation + 1, pending: true });
      }
    });
  }
  async commit(id, finalize = false) {
    await this.writes;
    if (finalize) await this.serial(async () => {
      const head = await BHCache.head(this.user.id, id);
      if (head) await BHCache.request('heads', 'put', { ...head, collecting: false });
    });
    else if ((await BHCache.head(this.user.id, id))?.collecting) {
      BHStorage.status('storage.incomplete'); return { pending: true };
    }
    if (this.syncing.has(id)) return this.syncing.get(id);
    const work = this.sync(id).catch(error => {
      BHStorage.status(error.status === 409 ? 'storage.conflict' : 'storage.offline', error.message);
      // Local writes and durable batches remain intact on every HTTP/connection failure.
      return { pending: true, error: error.message };
    }).finally(() => this.syncing.delete(id));
    this.syncing.set(id, work); return work;
  }
  async sync(id) {
    const key = BHCache.key(this.user.id, id);
    let batch = await BHCache.request('batches', 'get', key);
    if (!batch) {
      batch = await this.serial(async () => {
        const head = await BHCache.head(this.user.id, id);
        if (!head?.pending) return null;
        const chunks = (await BHCache.chunks(key)).filter(c => c.dirty);
        const next = { key, job: BHChunkCodec.uuid(), base: head.revision, generation: head.generation, meta: head.meta, chunks };
        await BHCache.request('batches', 'put', next); return next;
      });
    }
    if (!batch) return { pending: false };
    for (let i = 0; i < batch.chunks.length; i += 8) await this.api('/worlds/' + id + '/stage', { job: batch.job, chunks: batch.chunks.slice(i, i + 8).map(c => BHChunkCodec.encode(c)) });
    const result = await this.api('/worlds/' + id + '/commit', { job: batch.job, base: batch.base, meta: batch.meta, chunkCount: batch.chunks.length });
    let pending = false;
    await this.serial(async () => {
      const head = await BHCache.head(this.user.id, id), clean = [];
      for (const sent of batch.chunks) {
        const current = await BHCache.request('chunks', 'get', key + '|' + sent.k);
        if (current?.hash === sent.hash) clean.push({ ...current, dirty: false });
      }
      pending = head.generation !== batch.generation;
      await BHCache.writeChunks(key, clean, { ...head, revision: result.revision, pending }, true);
    });
    BHStorage.status(pending ? 'storage.cached' : 'storage.synced'); return { pending, revision: result.revision };
  }
  async copyLocal(id) {
    await this.writes;
    const head = await BHCache.head(this.user.id, id);
    if (!head) throw Error(BH_I18N.t('storage.noCache'));
    const newId = 'wlocal' + BHChunkCodec.uuid().replaceAll('-', ''), meta = { ...head.meta, id: newId, name: head.meta.name + ' ' + BH_I18N.t('storage.localSuffix') };
    const chunks = [...(await this.getChunks(id)).entries()].map(([k, c]) => ({ ...c, k }));
    await IndexedDBStorage.putChunks(newId, chunks); await IndexedDBStorage.putWorld(meta);
    return newId;
  }
  async uploadLocal(id) {
    const source = await IndexedDBStorage.getWorld(id);
    if (!source || source.ver !== 2) throw Error(BH_I18N.t('storage.unsupported'));
    const newId = 'w' + BHChunkCodec.uuid().replaceAll('-', ''), meta = { ...source, id: newId };
    await this.putWorld(meta);
    await this.putChunks(newId, [...(await IndexedDBStorage.getChunks(id))].map(([k, c]) => ({ ...c, k })));
    const result = await this.commit(newId, true);
    if (result.pending) throw Error(BH_I18N.t('storage.uploadPending'));
    return newId;
  }
  async useServer(id) {
    // Preserve the entire draft first; only then retire the conflicting sync batch.
    if (this.syncing.has(id)) await this.syncing.get(id);
    const localId = await this.copyLocal(id);
    await this.serial(async () => {
      const head = await BHCache.head(this.user.id, id);
      await BHCache.writeChunks(head.key, [], { ...head, pending: false, collecting: false }, true);
    });
    return localId;
  }
  async deleteWorld() { throw Error(BH_I18N.t('storage.noDelete')); }
}
