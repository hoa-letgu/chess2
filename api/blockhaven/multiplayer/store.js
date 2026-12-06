import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {invalid} from '../importer/limits.js';
export const digest=value=>createHash('sha256').update(value).digest('hex');
export class MultiplayerStore{
  constructor(arena){this.arena=arena;this.db=arena.db;this.db.exec(`
    CREATE TABLE IF NOT EXISTS bhmp_rooms(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES users(id),name TEXT NOT NULL,seed INTEGER NOT NULL,invite TEXT NOT NULL,pvp INTEGER NOT NULL,spawn TEXT NOT NULL,created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS bhmp_members(pid INTEGER PRIMARY KEY AUTOINCREMENT,room TEXT NOT NULL REFERENCES bhmp_rooms(id),user TEXT NOT NULL REFERENCES users(id),role TEXT NOT NULL,state TEXT NOT NULL,UNIQUE(room,user));
    CREATE TABLE IF NOT EXISTS bhmp_chunks(room TEXT NOT NULL REFERENCES bhmp_rooms(id),k TEXT NOT NULL,data BLOB NOT NULL,bi TEXT NOT NULL,revision INTEGER NOT NULL,PRIMARY KEY(room,k));
    CREATE TABLE IF NOT EXISTS bhmp_edits(room TEXT NOT NULL,k TEXT NOT NULL,idx INTEGER NOT NULL,id INTEGER NOT NULL,meta INTEGER NOT NULL,revision INTEGER NOT NULL,PRIMARY KEY(room,k,idx));
    CREATE TABLE IF NOT EXISTS bhmp_receipts(room TEXT NOT NULL,user TEXT NOT NULL,request TEXT NOT NULL,result TEXT NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(room,user,request));
    CREATE TABLE IF NOT EXISTS bhmp_chat(room TEXT NOT NULL,id TEXT PRIMARY KEY,pid INTEGER NOT NULL,name TEXT NOT NULL,message TEXT NOT NULL,created INTEGER NOT NULL);
  `);}
  room(id){if(typeof id!=='string'||!/^[-a-f0-9]{36}$/.test(id))invalid('Mã phòng không hợp lệ.');const r=this.db.prepare('SELECT * FROM bhmp_rooms WHERE id=?').get(id);if(!r)invalid('Không tìm thấy phòng.',404);return{...r,spawn:JSON.parse(r.spawn),pvp:!!r.pvp};}
  member(room,user){const m=this.db.prepare('SELECT * FROM bhmp_members WHERE room=? AND user=?').get(room,user);if(!m||m.role==='blocked')invalid('Bạn không có quyền vào phòng này.',403);return{...m,state:JSON.parse(m.state)};}
  create(user,body,spawn){const name=body.name;if(typeof name!=='string'||!name.trim()||name.length>60||/[<>\x00-\x1f]/.test(name))invalid('Tên phòng 1–60 ký tự.');if(!Number.isInteger(body.seed)||body.seed<-2147483648||body.seed>2147483647)invalid('Seed phải là số nguyên 32-bit.');if(this.db.prepare('SELECT COUNT(*) n FROM bhmp_rooms WHERE owner=?').get(user.id).n>=10)invalid('Tối đa 10 phòng mỗi tài khoản.',413);
    const id=randomUUID(),code=randomBytes(8).toString('hex').toUpperCase();this.arena.transaction(()=>{this.db.prepare('INSERT INTO bhmp_rooms VALUES(?,?,?,?,?,?,?,?)').run(id,user.id,name.trim(),body.seed,digest(code),body.pvp===true?1:0,JSON.stringify(spawn),Date.now());this.addMember(id,user.id,'owner',spawn);});return{id,code};}
  addMember(room,user,role,spawn){this.db.prepare('INSERT INTO bhmp_members(room,user,role,state) VALUES(?,?,?,?)').run(room,user,role,JSON.stringify({pos:spawn,yaw:0,pitch:0,hp:20}));}
  join(user,code){if(typeof code!=='string'||!/^[A-Fa-f0-9]{16}$/.test(code))invalid('Mã mời gồm 16 ký tự.');const r=this.db.prepare('SELECT id,spawn FROM bhmp_rooms WHERE invite=?').get(digest(code.toUpperCase()));if(!r)invalid('Mã mời không hợp lệ.',404);const m=this.db.prepare('SELECT role FROM bhmp_members WHERE room=? AND user=?').get(r.id,user.id);if(m?.role==='blocked')invalid('Bạn đã bị chặn khỏi phòng.',403);if(!m)this.addMember(r.id,user.id,'viewer',JSON.parse(r.spawn));return{id:r.id};}
  list(user){return this.db.prepare("SELECT r.id,r.name,r.seed,r.pvp,m.role FROM bhmp_rooms r JOIN bhmp_members m ON m.room=r.id WHERE m.user=? AND m.role<>'blocked' ORDER BY r.created DESC").all(user.id);}
  state(room,user,state){this.db.prepare('UPDATE bhmp_members SET state=? WHERE room=? AND user=?').run(JSON.stringify(state),room,user);}
}
