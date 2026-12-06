'use strict';
const BHMPGame={applying:false,
  install(data){if(!BHMP.active||!game.worldMeta?.bhMultiplayer)return;let c=game.world.getChunk(data.cx,data.cz);if(!c){c=new Chunk(data.cx,data.cz);game.world.chunks.set(ckey(data.cx,data.cz),c);}c.blocks.set(data.b);c.meta.set(data.m);c.biome=data.bi.slice();c.dirty=true;c.modified=false;game.world._last=null;game.world.initLight(c);for(const[dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const n=game.world.getChunk(c.cx+dx,c.cz+dz);if(n)n.dirty=true;}},
  apply(d){if(!game.worldMeta?.bhMultiplayer)return;const c=game.world.getChunk(d.cx,d.cz);if(!c)return;this.applying=true;try{game.world.setBlock(d.cx*16+(d.index&15),d.index>>8,d.cz*16+((d.index>>4)&15),d.id,d.meta,{noUpdate:true,keepTile:true});c.modified=false;}finally{this.applying=false;}},
  async enter(reply){
    const saved=new Map([...BHMP.chunks].map(([k,c])=>[k,{b:c.b,m:c.m,bi:c.bi}]));game.state='loading';game.setupWorld(reply.room.seed,{overworld:saved},{overworld:new Map()});
    game.worldMeta={id:'mp-'+reply.room.id,ver:2,name:reply.room.name,seed:reply.room.seed,bhMultiplayer:true};game.player=new Player(game,...reply.state.pos);game.player.mode='creative';game.player.yaw=reply.state.yaw;game.player.pitch=reply.state.pitch;game.player.spawn=reply.room.spawn.slice();game.player.inventory.slots=Array(36).fill(null);reply.buildKit.forEach((name,i)=>game.player.inventory.slots[i]={id:name,n:64});game.stats={};game.rules={keepInventory:true,cheats:false,difficulty:'peaceful'};game.time=1000;game.settings.renderDist=Math.min(3,game.settings.renderDist);BHMP.hp=reply.state.hp;
    // Received columns are installed directly; local generation is never used for a shared room.
    for(const c of BHMP.chunks.values())this.install(c);await game.enterWorld(false);BHMPAvatars.members(BHMP.members);BHMPUI.showHUD();for(const c of reply.chat)game.ui.chat(c.name+': '+c.message);
  }
};
(() => {
  const generate=World.prototype.generateChunk,set=World.prototype.setBlock,save=Game.prototype.save,quit=Game.prototype.quitToTitle,tick=Game.prototype.tick,change=Game.prototype.changeDimension,finish=Player.prototype.finishBreak,use=Player.prototype.use,target=Player.prototype.target,attack=Player.prototype.attack,sendChat=UI.prototype.sendChat;
  World.prototype.generateChunk=function(x,z,sync){if(!BHMP.active||this!==game.world||!game.worldMeta?.bhMultiplayer)return generate.call(this,x,z,sync);const c=BHMP.chunks.get(x+','+z);if(c){BHMPGame.install(c);return this.getChunk(x,z);}void BHMP.ensure(x,z).catch(()=>{});return null;};
  World.prototype.setBlock=function(...args){if(BHMP.active&&this===game.world&&!BHMPGame.applying)return false;return set.apply(this,args);};
  Game.prototype.save=function(){if(this.worldMeta?.bhMultiplayer){BHMP.notice('Phòng lưu block ngay trên máy chủ; vị trí lưu mỗi giây.');return Promise.resolve();}return save.call(this);};
  Game.prototype.quitToTitle=async function(){if(this.worldMeta?.bhMultiplayer){document.exitPointerLock?.();await BHMP.leave();return;}return quit.call(this);};
  Game.prototype.tick=function(){if(this.worldMeta?.bhMultiplayer){this.time=1000;return;}return tick.call(this);};
  Game.prototype.changeDimension=function(...args){if(this.worldMeta?.bhMultiplayer){BHMP.notice('Phòng hiện hỗ trợ thế giới chính.');return;}return change.apply(this,args);};
  Player.prototype.finishBreak=function(block){if(!BHMP.active)return finish.call(this,block);this.mining=null;this.mineProg=0;this.mineCd=.22;void BHMP.edit(block.x,block.y,block.z,0);};
  Player.prototype.use=function(tg,fresh){if(!BHMP.active)return use.call(this,tg,fresh);const held=this.held(),item=held&&ITEMS[held.id],b=tg.block;if(!b||!item||item.block===undefined)return;this.useCd=.22;this.swing=.5;void BHMP.edit(b.x+b.n[0],b.y+b.n[1],b.z+b.n[2],item.block);};
  Player.prototype.target=function(){const original=target.call(this);if(!BHMP.active)return original;const eye=this.eye(),direction=this.lookDir();let best=original.block?.t??6,mob=null;for(const peer of BHMP.peers.values()){if(!peer.root.visible)continue;const p=peer.pos,hit=rayBox(eye,direction,p.x-.3,p.y,p.z-.3,p.x+.3,p.y+1.8,p.z+.3);if(hit&&hit.t<best){best=hit.t;mob=peer;}}return mob?{block:null,mob}:original;};
  Player.prototype.attack=function(mob){if(!BHMP.active)return attack.call(this,mob);if(mob?.isMPRemote){this.swing=1;this.attackCd=.7;void BHMP.rpc('mp:hit',{pid:mob.pid}).catch(e=>BHMP.notice(e.message));}};
  UI.prototype.sendChat=function(value){if(!BHMP.active)return sendChat.call(this,value);void BHMP.rpc('mp:chat',{message:value}).catch(e=>BHMP.notice(e.message));};
  const pause=UI.prototype.showPause,resume=Game.prototype.resume;
  UI.prototype.showPause=function(){pause.call(this);if(!BHMP.active)return;const button=document.createElement('button');button.className='mcbtn';button.textContent='Thành viên / quyền';button.onclick=()=>BHMPUI.roomMenu(this);this.el.menu.querySelector('.mcscreen').append(button);};
  Game.prototype.resume=function(){if(BHMP.active&&!BHMP.ready){BHMP.notice('Đợi kết nối lại trước khi tiếp tục.');return;}return resume.call(this);};
  FEATURES.push({name:'bh_multiplayer',frame(g,dt){if(!BHMP.active||!g.worldMeta?.bhMultiplayer)return;BHMP.move();BHMPAvatars.frame(dt);}});
  // Import/Share targets private single-player worlds; a room is edited only by the authoritative protocol.
  const show=BHImporter.show;BHImporter.show=function(ui){if(BHMP.active){BHMPUI.roomMenu(ui);return;}return show.call(this,ui);};
})();
