async (page) => {
  const context = await page.context().browser().newContext({ viewport: { width: 1280, height: 800 } });
  const p = await context.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message));
  try {
    await p.goto('http://127.0.0.1:5187/blockhaven/'); await p.getByRole('button', { name: 'Chơi đơn', exact: true }).waitFor();
    // Temporary legacy IndexedDB fixtures; no real user data is read or changed.
    await p.evaluate(async () => {
      await IndexedDBStorage.putWorld({ id: 'legacy_v1_fixture', ver: 1, name: 'Legacy giữ nguyên', seed: 1, legacy: { untouched: true } });
      const meta = { id: 'local_v2_fixture', ver: 2, name: 'QA save cũ giữ nguyên', seed: 12345, time: 1000, lastPlayed: 1, rules: { keepInventory: false, difficulty: 'normal', cheats: true }, player: { pos: [30, 146, 54], yaw: 0, pitch: 0, mode: 'creative', health: 20, food: 20, sat: 5, xp: 0, level: 0, inv: [{ id: 'diamond', n: 7, name: 'Tên riêng 世界' }, ...Array(35).fill(null)], sel: 0, spawn: [30,146,54], flying: false, armor: Array(4).fill(null), effects: {}, absorb: 0, dim: 'overworld' }, tiles: [], dimTiles: {}, feat: { future: { preserved: true } }, stats: {} };
      await IndexedDBStorage.putWorld(meta);
      const b = new Uint16Array(16*16*384), m = new Uint8Array(b.length); b[0] = 65535; m[0] = 255;
      await IndexedDBStorage.putChunks(meta.id, [{ k: 'nether:999,999', b, m, bi: Array(256).fill('plains') }]);
    });
    await p.getByRole('button', { name: 'Chơi đơn', exact: true }).click();
    if (await p.getByText('Legacy giữ nguyên', { exact: true }).count()) throw Error('Legacy save offered to incompatible engine');
    await p.getByRole('button', { name: 'Tài khoản và lưu thế giới', exact: true }).click();
    await p.getByRole('textbox', { name: 'Tên đăng nhập', exact: true }).fill('bh_local_' + Date.now());
    await p.getByLabel('Mật khẩu (ít nhất 8 ký tự)', { exact: true }).fill('qa-password-123');
    await p.getByRole('button', { name: 'Đăng ký', exact: true }).click();
    await p.getByText(/Đã đăng nhập:/).waitFor();
    await p.getByRole('button', { name: 'Lưu cục bộ trên máy', exact: true }).click();
    await p.getByText('QA save cũ giữ nguyên', { exact: true }).click();
    await p.getByRole('button', { name: 'Lưu bản sao lên máy chủ', exact: true }).click();
    await p.getByRole('alert').filter({ hasText: 'Bản gốc trên máy vẫn được giữ' }).waitFor();
    const report = await p.evaluate(async () => {
      const original = await IndexedDBStorage.getWorld('local_v2_fixture'), legacy = await IndexedDBStorage.getWorld('legacy_v1_fixture');
      const summary = (await BHStorage.cloud.api('/worlds')).worlds.find(w => w.meta.name === original.name);
      const remote = await BHStorage.cloud.api('/worlds/' + summary.meta.id);
      const rows = await BHStorage.cloud.api('/worlds/' + remote.meta.id + '/chunks?revision=' + remote.revision);
      const chunk = BHChunkCodec.decode(rows.chunks[0]);
      return { originalId: original.id, remoteId: remote.meta.id, seed: remote.meta.seed, customName: remote.meta.player.inv[0].name, plugin: remote.meta.feat.future, legacyRetained: legacy.ver === 1 && legacy.legacy.untouched, localChunks: (await IndexedDBStorage.getChunks(original.id)).size, serverChunks: rows.chunks.length, block: chunk.b[0], metadata: chunk.m[0] };
    });
    if (report.originalId === report.remoteId || !report.legacyRetained || report.block !== 65535 || report.metadata !== 255 || report.customName !== 'Tên riêng 世界' || !report.plugin.preserved || report.localChunks !== 1 || report.serverChunks !== 1) throw Error(JSON.stringify(report));
    await p.screenshot({ path: 'qa/webcraft/storage-local-copy.png' });
    if (errors.length) throw Error(errors.join('\n')); return { ...report, pageErrors: errors };
  } finally { await context.close(); }
}
