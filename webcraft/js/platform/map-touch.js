'use strict';
(() => {const open=openBigMap;openBigMap=function(g){open(g);const cv=document.getElementById('bigmapcv');if(cv.dataset.bhTouch)return;cv.dataset.bhTouch='1';const pointers=new Map();let distance=0;
  cv.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||!HUD.big)return;e.preventDefault();cv.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);distance=0;});
  cv.addEventListener('pointermove',e=>{const old=pointers.get(e.pointerId);if(!old||!HUD.big)return;e.preventDefault();pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size===1){HUD.big.ox-=(e.clientX-old[0])/HUD.big.zoom;HUD.big.oz-=(e.clientY-old[1])/HUD.big.zoom;}else{const[a,b]=[...pointers.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(distance>0)HUD.big.zoom=clamp(HUD.big.zoom*d/distance,.5,8);distance=d;}drawBigMap(g);});
  for(const event of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(event,e=>{pointers.delete(e.pointerId);distance=0;});
};})();
