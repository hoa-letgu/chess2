import { WormWorld } from './wormzilla-engine.js';
import { assertGameAvailable } from './game-maintenance.js';
export function installWormzilla(io,store){
  store.db.exec('CREATE TABLE IF NOT EXISTS wormzilla_scores(user_id TEXT PRIMARY KEY REFERENCES users(id),best INTEGER NOT NULL DEFAULT 0,kills INTEGER NOT NULL DEFAULT 0,runs INTEGER NOT NULL DEFAULT 0)');
  const rooms=new Map(),sessions=new Map();let ticks=0;
  const score=(id,p)=>{if(p)store.db.prepare('INSERT INTO wormzilla_scores VALUES(?,?,?,1) ON CONFLICT(user_id) DO UPDATE SET best=MAX(best,excluded.best),kills=kills+excluded.kills,runs=runs+1').run(id,p.peak??p.score,p.kills);};
  const leave=socket=>{const code=socket.data.wormRoom;if(!code)return;const world=rooms.get(code);score(socket.data.userId,world?.players.get(socket.data.userId));world?.remove(socket.data.userId);socket.leave('worm:'+code);delete socket.data.wormRoom;if(sessions.get(socket.data.userId)===socket)sessions.delete(socket.data.userId);if(world&&!world.players.size&&!io.sockets.adapter.rooms.get('worm:'+code)?.size)rooms.delete(code);};
  io.on('connection',socket=>{
    let lastInput=0,lastJoin=0;
    socket.on('worm:join',(input,reply)=>{
      const respond=typeof reply==='function'?reply:()=>{};
      try{
        if(Date.now()-lastJoin<1000)throw Error('Chờ một giây để vào lại.');lastJoin=Date.now();assertGameAvailable(store,'wormzilla');
        if(!store.authenticate(/(?:^|;\s*)arena_session=([a-f0-9]{64})(?:;|$)/.exec(socket.request.headers.cookie??'')?.[1]))throw Error('Phiên đăng nhập đã hết hạn.');
        if(store.activeMatch(socket.data.userId))throw Error('Hãy hoàn tất hoặc rời bàn cờ hiện tại trước.');
        if(sessions.has(socket.data.userId)&&sessions.get(socket.data.userId)!==socket)throw Error('Tài khoản đang chơi ở cửa sổ khác.');
        const code=String(input?.room??'NEON').trim().toUpperCase();if(!/^[A-Z0-9-]{2,16}$/.test(code))throw Error('Mã phòng gồm 2–16 chữ, số hoặc dấu gạch ngang.');
        if(socket.data.wormRoom&&socket.data.wormRoom!==code)leave(socket);
        if(!rooms.has(code)){if(rooms.size>=32)throw Error('Đấu trường đang đầy.');rooms.set(code,new WormWorld());}
        const world=rooms.get(code);world.spawn(socket.data.userId,store.publicUser(socket.data.userId).username,Number.isInteger(input?.skin)?input.skin:0);
        socket.data.wormRoom=code;sessions.set(socket.data.userId,socket);socket.join('worm:'+code);
        const best=store.db.prepare('SELECT best FROM wormzilla_scores WHERE user_id=?').get(socket.data.userId)?.best??0;
        respond({ok:true,id:socket.data.userId,room:code,best});socket.emit('worm:state',world.snapshot());
      }catch(e){respond({ok:false,error:e.message});}
    });
    socket.on('worm:input',input=>{const at=Date.now();if(at-lastInput<30)return;lastInput=at;rooms.get(socket.data.wormRoom)?.input(socket.data.userId,input);});
    socket.on('worm:leave',()=>leave(socket));socket.on('disconnect',()=>leave(socket));
  });
  const timer=setInterval(()=>{ticks++;for(const [code,world] of rooms){for(const event of world.step()){score(event.id,event);sessions.get(event.id)?.emit('worm:dead',event);}if(ticks%2===0)io.to('worm:'+code).emit('worm:state',world.snapshot());}},50);timer.unref();
  return {rooms,close(){clearInterval(timer);for(const socket of [...sessions.values()])leave(socket);}};
}
