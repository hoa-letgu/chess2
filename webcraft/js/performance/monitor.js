'use strict';
const BHPerf={panel:null,samples:[],generated:[],meshed:[],last:0,nextUI:0,adaptStart:0,adaptFrames:0,slowFrames:0,
  enabled(){return BHGraphics.prefs.monitor;},
  stats(a){if(!a.length)return{n:0};const b=a.slice().sort((a,b)=>a-b);return{n:b.length,p50:b[Math.floor((b.length-1)*.5)],p95:b[Math.floor((b.length-1)*.95)],max:b.at(-1)};},
  environment(g){const gl=g.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');return{userAgent:navigator.userAgent,viewport:[innerWidth,innerHeight],buffer:[g.renderer.domElement.width,g.renderer.domElement.height],gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,backend:gl.getParameter(gl.VERSION),emulatedOrPhysical:'Người đo cần tự ghi thiết bị thật hoặc giả lập',profile:BHGraphics.current,renderDist:g.settings.renderDist};},
  report(g){return{version:1,fps:this.samples.length?this.samples.length*1000/this.samples.reduce((sum,s)=>sum+s.frame,0):0,environment:this.environment(g),frameMs:this.stats(this.samples.map(s=>s.frame)),cpuFrameMs:this.stats(this.samples.map(s=>s.cpu)),drawCalls:this.stats(this.samples.map(s=>s.calls)),triangles:this.stats(this.samples.map(s=>s.tri)),generationMs:this.stats(this.generated),meshMs:this.stats(this.meshed),heap:performance.memory?{used:performance.memory.usedJSHeapSize,total:performance.memory.totalJSHeapSize}:null,chunks:g.world?.chunks.size??0,renderer:g.renderer.info.memory};},
  update(g,now,cpu,calls,tri){
    if(g.state!=='playing'||document.hidden){this.last=0;this.adaptStart=now;this.adaptFrames=this.slowFrames=0;return;}
    const dt=this.last?now-this.last:0;this.last=now;if(!dt)return;
    if(BHGraphics.prefs.adaptive&&BHGraphics.presets[BHGraphics.current]){if(!this.adaptStart)this.adaptStart=now;this.adaptFrames++;if(dt>40)this.slowFrames++;if(now-this.adaptStart>8000){BHGraphics.adapt(g,this.slowFrames/this.adaptFrames);this.adaptStart=now;this.adaptFrames=this.slowFrames=0;}}
    if(!this.enabled())return;this.samples.push({frame:dt,cpu,calls,tri});if(this.samples.length>600)this.samples.shift();if(now<this.nextUI)return;this.nextUI=now+1000;
    let el=this.panel;if(!el){el=this.panel=document.createElement('output');el.id='bh-performance';document.body.append(el);}const r=this.report(g),fps=r.fps,heap=r.heap?Math.round(r.heap.used/1048576)+' MiB':'—';el.textContent=`${BH_PERF_VI.fps} ${fps.toFixed(0)} · p95 ${(r.frameMs.p95??0).toFixed(1)} ms\n${BH_PERF_VI.cpu} ${cpu.toFixed(1)} ms · ${BH_PERF_VI.ram} ${heap}\n${BH_PERF_VI.draw} ${calls} · ${BH_PERF_VI.chunks} ${r.chunks}\n${BH_PERF_VI.triangles} ${tri} · ${BH_PERF_VI.scale} ${BHGraphics.ratio.toFixed(2)}`;
  },
  download(g){const blob=new Blob([JSON.stringify(this.report(g),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='block-haven-performance.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},
};
(() => {
  const frame=Game.prototype.frame,gen=World.prototype.generateChunk,mesh=buildChunkMesh;
  Game.prototype.frame=function(now){const enabled=BHPerf.enabled(),measure=enabled||BHGraphics.prefs.adaptive&&BHGraphics.presets[BHGraphics.current];if(!measure){if(BHPerf.panel){BHPerf.panel.remove();BHPerf.panel=null;}BHPerf.last=0;return frame.call(this,now);}const r=this.renderer,auto=r?.info.autoReset,start=enabled?performance.now():0;if(enabled&&r){r.info.autoReset=false;r.info.reset();}try{return frame.call(this,now);}finally{if(enabled&&r)r.info.autoReset=auto;BHPerf.update(this,now,enabled?performance.now()-start:0,r?.info.render.calls??0,r?.info.render.triangles??0);const el=BHPerf.panel;if(el)el.hidden=!enabled||this.state!=='playing';}};
  World.prototype.generateChunk=function(...args){if(!BHPerf.enabled())return gen.apply(this,args);const t=performance.now();try{return gen.apply(this,args);}finally{BHPerf.generated.push(performance.now()-t);if(BHPerf.generated.length>600)BHPerf.generated.shift();}};
  buildChunkMesh=function(...args){if(!BHPerf.enabled())return mesh(...args);const t=performance.now();try{return mesh(...args);}finally{BHPerf.meshed.push(performance.now()-t);if(BHPerf.meshed.length>600)BHPerf.meshed.shift();}};
})();
