'use strict';
// The upstream pause() starts a save without returning its promise. Track it
// here so app lifecycle handlers can await cache durability without changing the engine.
if(typeof Game!=='undefined'){const original=Game.prototype.save;Game.prototype.save=function(...args){const pending=original.apply(this,args);this.bhMobileSave=pending;void pending.catch(error=>this.ui?.chat(error.message||BH_MOBILE_VI.failed));return pending;};}
const BHMobileLife={busy:null,
  flush(){if(this.busy)return this.busy;this.busy=(async()=>{
    if(typeof game==='undefined'||!game.worldMeta||game.state==='title'||game.state==='loading')return true;
    if(typeof BHTouch!=='undefined')BHTouch.release(game);
    if(document.pointerLockElement)document.exitPointerLock?.();
    const online=typeof BHMP!=='undefined'&&BHMP.active;
    // Queue the existing save immediately, before the OS can suspend this WebView.
    if(game.state==='playing')game.pause();else if(!online)await game.save();
    if(typeof BHExploration!=='undefined')await BHExploration.persist();
    if(online){if(BHMP.pendingEdit)await BHMP.sendEdit();if(typeof BHExploration!=='undefined')await BHExploration.flushOnline();return !BHMP.pendingEdit;}
    await game.bhMobileSave;await BHStorage.queue;return true;
  })().catch(error=>{game.ui?.chat(error.message||BH_MOBILE_VI.failed);return false;}).finally(()=>{this.busy=null;});return this.busy;},
  resume(){if(typeof BHStorage!=='undefined')void BHStorage.retry().catch(error=>game.ui?.chat(error.message||BH_MOBILE_VI.failed));},
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)void BHMobileLife.flush();else BHMobileLife.resume();});addEventListener('pagehide',()=>void BHMobileLife.flush());addEventListener('offline',()=>void BHMobileLife.flush());
addEventListener('load',()=>{if(globalThis.BHNativeApp){void BHNativeApp.addListener('appStateChange',state=>{if(state.isActive)BHMobileLife.resume();else void BHMobileLife.flush();});void BHNativeApp.addListener('backButton',()=>{if(typeof game==='undefined')return;if(game.state==='screen')game.ui.closeScreen();else if(game.state==='chat')game.ui.closeChat();else if(game.state==='map')closeBigMap(game);else if(game.state==='playing')game.pause();else if(game.state==='paused')game.resume();});}});

setInterval(()=>{if((BHPlatform.native||navigator.maxTouchPoints>0)&&document.visibilityState==='visible'&&typeof game!=='undefined'&&game.state==='playing'&&game.worldMeta&&!BHStorage.saving&&!BHMP.active)void game.save().catch(e=>game.ui.chat(e.message));},15000);
