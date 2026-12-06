'use strict';
// Public maps carry no player. Bootstrap one with existing WebCraft spawn/Player/enterWorld logic.
// Native saves with a player still use the original loader and storage error handling.
(() => {
  const load=Game.prototype.loadWorld;
  Game.prototype.loadWorld=async function(id){
    try{
      const meta=await SaveDB.getWorld(id);
      if(!meta?.bhmapPublic||meta.player!==null)return await load.call(this,id);
      const saved=await SaveDB.getChunks(id),dimensions={overworld:new Map()};
      for(const [key,value]of saved){const colon=key.indexOf(':'),dim=colon<0?'overworld':key.slice(0,colon),k=key.slice(colon+1);(dimensions[dim]??(dimensions[dim]=new Map())).set(k,value);}
      this.setupWorld(meta.seed,dimensions,{overworld:new Map()});
      const spawn=this.findSpawn(null);
      this.player=new Player(this,spawn[0],spawn[1]+1,spawn[2]);this.player.spawn=[spawn[0],spawn[1]+1,spawn[2]];
      this.player.mode='survival';this.stats={};this.time=1000;this.rules={keepInventory:false,difficulty:'normal',cheats:false};this.worldMeta=meta;
      await this.enterWorld(true);
    }catch(error){this.state='title';await this.ui.showWorlds();BHImporter.ui=this.ui;BHImporter.notice(error.message);}
  };
})();
