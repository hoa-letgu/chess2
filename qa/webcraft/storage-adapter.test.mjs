import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import { ArenaStore } from '../../api/arena/store.js';
import { BlockhavenStore } from '../../api/blockhaven/store.js';

// Memory implementation of the cache contract to inject crash/connection faults.
// Actual IndexedDB transactions are exercised separately by Playwright.
function cache() {
  const maps = { heads: new Map(), batches: new Map(), chunks: new Map() };
  const key = (owner, id) => owner + '|' + id;
  const copy = v => v === undefined ? undefined : structuredClone(v);
  return {
    key,
    async request(store, method, value) {
      if (method === 'get') return copy(maps[store].get(value));
      if (method === 'put') maps[store].set(value.key, copy(value));
      if (method === 'delete') maps[store].delete(value);
    },
    async head(owner, id) { return copy(maps.heads.get(key(owner, id))); },
    async chunks(world) { return [...maps.chunks.values()].filter(c => c.world === world).map(copy); },
    async writeChunks(world, chunks, head, finish) {
      for (const c of chunks) maps.chunks.set(world + '|' + c.k, copy({ ...c, world, key: world + '|' + c.k }));
      if (head) maps.heads.set(head.key, copy(head));
      if (finish) maps.batches.delete(world);
    },
  };
}
function setup() {
  const arena = new ArenaStore(':memory:'), owner = arena.register('adapter_user', 'password123').user.id, server = new BlockhavenStore(arena), storage = cache(), stages = [];
  const context = vm.createContext({ TextEncoder, Uint8Array, Uint16Array, Uint32Array, DataView, crypto: webcrypto, structuredClone, BHCache: storage, BHStorage: { status() {} }, BH_I18N: { t: s => s }, btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary') });
  for (const file of ['sha256.js', 'codec.js', 'cloud.js']) vm.runInContext(readFileSync('webcraft/js/storage/' + file, 'utf8'), context);
  context.user = { id: owner };
  const cloud = vm.runInContext('new BHCloudStorage(user)', context);
  cloud.api = async (path, body) => {
    const id = path.split('/')[2];
    if (path.endsWith('/stage')) { stages.push(body.chunks.length); return server.stage(owner, id, body.job, body.chunks); }
    if (path.endsWith('/commit')) return server.commit(owner, id, body);
    throw Error('Unexpected API path');
  };
  const meta = { id: 'wtest', ver: 2, name: 'Adapter test', seed: 1, player: { pos: [0,100,0], inv: [] } };
  const chunk = () => ({ k: '0,0', b: new Uint16Array(98304), m: new Uint8Array(98304), bi: Array(256).fill('plains') });
  return { arena, owner, server, cloud, storage, meta, chunk, stages };
}
test('local storage open failure rejects visibly instead of hanging or showing an empty world list', async () => {
  const context = vm.createContext({ console: { warn() {} }, BH_I18N: { t: s => s } });
  vm.runInContext(readFileSync('webcraft/js/save.js', 'utf8'), context);
  vm.runInContext("IndexedDBStorage.open = async () => { throw Error('Storage unavailable'); }", context);
  await assert.rejects(vm.runInContext('IndexedDBStorage.listWorlds()', context), /Storage unavailable/);
});
test('incomplete collection is never published; unchanged chunks are not resent', async () => {
  const s = setup();
  try {
    await s.cloud.putWorld(s.meta);
    assert.equal((await s.cloud.commit('wtest')).pending, true);
    assert.throws(() => s.server.world(s.owner, 'wtest'), e => e.status === 404);
    await s.cloud.putChunks('wtest', [s.chunk()]); await s.cloud.commit('wtest', true);
    assert.equal(s.server.world(s.owner, 'wtest').revision, 1);
    await s.cloud.putWorld(s.meta); await s.cloud.putChunks('wtest', [s.chunk()]); await s.cloud.commit('wtest', true);
    assert.deepEqual(s.stages, [1]);
    assert.equal(s.server.world(s.owner, 'wtest').revision, 2);
  } finally { s.arena.close(); }
});
test('lost acknowledgment retains a durable batch, retry commits exactly once', async () => {
  const s = setup();
  try {
    const api = s.cloud.api; let lost = false;
    s.cloud.api = async (path, body) => { const result = await api(path, body); if (path.endsWith('/commit') && !lost) { lost = true; throw Error('Connection lost after SQLite commit'); } return result; };
    await s.cloud.putWorld(s.meta); await s.cloud.putChunks('wtest', [s.chunk()]);
    assert.equal((await s.cloud.commit('wtest', true)).pending, true);
    assert.ok(await s.storage.request('batches', 'get', s.storage.key(s.owner, 'wtest')));
    assert.equal(s.server.world(s.owner, 'wtest').revision, 1);
    assert.equal((await s.cloud.commit('wtest')).pending, false);
    assert.equal(s.server.world(s.owner, 'wtest').revision, 1);
    assert.equal((await s.storage.head(s.owner, 'wtest')).pending, false);
  } finally { s.arena.close(); }
});
test('edits arriving during an in-flight commit remain pending and survive the next commit', async () => {
  const s = setup();
  try {
    const api = s.cloud.api; let release, arrived;
    const gate = new Promise(resolve => { release = resolve; }), ready = new Promise(resolve => { arrived = resolve; });
    s.cloud.api = async (path, body) => { if (path.endsWith('/commit')) { arrived(); await gate; } return api(path, body); };
    await s.cloud.putWorld(s.meta); await s.cloud.putChunks('wtest', [s.chunk()]);
    const first = s.cloud.commit('wtest', true); await ready;
    await s.cloud.putWorld({ ...s.meta, name: 'Newer edit' }); const next = s.chunk(); next.b[0] = 17;
    await s.cloud.putChunks('wtest', [next]); release();
    assert.equal((await first).pending, true);
    assert.equal((await s.cloud.commit('wtest')).pending, true); // New collection has not finalized.
    await s.cloud.commit('wtest', true);
    assert.equal(s.server.world(s.owner, 'wtest').meta.name, 'Newer edit');
    const wire = s.server.chunks(s.owner, 'wtest', 2).chunks[0];
    assert.equal(Buffer.from(wire.b, 'base64').readUInt16LE(0), 17);
  } finally { s.arena.close(); }
});
