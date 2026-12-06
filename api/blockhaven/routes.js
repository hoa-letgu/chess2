import express from 'express';
import { fileURLToPath } from 'node:url';
import { BlockhavenStore } from './store.js';
import { installMapImporter } from './importer/routes.js';
import {installCommunity} from './community/routes.js';
import {installMobileAuth,mobileUser,mobileCors,mobileOrigin} from './mobile-auth.js';

export function installBlockhaven(app, arena, sameOrigin, options={}) {
  const worlds = new BlockhavenStore(arena), router = express.Router();
  installMobileAuth(app,arena);
  installCommunity(app,arena,worlds,options);
  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const native=mobileOrigin(req);if(native){mobileCors(req,res);if(req.method==='OPTIONS')return res.sendStatus(204);}
    if ((!native&&!sameOrigin(req)) || (req.method !== 'GET' && req.headers['x-arena-request'] !== '1')) return res.status(403).json({ error: 'Nguồn yêu cầu không hợp lệ.' });
    const token = /(?:^|;\s*)arena_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie ?? '')?.[1];
    const user = native?mobileUser(arena,req):arena.authenticate(token);
    if (!user) return res.status(401).json({ error: 'Vui lòng đăng nhập lại. Dữ liệu chờ đồng bộ vẫn được giữ trên máy.' });
    if (req.headers['x-bh-owner'] !== user.id) return res.status(403).json({ error: 'Tài khoản đã thay đổi; không thể đồng bộ sang tài khoản khác.' });
    req.bhOwner = user.id; next();
  });
  router.use(express.json({ limit: '8mb' }));
  const wrap = fn => (req, res, next) => { try { res.json(fn(req)); } catch (e) { next(e); } };
  router.get('/worlds', wrap(req => ({ worlds: worlds.list(req.bhOwner) })));
  router.get('/worlds/:id', wrap(req => worlds.world(req.bhOwner, req.params.id)));
  router.get('/worlds/:id/chunks', wrap(req => worlds.chunks(req.bhOwner, req.params.id, Number(req.query.revision), String(req.query.after ?? ''))));
  router.post('/worlds/:id/stage', wrap(req => worlds.stage(req.bhOwner, req.params.id, req.body?.job, req.body?.chunks)));
  router.post('/worlds/:id/commit', wrap(req => worlds.commit(req.bhOwner, req.params.id, req.body)));
  router.get('/worlds/:id/backups', wrap(req => ({ backups: worlds.backups(req.bhOwner, req.params.id) })));
  router.post('/worlds/:id/backups', wrap(req => worlds.backup(req.bhOwner, req.params.id)));
  router.post('/backups/:id/restore', wrap(req => worlds.restore(req.bhOwner, req.params.id)));
  installMapImporter(router, arena, worlds);
  router.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.status ?? 500;
    if (status === 500) console.error('Blockhaven storage:', error);
    res.status(status).json({ error: status === 500 ? 'Không thể lưu vào máy chủ. Bản chờ đồng bộ được giữ trên máy.' : error.type === 'entity.too.large' ? 'Dữ liệu vượt giới hạn mỗi đợt gửi.' : error.message });
  });
  app.use('/api/blockhaven', router);
  // Public format documentation/schema: no account, world, token or private DB is exposed.
  app.get('/blockhaven/map-format/MAP_FORMAT_SPEC.md',(req,res)=>res.type('text/markdown').sendFile(fileURLToPath(new URL('../../MAP_FORMAT_SPEC.md',import.meta.url))));
  app.get('/blockhaven', (req, res, next) => req.path.endsWith('/') ? next() : res.redirect(302, '/blockhaven/'));
  app.use('/blockhaven/', express.static(fileURLToPath(new URL('../../webcraft/', import.meta.url)), { dotfiles: 'deny', maxAge: 0, setHeaders: res => { res.set('X-Content-Type-Options', 'nosniff'); res.set('Cache-Control', 'no-store'); } }));
  return worlds;
}
