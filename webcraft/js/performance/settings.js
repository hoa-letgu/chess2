'use strict';
const BHGraphics={
  presets:Object.freeze({eco:{renderDist:2,clouds:false,particles:2,minimapMobs:false,scale:.75},balanced:{renderDist:3,clouds:false,particles:1,minimapMobs:false,scale:1},high:{renderDist:4,clouds:true,particles:0,minimapMobs:true,scale:1.5}}),
  fields:['renderDist','clouds','particles','minimapMobs'],base:null,current:'custom',ratio:null,
  read(){try{return JSON.parse(localStorage.getItem('blockhaven.performance.v1')||'{}')||{};}catch{return{};}},
  mobile(){return (typeof BHPlatform!=='undefined'&&BHPlatform.native)||navigator.maxTouchPoints>0&&matchMedia('(pointer: coarse)').matches;},
  init(){const p=this.read();this.prefs={profile:['auto','eco','balanced','high','custom'].includes(p.profile)?p.profile:'auto',touch:['auto','on','off'].includes(p.touch)?p.touch:'auto',adaptive:p.adaptive!==false,monitor:p.monitor===true};},
  persist(){try{localStorage.setItem('blockhaven.performance.v1',JSON.stringify(this.prefs));}catch{}},
  prepare(g){
    if(!this.base)this.base={...g.settings};const selected=this.prefs.profile==='auto'?(this.mobile()?'balanced':'custom'):this.prefs.profile;
    if(selected==='custom'&&this.current!=='custom')for(const key of this.fields)g.settings[key]=this.base[key];
    this.current=selected;const preset=this.presets[selected];if(preset)for(const key of this.fields)g.settings[key]=preset[key];
  },
  resize(g){if(!g.renderer)return;const scale=this.presets[this.current]?.scale??Math.min(devicePixelRatio||1,2),ratio=Math.min(devicePixelRatio||1,this.adaptiveScale??scale);if(this.ratio!==ratio){this.ratio=ratio;g.renderer.setPixelRatio(ratio);g.renderer.setSize(innerWidth,innerHeight);}},
  change(g,key,value){this.prefs[key]=value;this.adaptiveScale=undefined;this.persist();g.applySettings();if(typeof BHTouch!=='undefined')BHTouch.refresh();},
  adapt(g,slowFraction){if(!this.prefs.adaptive||!this.presets[this.current]||slowFraction<.25)return;const next=Math.max(.5,this.ratio-.25);if(next<this.ratio){this.adaptiveScale=next;this.resize(g);}},
};
BHGraphics.init();
(() => {
  const apply=Game.prototype.applySettings,save=Game.prototype.saveSettings;
  Game.prototype.applySettings=function(){BHGraphics.prepare(this);apply.call(this);BHGraphics.resize(this);};
  Game.prototype.saveSettings=function(){if(BHGraphics.current==='custom'||!BHGraphics.base){save.call(this);if(BHGraphics.base)BHGraphics.base={...this.settings};return;}const visible=this.settings;this.settings={...visible};for(const key of BHGraphics.fields)this.settings[key]=BHGraphics.base[key];try{return save.call(this);}finally{this.settings=visible;}};
  addEventListener('resize',()=>BHGraphics.resize(game));
})();
