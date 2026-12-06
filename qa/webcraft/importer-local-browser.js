async(page)=>{
  const c=await page.context().browser().newContext({viewport:{width:1280,height:800}}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  try{
    await p.goto('http://127.0.0.1:5187/blockhaven/');
    await p.evaluate(async()=>{
      const db=await IndexedDBStorage.open();
      const t=db.transaction(['worlds','chunks'],'readwrite'),w=t.objectStore('worlds'),b=new Uint16Array(98304),m=new Uint8Array(98304);b[0]=65535;m[0]=255;
      w.put({id:'qa-local-map',name:'QA Local Export',ver:2,seed:987,player:null,feat:{custom:{name:'Giữ nguyên 世界'}},lastPlayed:10});w.put({id:'qa-legacy-map',name:'Do not delete',ver:1,seed:1,player:null});
      t.objectStore('chunks').put({key:'qa-local-map|nether:-1,2',w:'qa-local-map',k:'nether:-1,2',b,m,bi:Array(256).fill('plains')});await new Promise((resolve,reject)=>{t.oncomplete=resolve;t.onerror=()=>reject(t.error);});
    });
    await p.getByRole('button',{name:'Chơi đơn',exact:true}).click();await p.getByText('QA Local Export',{exact:true}).click();
    const download=p.waitForEvent('download');await p.getByRole('button',{name:'Xuất thế giới đã chọn (.webcraft)',exact:true}).click();const d=await download;await d.saveAs('qa/webcraft/import-local-export.webcraft');await p.waitForFunction(()=>!BHImporter.running);
    const report=await p.evaluate(async()=>({legacy:!!(await IndexedDBStorage.getWorld('qa-legacy-map')),mode:BHStorage.mode,blocks:(await IndexedDBStorage.getChunks('qa-local-map')).get('nether:-1,2').b[0]}));
    if(!report.legacy||report.blocks!==65535||errors.length)throw Error(JSON.stringify({report,errors}));return{...report,pageErrors:errors,download:d.suggestedFilename()};
  }finally{await c.close();}
}
