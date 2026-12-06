import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import vm from 'node:vm';
import express from 'express';
import { ArenaStore } from '../arena/store.js';
import { installArena } from '../arena/server.js';
import { restoreCopy } from '../arena/backups.js';
import { backup } from 'node:sqlite';
import { BlockhavenStore } from './store.js';
import { CELLS, packChunk, unpackChunk } from './codec.js';

const meta = (id, seed = 123) => ({ id, ver: 2, name: 'Thế giới 世界', seed, player: { pos: [-1.5, 73, 19], inv: [{ id: 'diamond', n: 7, name: 'Tên riêng 世界' }, null], mode: 'creative', armor: [], effects: {} }, tiles: [['1,2,3', { items: [{ id: 'stone', n: 2 }] }]], dimTiles: { nether: [] }, feat: { custom: { unchanged: true } }, weather: { rain: 0 }, lastPlayed: 1 });
function chunk(k = '0,0', block = 0) {
  const b = Buffer.alloc(CELLS * 2), m = Buffer.alloc(CELLS); b.writeUInt16LE(block, 0); b.writeUInt16LE(65535, 196606); m[CELLS - 1] = 255;
  return { k, b: b.toString('base64'), m: m.toString('base64'), bi: Array(256).fill('plains') };
}
function setup(path = ':memory:') {
  const arena = new ArenaStore(path), store = new BlockhavenStore(arena);
  const owner = arena.register('bh_test_user', 'password123').user.id, other = arena.register('bh_test_other', 'password123').user.id;
  return { arena, store, owner, other };
}
test('little-endian TypedArray data, unknown IDs, biome and metadata round-trip without loss', () => {
  const input = chunk('nether:-1,2', 460), packed = packChunk(input), output = unpackChunk(packed);
  assert.deepEqual({ ...output, hash: undefined }, { ...input, hash: undefined });
  assert.throws(() => packChunk({ ...input, m: '' }));
  assert.throws(() => packChunk({ ...input, k: '../escape' }));
});
test('atomic staged save, optimistic conflict, idempotent retries, delta-only updates and account isolation', () => {
  const { arena, store, owner, other } = setup();
  try {
    store.stage(owner, 'w1', 'job1', [chunk(), chunk('nether:-1,2', 17)]);
    assert.throws(() => store.world(owner, 'w1'), e => e.status === 404);
    const body = { job: 'job1', base: 0, meta: meta('w1'), chunkCount: 2 };
    assert.deepEqual(store.commit(owner, 'w1', body), { revision: 1 });
    assert.deepEqual(store.world(owner, 'w1').meta, meta('w1'));
    assert.equal(store.list(owner)[0].meta.player.inv, undefined);
    assert.equal(store.list(owner)[0].meta.name, meta('w1').name);
    assert.equal(store.commit(owner, 'w1', body).duplicate, true);
    assert.throws(() => store.world(other, 'w1'), e => e.status === 404);
    store.stage(owner, 'w1', 'job2', [chunk('0,0', 0)]);
    store.commit(owner, 'w1', { ...body, job: 'job2', base: 1, chunkCount: 1 });
    assert.equal(store.chunks(owner, 'w1', 2).chunks.length, 2);
    assert.throws(() => store.commit(owner, 'w1', { ...body, job: 'stale', chunkCount: 0 }), e => e.status === 409);
    assert.throws(() => store.chunks(owner, 'w1', 1), e => e.status === 409);
    assert.throws(() => store.commit(owner, 'w1', { ...body, job: 'missing', base: 2, chunkCount: 1 }), e => e.status === 409);
    assert.equal(store.world(owner, 'w1').revision, 2);
  } finally { arena.close(); }
});
test('world restore creates a new world; SQLite backup survives restart with accounts, chunks and receipts', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'bh-storage-')), path = join(dir, 'source.sqlite');
  const { arena, store, owner, other } = setup(path);
  try {
    store.stage(owner, 'w1', 'job1', [chunk('0,0', 2)]);
    store.commit(owner, 'w1', { job: 'job1', base: 0, meta: meta('w1'), chunkCount: 1 });
    const snapshot = store.backup(owner, 'w1');
    assert.throws(() => store.restore(other, snapshot.id), e => e.status === 404);
    store.commit(owner, 'w1', { job: 'job2', base: 1, meta: { ...meta('w1'), name: 'Đã đổi tên' }, chunkCount: 0 });
    const restored = store.restore(owner, snapshot.id);
    assert.notEqual(restored.id, 'w1'); assert.equal(store.world(owner, 'w1').meta.name, 'Đã đổi tên');
    assert.deepEqual(store.chunks(owner, restored.id, 1).chunks[0].b, chunk('0,0', 2).b);
    await backup(arena.db, join(dir, 'backup.sqlite'));
    await restoreCopy(join(dir, 'backup.sqlite'), join(dir, 'restored.sqlite'));
    await assert.rejects(() => restoreCopy(path, path));
    const reopened = new ArenaStore(join(dir, 'restored.sqlite'));
    try { assert.equal(new BlockhavenStore(reopened).world(owner, 'w1').revision, 2); assert.equal(reopened.db.prepare('SELECT COUNT(*) n FROM users').get().n, 2); }
    finally { reopened.close(); }
  } finally { arena.close(); rmSync(dir, { recursive: true, force: true }); }
});
test('SHA fallback and browser codec match native hashes including LAN HTTP paths', async () => {
  const context = vm.createContext({ TextEncoder, Uint8Array, Uint16Array, Uint32Array, DataView, crypto: { getRandomValues: a => { a.fill(3); return a; } }, btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary') });
  for (const file of ['sha256.js', 'codec.js']) vm.runInContext(readFileSync(new URL('../../webcraft/js/storage/' + file, import.meta.url), 'utf8'), context);
  for (const length of [0, 3, 55, 56, 64, 294912]) {
    context.bytes = new Uint8Array(length).fill(33);
    assert.equal(vm.runInContext('BHSHA256(bytes)', context), createHash('sha256').update(context.bytes).digest('hex'));
  }
  context.c = { k: '0,0', b: new Uint16Array(CELLS).fill(65535), m: new Uint8Array(CELLS).fill(255), bi: Array(256).fill('plains') };
  const encoded = vm.runInContext('BHChunkCodec.encode(c)', context);
  assert.equal(await vm.runInContext('BHChunkCodec.hash(c)', context), packChunk(encoded).hash);
  assert.match(vm.runInContext('BHChunkCodec.uuid()', context), /^[a-f0-9-]{36}$/);
});
test('HTTP reuses registration/login; rejects unauthenticated, CSRF, switched account and another owner', async t => {
  const app = express(), server = createServer(app), runtime = installArena(app, server, { dbPath: ':memory:' });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => runtime.close()); const base = 'http://127.0.0.1:' + server.address().port;
  const request = async (path, body, headers = {}) => {
    const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'X-Arena-Request': '1', ...headers }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], data: await r.json() };
  };
  assert.equal((await request('/api/blockhaven/worlds')).status, 401);
  const a = await request('/api/arena/auth/register', { username: 'bh_http_a', password: 'password123' });
  assert.equal(a.status, 200); const h = { Cookie: a.cookie, 'X-BH-Owner': a.data.user.id };
  const body = { job: randomUUID(), base: 0, meta: meta('whttp'), chunkCount: 0 };
  assert.equal((await request('/api/blockhaven/worlds/whttp/commit', body, h)).status, 200);
  assert.equal((await request('/api/blockhaven/worlds', null, h)).data.worlds.length, 1);
  assert.equal((await request('/api/blockhaven/worlds/whttp/commit', body, { ...h, Origin: 'https://evil.example' })).status, 403);
  assert.equal((await request('/api/blockhaven/worlds', null, { ...h, 'X-BH-Owner': 'other' })).status, 403);
  const b = await request('/api/arena/auth/register', { username: 'bh_http_b', password: 'password123' });
  assert.equal((await request('/api/blockhaven/worlds/whttp', null, { Cookie: b.cookie, 'X-BH-Owner': b.data.user.id })).status, 404);
  const login = await request('/api/arena/auth/login', { username: 'bh_http_a', password: 'password123' }); assert.equal(login.status, 200);
  assert.equal((await fetch(base + '/blockhaven/')).status, 200);
  assert.equal((await fetch(base + '/blockhaven/.git/config')).status, 404);
});
