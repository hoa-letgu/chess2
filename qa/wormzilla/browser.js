async page=>{
  const checks=[],errors=[];const check=(name,pass)=>{checks.push({name,pass:!!pass});if(!pass)throw Error(name);};
  const context=await page.context().browser().newContext({viewport:{width:390,height:844}}),b=await context.newPage();
  for(const p of [page,b])p.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:1440,height:1000});
  const login=async(p,name)=>{await p.context().clearCookies();await p.goto('http://127.0.0.1:5188/');await p.getByRole('button',{name:'Chơi WORMZILLA.IO',exact:true}).click();await p.getByLabel('Tên đăng nhập',{exact:true}).fill(name);await p.getByLabel('Mật khẩu',{exact:true}).fill('Qa_Worm_12345');await p.getByRole('button',{name:'Đăng nhập để chơi',exact:true}).click();await p.waitForFunction(()=>!document.querySelector('.wz-primary')?.disabled);};
  await login(page,'worm_qa1');check('Lobby launches new game with shared login',true);
  await page.screenshot({path:'qa/wormzilla/menu-desktop.png'});
  await login(b,'worm_qa2');check('Mobile menu fits viewport',await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await b.screenshot({path:'qa/wormzilla/menu-mobile.png'});
  for(const p of [page,b]){await p.getByLabel('Mã phòng WORMZILLA').fill('QA-TWO');await p.getByRole('button',{name:'VÀO ĐẤU TRƯỜNG',exact:true}).click();await p.locator('[data-phase="playing"]').waitFor();}
  await Promise.all([page.locator('.wz-ranking>div').nth(1).waitFor(),b.locator('.wz-ranking>div').nth(1).waitFor()]);
  check('Two isolated accounts see each other',await page.locator('.wz-ranking').innerText().then(t=>t.includes('worm_qa1')&&t.includes('worm_qa2'))&&await b.locator('.wz-ranking').innerText().then(t=>t.includes('worm_qa1')&&t.includes('worm_qa2')));
  const old=await page.locator('.wz-minimap i').first().getAttribute('style');await page.keyboard.press('ArrowRight');await page.waitForFunction(old=>document.querySelector('.wz-minimap i')?.getAttribute('style')!==old,old);check('Live position changes after steering',true);
  const stick=b.getByRole('button',{name:'Cần điều hướng; cũng có thể dùng phím mũi tên'});const r=await stick.boundingBox();await b.mouse.move(r.x+50,r.y+50);await b.mouse.down();await b.mouse.move(r.x+10,r.y+50);await b.mouse.up();
  const boost=b.getByRole('button',{name:'Giữ để tăng tốc'});await boost.dispatchEvent('pointerdown',{pointerId:1});await boost.dispatchEvent('pointerup',{pointerId:1});
  check('Mobile touch controls visible',await stick.isVisible()&&await boost.isVisible());
  await page.screenshot({path:'qa/wormzilla/arena-desktop.png'});await b.screenshot({path:'qa/wormzilla/arena-mobile.png'});
  check('Online phone has no horizontal overflow',await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('[data-phase="dead"]').waitFor({timeout:35000});check('Server collision ends the run',true);await page.screenshot({path:'qa/wormzilla/result-desktop.png'});
  await page.getByRole('button',{name:'COMEBACK NGAY',exact:true}).click();await page.locator('[data-phase="playing"]').waitFor();check('Respawn works in the same online room',true);
  await page.getByRole('button',{name:'Rời đấu trường',exact:true}).click();await page.locator('[data-phase="menu"]').waitFor();check('Leave returns to menu',true);
  await page.getByRole('button',{name:'Sảnh game',exact:true}).click();await page.getByRole('button',{name:'Chơi WORMZILLA.IO',exact:true}).waitFor();check('Back navigation returns to game library',true);
  await context.close();check('No application runtime errors',errors.length===0);await page.evaluate(data=>window.__wormQA=data,{checks,errors});return {checks,errors};
}
