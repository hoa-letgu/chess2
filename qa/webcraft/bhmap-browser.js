async(page)=>{
  const c=await page.context().browser().newContext({viewport:{width:1280,height:800}}),p=await c.newPage(),errors=[],report={};
  const assert=(v,m)=>{if(!v)throw Error(m);};p.on('pageerror',e=>errors.push(e.message));
  const idle=()=>p.waitForFunction(()=>!BHImporter.running);
  try{
    await p.goto('http://127.0.0.1:5187/blockhaven/');
    await p.getByRole('button',{name:'Tài khoản và lưu thế giới',exact:true}).click();
    const username='bhmap_qa_'+Date.now(),worldName='QA Import '+Date.now();await p.getByRole('textbox',{name:'Tên đăng nhập',exact:true}).fill(username);
    await p.getByLabel('Mật khẩu (ít nhất 8 ký tự)',{exact:true}).fill('qa-password-123');await p.getByRole('button',{name:'Đăng ký',exact:true}).click();
    await p.getByText('Đã đăng nhập: '+username,{exact:true}).waitFor();await p.getByRole('button',{name:'Thế giới trên máy chủ',exact:true}).click();
    await p.getByRole('button',{name:'Tạo thế giới mới',exact:true}).click();await p.getByRole('textbox',{name:'Tên thế giới',exact:true}).fill(worldName);
    await p.getByRole('button',{name:'Chế độ chơi: Sinh tồn',exact:true}).click();await p.getByRole('button',{name:'Thêm tùy chọn thế giới…',exact:true}).click();
    await p.getByRole('textbox',{name:'Hạt giống tạo thế giới',exact:true}).fill('12345');await p.getByRole('combobox',{name:'Quần xã xuất hiện',exact:true}).selectOption('plains');await p.getByRole('button',{name:'Tạo thế giới mới',exact:true}).click();
    await p.locator('#hud').waitFor({state:'visible'});await p.locator('#bh-save-status').filter({hasText:'Đã lưu trên máy chủ'}).waitFor();
    await p.bringToFront();if(!await p.evaluate(()=>!!document.pointerLockElement))await p.locator('#game canvas').click({position:{x:640,y:400}});
    await p.waitForFunction(()=>!!document.pointerLockElement);await p.evaluate(()=>document.exitPointerLock());
    await p.getByRole('button',{name:'Import/Export bản đồ',exact:true}).click();
    await p.locator('#bh-map-file').setInputFiles('C:/Users/hoale/Downloads/chess_ui_shacn/chess2/qa/webcraft/import-fixture.schem');await p.locator('#bh-map-upload').click();await idle();
    report.reportText=await p.locator('#bh-map-detail').innerText();assert(report.reportText.includes('custom:moon_crystal'),'Missing incompatibility report');
    await p.locator('#bh-public-title').fill('Public Island');await p.locator('#bh-public-author').fill('Builder Alias');await p.locator('#bh-public-license').selectOption('CC-BY-4.0');
    await p.locator('#bh-map-format').selectOption('bhmap');const structureDownload=p.waitForEvent('download');await p.locator('#bh-map-export').click();const sd=await structureDownload;await sd.saveAs('qa/webcraft/bhmap-browser-structure.bhmap');await idle();
    await p.locator('#bh-map-file').setInputFiles('C:/Users/hoale/Downloads/chess_ui_shacn/chess2/qa/webcraft/bhmap-browser-structure.bhmap');await p.locator('#bh-map-upload').click();await idle();
    report.publicAttribution=await p.locator('#bh-public-author').inputValue();assert(report.publicAttribution==='Builder Alias','Attribution lost');
    await p.locator('#bh-map-preview').click();
    const origin=await p.evaluate(()=>[Math.floor(game.player.pos.x)+4,Math.floor(game.player.pos.y)+4,Math.floor(game.player.pos.z)]);
    for(const[k,v]of [['x',origin[0]],['y',origin[1]-64],['z',origin[2]]])await p.locator('#bh-place-'+k).fill(String(v));
    await p.locator('#bh-turn').selectOption('1');
    await p.locator('#bh-place').click();await idle();assert((await p.locator('#bh-import-message').innerText()).includes('xác nhận'),'Unknown block acknowledgement missing: '+await p.locator('#bh-import-message').innerText());
    await p.locator('#bh-loss').check();
    report.before=await p.evaluate(o=>({id:game.worldMeta.id,blocks:[game.world.getBlock(o[0]+1,o[1],o[2]),game.world.getBlock(o[0]+1,o[1],o[2]+1),game.world.getBlock(o[0]+1,o[1],o[2]+2)]}),origin);
    await p.screenshot({path:'qa/webcraft/bhmap-preview.png'});
    await p.locator('#bh-place').click();await idle();report.placed=await p.locator('#bh-import-message').innerText();assert(report.placed.includes('Đã đặt công trình'),'Placement failed: '+report.placed);
    report.after=await p.evaluate(o=>({stone:game.world.getBlock(o[0]+1,o[1],o[2]),stairs:game.world.getBlock(o[0]+1,o[1],o[2]+1),meta:game.world.getMeta(o[0]+1,o[1],o[2]+1),unknown:game.world.getBlock(o[0]+1,o[1],o[2]+2),stoneId:B.stone,stairsId:B.oak_stairs}),origin);
    assert(report.after.stone===report.after.stoneId&&report.after.stairs===report.after.stairsId&&report.after.meta===3,'Rotated block/state mismatch');assert(report.after.unknown===report.before.blocks[2],'Unsupported block overwrote existing cell');
    await p.locator('#bh-cancel').click();await p.locator('#bh-import-back').click();await p.getByRole('button',{name:'Lưu và về màn hình chính',exact:true}).click();
    await p.getByRole('button',{name:'Chơi đơn',exact:true}).click();await p.getByText(worldName,{exact:true}).click();await p.getByRole('button',{name:'Vào thế giới đã chọn',exact:true}).click();await p.locator('#hud').waitFor({state:'visible'});
    report.reloaded=await p.evaluate(o=>[game.world.getBlock(o[0]+1,o[1],o[2]),game.world.getMeta(o[0]+1,o[1],o[2]+1)],origin);assert(report.reloaded[0]===report.after.stone&&report.reloaded[1]===3,'Server reload lost placement');
    await p.bringToFront();if(!await p.evaluate(()=>!!document.pointerLockElement))await p.locator('#game canvas').click({position:{x:640,y:400}});await p.waitForFunction(()=>!!document.pointerLockElement);await p.evaluate(()=>document.exitPointerLock());
    await p.getByRole('button',{name:'Import/Export bản đồ',exact:true}).click();await p.locator('#bh-import-undo').click();await idle();
    report.undo=await p.locator('#bh-import-message').innerText();assert(report.undo.includes('Đã khôi phục'),'Undo failed: '+report.undo);
    const restored=await p.evaluate(o=>[game.world.getBlock(o[0]+1,o[1],o[2]),game.world.getBlock(o[0]+1,o[1],o[2]+1),game.world.getBlock(o[0]+1,o[1],o[2]+2)],origin);assert(JSON.stringify(restored)===JSON.stringify(report.before.blocks),'Undo changed old world');
    // Real browser worker export/download, then re-import as a new server world.
    await p.locator('#bh-public-author').fill('Builder Alias');await p.locator('#bh-public-title').fill('Public Island');await p.locator('#bh-public-license').selectOption('CC-BY-4.0');
    const dlPromise=p.waitForEvent('download');await p.locator('#bh-public-world-export').click();const dl=await dlPromise;await dl.saveAs('qa/webcraft/bhmap-browser-world.bhmap');await idle();
    await p.locator('#bh-map-file').setInputFiles('C:/Users/hoale/Downloads/chess_ui_shacn/chess2/qa/webcraft/bhmap-browser-world.bhmap');await p.locator('#bh-map-upload').click();await idle();
    assert(await p.locator('#bh-map-world').isVisible(),'Native export not recognized');const createdResponse=p.waitForResponse(r=>r.url().endsWith('/create-world')&&r.request().method()==='POST');await p.locator('#bh-map-world').click();const created=await(await createdResponse).json();await idle();report.createdWorld=created.id;report.newWorld=await p.locator('#bh-import-message').innerText();assert(report.newWorld.includes('Đã tạo bản world mới'),'Restore failed: '+report.newWorld);
    assert(await p.evaluate(id=>game.worldMeta.id===id,report.before.id),'Native import replaced current world');
    await p.locator('#bh-import-back').click();await p.getByRole('button',{name:'Lưu và về màn hình chính',exact:true}).click();await p.getByRole('button',{name:'Chơi đơn',exact:true}).click();await p.getByText('Public Island',{exact:true}).click();await p.getByRole('button',{name:'Vào thế giới đã chọn',exact:true}).click();await p.locator('#hud').waitFor({state:'visible'});
    await p.bringToFront();if(!await p.evaluate(()=>!!document.pointerLockElement))await p.locator('#game canvas').click({position:{x:640,y:400}});await p.waitForFunction(()=>!!document.pointerLockElement);await p.evaluate(()=>document.exitPointerLock());await p.getByRole('button',{name:'Import/Export bản đồ',exact:true}).click();
    report.restoredAuthor=await p.locator('#bh-public-author').inputValue();report.restoredLicense=await p.locator('#bh-public-license').inputValue();assert(report.restoredAuthor==='Builder Alias'&&report.restoredLicense==='CC-BY-4.0','Imported world attribution not preserved');
    report.pageErrors=errors;assert(!errors.length,'Browser errors: '+errors.join(';'));
    await p.screenshot({path:'qa/webcraft/bhmap-result.png'});
    return report;
  }catch(e){throw Error(JSON.stringify({error:e.message,menu:await p.locator('#menu').innerText(),state:await p.evaluate(()=>({state:game.state,world:game.worldMeta?.id,meta:game.worldMeta?.bhmapPublic})),pageErrors:errors}));}finally{await c.close();}
}
