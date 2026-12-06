export const CLOCK_CONTROLS = {
  none: { label:'Không giới hạn', ms:0, increment:0 },
  '3+2': { label:'3 phút + 2 giây/nước', ms:180000, increment:2000 },
  '5+3': { label:'5 phút + 3 giây/nước', ms:300000, increment:3000 },
  '10+0': { label:'10 phút mỗi bên', ms:600000, increment:0 },
  '15+10': { label:'15 phút + 10 giây/nước', ms:900000, increment:10000 },
  'turn-60': { label:'60 giây mỗi lượt', ms:60000, increment:0, perTurn:true },
  'turn-120': { label:'120 giây mỗi lượt', ms:120000, increment:0, perTurn:true },
};
export function newClock(control='10+0') {
  if (!Object.hasOwn(CLOCK_CONTROLS,control)) throw Error('Chế độ thời gian không hợp lệ.');
  const preset=CLOCK_CONTROLS[control];
  return { control, ...preset, remaining:[preset.ms,preset.ms], activeSince:null };
}
export function clockRemaining(match,at) {
  const c=match.clock;
  if(!c||c.control==='none')return null;
  const remaining=[...c.remaining];
  if(match.status==='playing'&&c.activeSince!==null)remaining[match.state.turn]=Math.max(0,remaining[match.state.turn]-Math.max(0,at-c.activeSince));
  return remaining;
}
export function chargeClock(match,at) {
  const remaining=clockRemaining(match,at);
  if(remaining){match.clock.remaining=remaining;match.clock.activeSince=at;}
}
export function clockExpired(match,at) {
  const remaining=clockRemaining(match,at);
  return match.status==='playing'&&remaining!==null&&remaining[match.state.turn]<=0;
}
export function switchClock(match,previousTurn) {
  const c=match.clock;
  if(!c||c.control==='none'||match.state.turn===previousTurn)return;
  if(c.perTurn)c.remaining[match.state.turn]=c.ms;
  else c.remaining[previousTurn]+=c.increment;
}
export function startClockRuntime(store) {
  store.db.exec('CREATE TABLE IF NOT EXISTS clock_runtime(id INTEGER PRIMARY KEY CHECK(id=1),last_seen INTEGER NOT NULL)');
  const previous=store.db.prepare('SELECT last_seen FROM clock_runtime WHERE id=1').get()?.last_seen;
  const at=store.now();
  for(const m of store.allMatches().filter(m=>m.status==='playing'&&m.clock&&m.clock.activeSince!==null)){
    // Count play up to the last heartbeat, never charge server downtime.
    chargeClock(m,Math.max(m.clock.activeSince,Math.min(at,previous??at)));
    m.clock.activeSince=at;store.save(m);
  }
  const stmt=store.db.prepare('INSERT INTO clock_runtime VALUES(1,?) ON CONFLICT(id) DO UPDATE SET last_seen=excluded.last_seen');
  const heartbeat=()=>stmt.run(store.now());heartbeat();return heartbeat;
}
