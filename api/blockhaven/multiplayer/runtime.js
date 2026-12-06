import {MultiplayerStore,digest} from './store.js';
import {ChunkGenerator} from './generator.js';
import {RoomWorld,BUILD_NAMES} from './world.js';
import {REGISTRY_HASH,REGISTRY} from '../importer/mapping.js';
import {invalid} from '../importer/limits.js';
import {randomUUID,randomBytes} from 'node:crypto';
import {mobileOrigin} from '../mobile-auth.js';
import {initExploration,readExploration,writeExploration} from '../exploration.js';

export function installMultiplayer(io,arena,sameOrigin){
  const store=new MultiplayerStore(arena),generator=new ChunkGenerator(),rooms=new Map(),nsp=io.of('/blockhaven');let closing=false;
  initExploration(store.db);
  const tokenOf=s=>mobileOrigin(s.request)?/^[a-f0-9]{64}$/.exec(s.handshake.auth?.bhMobileToken??'')?.[0]:/(?:^|;\s*)arena_session=([a-f0-9]{64})(?:;|$)/.exec(s.request.headers.cookie??'')?.[1];
  const authenticate=s=>{if(!mobileOrigin(s.request)&&!sameOrigin(s.request))invalid('Nguồn kết nối không hợp lệ.',403);const user=arena.authenticate(tokenOf(s));if(!user)invalid('Phiên đăng nhập đã hết hạn.',401);return user;};
  nsp.use((socket,next)=>{try{socket.data.user=authenticate(socket);next();}catch(e){next(e);}});
  const world=id=>{if(!rooms.has(id)){if(rooms.size>=8)invalid('Máy chủ đã đạt 8 phòng hoạt động.',429);rooms.set(id,new RoomWorld(store,generator,store.room(id)));}return rooms.get(id);};
  const roomChannel=id=>'bhmp:'+id,chunkChannel=(id,x,z)=>roomChannel(id)+':'+x+','+z;
  function publish(w){nsp.to(roomChannel(w.room.id)).emit('mp:members',[...w.players.values()].map(p=>({pid:p.pid,name:p.name,role:p.role,hp:p.state.hp})));}
  function leave(s){const w=s.data.world,p=s.data.player;if(!w||!p)return;store.state(w.room.id,p.user,p.state);if(w.players.get(p.pid)?.socket===s){w.players.delete(p.pid);publish(w);}s.leave(roomChannel(w.room.id));for(const channel of s.data.subs??[])s.leave(channel);s.data.world=s.data.player=null;s.data.subs=new Set();if(!w.players.size&&!w.joining)rooms.delete(w.room.id);}
  const current=s=>{const user=authenticate(s),w=s.data.world,p=s.data.player;if(!w||!p||p.user!==user.id||w.players.get(p.pid)?.socket!==s)invalid('Chưa vào phòng.',403);p.role=store.member(w.room.id,user.id).role;return{w,p,user};};
  nsp.on('connection',socket=>{
    socket.data.subs=new Set();const rates=new Map();
    const on=(name,max,fn)=>socket.on(name,async(input,ack)=>{if(typeof ack!=='function')return;try{const now=Date.now(),old=rates.get(name),r=old&&now-old.start<1000?old:{start:now,n:0};if(++r.n>max)invalid('Gửi thao tác quá nhanh.',429);rates.set(name,r);const user=authenticate(socket);ack({ok:true,...await fn(input??{},user)});}catch(e){ack({ok:false,error:e.status?e.message:'Không hoàn tất thao tác; tiến trình đã xác nhận vẫn được giữ.',code:e.status??500});}});
    on('mp:list',3,(_,user)=>({rooms:store.list(user)}));
    on('mp:create',1,async(input,user)=>{const seed=input.seed;if(!Number.isInteger(seed)||seed<-2147483648||seed>2147483647)invalid('Seed không hợp lệ.');const c=await generator.generate(seed,0,0);let spawn=[8.5,140,8.5],found=false;for(let radius=0;radius<8&&!found;radius++)for(let z=8-radius;z<=8+radius&&!found;z++)for(let x=8-radius;x<=8+radius;x++){let y=380;while(y>127&&!c.b[(y<<8)|(z<<4)|x])y--;if(y>127&&y<378&&REGISTRY[c.b[(y<<8)|(z<<4)|x]]?.solid){spawn=[x+.5,y+1,z+.5];found=true;break;}}authenticate(socket);return store.create(user,input,spawn);});
    on('mp:invite',1,(input,user)=>store.join(user,input.code));
    on('mp:join',2,async(input,user)=>{
      if(input.registryHash!==REGISTRY_HASH)invalid('Registry client khác server. Tải lại phiên bản game.',409);
      if(socket.data.joining)invalid('Đang vào phòng; hãy đợi hoàn tất.',409);
      const room=store.room(input.id),member=store.member(room.id,user.id),w=world(room.id);if(w.players.size+(w.joining??0)>=8&&!w.players.has(member.pid))invalid('Phòng đã đủ 8 người.',409);
      socket.data.joining=true;w.joining=(w.joining??0)+1;
      try{leave(socket);rooms.set(room.id,w);
      const p={pid:member.pid,user:user.id,name:user.username,role:member.role,state:store.member(room.id,user.id).state,socket,lastMove:Date.now(),moveCredit:.65,lastEdit:0,lastHit:0};
      const [x,,z]=p.state.pos;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)await w.chunk((Math.floor(x)>>4)+dx,(Math.floor(z)>>4)+dz);
      if(!w.clearBody(p.state.pos))p.state.pos=room.spawn.slice();
      authenticate(socket);if(!socket.connected)invalid('Kết nối đã đóng.',409);p.role=store.member(room.id,user.id).role;
      if(w.players.size>=8&&!w.players.has(p.pid))invalid('Phòng đã đủ 8 người.',409);
      const previous=w.players.get(p.pid);if(previous){leave(previous.socket);previous.socket.emit('mp:replaced');previous.socket.disconnect(true);rooms.set(room.id,w);}
      w.players.set(p.pid,p);socket.data.world=w;socket.data.player=p;socket.join(roomChannel(room.id));publish(w);
      return{room:{id:room.id,name:room.name,seed:room.seed,pvp:room.pvp,spawn:room.spawn,profile:'webcraft-core-coop-v1'},pid:p.pid,state:p.state,role:p.role,buildKit:BUILD_NAMES,exploration:readExploration(store.db,room.id,user.id),chat:store.db.prepare('SELECT pid,name,message,created FROM bhmp_chat WHERE room=? ORDER BY created DESC LIMIT 30').all(room.id).reverse()};
      }finally{socket.data.joining=false;w.joining--;if(!w.players.size&&!w.joining&&rooms.get(room.id)===w)rooms.delete(room.id);}
    });
    on('mp:chunks',30,async input=>{const {w,p}=current(socket);if(!Array.isArray(input.keys)||!input.keys.length||input.keys.length>4)invalid('Mỗi yêu cầu tối đa 4 chunk.');const packets=[];
      for(const key of input.keys){current(socket);if(!Array.isArray(key)||key.length!==2||!key.every(Number.isInteger)||Math.abs(key[0]-(Math.floor(p.state.pos[0])>>4))>7||Math.abs(key[1]-(Math.floor(p.state.pos[2])>>4))>7)invalid('Chunk quá xa người chơi.',403);const channel=chunkChannel(w.room.id,...key);socket.join(channel);socket.data.subs.add(channel);packets.push(await w.packet(await w.chunk(...key)));current(socket);}
      for(const channel of socket.data.subs){const [x,z]=channel.split(':').at(-1).split(',').map(Number);if(Math.abs(x-(Math.floor(p.state.pos[0])>>4))>7||Math.abs(z-(Math.floor(p.state.pos[2])>>4))>7){socket.leave(channel);socket.data.subs.delete(channel);}}
      current(socket);return{chunks:packets};
    });
    on('mp:move',20,input=>{const {w,p}=current(socket),pos=input.pos,yaw=input.yaw,pitch=input.pitch,now=Date.now();if(!Array.isArray(pos)||pos.length!==3||!pos.every(Number.isFinite)||!Number.isFinite(yaw)||!Number.isFinite(pitch)||Math.abs(pitch)>1.58)invalid('Tọa độ không hợp lệ.');
      const elapsed=Math.min(1,(now-p.lastMove)/1000),distance=Math.hypot(...pos.map((v,i)=>v-p.state.pos[i]));p.moveCredit=Math.min(24.65,p.moveCredit+24*elapsed);let valid=distance<=p.moveCredit&&Math.abs(pos[0])<490&&Math.abs(pos[2])<490&&pos[1]>1&&pos[1]<380;
      if(valid)for(let i=1,n=Math.max(1,Math.ceil(distance/.2));i<=n;i++)if(!w.clearBody(pos.map((v,j)=>p.state.pos[j]+(v-p.state.pos[j])*i/n))){valid=false;break;}
      p.lastMove=now;if(valid){p.moveCredit-=distance;p.state.pos=pos.map(v=>Math.round(v*100)/100);p.state.yaw=((yaw%(Math.PI*2))+Math.PI*2)%(Math.PI*2);p.state.pitch=pitch;}
      return{accepted:valid,state:p.state};
    });
    on('mp:edit',10,input=>{const {w,p}=current(socket),result=w.edit(p,input);if(!result.conflict)nsp.to(chunkChannel(w.room.id,result.cx,result.cz)).emit('mp:block',result);return result;});
    on('mp:hit',4,input=>{const {w,p}=current(socket),target=w.players.get(input.pid),now=Date.now();if(!w.room.pvp||p.role==='viewer'||!target||target.pid===p.pid)invalid('Không thể tấn công mục tiêu.',403);if(now-p.lastHit<650)invalid('Tấn công đang hồi chiêu.',429);
      const eye=[p.state.pos[0],p.state.pos[1]+1.6,p.state.pos[2]],point=[target.state.pos[0],target.state.pos[1]+1,target.state.pos[2]];
      if(Math.hypot(...point.map((v,i)=>v-eye[i]))>3.8||!w.line(eye,point))invalid('Mục tiêu quá xa hoặc bị che.',403);p.lastHit=now;target.state.hp=Math.max(0,target.state.hp-4);const respawn=target.state.hp===0;if(respawn){target.state.hp=20;target.state.pos=w.room.spawn.slice();target.socket.emit('mp:respawn',target.state);}store.state(w.room.id,target.user,target.state);publish(w);return{pid:target.pid,hp:target.state.hp,respawn};
    });
    on('mp:chat',3,input=>{const {w,p}=current(socket),message=input.message;if(typeof message!=='string'||!message.trim()||message.length>240||/[<>\x00-\x1f]/.test(message))invalid('Tin nhắn 1–240 ký tự, không chứa mã HTML.');const entry={pid:p.pid,name:p.name,message:message.trim(),created:Date.now()};store.db.prepare('INSERT INTO bhmp_chat VALUES(?,?,?,?,?,?)').run(w.room.id,randomUUID(),p.pid,p.name,entry.message,entry.created);store.db.prepare('DELETE FROM bhmp_chat WHERE room=? AND id NOT IN(SELECT id FROM bhmp_chat WHERE room=? ORDER BY created DESC LIMIT 50)').run(w.room.id,w.room.id);nsp.to(roomChannel(w.room.id)).emit('mp:chat',entry);return{sent:true};});
    on('mp:role',3,input=>{const {w,p,user}=current(socket);if(w.room.owner!==user.id||!['builder','viewer','blocked'].includes(input.role))invalid('Chỉ chủ phòng được đổi quyền.',403);const member=store.db.prepare('SELECT * FROM bhmp_members WHERE room=? AND pid=?').get(w.room.id,input.pid);if(!member||member.user===user.id)invalid('Thành viên không hợp lệ.');store.db.prepare('UPDATE bhmp_members SET role=? WHERE pid=?').run(input.role,member.pid);const target=w.players.get(member.pid);if(target){target.role=input.role;target.socket.emit('mp:role',{role:input.role});if(input.role==='blocked'){leave(target.socket);target.socket.emit('mp:kicked');}}publish(w);return{updated:true};});
    on('mp:rotate',1,(_,user)=>{const {w}=current(socket);if(w.room.owner!==user.id)invalid('Chỉ chủ phòng đổi mã mời.',403);const code=randomBytes(8).toString('hex').toUpperCase();store.db.prepare('UPDATE bhmp_rooms SET invite=? WHERE id=?').run(digest(code),w.room.id);return{code};});
    on('mp:leave',2,()=>{leave(socket);return{left:true};});socket.on('disconnect',()=>{if(!closing)leave(socket);});
    // Cosmetic personal tiles may have been queued before moving/reconnecting.
    on('mp:exploration',2,input=>{const{w,p}=current(socket);if(!Array.isArray(input.tiles))invalid('Dữ liệu khám phá không hợp lệ.');for(const row of input.tiles){const match=typeof row?.[0]==='string'&&/^overworld:(-?\d+),(-?\d+)$/.exec(row[0]);if(!match||Math.abs(Number(match[1]))>31||Math.abs(Number(match[2]))>31)invalid('Vùng khám phá ngoài phạm vi phòng.',403);}return writeExploration(store,w.room.id,p.user,input.tiles);});
  });
  let ticks=0;const timer=setInterval(()=>{ticks++;for(const w of rooms.values()){const states=[...w.players.values()].map(p=>[p.pid,...p.state.pos.map(v=>Math.round(v*100)),Math.round(p.state.yaw*1000),Math.round(p.state.pitch*1000),p.state.hp]);nsp.to(roomChannel(w.room.id)).volatile.emit('mp:poses',states);if(ticks%10===0)for(const p of w.players.values()){try{authenticate(p.socket);store.state(w.room.id,p.user,p.state);}catch{p.socket.disconnect(true);}}}},100);timer.unref();
  return{store,close(){closing=true;clearInterval(timer);for(const w of rooms.values())for(const p of w.players.values())store.state(w.room.id,p.user,p.state);generator.close();rooms.clear();}};
}
