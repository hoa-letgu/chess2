'use strict';
const BHCommunity={
  async share(){
    const bytes=await BHImporter.publicWorldBytes();
    const entry=await BHStorage.cloud.api('/community/v1/maps',{category:'building',description:'Bản đồ tự xây dựng trong BLOCK HAVEN.',visibility:'private',rightsConfirmed:true});
    const response=await BHImporter.request('/api/blockhaven/community/v1/maps/'+entry.id+'/versions?expectedRevision='+entry.revision+'&rightsConfirmed=true',{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/octet-stream','X-Filename':'world.bhmap','X-Arena-Request':'1'},body:bytes});
    if(!response.ok)throw Error((await response.json()).error);
    location.href='community/?'+new URLSearchParams({map:entry.id,repository:'local',version:'1'});
  },
  async open(){
    const q=new URL(location.href).searchParams,id=q.get('community'),version=Number(q.get('version'));if(!id)return;
    if(!/^[a-f0-9-]{36}$/.test(id)||!Number.isInteger(version)||version<1)throw Error('Liên kết map không hợp lệ.');
    for(let i=0;i<1500&&!document.querySelector('.titlebtns');i++)await new Promise(r=>setTimeout(r,20));
    await BHStorage.session();if(!BHStorage.user){game.ui.showStorageAccount();throw Error('Đăng nhập rồi mở lại liên kết Chơi map.');}
    BHStorage.mode='cloud';let request=q.get('request');if(!/^[-a-f0-9]{36}$/.test(request??'')){request=BHChunkCodec.uuid();const u=new URL(location.href);u.searchParams.set('request',request);history.replaceState(null,'',u);}
    const result=await BHStorage.cloud.api('/community/v1/maps/'+id+'/play',{version,requestId:request});
    await game.loadWorld(result.worldId);if(game.state!=='playing')throw Error('Chưa mở được world bản sao. Bản map gốc vẫn giữ nguyên.');
    if(result.kind==='structure'){
      game.pause();const placement=await BHStorage.cloud.api('/community/v1/maps/'+id+'/versions/'+version+'/placement');BHImporter.ui=game.ui;BHImporter.selected={...placement.summary,id};BHImporter.asset=placement.asset;BHImporter.preview();
    }
    // A normal reload resumes the game title; explicit Play creates/reopens the requested private copy.
    const url=new URL(location.href);for(const key of ['community','version','request'])url.searchParams.delete(key);history.replaceState(null,'',url);
  }
};
(() => {
  const title=UI.prototype.showTitle;
  UI.prototype.showTitle=function(){title.call(this);const button=document.createElement('button');button.className='mcbtn';button.textContent=BH_I18N.t('community.title');button.onclick=()=>location.href='community/';this.el.menu.querySelector('.titlebtns').append(button);};
  const show=BHImporter.show;
  BHImporter.show=function(ui){show.call(this,ui);const panel=ui.el.menu.querySelector('.mcscreen');if(!panel)return;const button=document.createElement('button');button.className='mcbtn';button.textContent=BH_I18N.t('community.open');button.onclick=()=>this.run(async()=>{if(this.inWorld())await game.save();location.href='community/';});panel.append(button);
    if(this.inWorld()){const share=document.createElement('button');share.className='mcbtn';share.textContent=BH_I18N.t('community.share');share.dataset.importButton='';share.onclick=()=>this.run(()=>BHCommunity.share());panel.append(share);}
  };
  window.addEventListener('load',()=>{void BHCommunity.open().catch(e=>{BHImporter.ui=game.ui;BHImporter.notice(e.message);});});
})();
