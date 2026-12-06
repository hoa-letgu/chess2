async page => {
  const checks=[],errors=[];const context=await page.context().browser().newContext();const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));
  for(const [id,title] of Object.entries({chess:'Cờ vua',xiangqi:'Cờ tướng',go:'Cờ vây',gomoku:'Cờ caro'})){
    await p.goto('http://127.0.0.1:5187/');await p.getByRole('button',{name:'Chơi '+title,exact:true}).click();await p.getByRole('button',{name:'Luyện tập cùng bot',exact:false}).click();
    const board=p.locator('.offline-arena[data-game="'+id+'"]');
    if(id==='chess'){
      await board.locator('[data-chess-cell="52"]').click();await board.locator('[data-chess-cell="36"]').click();
      await p.waitForFunction(()=>document.querySelector('[data-chess-cell="36"]')?.getAttribute('aria-label')==='e4, P');
      await p.waitForFunction(()=>[8,9,10,11,12,13,14,15].some(i=>!document.querySelector('[data-chess-cell="'+i+'"]')?.getAttribute('aria-label')?.endsWith(', p'))||[1,6].some(i=>!document.querySelector('[data-chess-cell="'+i+'"]')?.getAttribute('aria-label')?.endsWith(', n')));
    }else if(id==='xiangqi'){
      await board.locator('[data-xq-cell="54"]').click();await board.locator('[data-xq-cell="45"]').click();
      await p.waitForFunction(()=>document.querySelector('[data-xq-cell="45"] [data-piece="S"]'));
      await p.waitForFunction(()=>document.querySelectorAll('.army-black').length===16&&[0,1,2,3,4,5,6,7,8,19,25,27,29,31,33,35].some(i=>!document.querySelector('[data-xq-cell="'+i+'"] .army-black')));
    }else{
      await board.locator('[data-placement-cell="7-7"]').click();await p.waitForFunction(()=>document.querySelectorAll('.imperial-cell.cell-occupied').length>=2);
    }
    checks.push({name:'Legal player move and bot response '+id,pass:true});
  }
  if(errors.length)throw Error(errors.join(';'));checks.push({name:'No runtime exceptions',pass:true});await context.close();await page.evaluate(data=>window.__completionOfflineMoves=data,{checks,errors});return {checks,errors};
}
