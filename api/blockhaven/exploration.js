const KEY=/^[a-z0-9_-]{1,32}:-?\d{1,8},-?\d{1,8}$/;
export function initExploration(db){db.exec('CREATE TABLE IF NOT EXISTS bhmp_exploration(room TEXT NOT NULL,user TEXT NOT NULL,k TEXT NOT NULL,pixels TEXT NOT NULL,updated INTEGER NOT NULL,PRIMARY KEY(room,user,k))');}
export function readExploration(db,room,user){return db.prepare('SELECT k,pixels FROM bhmp_exploration WHERE room=? AND user=? ORDER BY updated DESC LIMIT 256').all(room,user).map(r=>[r.k,r.pixels]);}
export function writeExploration(store,room,user,tiles){
  if(!Array.isArray(tiles)||tiles.length>6||tiles.some(t=>!Array.isArray(t)||t.length!==2||typeof t[0]!=='string'||!KEY.test(t[0])||typeof t[1]!=='string'||t[1].length!==1368||!/^[A-Za-z0-9+/]+={0,2}$/.test(t[1])||Buffer.from(t[1],'base64').length!==1024))throw Object.assign(Error('Dữ liệu khám phá không hợp lệ.'),{status:400});
  store.arena.transaction(()=>{for(const[k,pixels]of tiles)store.db.prepare('INSERT INTO bhmp_exploration VALUES(?,?,?,?,?) ON CONFLICT(room,user,k) DO UPDATE SET pixels=excluded.pixels,updated=excluded.updated').run(room,user,k,pixels,Date.now());store.db.prepare('DELETE FROM bhmp_exploration WHERE room=? AND user=? AND k NOT IN(SELECT k FROM bhmp_exploration WHERE room=? AND user=? ORDER BY updated DESC LIMIT 256)').run(room,user,room,user);});return{saved:tiles.length};
}
