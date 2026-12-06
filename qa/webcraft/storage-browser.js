async (page) => {
  const browser = page.context().browser(), contexts = [], errors = [], report = {};
  const base = 'http://127.0.0.1:5187/blockhaven/';
  const username = 'bh_qa_' + Date.now(), password = 'qa-password-123', name = 'QA lưu máy chủ ' + Date.now();
  const assert = (ok, message) => { if (!ok) throw Error(message); };
  async function fresh() {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } }); contexts.push(context);
    const p = await context.newPage(); p.on('pageerror', e => errors.push(e.message)); return p;
  }
  async function account(p, action) {
    await p.goto(base); await p.getByRole('button', { name: 'Tài khoản và lưu thế giới', exact: true }).click();
    await p.getByRole('textbox', { name: 'Tên đăng nhập', exact: true }).fill(username);
    await p.getByLabel('Mật khẩu (ít nhất 8 ký tự)', { exact: true }).fill(password);
    await p.getByRole('button', { name: action, exact: true }).click();
    await p.getByText('Đã đăng nhập: ' + username, { exact: true }).waitFor();
    await p.getByRole('button', { name: 'Thế giới trên máy chủ', exact: true }).click();
  }
  async function open(p) {
    await p.getByText(name, { exact: true }).click(); await p.getByRole('button', { name: 'Vào thế giới đã chọn', exact: true }).click();
    await p.locator('#hud').waitFor({ state: 'visible' });
  }
  async function command(p, text) {
    await p.bringToFront();
    const resume = p.getByRole('button', { name: 'Trở lại trò chơi', exact: true });
    if (await resume.isVisible()) await resume.click();
    await p.keyboard.press('t'); await p.locator('#chatinput').fill(text); await p.keyboard.press('Enter');
  }
  async function lock(p) {
    await p.bringToFront();
    if (await p.evaluate(() => !!document.pointerLockElement)) return;
    const resume = p.getByRole('button', { name: 'Trở lại trò chơi', exact: true });
    if (await resume.isVisible()) await resume.click();
    else await p.locator('#game canvas').click({ position: { x: 640, y: 400 } });
    await p.waitForFunction(() => !!document.pointerLockElement);
  }
  async function pauseAndSave(p, expected = 'Đã lưu trên máy chủ') {
    await lock(p);
    const response = p.waitForResponse(r => r.url().endsWith('/commit') && r.request().method() === 'POST');
    await p.evaluate(() => document.exitPointerLock());
    const r = await response;
    await p.locator('#bh-save-status').filter({ hasText: expected }).waitFor(); return r.status();
  }
  async function aimAtGround(p) {
    await p.mouse.move(640, 400);
    for (let i = 0; i < 3; i++) {
      const view = await p.evaluate(() => ({ yaw: game.player.yaw, pitch: game.player.pitch, sensitivity: game.settings.sens * 0.0035 }));
      const yaw = Math.atan2(Math.sin(view.yaw), Math.cos(view.yaw));
      await p.mouse.move(640 + yaw / view.sensitivity, 400 + (0.7 - view.pitch) / view.sensitivity, { steps: 8 });
      await p.waitForTimeout(100);
      if (await p.evaluate(() => !!game.player.target().block)) return;
      await p.mouse.move(640, 400);
    }
  }
  async function titleAndList(p) {
    await p.getByRole('button', { name: 'Lưu và về màn hình chính', exact: true }).click();
    await p.getByRole('button', { name: 'Chơi đơn', exact: true }).click();
  }
  try {
    const a = await fresh(); await account(a, 'Đăng ký');
    await a.getByRole('button', { name: 'Tạo thế giới mới', exact: true }).click();
    await a.getByRole('textbox', { name: 'Tên thế giới', exact: true }).fill(name);
    await a.getByRole('button', { name: 'Chế độ chơi: Sinh tồn', exact: true }).click();
    await a.getByRole('button', { name: 'Thêm tùy chọn thế giới…', exact: true }).click();
    await a.getByRole('textbox', { name: 'Hạt giống tạo thế giới', exact: true }).fill('12345');
    await a.getByRole('combobox', { name: 'Quần xã xuất hiện', exact: true }).selectOption('plains');
    await a.getByRole('button', { name: 'Tạo thế giới mới', exact: true }).click();
    await a.locator('#hud').waitFor({ state: 'visible' }); await a.locator('#bh-save-status').filter({ hasText: 'Đã lưu trên máy chủ' }).waitFor();
    await command(a, '/give stone 64'); await lock(a); await aimAtGround(a);
    const before = await a.evaluate(() => game.player.target().block);
    assert(before, 'No block target for building');
    const replaceable = await a.evaluate(id => BLOCKS[id].replaceable, before.id);
    const built = [before.x + (replaceable ? 0 : before.n[0]), before.y + (replaceable ? 0 : before.n[1]), before.z + (replaceable ? 0 : before.n[2])];
    await a.mouse.down({ button: 'right' }); await a.waitForTimeout(160); await a.mouse.up({ button: 'right' });
    assert(await a.evaluate(p => game.world.getBlock(...p) === B.stone, built), 'Normal UI did not place stone');
    await a.keyboard.down('a'); await a.waitForTimeout(450); await a.keyboard.up('a');
    await aimAtGround(a);
    const dig = await a.evaluate(() => game.player.target().block); assert(dig, 'No block target for mining');
    const dug = [dig.x, dig.y, dig.z]; assert(dug.join() !== built.join(), 'Mining target overlaps placed block');
    await a.mouse.down({ button: 'left' }); await a.waitForTimeout(160); await a.mouse.up({ button: 'left' });
    assert(await a.evaluate(p => game.world.getBlock(...p) === 0, dug), 'Normal UI did not mine block');
    await pauseAndSave(a);
    report.initial = await a.evaluate(() => ({ id: game.worldMeta.id, seed: game.worldMeta.seed, position: [game.player.pos.x, game.player.pos.y, game.player.pos.z], inv: game.player.inventory.slots }));
    report.blocks = { built, dug };
    await titleAndList(a); await a.getByText(name, { exact: true }).click();
    await a.getByRole('button', { name: 'Tạo bản sao lưu', exact: true }).click();
    await a.getByRole('alert').filter({ hasText: 'Đã sao lưu thế giới' }).waitFor();
    await a.getByRole('button', { name: 'Sao lưu và khôi phục', exact: true }).click();
    await a.getByRole('button', { name: 'Khôi phục thành thế giới mới', exact: true }).first().click();
    await a.getByRole('alert').filter({ hasText: 'Đã khôi phục thành thế giới mới' }).waitFor();
    assert(await a.getByText(name + ' (khôi phục)', { exact: true }).isVisible(), 'Restored copy missing'); report.restoreCopy = true;
    await a.screenshot({ path: 'qa/webcraft/storage-worlds.png' });
    await open(a);
    const loaded = await a.evaluate(({ built, dug }) => ({ built: game.world.getBlock(...built), stone: B.stone, dug: game.world.getBlock(...dug), inv: game.player.inventory.slots, position: [game.player.pos.x, game.player.pos.y, game.player.pos.z] }), { built, dug });
    assert(loaded.built === loaded.stone && loaded.dug === 0, 'Blocks were lost on server reload');
    assert(JSON.stringify(loaded.inv) === JSON.stringify(report.initial.inv), 'Inventory changed on reload'); report.loaded = loaded;
    await a.context().setOffline(true); await command(a, '/give diamond 7'); await lock(a);
    await a.evaluate(() => document.exitPointerLock());
    await a.locator('#bh-save-status').filter({ hasText: 'Dữ liệu chờ được giữ trên máy' }).waitFor({ timeout: 26000 });
    report.offline = await a.evaluate(async () => ({ pending: (await BHCache.head(BHStorage.user.id, game.worldMeta.id)).pending, batch: !!await BHCache.request('batches', 'get', BHCache.key(BHStorage.user.id, game.worldMeta.id)) }));
    assert(report.offline.pending && report.offline.batch, 'Offline batch not durable');
    await a.context().setOffline(false);
    await a.locator('#bh-save-status').filter({ hasText: 'Đã lưu trên máy chủ' }).waitFor({ timeout: 26000 }); report.reconnected = true;
    await titleAndList(a); await open(a);
    assert(await a.evaluate(() => game.player.inventory.slots.some(s => s?.id === 'diamond' && s.n === 7)), 'Offline inventory not saved');
    await pauseAndSave(a);
    const b = await fresh(); await account(b, 'Đăng nhập'); await open(b);
    await pauseAndSave(b);
    const c = await fresh(); await account(c, 'Đăng nhập'); await open(c);
    await command(c, '/tp 10 180 10'); await pauseAndSave(c);
    await b.bringToFront(); await command(b, '/tp 20 140 20');
    const status = await pauseAndSave(b, 'Có phiên khác đã lưu'); assert(status === 409, 'Expected revision conflict');
    await titleAndList(b); await b.getByText(name, { exact: true }).click();
    await b.getByRole('button', { name: 'Sao chép cache về cục bộ', exact: true }).click();
    await b.getByRole('alert').filter({ hasText: 'Đã tạo bản cục bộ riêng' }).waitFor();
    report.conflict = await b.evaluate(async () => {
      const worlds = await IndexedDBStorage.listWorlds();
      const copy = worlds.find(w => w.name.endsWith('(bản trên máy)'));
      return { keptLocalCopy: !!copy, position: copy?.player.pos, pending: (await BHCache.heads(BHStorage.user.id)).some(h => h.pending) };
    }); assert(report.conflict.keptLocalCopy && report.conflict.pending, 'Conflicting draft was lost');
    await b.screenshot({ path: 'qa/webcraft/storage-conflict.png' });
    await b.getByRole('button', { name: 'Giữ bản cục bộ rồi tải lại máy chủ', exact: true }).click();
    await b.getByRole('alert').filter({ hasText: 'Bạn có thể mở lại bản chính trên máy chủ' }).waitFor();
    await open(b);
    report.resolved = await b.evaluate(async () => ({ x: game.player.pos.x, pending: (await BHCache.head(BHStorage.user.id, game.worldMeta.id)).pending }));
    assert(report.resolved.x === 10 && !report.resolved.pending, 'Conflict resolution overwrote server or could not reopen world');
    report.pageErrors = errors; assert(!errors.length, errors.join('\n'));
    return report;
  } catch (error) { throw Error(error.message + '\nProgress: ' + JSON.stringify(report)); }
  finally { for (const context of contexts) await context.close(); }
}
