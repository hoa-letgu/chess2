import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,BookOpen,Compass,Fish,Magnet,Pause,Settings,Shield,Timer,Volume2,VolumeX,Waves,Zap} from 'lucide-react';
import {OceanWorld,LEVELS,ZONES,zoneAt,levelAt,type Point} from './engine';
import {drawOcean,type Camera,type OceanEffect} from './ocean-renderer';
import {elapsedText,powerText,speciesAt} from './species';
import FishPortrait from './FishPortrait';
import OceanMenu,{type OceanPhase} from './OceanMenu';
import OceanDialogs,{type OceanDialog} from './OceanDialogs';
import './ocean.css';

const readBest=()=>{try{const n=Number(localStorage.getItem('ocean-eater-best'));return Number.isSafeInteger(n)&&n>0?n:0;}catch{return 0;}};
function preferences(){try{const v=JSON.parse(localStorage.getItem('ocean-eater.settings.v2')??'{}') as {sound?:unknown;numbers?:unknown};return{sound:v.sound!==false,numbers:v.numbers!==false};}catch{return{sound:true,numbers:true};}}
function readHud(w:OceanWorld){const p=w.player;return{power:p.power,zone:zoneAt(p),level:levelAt(p.power),eaten:w.eaten,stamina:w.stamina,shield:w.shield,magnet:w.magnet,dash:w.dash,elapsed:w.time,x:p.x,y:p.y};}
export default function OceanEaterGame({onExit}:{onExit:()=>void}){
  const [initialWorld]=useState(()=>new OceanWorld()),[prefs]=useState(preferences);
  const canvas=useRef<HTMLCanvasElement>(null),world=useRef(initialWorld),phaseRef=useRef<OceanPhase>('menu'),direction=useRef<Point>({x:0,y:0}),boost=useRef(false),keys=useRef(new Set<string>()),camera=useRef<Camera>({x:0,y:-220,zoom:1}),effects=useRef<OceanEffect[]>([]),audio=useRef<AudioContext|null>(null),soundRef=useRef(prefs.sound),numbersRef=useRef(prefs.numbers),dialogRef=useRef<OceanDialog>(null),steeringPointer=useRef<number|null>(null);
  const [phase,setPhase]=useState<OceanPhase>('menu'),[dialog,setDialog]=useState<OceanDialog>(null),[sound,setSound]=useState(prefs.sound),[numbers,setNumbers]=useState(prefs.numbers),[best,setBest]=useState(readBest),[hud,setHud]=useState(()=>readHud(initialWorld)),[notice,setNotice]=useState('Mục tiêu xanh là cá bạn có thể ăn!'),[reason,setReason]=useState('');
  const changePhase=(value:OceanPhase)=>{phaseRef.current=value;setPhase(value);direction.current={x:0,y:0};boost.current=false;keys.current.clear();steeringPointer.current=null;};
  const saveBest=(value:number)=>{setBest(old=>Math.max(old,value));try{localStorage.setItem('ocean-eater-best',String(Math.max(readBest(),value)));}catch{/* Storage can be unavailable in private browsing. */}};
  const closeDialog=()=>{dialogRef.current=null;setDialog(null);};
  const openDialog=(mode:OceanDialog)=>{if(phaseRef.current==='playing')changePhase('paused');dialogRef.current=mode;setDialog(mode);};
  const start=()=>{world.current=new OceanWorld();effects.current=[];camera.current={x:0,y:-220,zoom:1};setHud(readHud(world.current));setNotice('Mục tiêu xanh là cá bạn có thể ăn!');setReason('');closeDialog();changePhase('playing');canvas.current?.focus();if(!audio.current){try{audio.current=new AudioContext();}catch{/* Sound is optional. */}}void audio.current?.resume().catch(()=>{});};
  const resume=()=>{changePhase('playing');canvas.current?.focus();};
  const toggleSound=()=>setSound(v=>{soundRef.current=!v;return !v;});
  const toggleNumbers=()=>setNumbers(v=>{numbersRef.current=!v;return !v;});
  useEffect(()=>{try{localStorage.setItem('ocean-eater.settings.v2',JSON.stringify({sound,numbers}));}catch{/* Cosmetic preferences do not block play. */}},[sound,numbers]);
  useEffect(()=>{
    const down=(e:KeyboardEvent)=>{
      if(e.defaultPrevented)return;
      if(e.code==='Escape'){if(dialogRef.current){dialogRef.current=null;setDialog(null);}else if(phaseRef.current==='playing')changePhase('paused');else if(phaseRef.current==='paused')resume();return;}
      if(dialogRef.current||phaseRef.current!=='playing')return;
      if(e.code==='Space'&&(e.target as HTMLElement).closest('button'))return;
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys.current.add(e.key.toLowerCase());if(e.code==='Space')boost.current=true;
    };
    const up=(e:KeyboardEvent)=>{keys.current.delete(e.key.toLowerCase());if(e.code==='Space')boost.current=false;if(!keys.current.size)direction.current={x:0,y:0};};
    const pause=()=>{if(phaseRef.current==='playing')changePhase('paused');};
    const visibility=()=>{if(document.hidden)pause();};
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',pause);document.addEventListener('visibilitychange',visibility);
    return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',visibility);void audio.current?.close();};
  },[]);
  useEffect(()=>{
    const el=canvas.current,ctx=el?.getContext('2d');if(!el||!ctx)return;let frame=0,last=performance.now(),lastHud=0,lastZone=0;
    const render=(time:number)=>{
      const dt=Math.min(.05,(time-last)/1000);last=time;const rect=el.getBoundingClientRect(),w=rect.width,h=rect.height,dpr=Math.min(devicePixelRatio||1,2);
      if(el.width!==Math.round(w*dpr)||el.height!==Math.round(h*dpr)){el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);}
      const game=world.current,p=game.player;
      if(phaseRef.current==='playing'){
        const k=keys.current;if(k.size)direction.current={x:(k.has('arrowright')||k.has('d')?1:0)-(k.has('arrowleft')||k.has('a')?1:0),y:(k.has('arrowdown')||k.has('s')?1:0)-(k.has('arrowup')||k.has('w')?1:0)};
        const events=game.step(dt,direction.current,boost.current);
        for(const event of events){
          effects.current.push({...event,life:event.kind==='level'?1.6:1,duration:event.kind==='level'?1.6:1});if(effects.current.length>64)effects.current.shift();
          if(event.kind==='level')setNotice('TIẾN HÓA · '+speciesAt(levelAt(p.power)).name);
          if(event.kind==='pickup')setNotice(event.text);
          if(event.kind==='eat'&&soundRef.current&&audio.current?.state==='running'){const ac=audio.current,o=ac.createOscillator(),gain=ac.createGain();o.connect(gain);gain.connect(ac.destination);o.frequency.setValueAtTime(470,ac.currentTime);o.frequency.exponentialRampToValueAtTime(920,ac.currentTime+.08);gain.gain.setValueAtTime(.025,ac.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.1);o.start();o.stop(ac.currentTime+.11);}
        }
        effects.current=effects.current.filter(e=>(e.life-=dt)>0);
        if(game.status!=='playing'){setHud(readHud(game));saveBest(p.power);setReason(events.find(e=>e.kind==='death')?.text??'Bạn đã đánh bại Leviathan ở vùng biển cuối!');changePhase(game.status==='won'?'won':'dead');}
        const zone=zoneAt(p);if(zone!==lastZone){lastZone=zone;setNotice('VÙNG '+(zone+1)+' · '+ZONES[zone]);}
        if(time-lastHud>100){lastHud=time;setHud(readHud(game));}
      }
      const cam=camera.current;cam.zoom=Math.max(.66,(w<700?.9:1.05)-levelAt(p.power)*.025);cam.x+=(p.x-cam.x)*.1;const targetY=Math.min(p.y,-Math.max(0,h*.48-120)/cam.zoom);cam.y+=(targetY-cam.y)*.1;
      ctx.setTransform(dpr,0,0,dpr,0,0);drawOcean(ctx,w,h,game,cam,effects.current,numbersRef.current,phaseRef.current==='menu',phaseRef.current==='menu'?time*.001:game.time);frame=requestAnimationFrame(render);
    };frame=requestAnimationFrame(render);return()=>cancelAnimationFrame(frame);
  },[]);
  const aim=(clientX:number,clientY:number)=>{const el=canvas.current;if(!el)return;const r=el.getBoundingClientRect(),cam=camera.current,p=world.current.player;direction.current={x:(clientX-r.left-r.width/2)/cam.zoom+cam.x-p.x,y:(clientY-r.top-r.height*.52)/cam.zoom+cam.y-p.y};};
  const stopSteering=(id:number)=>{if(steeringPointer.current===id){steeringPointer.current=null;direction.current={x:0,y:0};}};
  const next=LEVELS[hud.level+1]??30000000,progress=Math.max(0,Math.min(100,(hud.power-LEVELS[hud.level])/(next-LEVELS[hud.level])*100));
  return <main className="oe-game" data-phase={phase}>
    <canvas ref={canvas} tabIndex={-1} className="oe-canvas" aria-label="Đại dương gồm 10 vành cung"
      onPointerDown={e=>{if(phaseRef.current!=='playing'||steeringPointer.current!==null)return;steeringPointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);aim(e.clientX,e.clientY);}}
      onPointerMove={e=>{if(phaseRef.current==='playing'&&(e.pointerType==='mouse'||steeringPointer.current===e.pointerId))aim(e.clientX,e.clientY);}}
      onPointerUp={e=>stopSteering(e.pointerId)} onPointerCancel={e=>stopSteering(e.pointerId)} onLostPointerCapture={e=>stopSteering(e.pointerId)}/>
    <header className="oe-header"><button onClick={()=>{saveBest(world.current.player.power);onExit();}} aria-label="Sảnh game"><ArrowLeft size={21}/><span>Sảnh game</span></button><div className="oe-brand"><Waves size={24}/><strong>OCEAN<span>CHOMP</span></strong></div><div className="oe-tools"><button aria-label={sound?'Tắt âm thanh':'Bật âm thanh'} onClick={toggleSound}>{sound?<Volume2 size={20}/>:<VolumeX size={20}/>}</button><button aria-label="Cài đặt và hướng dẫn" onClick={()=>openDialog('help')}><Settings size={20}/></button>{phase==='playing'&&<button aria-label="Tạm dừng" onClick={()=>changePhase('paused')}><Pause size={21}/></button>}</div></header>
    {phase==='playing'&&<>
      <section className="oe-hud" aria-label="Sức mạnh của cá"><div className="oe-hud-avatar"><FishPortrait level={hud.level}/><b>{hud.level+1}</b></div><div><small>SỨC MẠNH CỦA BẠN</small><strong data-power={hud.power}>{powerText(hud.power)}</strong><span>{speciesAt(hud.level).name}</span></div></section>
      <div className="oe-run-stats"><span data-elapsed={hud.elapsed} aria-label="Thời gian bơi"><Timer size={17}/>{elapsedText(hud.elapsed)}</span><span aria-label="Cá đã săn"><Fish size={18}/><b>{powerText(hud.eaten)}</b><small>đã săn</small></span></div>
      <button className="oe-zone" onClick={()=>openDialog('map')} aria-label="Bản đồ 10 vùng"><Compass size={22}/><span>VÙNG {hud.zone+1}/10<strong>{ZONES[hud.zone]}</strong></span></button>
      <p className="oe-notice" aria-live="polite">{notice}</p><div className="oe-buffs">{hud.shield>0&&<span className="buff-shield"><Shield size={17}/>{Math.ceil(hud.shield)}s</span>}{hud.magnet>0&&<span className="buff-magnet"><Magnet size={17}/>{Math.ceil(hud.magnet)}s</span>}{hud.dash>0&&<span className="buff-dash"><Zap size={17}/>{Math.ceil(hud.dash)}s</span>}</div>
      <div className="oe-stick" role="button" tabIndex={0} aria-label="Cần lái cá; dùng phím mũi tên trên bàn phím"
        onPointerDown={e=>{if(steeringPointer.current!==null)return;steeringPointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);const r=e.currentTarget.getBoundingClientRect();direction.current={x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2};}}
        onPointerMove={e=>{if(steeringPointer.current!==e.pointerId)return;const r=e.currentTarget.getBoundingClientRect();direction.current={x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2};}}
        onPointerUp={e=>stopSteering(e.pointerId)} onPointerCancel={e=>stopSteering(e.pointerId)} onLostPointerCapture={e=>stopSteering(e.pointerId)}><i/><span>DI CHUYỂN</span></div>
      <button className="oe-boost" aria-label="Giữ để tăng tốc" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);boost.current=true;}} onPointerUp={()=>boost.current=false} onPointerCancel={()=>boost.current=false} onLostPointerCapture={()=>boost.current=false} onKeyDown={e=>{if(e.key==='Enter'||e.code==='Space')boost.current=true;}} onKeyUp={()=>boost.current=false}><Zap size={31} fill="currentColor"/><strong>TĂNG TỐC</strong><i role="progressbar" aria-label="Thể lực tăng tốc" aria-valuenow={Math.round(hud.stamina*100)} aria-valuemin={0} aria-valuemax={100}><em style={{width:Math.round(hud.stamina*100)+'%'}}/></i></button>
      <div className="oe-evolution"><FishPortrait level={hud.level}/><div><span>TIẾN HÓA {hud.level+1}/10 <b>{powerText(next)}</b></span><i role="progressbar" aria-label="Tiến độ tiến hóa" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}><em style={{width:progress+'%'}}/></i></div><FishPortrait level={Math.min(9,hud.level+1)}/></div><p className="oe-controls">Chuột / WASD để bơi · Space tăng tốc · Esc tạm dừng</p>
    </>}
    {phase!=='playing'&&!dialog&&<OceanMenu phase={phase} best={best} power={hud.power} eaten={hud.eaten} level={hud.level} reason={reason} onStart={start} onResume={resume} onMap={()=>openDialog('map')} onCollection={()=>openDialog('collection')}/>}
    <OceanDialogs mode={dialog} onClose={closeDialog} best={best} power={hud.power} position={hud} sound={sound} numbers={numbers} onSound={toggleSound} onNumbers={toggleNumbers}/>
    {phase==='menu'&&<div className="oe-bottom-note"><Shield size={14}/><span>Không cần tài khoản · Không sử dụng xu</span><BookOpen size={14}/></div>}
  </main>;
}
