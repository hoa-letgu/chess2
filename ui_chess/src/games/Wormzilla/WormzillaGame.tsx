import { useEffect,useRef,useState } from 'react';
import { io,type Socket } from 'socket.io-client';
import { ArrowLeft,ArrowUpRight,Crown,Gamepad2,Radio,Users,Zap } from 'lucide-react';
import { playerApi } from '@/features/arena/player-api';
import AccountSecurity,{AccountRecovery} from '@/features/arena/AccountSecurity';
import SkinWardrobe from './SkinWardrobe';
import SkinPreview from './SkinPreview';
import {skinById,savedSkin,RARITY_LABELS} from './skins';
import {drawWormSkin} from './skin-renderer';
import './wormzilla.css';
type Point={x:number;y:number};
type Worm=Point&{id:string;name:string;skin:string;skinId?:number;angle:number;score:number;kills:number;boost:boolean;body:Point[]};
type Snapshot={tick:number;size:number;food:(Point&{value:number;color:number})[];players:Worm[]};
type User={id:string;username:string};
type Joined={ok:boolean;id:string;room:string;best:number;error?:string};
const colors=['#a8ff5c','#a18aff','#ff72bb','#54dcff','#ffc76a'];
const number=(n:number)=>new Intl.NumberFormat('vi-VN').format(n);
export default function WormzillaGame({onExit}:{onExit:()=>void}){
  const [user,setUser]=useState<User|null>(null),[loading,setLoading]=useState(true),[authMode,setAuthMode]=useState<'login'|'register'>('login'),[username,setUsername]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false);
  const [room,setRoom]=useState('NEON'),[skin,setSkin]=useState(savedSkin),[connected,setConnected]=useState(false),[phase,setPhase]=useState<'menu'|'playing'|'dead'>('menu'),[error,setError]=useState(''),[death,setDeath]=useState({reason:'',score:0,peak:0,kills:0}),[best,setBest]=useState(0),[snapshot,setSnapshot]=useState<Snapshot|null>(null),[boosting,setBoosting]=useState(false);
  const skinChoice=useRef(skin),selectedSkin=skinById(skin);
  useEffect(()=>{skinChoice.current=skin;try{localStorage.setItem('wormzilla.skin.v1',String(skin));}catch{/* Cosmetic selection remains usable without storage. */}},[skin]);
  const socket=useRef<Socket|null>(null),canvas=useRef<HTMLCanvasElement>(null),world=useRef<Snapshot|null>(null),previous=useRef<Snapshot|null>(null),received=useRef(0),self=useRef(''),input=useRef({angle:0,boost:false}),playing=useRef(false),requesting=useRef(false);
  const view=useRef({x:1200,y:1200,zoom:1});
  useEffect(()=>{let live=true;playerApi<{user:User}>('/me').then(data=>{if(live)setUser(data.user);}).catch(()=>{}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[]);
  useEffect(()=>{
    if(!user)return;const s=io({path:'/arena-socket',withCredentials:true,auth:{activityOnly:true}});socket.current=s;
    s.on('connect',()=>{setConnected(true);setError('');});
    s.on('connect_error',()=>{setConnected(false);setError('Chưa kết nối được đấu trường. Kiểm tra API hoặc đăng nhập lại nếu phiên đã hết hạn.');});
    s.on('disconnect',()=>{setConnected(false);playing.current=false;input.current.boost=false;setBoosting(false);setPhase('menu');setError('Kết nối bị gián đoạn. Khi kết nối trở lại, chọn Vào đấu trường để bắt đầu lượt mới.');});
    s.on('worm:state',(data:Snapshot)=>{previous.current=world.current;world.current=data;received.current=performance.now();setSnapshot(data);});
    s.on('worm:dead',(data:typeof death)=>{playing.current=false;input.current.boost=false;setBoosting(false);setDeath(data);setBest(b=>Math.max(b,data.peak??data.score));setPhase('dead');});
    const timer=setInterval(()=>{if(playing.current&&s.connected)s.emit('worm:input',input.current);},50);
    return()=>{clearInterval(timer);s.emit('worm:leave');s.removeAllListeners();s.disconnect();socket.current=null;playing.current=false;};
  },[user]);
  useEffect(()=>{
    const down=(e:KeyboardEvent)=>{if(!playing.current||/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName))return;
      const dirs:Record<string,number>={ArrowUp:-Math.PI/2,w:-Math.PI/2,ArrowDown:Math.PI/2,s:Math.PI/2,ArrowLeft:Math.PI,a:Math.PI,ArrowRight:0,d:0};
      if(e.key in dirs){e.preventDefault();input.current.angle=dirs[e.key];}if(e.code==='Space'){e.preventDefault();input.current.boost=true;setBoosting(true);}};
    const release=()=>{input.current.boost=false;setBoosting(false);};const up=(e:KeyboardEvent)=>{if(e.code==='Space')release();};
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',release);
    return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',release);};
  },[]);
  useEffect(()=>{
    const el=canvas.current;if(!el)return;const ctx=el.getContext('2d');if(!ctx)return;let frame=0,lastSelf='';const camera={x:1200,y:1200};
    const draw=(time:number)=>{
      const rect=el.getBoundingClientRect(),w=rect.width,h=rect.height,dpr=Math.min(devicePixelRatio||1,2);
      if(el.width!==Math.round(w*dpr)||el.height!==Math.round(h*dpr)){el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);}
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#0b101a';ctx.fillRect(0,0,w,h);
      const data=world.current,me=data?.players.find(p=>p.id===self.current);const zoom=w<760?.85:.95;
      if(me&&lastSelf!==me.id){camera.x=me.x;camera.y=me.y;}lastSelf=me?.id??'';
      camera.x+=((me?.x??1200)-camera.x)*.085;camera.y+=((me?.y??1200)-camera.y)*.085;
      camera.x=Math.max(Math.min(1200,w/zoom/2),Math.min(2400-Math.min(1200,w/zoom/2),camera.x));camera.y=Math.max(Math.min(1200,h/zoom/2),Math.min(2400-Math.min(1200,h/zoom/2),camera.y));view.current={...camera,zoom};
      ctx.save();ctx.translate(w/2-camera.x*zoom,h/2-camera.y*zoom);ctx.scale(zoom,zoom);
      ctx.strokeStyle='#a2a5eb0e';ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<=2400;i+=60){ctx.moveTo(i,0);ctx.lineTo(i,2400);ctx.moveTo(0,i);ctx.lineTo(2400,i);}ctx.stroke();ctx.strokeStyle='#a18aff';ctx.lineWidth=5;ctx.strokeRect(0,0,2400,2400);
      const drawWorm=(p:Worm,body:Point[])=>{
        drawWormSkin(ctx,body,p.angle,p.skinId??colors.indexOf(p.skin),p.boost);
        const head=body[0];if(!head)return;ctx.font='600 13px system-ui';ctx.textAlign='center';ctx.fillStyle=p.id===self.current?'#caff91':'#e3e6f4';ctx.fillText(p.name,head.x,head.y-35);
      };
      if(data){
        for(const f of data.food){if(Math.abs(f.x-camera.x)>w/zoom/2+50||Math.abs(f.y-camera.y)>h/zoom/2+50)continue;ctx.fillStyle=colors[f.color];ctx.shadowColor=colors[f.color];ctx.shadowBlur=9;ctx.beginPath();ctx.arc(f.x,f.y,f.value>1?6:3.5,0,Math.PI*2);ctx.fill();}ctx.shadowBlur=0;
        const t=Math.min(1,(time-received.current)/100);
        for(const p of data.players){const old=previous.current?.players.find(a=>a.id===p.id);drawWorm(p,p.body.map((b,i)=>{const a=old?.body[i]??b;return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};}));}
      }else{
        for(let i=0;i<90;i++){ctx.fillStyle=colors[i%5]+'88';ctx.beginPath();ctx.arc(600+(i*173)%1200,500+(i*311)%1400,4,0,7);ctx.fill();}
        for(let j=0;j<3;j++){const body=Array.from({length:65},(_,i)=>({x:600+j*450+Math.sin(i*.06+j*2+time*.00015)*190,y:700+i*12+j*70}));drawWorm({id:'',name:'',skin:colors[j],skinId:j===0?skinChoice.current:j,angle:-1.2,score:20,kills:0,boost:false,body,...body[0]},body);}
      }
      ctx.restore();frame=requestAnimationFrame(draw);
    };frame=requestAnimationFrame(draw);return()=>cancelAnimationFrame(frame);
  },[]);
  const join=()=>{
    if(!socket.current?.connected||requesting.current)return;requesting.current=true;setBusy(true);setError('');
    socket.current.timeout(5000).emit('worm:join',{room,skin},(err:Error|null,data:Joined)=>{requesting.current=false;setBusy(false);if(err||!data?.ok){setError(data?.error??'Không nhận được phản hồi. Hãy thử lại.');return;}self.current=data.id;setRoom(data.room);setBest(data.best);playing.current=true;input.current.boost=false;setPhase('playing');});
  };
  const boost=(value:boolean)=>{input.current.boost=value;setBoosting(value);};
  const me=snapshot?.players.find(p=>p.id===self.current),ranking=[...(snapshot?.players??[])].sort((a,b)=>b.score-a.score),rank=ranking.findIndex(p=>p.id===self.current)+1;
  const auth=async()=>{if(busy)return;setBusy(true);setError('');try{const data=await playerApi<{user:User}>('/auth/'+authMode,{username,password});setPassword('');setUser(data.user);}catch(e){setError(e instanceof Error?e.message:'Không thể đăng nhập.');}finally{setBusy(false);}};
  return <main className="wz-game" data-phase={phase}>
    <canvas ref={canvas} className="wz-canvas" aria-label="Đấu trường WORMZILLA.IO" onPointerMove={e=>{if(!playing.current)return;const r=e.currentTarget.getBoundingClientRect();const me=world.current?.players.find(p=>p.id===self.current);if(me)input.current.angle=Math.atan2((e.clientY-r.top-r.height/2)/view.current.zoom+view.current.y-me.y,(e.clientX-r.left-r.width/2)/view.current.zoom+view.current.x-me.x);}}/>
    <header className="wz-header"><button className="wz-back" onClick={onExit}><ArrowLeft size={18}/><span>Sảnh game</span></button><a className="wz-logo" href="#" onClick={e=>e.preventDefault()}>WORM<span>ZILLA</span><i>.IO</i></a><div className="wz-live"><span className={connected?'online':''}/>{connected?'LIVE ARENA':'NEON PLAYGROUND'}</div></header>
    {phase==='playing'&&<><section className="wz-stats" aria-label="Thành tích hiện tại"><span><small>NĂNG LƯỢNG</small><strong>{number(me?.score??20)} <Zap size={19}/></strong></span><span><small>THỨ HẠNG</small><strong>#{rank||'—'}<em>/ {ranking.length}</em></strong></span><span><small>HẠ GỤC</small><strong>{me?.kills??0}</strong></span></section><aside className="wz-ranking"><h2><Crown size={17}/> TOP ĐẤU TRƯỜNG</h2>{ranking.slice(0,5).map((p,i)=><div key={p.id} className={p.id===self.current?'is-me':''}><b>{i+1}</b><span style={{color:p.skin}}>{p.name}{p.id===self.current?' (bạn)':''}</span><strong>{number(p.score)}</strong></div>)}</aside><div className="wz-room-tag"><Radio size={13}/> PHÒNG {room} · {ranking.length}/16</div>
      <div className="wz-minimap" aria-label="Bản đồ nhỏ">{snapshot?.players.map(p=><i key={p.id} style={{left:`${p.x/24}%`,top:`${p.y/24}%`,background:p.id===self.current?'#fff':p.skin,width:p.id===self.current?7:4,height:p.id===self.current?7:4}}/>)}</div>
      <div className="wz-joystick" role="button" tabIndex={0} aria-label="Cần điều hướng; cũng có thể dùng phím mũi tên" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);const r=e.currentTarget.getBoundingClientRect();input.current.angle=Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2);}} onPointerMove={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))return;const r=e.currentTarget.getBoundingClientRect();input.current.angle=Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2);}}><i/><span>DI CHUYỂN</span></div>
      <button className={`wz-boost ${boosting?'active':''}`} aria-label="Giữ để tăng tốc" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);boost(true);}} onPointerUp={()=>boost(false)} onPointerCancel={()=>boost(false)} onLostPointerCapture={()=>boost(false)} onKeyDown={e=>{if(e.key==='Enter')boost(true);}} onKeyUp={()=>boost(false)}><Zap size={26}/><span>TĂNG TỐC</span><small>Giữ · Space</small></button><div className="wz-instructions">Chuột / WASD để lái <span>·</span> Giữ Space để tăng tốc <span>·</span> Tăng tốc tiêu hao năng lượng</div>
      <button className="wz-leave" onClick={()=>{socket.current?.emit('worm:leave');playing.current=false;boost(false);setPhase('menu');}}>Rời đấu trường</button></>}
    {phase!=='playing'&&<div className="wz-overlay"><section className="wz-menu"><div className="wz-menu-content"><div className="wz-eyebrow"><span/> MULTIPLAYER · FREE TO PLAY</div><h1>{phase==='dead'?<>Một lần ngã.<br/><span>Một lần comeback.</span></>:<>Nhỏ nhưng lì.<br/><span>Lớn là trùm.</span></>}</h1><p className="wz-intro">Ăn năng lượng. Lượn thật khéo. Chiếm spotlight.<br/>Đấu trường sâu neon dành cho hội bạn mê tốc độ.</p>
      {phase==='dead'&&<div className="wz-result" role="status"><p>{death.reason}</p><strong>{number(death.score)} <small>năng lượng</small></strong><span>{death.kills} hạ gục · Kỷ lục {number(best)}</span></div>}
      <SkinWardrobe selected={skin} onSelect={setSkin}/>
      {error&&<p className="wz-error" role="alert">{error}</p>}
      {loading?<p role="status">Đang kiểm tra tài khoản…</p>:!user?<form className="wz-auth" onSubmit={e=>{e.preventDefault();void auth();}}><p>Dùng tài khoản Board Arena để chơi cùng mọi người.</p><label>Tên đăng nhập<input autoComplete="username" required value={username} onChange={e=>setUsername(e.target.value)}/></label><label>Mật khẩu<input type="password" autoComplete={authMode==='login'?'current-password':'new-password'} required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="wz-primary" disabled={busy}>{busy?'Đang xử lý…':authMode==='login'?'Đăng nhập để chơi':'Tạo tài khoản' }<ArrowUpRight size={19}/></button><button type="button" className="wz-text" onClick={()=>setAuthMode(authMode==='login'?'register':'login')}>{authMode==='login'?'Chưa có tài khoản? Đăng ký':'Đã có tài khoản? Đăng nhập'}</button><AccountRecovery/></form>:<><div className="wz-identity"><span><Users size={16}/> {user.username}</span><AccountSecurity onSessionChanged={()=>{socket.current?.disconnect();setUser(null);setError('Vui lòng đăng nhập lại bằng mật khẩu mới.');}}/></div><div className="wz-options"><label>Mã phòng <small>Cùng mã, cùng đấu trường</small><input aria-label="Mã phòng WORMZILLA" value={room} maxLength={16} onChange={e=>setRoom(e.target.value.toUpperCase())}/></label></div><button className="wz-primary" onClick={join} disabled={!connected||busy}><Gamepad2 size={22}/>{busy?'Đang vào…':phase==='dead'?'COMEBACK NGAY':'VÀO ĐẤU TRƯỜNG'}<ArrowUpRight size={23}/></button><p className="wz-free">0 xu · Tối đa 16 người / phòng · Không mất xu khi thua</p></>}
      <details className="wz-rules"><summary>Cách chơi & luật đấu trường</summary><p>Ăn hạt sáng để tăng điểm và dài hơn. Chạm thân đối thủ hoặc rìa bản đồ sẽ kết thúc lượt; va trực diện thì cả hai bị hạ. Không va chạm với chính mình. Sau khi xuất hiện có 1,75 giây bảo vệ va chạm giữa người chơi. Giữ tăng tốc tiêu hao điểm, dừng ở mức 20. Di chuyển liên tục bằng chuột, WASD hoặc cần cảm ứng; chơi lại không giới hạn. Phòng mới bắt đầu ngay, không cần chờ đủ người.</p><p>Máy chủ quyết định di chuyển, điểm và va chạm. Mất kết nối sẽ kết thúc lượt; vào lại bắt đầu lượt mới. Kỷ lục cá nhân lưu SQLite. Đây là game sinh tồn tự do, không tính vào tỷ lệ thắng của các bàn cờ hay dùng ví xu.</p></details>
    </div><div className="wz-menu-art wz-skin-art"><span className="wz-orbit orbit-one"/><span className="wz-orbit orbit-two"/><SkinPreview skin={skin}/><div className="wz-art-caption"><span className={"wz-rarity rarity-"+selectedSkin.rarity}>{RARITY_LABELS[selectedSkin.rarity]}</span><strong>{selectedSkin.name}</strong><small>SKIN COLLECTION · WORMZILLA.IO</small></div><i className="wz-spark spark-one">✦</i><i className="wz-spark spark-two">✦</i></div></section><footer className="wz-menu-footer"><span><Radio size={14}/> Thời gian thực</span><span><Users size={14}/> Rủ hội bạn vào cùng mã phòng</span><span><Zap size={14}/> Chơi ngay trên trình duyệt</span></footer></div>}
  </main>;
}
