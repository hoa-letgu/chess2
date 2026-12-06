'use strict';
const BHMapApply = {
  busy:false, cancel:false,
  async tilesHash(w,rows) {
    const columns=new Set(rows.map(c=>c.cx+','+c.cz));
    const bytes=new TextEncoder().encode(JSON.stringify([...w.tiles].filter(([key])=>{const[x,,z]=key.split(',').map(Number);return columns.has((x>>4)+','+(z>>4));}).sort((a,b)=>a[0].localeCompare(b[0]))));
    if(!crypto.subtle)return BHSHA256(bytes);
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');
  },
  async restore(g,job,verify=true) {
    const w=g.world;
    if(job.scope!==BHImportJournal.scope(g))throw Error('import.wrongWorld');
    for(const saved of job.before)if(!w.getChunk(saved.cx,saved.cz))throw Error('import.unloaded');
    if(verify&&job.after)for(const saved of job.before){const c=w.getChunk(saved.cx,saved.cz);if(!c||await BHChunkCodec.hash({b:c.blocks,m:c.meta,bi:c.biome})!==job.after[saved.cx+','+saved.cz])throw Error('import.changedSince');}
    if(verify&&job.afterTiles!==await this.tilesHash(w,job.before))throw Error('import.changedSince');
    // Save a recovery checkpoint before any undo; native chunk buffers preserve every old ID/meta.
    for(const saved of job.before){const c=w.getChunk(saved.cx,saved.cz);if(!c)throw Error('import.unloaded');c.blocks.set(saved.b);c.meta.set(saved.m);c.biome=saved.bi.slice();c.modified=c.dirty=true;w.initLight(c);for(const[dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const n=w.getChunk(c.cx+dx,c.cz+dz);if(n)n.dirty=true;}await new Promise(r=>setTimeout(r,0));}
    const columns=new Set(job.before.map(c=>c.cx+','+c.cz));
    for(const key of w.tiles.keys()){const [x,,z]=key.split(',').map(Number);if(columns.has((x>>4)+','+(z>>4)))w.tiles.delete(key);}
    for(const[k,v]of job.tiles)w.tiles.set(k,structuredClone(v));
  },
  async apply(g,plan,overwrite,progress) {
    if(this.busy)throw Error('import.busy');
    this.cancel=false;
    let collisions=0,checkAt=performance.now();
    for(const item of plan.chunks){const c=g.world.getChunk(item.cx,item.cz);if(!c||Math.abs(item.cx-(Math.floor(g.player.pos.x)>>4))>g.settings.renderDist+1||Math.abs(item.cz-(Math.floor(g.player.pos.z)>>4))>g.settings.renderDist+1)throw Error('import.unloaded');for(let i=0;i<item.ops.length;i+=3){if(this.cancel)throw Error('import.cancelled');const idx=item.ops[i],id=item.ops[i+1],meta=item.ops[i+2],old=c.blocks[idx];if(!BLOCKS[id])throw Error('import.registry');if(old&&(!BLOCKS[old]||!BLOCKS[old].replaceable)&&(old!==id||c.meta[idx]!==meta))collisions++;
      const x=item.cx*16+(idx&15),z=item.cz*16+((idx>>4)&15),y=idx>>8,p=g.player;
      if(BLOCKS[id].solid&&x+1>p.pos.x-p.w&&x<p.pos.x+p.w&&z+1>p.pos.z-p.w&&z<p.pos.z+p.w&&y+1>p.pos.y&&y<p.pos.y+p.h)throw Error('import.playerCollision');
      if(performance.now()-checkAt>4){await new Promise(r=>setTimeout(r,0));checkAt=performance.now();}
    }}
    for(const tile of plan.tiles)if(g.world.tiles.has(tile.key))collisions++;
    if(collisions&&!overwrite)throw Error('import.occupied');
    await g.save();
    if(BHStorage.mode==='cloud'){
      if((await BHCache.head(BHStorage.user.id,g.worldMeta.id))?.pending)throw Error('import.pending');
      await BHStorage.cloud.api('/worlds/'+g.worldMeta.id+'/backups',{});
    }
    const columns=new Set(plan.chunks.map(c=>c.cx+','+c.cz));
    if(this.cancel)throw Error('import.cancelled');
    const job={id:BHChunkCodec.uuid(),scope:BHImportJournal.scope(g),created:Date.now(),state:'applying',before:plan.chunks.map(c=>{const chunk=g.world.getChunk(c.cx,c.cz);return{cx:c.cx,cz:c.cz,b:chunk.blocks.slice(),m:chunk.meta.slice(),bi:chunk.biome.slice()};}),tiles:[...g.world.tiles].filter(([key])=>{const[x,,z]=key.split(',').map(Number);return columns.has((x>>4)+','+(z>>4));})};
    await BHImportJournal.put(job); // If backup/quota fails, nothing has been edited.
    this.busy=true;BHStorage.saving++;
    let completed=0,last=performance.now();
    try{
      for(const item of plan.chunks)for(let i=0;i<item.ops.length;i+=3){
        if(this.cancel)throw Error('import.cancelled');
        const index=item.ops[i],id=item.ops[i+1],meta=item.ops[i+2],x=item.cx*16+(index&15),z=item.cz*16+((index>>4)&15),y=index>>8;
        const changed=g.world.getBlock(x,y,z)!==id;
        if(!g.world.setBlock(x,y,z,id,meta,{noUpdate:true,keepTile:true}))throw Error('import.unloaded');
        if(changed)g.world.tiles.delete(x+','+y+','+z);completed++;
        if(performance.now()-last>4){progress(completed,plan.total);await new Promise(r=>setTimeout(r,0));last=performance.now();}
      }
      for(const tile of plan.tiles)g.world.tiles.set(tile.key,structuredClone(tile.value));
      job.after={};for(const saved of job.before){const c=g.world.getChunk(saved.cx,saved.cz);job.after[saved.cx+','+saved.cz]=await BHChunkCodec.hash({b:c.blocks,m:c.meta,bi:c.biome});}
      job.afterTiles=await this.tilesHash(g.world,job.before);
      job.state='done';await BHImportJournal.put(job);
    }catch(error){await this.restore(g,job,false);job.state='rolledBack';await BHImportJournal.put(job);throw error;}
    finally{this.busy=false;BHStorage.saving--;await g.save();}
    progress(plan.total,plan.total);return job;
  },
  async undo(g) {
    if(this.busy)throw Error('import.busy');
    const job=await BHImportJournal.latest(BHImportJournal.scope(g));if(!job||job.state==='rolledBack')throw Error('import.noUndo');
    await g.save();
    if(BHStorage.mode==='cloud'&&(await BHCache.head(BHStorage.user.id,g.worldMeta.id))?.pending)throw Error('import.pending');
    this.busy=true;BHStorage.saving++;
    try{await this.restore(g,job,job.state==='done');job.state='rolledBack';await BHImportJournal.put(job);}
    finally{this.busy=false;BHStorage.saving--;await g.save();}
  },
};
// Defer checkpoints while a journaled placement is in progress; the final save runs once with complete tiles/chunks.
const bhOriginalSave=SaveDB.save;
SaveDB.save=function(...args){if(BHMapApply.busy)return Promise.resolve({deferred:true});return bhOriginalSave.apply(this,args);};
