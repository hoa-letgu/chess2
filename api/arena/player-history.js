import { publicGameState } from './native-games.js';
import { GAME_NAMES } from './games.js';
export function initPlayerHistory(store){
  store.db.exec(`CREATE TABLE IF NOT EXISTS player_profiles(user_id TEXT PRIMARY KEY REFERENCES users(id),display_name TEXT NOT NULL,bio TEXT NOT NULL DEFAULT '',updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS replay_frames(match_id TEXT NOT NULL REFERENCES matches(id),version INTEGER NOT NULL,kind TEXT NOT NULL,actor TEXT,created INTEGER NOT NULL,state TEXT NOT NULL,clock TEXT,status TEXT NOT NULL,PRIMARY KEY(match_id,version));`);
}
export function recordFrame(store,m,kind='state',actor=null){
  const state=structuredClone(publicGameState(m.game,m.state));
  delete state.history;delete state.positions;delete state.moves;
  if(state.native){if('history' in state.native)state.native.history=[];if('deck' in state.native)state.native.deck=[];}
  store.db.prepare('INSERT OR IGNORE INTO replay_frames VALUES(?,?,?,?,?,?,?,?)').run(m.id,m.version,kind,actor,store.now(),JSON.stringify(state),m.clock?JSON.stringify(m.clock):null,m.status);
}
const numeric=(value,fallback,min=1,max=100000)=>{if(value===undefined)return fallback;if(typeof value!=='string'||!/^\d+$/.test(value)||Number(value)<min||Number(value)>max)throw Error('Phân trang không hợp lệ.');return Number(value);};
export function playerProfile(store,id){
  const user=store.db.prepare('SELECT username,created FROM users WHERE id=?').get(id),profile=store.db.prepare('SELECT display_name,bio FROM player_profiles WHERE user_id=?').get(id);
  const games=store.db.prepare(`SELECT s.game,COUNT(*) played,SUM(CASE WHEN s.winner=p.seat THEN 1 ELSE 0 END) wins,SUM(CASE WHEN s.winner=-1 THEN 1 ELSE 0 END) draws,SUM(CASE WHEN s.winner<>p.seat AND s.winner<>-1 THEN 1 ELSE 0 END) losses FROM match_players p JOIN match_stats s ON s.id=p.match_id WHERE p.user_id=? AND s.status='finished' GROUP BY s.game ORDER BY played DESC`).all(id);
  const totals=games.reduce((sum,row)=>({played:sum.played+row.played,wins:sum.wins+row.wins,draws:sum.draws+row.draws,losses:sum.losses+row.losses}),{played:0,wins:0,draws:0,losses:0});
  const online=store.db.prepare('SELECT COALESCE(SUM(MAX(0,COALESCE(ended,last_seen)-started)),0) ms FROM online_spans WHERE user_id=?').get(id).ms;
  return {username:user.username,joined:user.created,displayName:profile?.display_name??user.username,bio:profile?.bio??'',games,totals,secondsOnline:Math.floor(online/1000)};
}
export function updatePlayerProfile(store,id,input){
  if(typeof input?.displayName!=='string'||!input.displayName.trim()||input.displayName.trim().length>32||typeof input.bio!=='string'||input.bio.length>200||/[\u0000-\u001f]/.test(input.displayName)||/[\u0000-\u0008]/.test(input.bio))throw Error('Tên hiển thị cần 1–32 ký tự, giới thiệu tối đa 200 ký tự.');
  store.db.prepare('INSERT INTO player_profiles VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET display_name=excluded.display_name,bio=excluded.bio,updated=excluded.updated').run(id,input.displayName.trim(),input.bio.trim(),Date.now());
  return playerProfile(store,id);
}
export function playerHistory(store,id,query={}){
  const page=numeric(query.page,1),limit=numeric(query.limit,20,1,50),args=[id];
  let where="p.user_id=? AND s.status='finished'";
  if(query.game&&query.game!=='all'){if(typeof query.game!=='string'||!Object.hasOwn(GAME_NAMES,query.game))throw Error('Trò chơi không hợp lệ.');where+=' AND s.game=?';args.push(query.game);}
  if(query.result&&query.result!=='all'){
    const filter={win:'s.winner=p.seat',loss:'s.winner<>p.seat AND s.winner<>-1',draw:'s.winner=-1'}[query.result];if(!filter)throw Error('Bộ lọc kết quả không hợp lệ.');where+=` AND (${filter})`;
  }
  const from=`FROM match_players p JOIN match_stats s ON s.id=p.match_id WHERE ${where}`;
  const total=store.db.prepare(`SELECT COUNT(*) n ${from}`).get(...args).n;
  const items=store.db.prepare(`SELECT s.id,s.game,s.name,s.started,s.finished,s.stake,s.wallet_mode,p.seat,s.winner,(SELECT u.username FROM match_players other JOIN users u ON u.id=other.user_id WHERE other.match_id=s.id AND other.user_id<>p.user_id LIMIT 1) opponent,(SELECT COUNT(*) FROM replay_frames f WHERE f.match_id=s.id) frames ${from} ORDER BY s.finished DESC,s.id LIMIT ? OFFSET ?`).all(...args,limit,(page-1)*limit).map(row=>({...row,result:row.winner===-1?'draw':row.winner===row.seat?'win':'loss',netCoins:row.winner===-1?0:row.winner===row.seat?row.stake:-row.stake}));
  return {items,total,page,limit};
}
export function replayPage(store,id,matchId,query={}){
  const m=store.match(matchId);if(!m.players.some(p=>p.id===id))throw Error('Bạn không thuộc ván này.');if(m.status!=='finished')throw Error('Chỉ xem lại ván đã kết thúc.');
  const offset=numeric(query.offset,0,0,10000000),limit=numeric(query.limit,50,1,100);
  const meta=store.db.prepare('SELECT COUNT(*) total,MIN(version) firstVersion FROM replay_frames WHERE match_id=?').get(matchId);
  const frames=store.db.prepare('SELECT version,kind,actor,created,state,clock,status FROM replay_frames WHERE match_id=? ORDER BY version LIMIT ? OFFSET ?').all(matchId,limit,offset).map(row=>({...row,state:JSON.parse(row.state),clock:row.clock?JSON.parse(row.clock):null}));
  return {...meta,offset,frames,partial:meta.firstVersion!==0,match:{id:m.id,name:m.name,game:m.game,players:m.players,result:m.result,stake:m.stake,walletMode:m.wallet_mode,started:m.started,finished:m.finished,rules:m.rules}};
}
