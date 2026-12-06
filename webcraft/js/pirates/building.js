'use strict';
const BHPirateBuilding={
  kit:Object.freeze(['oak_planks','cobblestone','glass','bricks','oak_log','white_wool','torch','oak_boat']),
  available(g){return g.player?.mode==='creative'&&g.worldMeta?.bhmapPublic?.title==='Quần đảo hải tặc — Pirate Seas'&&!(typeof BHMP!=='undefined'&&BHMP.active);},
  supply(g){
    if(!this.available(g))return 0;let added=0;
    for(const id of this.kit){if(!ITEMS[id]||g.player.inventory.count(id)>0)continue;const n=Math.min(64,ITEMS[id].stack??64),left=g.player.inventory.add(id,n);added+=n-left;}
    g.ui.refresh();return added;
  },
  choose(ui){ui.creTab='building';ui.menu('');ui.openScreen('inventory');},
};
(() => {
  const pause=UI.prototype.showPause,render=UI.prototype.renderScreen;
  UI.prototype.showPause=function(){pause.call(this);if(!BHPirateBuilding.available(this.g))return;const t=BH_PIRATES_VI,panel=this.el.menu.querySelector('.mcscreen');
    const choose=document.createElement('button');choose.className='mcbtn';choose.id='bh-pirate-materials';choose.textContent=t.materials;choose.onclick=()=>BHPirateBuilding.choose(this);panel.append(choose);
    const kit=document.createElement('button');kit.className='mcbtn';kit.id='bh-pirate-kit';kit.textContent=t.kit;kit.onclick=()=>{BHPirateBuilding.supply(this.g);this.chat(t.kitNotice);void this.g.save().catch(error=>this.chat(error.message));};panel.append(kit);
  };
  UI.prototype.renderScreen=function(){render.call(this);if(this.screen!=='creative'||!BHPirateBuilding.available(this.g))return;let hint=this.el.screen.querySelector('#bh-pirate-build-hint');if(!hint){hint=document.createElement('p');hint.id='bh-pirate-build-hint';hint.className='mchint';this.el.screen.querySelector('.creative')?.append(hint);}hint.textContent=BH_PIRATES_VI.buildHelp;};
})();
