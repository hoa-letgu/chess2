async page => {
  const base='http://127.0.0.1:5187/';
  const checks=[],errors=[];
  const check=(name,value)=>{checks.push({name,pass:!!value});if(!value)throw Error(name);};
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().clearCookies();
  await page.goto(base);
  await page.evaluate(()=>sessionStorage.removeItem('arena-game'));
  await page.reload();
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('.arena-game-card').nth(12).waitFor();
  await page.getByRole('button',{name:'Luật chơi',exact:true}).click();
  let dialog=page.getByRole('dialog').last();
  check('Rulebook has 13 games',await dialog.locator('select option').count()===13);
  for(const id of ['chess','xiangqi','go','gomoku','ludo','oanquan','cochem','coup','tycoon','shogi','checkers','othello','cothe']){
    await dialog.getByLabel('Chọn trò chơi').selectOption(id);
    check('Published rules '+id,(await dialog.innerText()).includes('Giới hạn cần biết'));
  }
  await dialog.getByLabel('Chọn trò chơi').selectOption('go');
  check('Go limitations disclosed',(await dialog.innerText()).includes('Chưa có bước hai bên đánh dấu'));
  await page.screenshot({path:'qa/completion/rules-desktop.png',animations:'disabled'});
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>[...document.querySelectorAll('[role=dialog]')].every(el=>{const r=el.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth&&r.height<=innerHeight;}));
  check('Rulebook fits phone',await dialog.evaluate(el=>{const r=el.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth&&r.height<=innerHeight;}));
  await page.screenshot({path:'qa/completion/rules-mobile.png',animations:'disabled'});
  await page.keyboard.press('Escape');
  await page.setViewportSize({width:1440,height:1000});
  await page.getByRole('button',{name:'Tài khoản & ví xu'}).click();
  await page.getByLabel('Tên đăng nhập',{exact:true}).fill('qa_player_a');
  await page.getByLabel('Mật khẩu',{exact:true}).fill('Qa_Recovered_12345');
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await page.getByRole('button',{name:'Hồ sơ & lịch sử đấu'}).waitFor();
  check('Account profile entry',true);
  await page.getByRole('button',{name:'Hồ sơ & lịch sử đấu'}).click();
  dialog=page.getByRole('dialog').last();
  await dialog.getByLabel('Tên hiển thị').fill('Kỳ thủ kiểm thử');
  await dialog.getByLabel('Giới thiệu').fill('Hồ sơ thử nghiệm, không phải dữ liệu thật.');
  await dialog.getByRole('button',{name:'Lưu hồ sơ',exact:true}).click();
  await dialog.getByText('Đã lưu hồ sơ. Tên đăng nhập không thay đổi.').waitFor();
  check('Profile editing works',true);
  await dialog.getByRole('button',{name:'Lịch sử & xem lại'}).click();
  await dialog.locator('article.player-session').nth(12).waitFor();
  check('13 seeded online games in history',await dialog.locator('article.player-session').count()>=13);
  let actions=0;page.on('request',r=>{if(r.method()==='POST'&&/\/rooms\/[^/]+\/action/.test(r.url()))actions++;});
  const gameNames={chess:'Cờ vua',xiangqi:'Cờ tướng',go:'Cờ vây',gomoku:'Cờ caro',ludo:'Cờ cá ngựa',oanquan:'Ô ăn quan',cochem:'Cờ chém',coup:'Cờ úp',tycoon:'Cờ tỷ phú',shogi:'Shogi',checkers:'Cờ Đam',othello:'Othello',cothe:'Cờ thế'};
  for(const [id,title] of Object.entries(gameNames)){
    await dialog.getByRole('combobox',{name:'Trò chơi',exact:true}).selectOption(id);
    await page.waitForFunction(title=>{const rows=document.querySelectorAll('.player-dialog:not(.replay-dialog) article.player-session');return rows.length>=1&&rows[0].textContent.includes(title);},title);
    await dialog.getByRole('button',{name:'Xem lại ván',exact:true}).last().click();
    const replay=page.getByRole('dialog').last();
    await replay.getByRole('region',{name:'Xem lại ván đấu'}).waitFor().catch(()=>replay.locator('.player-replay').waitFor());
    await replay.getByText('Bản ghi 0',{exact:false}).waitFor();
    await replay.getByRole('button',{name:'Tiếp',exact:true}).click();
    await replay.getByRole('button',{name:'Tiếp',exact:true}).click();
    await replay.getByText('Bản ghi 2',{exact:false}).waitFor();
    check('Replay navigation '+id,true);
    if(id==='chess'){
      check('Classic replay squares are read-only',await replay.locator('button.imperial-cell:not([disabled])').count()===0);
      await page.screenshot({path:'qa/completion/replay-desktop.png',animations:'disabled'});
      await page.setViewportSize({width:390,height:844});
      await page.waitForFunction(()=>{const el=document.querySelector('.replay-dialog');const r=el.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth;});
      check('Replay fits phone',await replay.evaluate(el=>{const r=el.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth;}));
      await page.screenshot({path:'qa/completion/replay-mobile.png',animations:'disabled'});
      await page.setViewportSize({width:1440,height:1000});
    }
    await replay.getByRole('button',{name:'Đóng xem lại',exact:true}).click();
  }
  check('Replays send no match actions',actions===0);
  await page.keyboard.press('Escape');
  check('No application runtime errors',errors.length===0);
  await page.evaluate(data=>{window.__completionFeatures=data;},{checks,errors});
  return {checks,errors};
}
