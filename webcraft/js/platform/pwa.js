'use strict';
const BHPWA={prompt:null,registration:null,
  async install(){if(this.registration?.waiting){if(!await BHMobileLife.flush()){alert(BH_MOBILE_VI.failed);return;}const waiting=this.registration.waiting;waiting.addEventListener('statechange',()=>{if(waiting.state==='activated')location.reload();});waiting.postMessage('BH_ACTIVATE_UPDATE');return;}if(this.prompt){await this.prompt.prompt();this.prompt=null;}else alert(BH_MOBILE_VI.help);},
};
addEventListener('beforeinstallprompt',event=>{event.preventDefault();BHPWA.prompt=event;});
addEventListener('load',()=>{if(!BHPlatform.native&&isSecureContext&&'serviceWorker'in navigator)void navigator.serviceWorker.register(new URL('service-worker.js',BHPlatform.base),{scope:BHPlatform.base,updateViaCache:'none'}).then(r=>{BHPWA.registration=r;}).catch(e=>console.warn('PWA chưa sẵn sàng:',e.message));});
(() => {for(const name of['showTitle','showPause']){const original=UI.prototype[name];UI.prototype[name]=function(...args){original.apply(this,args);const panel=this.el.menu.querySelector(name==='showTitle'?'.titlebtns':'.mcscreen'),button=document.createElement('button');button.className='mcbtn';button.id='bh-mobile-app';button.textContent=BHPWA.registration?.waiting?BH_MOBILE_VI.update:BH_MOBILE_VI.install;button.onclick=()=>void BHPWA.install();if(!BHPlatform.native)panel?.append(button);};}})();
