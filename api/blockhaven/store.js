import { randomUUID } from 'node:crypto';
import { checkedId, checkedMeta, packChunk, unpackChunk, fail } from './codec.js';

export class BlockhavenStore {
  constructor(arena) {
    this.arena = arena; this.db = arena.db;
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS bh_worlds(owner TEXT NOT NULL REFERENCES users(id),id TEXT NOT NULL,meta TEXT NOT NULL,revision INTEGER NOT NULL,updated INTEGER NOT NULL,PRIMARY KEY(owner,id));
      CREATE TABLE IF NOT EXISTS bh_chunks(owner TEXT NOT NULL,world TEXT NOT NULL,k TEXT NOT NULL,data BLOB NOT NULL,bi TEXT NOT NULL,hash TEXT NOT NULL,PRIMARY KEY(owner,world,k),FOREIGN KEY(owner,world) REFERENCES bh_worlds(owner,id) ON DELETE CASCADE);
      CREATE TABLE IF NOT EXISTS bh_staged(owner TEXT NOT NULL REFERENCES users(id),world TEXT NOT NULL,job TEXT NOT NULL,k TEXT NOT NULL,data BLOB NOT NULL,bi TEXT NOT NULL,hash TEXT NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(owner,world,job,k));
      CREATE TABLE IF NOT EXISTS bh_commits(owner TEXT NOT NULL,world TEXT NOT NULL,job TEXT NOT NULL,revision INTEGER NOT NULL,PRIMARY KEY(owner,world,job),FOREIGN KEY(owner,world) REFERENCES bh_worlds(owner,id) ON DELETE CASCADE);
      CREATE TABLE IF NOT EXISTS bh_backups(owner TEXT NOT NULL REFERENCES users(id),id TEXT NOT NULL,world TEXT NOT NULL,meta TEXT NOT NULL,revision INTEGER NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(owner,id));
      CREATE TABLE IF NOT EXISTS bh_backup_chunks(owner TEXT NOT NULL,backup TEXT NOT NULL,k TEXT NOT NULL,data BLOB NOT NULL,bi TEXT NOT NULL,hash TEXT NOT NULL,PRIMARY KEY(owner,backup,k),FOREIGN KEY(owner,backup) REFERENCES bh_backups(owner,id) ON DELETE CASCADE);
      CREATE INDEX IF NOT EXISTS bh_worlds_owner_updated ON bh_worlds(owner,updated DESC);
      CREATE INDEX IF NOT EXISTS bh_backups_world ON bh_backups(owner,world,created DESC);
      CREATE INDEX IF NOT EXISTS bh_staged_age ON bh_staged(created);
    `);
  }
  world(owner, id) {
    checkedId(id);
    const row = this.db.prepare('SELECT * FROM bh_worlds WHERE owner=? AND id=?').get(owner, id);
    if (!row) fail(404, 'Không tìm thấy thế giới của bạn.');
    return { meta: JSON.parse(row.meta), revision: row.revision };
  }
  list(owner) {
    // World menus do not need inventory, tile entities or plugin payloads.
    return this.db.prepare(`SELECT id,revision,json_extract(meta,'$.name') name,json_extract(meta,'$.seed') seed,
      json_extract(meta,'$.lastPlayed') lastPlayed,json_extract(meta,'$.player.mode') mode,
      json_extract(meta,'$.rules.difficulty') difficulty FROM bh_worlds WHERE owner=? ORDER BY updated DESC`).all(owner)
      .map(r => ({ revision: r.revision, meta: { id: r.id, ver: 2, name: r.name, seed: r.seed, lastPlayed: r.lastPlayed, player: { mode: r.mode }, rules: { difficulty: r.difficulty } } }));
  }
  chunks(owner, id, revision, after = '') {
    const current = this.world(owner, id);
    if (current.revision !== revision) fail(409, 'Thế giới đã thay đổi; hãy tải lại.');
    const rows = this.db.prepare('SELECT k,data,bi,hash FROM bh_chunks WHERE owner=? AND world=? AND k>? ORDER BY k LIMIT 8').all(owner, id, after);
    return { chunks: rows.map(unpackChunk), next: rows.length === 8 ? rows.at(-1).k : null, revision };
  }
  stage(owner, id, job, chunks) {
    checkedId(id); checkedId(job);
    if (!Array.isArray(chunks) || chunks.length > 8 || !chunks.length) fail(400, 'Mỗi đợt gửi từ 1 đến 8 chunk.');
    const packed = chunks.map(packChunk);
    this.arena.transaction(() => {
      this.db.prepare('DELETE FROM bh_staged WHERE created<?').run(Date.now() - 86400000);
      const stmt = this.db.prepare('INSERT OR REPLACE INTO bh_staged(owner,world,job,k,data,bi,hash,created) VALUES(?,?,?,?,?,?,?,?)');
      for (const c of packed) stmt.run(owner, id, job, c.k, c.data, c.bi, c.hash, Date.now());
    });
    return { staged: packed.length };
  }
  commit(owner, id, body) {
    checkedId(id); checkedId(body?.job);
    const meta = checkedMeta(body.meta, id), base = body.base;
    if (!Number.isSafeInteger(base) || base < 0 || !Number.isInteger(body.chunkCount) || body.chunkCount < 0 || body.chunkCount > 20000) fail(400, 'Phiên bản lưu không hợp lệ.');
    return this.arena.transaction(() => {
      const receipt = this.db.prepare('SELECT revision FROM bh_commits WHERE owner=? AND world=? AND job=?').get(owner, id, body.job);
      if (receipt) {
        this.db.prepare('DELETE FROM bh_staged WHERE owner=? AND world=? AND job=?').run(owner, id, body.job);
        return { revision: receipt.revision, duplicate: true };
      }
      const current = this.db.prepare('SELECT revision,meta FROM bh_worlds WHERE owner=? AND id=?').get(owner, id);
      if ((current?.revision ?? 0) !== base) fail(409, 'Có phiên khác đã lưu. Bản trên máy được giữ lại, không ghi đè máy chủ.');
      if (current && JSON.parse(current.meta).seed !== body.meta.seed) fail(400, 'Không được đổi hạt giống của thế giới đã có.');
      const count = this.db.prepare('SELECT COUNT(*) n FROM bh_staged WHERE owner=? AND world=? AND job=?').get(owner, id, body.job).n;
      if (count !== body.chunkCount) fail(409, 'Chưa gửi đủ chunk; dữ liệu máy chủ chưa thay đổi.');
      const revision = base + 1;
      this.db.prepare('INSERT INTO bh_worlds(owner,id,meta,revision,updated) VALUES(?,?,?,?,?) ON CONFLICT(owner,id) DO UPDATE SET meta=excluded.meta,revision=excluded.revision,updated=excluded.updated').run(owner, id, meta, revision, Date.now());
      this.db.prepare(`INSERT INTO bh_chunks(owner,world,k,data,bi,hash) SELECT owner,world,k,data,bi,hash FROM bh_staged WHERE owner=? AND world=? AND job=? AND true ON CONFLICT(owner,world,k) DO UPDATE SET data=excluded.data,bi=excluded.bi,hash=excluded.hash WHERE bh_chunks.hash<>excluded.hash`).run(owner, id, body.job);
      this.db.prepare('INSERT INTO bh_commits VALUES(?,?,?,?)').run(owner, id, body.job, revision);
      this.db.prepare('DELETE FROM bh_staged WHERE owner=? AND world=? AND job=?').run(owner, id, body.job);
      return { revision };
    });
  }
  backup(owner, id) {
    return this.arena.transaction(() => {
      const w = this.world(owner, id), backupId = randomUUID();
      this.db.prepare('INSERT INTO bh_backups VALUES(?,?,?,?,?,?)').run(owner, backupId, id, JSON.stringify(w.meta), w.revision, Date.now());
      this.db.prepare('INSERT INTO bh_backup_chunks SELECT owner,?,k,data,bi,hash FROM bh_chunks WHERE owner=? AND world=?').run(backupId, owner, id);
      return { id: backupId, revision: w.revision };
    });
  }
  backups(owner, id) { this.world(owner, id); return this.db.prepare('SELECT id,revision,created FROM bh_backups WHERE owner=? AND world=? ORDER BY created DESC').all(owner, id); }
  restore(owner, backupId) {
    checkedId(backupId);
    return this.arena.transaction(() => {
      const b = this.db.prepare('SELECT * FROM bh_backups WHERE owner=? AND id=?').get(owner, backupId);
      if (!b) fail(404, 'Không tìm thấy bản sao lưu.');
      const id = 'w' + randomUUID().replaceAll('-', ''), meta = { ...JSON.parse(b.meta), id, name: JSON.parse(b.meta).name.slice(0, 220) + ' (khôi phục)', lastPlayed: Date.now() };
      this.db.prepare('INSERT INTO bh_worlds VALUES(?,?,?,?,?)').run(owner, id, JSON.stringify(meta), 1, Date.now());
      this.db.prepare('INSERT INTO bh_chunks SELECT owner,?,k,data,bi,hash FROM bh_backup_chunks WHERE owner=? AND backup=?').run(id, owner, backupId);
      return { id, revision: 1 };
    });
  }
}
