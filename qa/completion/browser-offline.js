async page => {
  const checks=[],errors=[];const context=await page.context().browser().newContext();const p=await context.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  const names={chess:'Cờ vua',xiangqi:'Cờ tướng',go:'Cờ vây',gomoku:'Cờ caro',ludo:'Cờ cá ngựa',oanquan:'Ô ăn quan',cochem:'Cờ chém',coup:'Cờ úp',tycoon:'Cờ tỷ phú',shogi:'Shogi',checkers:'Cờ Đam',othello:'Othello',cothe:'Cờ thế'};
  for(const [id,title] of Object.entries(names)){
    await p.goto('http://127.0.0.1:5187/');
    await p.getByRole('button',{name:'Chơi '+title,exact:true}).click();
    await p.getByRole('button',{name:id==='cothe'?'Offline · Phá thế cùng máy':'Luyện tập cùng bot',exact:false}).click();
    const board=p.locator('.offline-arena[data-game="'+id+'"]');await board.waitFor();
    await board.locator('button').first().waitFor();
    const pass=await board.isVisible()&&await board.locator('button').count()>0;
    checks.push({name:'Offline UI entry '+id,pass});if(!pass)throw Error(id);
  }
  checks.push({name:'No application runtime exceptions',pass:errors.length===0});
  if(errors.length)throw Error(errors.join(';'));
  await context.close();await page.evaluate(data=>window.__completionOffline=data,{checks,errors});return {checks,errors};
}
