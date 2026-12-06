'use strict';
const BHImporter={
  selected:null,asset:null,ui:null,open:false,running:false,ghost:null,
  t(key){return BH_I18N.t(key);},
  notice(value){let element=document.getElementById('bh-import-message');if(!element){element=document.createElement('p');element.id='bh-import-message';element.setAttribute('role','status');(document.getElementById('bh-import-preview')??this.ui?.el.menu?.querySelector('.mcscreen')??this.ui?.el.menu??document.body).append(element);}element.textContent=this.t(value);},
  async run(fn,done){if(this.running)return;this.running=true;this.cancelRequested=false;const cancel=document.getElementById('bh-cancel');if(cancel)cancel.textContent=this.t('import.cancel');this.notice('import.processing');document.querySelectorAll('[data-import-button]').forEach(b=>b.disabled=true);try{await fn();if(done)this.notice(done);}catch(e){this.notice(e.message);}finally{this.running=false;if(cancel)cancel.textContent=this.t('import.back');document.querySelectorAll('[data-import-button]').forEach(b=>b.disabled=false);}},
  requireUser(){if(!BHStorage.cloud)throw Error('import.login');},
  job(input){return new Promise((resolve,reject)=>{const worker=new Worker(new URL('./worker.js',document.currentScript?.src??new URL('js/importer/controller.js',location.href)));const timer=setTimeout(()=>{worker.terminate();reject(Error('import.busy'));},30000);worker.onmessage=e=>{clearTimeout(timer);worker.terminate();if(e.data.ok)resolve(e.data);else reject(Error(e.data.error));};worker.onerror=()=>{clearTimeout(timer);worker.terminate();reject(Error('import.invalid'));};worker.postMessage(input);});},
  async request(url,options){const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),30000);try{const r=await fetch(url,{...options,signal:abort.signal});const bytes=await r.arrayBuffer();return new Response(bytes,{status:r.status,headers:r.headers});}finally{clearTimeout(timer);}},
  async upload(bytes,name){this.requireUser();if(bytes.byteLength>8*1024*1024)throw Error('import.fileLimit');const r=await this.request('/api/blockhaven/maps/import?filename='+encodeURIComponent(name),{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/octet-stream','X-Arena-Request':'1','X-BH-Owner':BHStorage.user.id},body:bytes});const result=await r.json();if(!r.ok)throw Error(result.error);return result;},
  async binary(path){this.requireUser();const r=await this.request('/api/blockhaven'+path,{credentials:'same-origin',headers:{'X-BH-Owner':BHStorage.user.id}});if(!r.ok){const e=await r.json();throw Error(e.error);}return new Uint8Array(await r.arrayBuffer());},
  download(bytes,name){const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);},
  inWorld(){return !!(game.worldMeta&&game.world&&game.player&&game.state!=='title');},
  registry(){return BLOCKS.map(({id,name})=>({id,name}));},
  checkRegistry(summary){const hash=BHSHA256(new TextEncoder().encode(JSON.stringify(this.registry())));if(hash!==summary.registryHash)throw Error('import.registry');},
  async localChunks(id){
    const db=await IndexedDBStorage.open();
    return new Promise((resolve,reject)=>{const rows=new Map(),r=db.transaction('chunks').objectStore('chunks').index('w').openCursor(IDBKeyRange.only(id));r.onerror=()=>reject(r.error);r.onsuccess=()=>{const c=r.result;if(!c)return resolve(rows);if(rows.size>=64)return reject(Error('import.nativeLimit'));rows.set(c.value.k,{b:c.value.b,m:c.value.m,bi:c.value.bi});c.continue();};});
  },
  publicOptions(){return Object.fromEntries(['title','author','license'].map(k=>[k,document.getElementById('bh-public-'+k)?.value??({'title':'BLOCK HAVEN Map','author':'Anonymous','license':'LicenseRef-All-Rights-Reserved'})[k]]));},
  publicQuery(){return '&'+new URLSearchParams(this.publicOptions()).toString();},
  async exportPublicWorld(){this.download(await this.publicWorldBytes(),'blockhaven-world.bhmap');},
  async publicWorldBytes(){
    this.requireUser();if(!this.inWorld())throw Error('import.needWorld');await game.save();
    if(BHStorage.mode==='cloud'){
      if((await BHCache.head(BHStorage.user.id,game.worldMeta.id))?.pending)throw Error('import.pending');
      return this.binary('/worlds/'+encodeURIComponent(game.worldMeta.id)+'/export?format=bhmap'+this.publicQuery());
    }
    const meta=await IndexedDBStorage.getWorld(game.worldMeta.id),chunks=await this.localChunks(game.worldMeta.id);
    const result=await this.job({action:'world',meta,chunks:[...chunks].map(([k,c])=>({...c,k})),registry:this.registry(),gzip:true});
    const response=await this.request('/api/blockhaven/maps/convert?filename=world.webcraft'+this.publicQuery(),{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/octet-stream','X-Arena-Request':'1','X-BH-Owner':BHStorage.user.id},body:result.bytes});
    if(!response.ok)throw Error((await response.json()).error);return new Uint8Array(await response.arrayBuffer());
  },
  async exportWorld(id){
    let meta,chunks;
    if(BHStorage.mode==='cloud'){
      if(this.inWorld()&&(!id||id===game.worldMeta.id)){id=game.worldMeta.id;await game.save();if((await BHCache.head(BHStorage.user.id,id))?.pending)throw Error('import.pending');}
      if(!id)throw Error('import.choose');
      this.download(await this.binary('/worlds/'+encodeURIComponent(id)+'/export'),'blockhaven-world.webcraft');return;
    }
    if(this.inWorld()&&(!id||id===game.worldMeta.id)){await game.save();meta=BHStorage.mode==='cloud'?(await BHCache.head(BHStorage.user.id,game.worldMeta.id)).meta:await IndexedDBStorage.getWorld(game.worldMeta.id);chunks=await this.localChunks(game.worldMeta.id);}
    else {if(!id)throw Error('import.choose');meta=await SaveDB.getWorld(id);chunks=await this.localChunks(id);}
    const result=await this.job({action:'world',meta,chunks:[...chunks].map(([k,c])=>({...c,k})),registry:this.registry(),gzip:true});this.download(result.bytes,'blockhaven-world'+result.ext);
  },
  number(id){const v=document.getElementById(id)?.value;if(!v?.trim()||!Number.isInteger(Number(v)))throw Error('import.invalid');return Number(v);},
  async capture(){
    if(!this.inWorld())throw Error('import.needWorld');
    const a=['x','y','z'].map(k=>this.number('bh-from-'+k)),b=['x','y','z'].map(k=>this.number('bh-to-'+k));
    const low=a.map((v,i)=>Math.min(v,b[i])),high=a.map((v,i)=>Math.max(v,b[i])),size=low.map((v,i)=>high[i]-v+1),volume=size.reduce((a,b)=>a*b,1),off=Y_OFF[game.world.dim]??0;low[1]+=off;high[1]+=off;
    if(volume>262144||size.some(v=>v<1||v>512)||low[1]<0||high[1]>=384)throw Error('import.bounds');
    const blocks=new Uint16Array(volume),metas=new Uint8Array(volume);let last=performance.now();
    for(let y=0;y<size[1];y++)for(let z=0;z<size[2];z++)for(let x=0;x<size[0];x++){
      const wx=low[0]+x,wy=low[1]+y,wz=low[2]+z,c=game.world.getChunk(wx>>4,wz>>4);if(!c)throw Error('import.unloaded');const index=x+z*size[0]+y*size[0]*size[2],k=idx3(wx&15,wy,wz&15);blocks[index]=c.blocks[k];metas[index]=c.meta[k];
      if(performance.now()-last>4){await new Promise(r=>setTimeout(r,0));last=performance.now();}
    }
    const tiles=[...game.world.tiles].filter(([key])=>{const p=key.split(',').map(Number);return p.every((v,i)=>v>=low[i]&&v<=high[i]);}).map(([key,value])=>({pos:key.split(',').map((v,i)=>Number(v)-low[i]),value:structuredClone(value)}));
    return this.job({action:'region',size,b:blocks,m:metas,tiles,registry:this.registry()});
  },
  disposeGhost(){if(this.ghost){game.scene.remove(this.ghost);this.ghost.traverse(o=>{o.geometry?.dispose();if(o.material)o.material.dispose();});this.ghost=null;}},
  closePreview(){if(this.running)return;this.disposeGhost();document.getElementById('bh-import-preview')?.remove();this.show(this.ui);},
  preview(){
    if(!this.inWorld()||this.selected?.kind!=='structure')throw Error('import.needWorld');this.checkRegistry(this.selected);this.ui.menu('');this.open=true;
    const box=document.createElement('aside');box.id='bh-import-preview';const p=game.player.pos,look=game.player.lookDir(),off=Y_OFF[game.world.dim]??0;
    box.innerHTML=`<h3>${esc(this.t('import.preview'))}</h3><p>${esc(this.t('import.previewHint'))}</p><div class="bh-import-coords">${['x','y','z'].map((k,i)=>`<label>${k.toUpperCase()}<input id="bh-place-${k}" type="number" step="1" value="${i===0?Math.floor(p.x+look.x*6):i===1?Math.floor(p.y)-off:Math.floor(p.z+look.z*6)}"></label>`).join('')}</div><label>${esc(this.t('import.rotation'))}<select id="bh-turn">${[0,1,2,3].map(n=>`<option value="${n}">${n*90}°</option>`).join('')}</select></label>${[['bh-air','import.air'],['bh-overwrite','import.overwrite'],['bh-loss','import.loss']].map(([id,key])=>`<label><input type="checkbox" id="${id}">${esc(this.t(key))}</label>`).join('')}<button class="mcbtn" data-import-button id="bh-place">${esc(this.t('import.apply'))}</button><button class="mcbtn" id="bh-cancel">${esc(this.t('import.back'))}</button>`;document.body.append(box);
    const update=()=>{try{this.drawGhost();}catch(e){this.notice(e.message);}};box.querySelectorAll('input,select').forEach(e=>e.oninput=update);update();
    document.getElementById('bh-cancel').onclick=()=>{if(this.running){BHMapApply.cancel=true;this.cancelRequested=true;this.notice('import.processing');}else this.closePreview();};
    document.getElementById('bh-place').onclick=()=>this.run(async()=>{
      const summary=this.selected;if((summary.unsupported||summary.warnings.length)&&!document.getElementById('bh-loss').checked)throw Error('import.lossRequired');
      const origin=['x','y','z'].map(k=>this.number('bh-place-'+k));origin[1]+=off;
      const plan=await this.job({action:'plan',asset:this.asset,mappings:summary.mappings,origin,turn:Number(document.getElementById('bh-turn').value),includeAir:document.getElementById('bh-air').checked});
      if(this.cancelRequested)throw Error('import.cancelled');
      await BHMapApply.apply(game,plan.plan,document.getElementById('bh-overwrite').checked,(n,total)=>this.notice(Math.floor(n/total*100)+'%'));
      this.notice(this.t('import.done')+document.getElementById('bh-save-status').textContent);
    });
  },
  drawGhost(){
    this.disposeGhost();const origin=['x','y','z'].map(k=>this.number('bh-place-'+k));origin[1]+=Y_OFF[game.world.dim]??0;
    const turn=Number(document.getElementById('bh-turn').value),s=this.selected,samples=s.sample,group=new THREE.Group(),matrix=new THREE.Matrix4(),color=new THREE.Color(),mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.93,.93,.93),new THREE.MeshBasicMaterial({transparent:true,opacity:.5,depthWrite:false,depthTest:false}),samples.length);
    samples.forEach(([x,y,z,index],i)=>{const[rX,rZ]=BHMapCore.rotate(x,z,s.size,turn);matrix.makeTranslation(rX+.5,y+.5,rZ+.5);mesh.setMatrixAt(i,matrix);color.set(s.mappings[index]?.target?0x57e8c2:0xff55aa);mesh.setColorAt(i,color);});
    mesh.renderOrder=1000;mesh.instanceMatrix.needsUpdate=true;group.add(mesh);const size=turn%2?[s.size[2],s.size[1],s.size[0]]:s.size;group.add(new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(0,0,0),new THREE.Vector3(...size)),0xffd36a));group.position.set(...origin);game.scene.add(group);this.ghost=group;
  },
};
