'use strict';
// Same-origin navigation keeps Arena cookies and this browser's existing saves.
(() => {
  if(BHPlatform.native||new URLSearchParams(location.search).get('from')!=='arena')return;
  for(const name of['showTitle','showPause']){
    const original=UI.prototype[name];UI.prototype[name]=function(...args){
      original.apply(this,args);const panel=this.el.menu.querySelector(name==='showTitle'?'.titlebtns':'.mcscreen');if(!panel)return;
      const button=document.createElement('button');button.className='mcbtn';button.id='bh-back-to-arena';button.textContent=BH_LOBBY_VI.back;
      button.onclick=async()=>{button.disabled=true;button.textContent=BH_LOBBY_VI.leaving;try{if(!await BHMobileLife.flush()){alert(BH_MOBILE_VI.failed);return;}if(BHMP.active)await BHMP.leave();location.assign('/');}catch(error){alert(error.message||BH_MOBILE_VI.failed);}finally{button.disabled=false;button.textContent=BH_LOBBY_VI.back;}};panel.append(button);
    };
  }
})();
