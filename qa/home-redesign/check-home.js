async page => {
  const base = 'http://127.0.0.1:5187/';
  const checks = [];
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const check = (name, value) => { checks.push({ name, pass: !!value }); if (!value) throw Error(name); };
  const cards = () => page.locator('.arena-game-card');
  await page.goto(base);
  await page.evaluate(() => { localStorage.removeItem('arena-favorites'); sessionStorage.removeItem('arena-game'); });
  await page.reload();
  await cards().nth(12).waitFor();
  await page.evaluate(() => document.fonts.ready);
  check('13 available games', await cards().count() === 13);
  for (const width of [1440, 1024, 820, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width >= 1000 ? 1000 : 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    const layout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
      controls: [...document.querySelectorAll('.rail-link,.lobby-wallet,.library-filters button,.game-card-favorite')].every(el => el.getBoundingClientRect().height >= 44),
      wallet: (() => { const el = document.querySelector('.lobby-wallet'); const b = el.getBoundingClientRect(); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest('button') === el; })(),
    }));
    check(`No horizontal overflow at ${width}`, !layout.overflow);
    check(`44px controls at ${width}`, layout.controls);
    check(`Account button reachable at ${width}`, layout.wallet);
    await page.screenshot({ path: `qa/home-redesign/home-${width}.png`, animations: 'disabled' });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  const search = page.getByRole('searchbox', { name: 'Tìm trò chơi' });
  await search.fill('co tuong');
  check('Vietnamese accent-insensitive search', await cards().count() === 1 && await cards().first().getByRole('heading').innerText() === 'Cờ tướng');
  check('Search reflected in URL', new URL(page.url()).searchParams.get('q') === 'co tuong');
  await search.fill('zzzzzz');
  await page.getByRole('heading', { name: 'Chưa tìm thấy trò chơi' }).waitFor();
  check('Empty search state', await cards().count() === 0);
  await page.getByRole('button', { name: 'Xem tất cả trò chơi' }).click();
  for (const [title, count] of [['Chiến thuật',9],['Dân gian Việt',2],['Giải trí',2],['Tất cả',13]]) {
    await page.getByRole('button', { name: title, exact: true }).click();
    check(`Category ${title}`, await cards().count() === count);
  }
  await page.getByRole('button', { name: 'Yêu thích Cờ vua', exact: true }).click();
  check('Favorite action does not open game dialog', !await page.getByRole('dialog').count());
  await page.locator('.rail-navigation').getByRole('button', { name: /Yêu thích/ }).click();
  check('Favorites filter', await cards().count() === 1);
  await page.reload();
  await cards().first().waitFor();
  check('Favorites persist across reload', await cards().count() === 1 && await page.getByRole('button', { name: 'Bỏ yêu thích Cờ vua', exact: true }).count() === 1);
  await page.getByRole('button', { name: 'Bỏ yêu thích Cờ vua', exact: true }).click();
  await page.getByRole('heading', { name: 'Lưu bàn cờ bạn thích' }).waitFor();
  check('Empty favorites state', !await cards().count());
  await page.getByRole('button', { name: 'Xem tất cả trò chơi' }).click();
  const names = await page.locator('.game-card-copy h3').allTextContents();
  for (const name of names) {
    await page.getByRole('button', { name: `Chơi ${name}`, exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    check(`${name}: bot and online entries`, await dialog.getByRole('button').count() === 3 && await dialog.getByRole('button').first().isEnabled());
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
  }
  await page.evaluate(() => window.scrollTo(0,0));
  await page.locator('.rail-navigation').getByRole('button', { name: 'Luyện cùng bot', exact: true }).click();
  await page.locator('.game-session').waitFor();
  check('Practice navigation opens game directly', !await page.getByRole('dialog').count());
  await page.getByRole('button', { name: /Sảnh game/ }).first().click();
  await cards().first().waitFor();
  await page.getByRole('button', { name: 'Vào sảnh online', exact: true }).click();
  await page.locator('.coin-auth').waitFor();
  check('Online navigation opens room lobby', await page.locator('.coin-auth').count() === 1);
  await page.goto(base);
  await page.evaluate(() => sessionStorage.removeItem('arena-game'));
  await page.reload();
  await cards().first().waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: /Tài khoản & ví xu/ }).click();
  await page.locator('.coin-auth').waitFor();
  check('Mobile account and wallet entry', await page.locator('.coin-auth').count() === 1);
  await page.goto(base);
  await page.evaluate(() => sessionStorage.removeItem('arena-game'));
  await page.reload();
  await cards().first().waitFor();
  await page.getByRole('link', { name: 'Quản trị', exact: true }).last().click();
  await page.getByText('Đăng nhập quản trị', { exact: false }).first().waitFor();
  check('Admin login entry preserved', page.url().includes('#admin'));
  await page.goto(base);
  await cards().first().waitFor();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.keyboard.press('Tab');
  check('Skip link first in keyboard order', await page.locator('.lobby-skip').evaluate(el => el === document.activeElement));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  check('Reduced motion supported', await page.locator('.arena-hero').evaluate(el => getComputedStyle(el).animationName === 'none'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('.arena-footer').scrollIntoViewIfNeeded();
  await page.evaluate(() => Promise.all([...document.images].map(img => img.decode().catch(() => {}))));
  check('No broken images', await page.evaluate(() => [...document.images].every(img => img.naturalWidth > 0)));
  check('No application runtime errors', errors.length === 0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'qa/home-redesign/home-desktop-full.png', fullPage: true, animations: 'disabled' });
  await page.evaluate(data => { window.__homeQA = data; }, { checks, errors });
  return { checks, errors };
}
