// Derived from Pirate Seas, MIT, Copyright (c) 2026 Multiplayer Agent.
// Source ccd1b045862887a216aa625e0a7ae50fe9492fe5, index.html makeIslands/mulberry32/wobble.
// Adaptation: parameters instead of CONFIG globals; expose the outline for voxel sampling.
export function mulberry32(a){return()=>{a|=0;a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
export function makeIslands(seed,{islands=11,world=100}={}){
  const r=mulberry32(seed),out=[],TAU=Math.PI*2;
  for(let tries=0;out.length<islands&&tries<500;tries++){
    const a=r()*TAU,d=20+r()*(world-30),rad=4+r()*6.5,x=Math.sin(a)*d,z=Math.cos(a)*d;
    if(out.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+rad+13))continue;
    out.push({x,z,r:rad,p1:r()*TAU,p2:r()*TAU,hill:.35+r()*.4,peak:r()<.3,hut:r()<.4,palms:1+Math.floor(rad/2.6)});
  }return out;
}
export function outline(o,angle){return 1+.14*Math.sin(3*angle+o.p1)+.07*Math.sin(5*angle+o.p2);}
