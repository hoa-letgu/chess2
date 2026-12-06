import { createHash,randomBytes,randomUUID,scryptSync,timingSafeEqual } from 'node:crypto';
const digest=value=>createHash('sha256').update(value).digest('hex');
const passwordValid=value=>typeof value==='string'&&value.length>=8&&value.length<=128;
function encodedPassword(password){if(!passwordValid(password))throw Error('Mật khẩu cần từ 8 đến 128 ký tự.');const salt=randomBytes(16).toString('hex');return `${salt}:${scryptSync(password,salt,64).toString('hex')}`;}
export function verifyPassword(store,id,password){
  if(typeof password!=='string'||password.length>128)throw Error('Mật khẩu hiện tại không đúng.');
  const row=store.db.prepare('SELECT password FROM users WHERE id=?').get(id);
  const [salt,key]=(row?.password??`${'0'.repeat(32)}:${'0'.repeat(128)}`).split(':');
  const actual=scryptSync(password,salt,64);if(!row||!timingSafeEqual(actual,Buffer.from(key,'hex')))throw Error('Mật khẩu hiện tại không đúng.');
}
export function initAccounts(store){
  store.db.exec(`CREATE TABLE IF NOT EXISTS account_security(user_id TEXT PRIMARY KEY REFERENCES users(id),recovery_hash TEXT,recovery_changed INTEGER);
    CREATE TABLE IF NOT EXISTS session_meta(id TEXT PRIMARY KEY,token TEXT UNIQUE NOT NULL REFERENCES sessions(token) ON DELETE CASCADE,created INTEGER NOT NULL,last_seen INTEGER NOT NULL,agent TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS account_events(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),kind TEXT NOT NULL,created INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS account_events_user ON account_events(user_id,created);`);
  for(const row of store.db.prepare('SELECT token,expires FROM sessions WHERE token NOT IN (SELECT token FROM session_meta)').all())store.db.prepare('INSERT INTO session_meta VALUES(?,?,?,?,?)').run(randomUUID(),row.token,row.expires-604800000,row.expires-604800000,'Phiên đăng nhập cũ');
}
function event(store,id,kind){store.db.prepare('INSERT INTO account_events VALUES(?,?,?,?)').run(randomUUID(),id,kind,Date.now());}
export function recordSession(store,token,agent='Trình duyệt chưa xác định'){
  const hash=digest(token),at=Date.now();
  store.db.prepare('INSERT INTO session_meta VALUES(?,?,?,?,?) ON CONFLICT(token) DO UPDATE SET agent=excluded.agent').run(randomUUID(),hash,at,at,String(agent).slice(0,180));
}
export function touchSession(store,token){store.db.prepare('UPDATE session_meta SET last_seen=? WHERE token=? AND last_seen<?').run(Date.now(),digest(token),Date.now()-60000);}
export function accountInfo(store,id,token){
  const recovery=store.db.prepare('SELECT recovery_hash,recovery_changed FROM account_security WHERE user_id=?').get(id);
  return {recoveryReady:!!recovery?.recovery_hash,recoveryChanged:recovery?.recovery_changed??null,sessions:store.db.prepare('SELECT m.id,m.created,m.last_seen,m.agent,s.expires,m.token FROM session_meta m JOIN sessions s ON s.token=m.token WHERE s.user_id=? AND s.expires>? ORDER BY m.last_seen DESC').all(id,Date.now()).map(({token:hash,...row})=>({...row,current:hash===digest(token)})),events:store.db.prepare('SELECT kind,created FROM account_events WHERE user_id=? ORDER BY created DESC,rowid DESC LIMIT 20').all(id)};
}
export function createRecovery(store,id,password){
  verifyPassword(store,id,password);
  const code=randomBytes(20).toString('hex').toUpperCase();
  store.transaction(()=>{store.db.prepare('INSERT INTO account_security VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET recovery_hash=excluded.recovery_hash,recovery_changed=excluded.recovery_changed').run(id,digest(code),Date.now());event(store,id,'recovery-created');});
  return code.match(/.{1,8}/g).join('-');
}
export function recoverAccount(store,username,code,newPassword){
  const clean=typeof code==='string'?code.replace(/[\s-]/g,'').toUpperCase():'';
  const user=typeof username==='string'?store.db.prepare('SELECT u.id,s.recovery_hash FROM users u LEFT JOIN account_security s ON s.user_id=u.id WHERE u.username=?').get(username.trim()):null;
  const candidate=digest(clean),expected=user?.recovery_hash??'0'.repeat(64);
  const matches=timingSafeEqual(Buffer.from(candidate,'hex'),Buffer.from(expected,'hex'));
  if(!user||!matches||!user.recovery_hash||!/^[A-F0-9]{40}$/.test(clean))throw Error('Tên tài khoản hoặc mã khôi phục không đúng, hoặc mã đã được sử dụng.');
  const encoded=encodedPassword(newPassword);
  store.transaction(()=>{store.db.prepare('UPDATE users SET password=? WHERE id=?').run(encoded,user.id);store.db.prepare('UPDATE account_security SET recovery_hash=NULL WHERE user_id=?').run(user.id);store.db.prepare('DELETE FROM sessions WHERE user_id=?').run(user.id);event(store,user.id,'password-recovered');});
  return user.id;
}
export function changePassword(store,id,currentPassword,nextPassword){
  verifyPassword(store,id,currentPassword);if(currentPassword===nextPassword)throw Error('Mật khẩu mới cần khác mật khẩu hiện tại.');
  const encoded=encodedPassword(nextPassword);
  store.transaction(()=>{store.db.prepare('UPDATE users SET password=? WHERE id=?').run(encoded,id);store.db.prepare('UPDATE account_security SET recovery_hash=NULL WHERE user_id=?').run(id);store.db.prepare('DELETE FROM sessions WHERE user_id=?').run(id);event(store,id,'password-changed');});
  return store.newSession(id);
}
export function revokeSessions(store,id,currentToken,password,sessionId){
  verifyPassword(store,id,password);
  const current=digest(currentToken);
  const rows=store.db.prepare('SELECT m.id,m.token FROM session_meta m JOIN sessions s ON s.token=m.token WHERE s.user_id=?').all(id);
  if(sessionId&&!rows.some(row=>row.id===sessionId&&row.token!==current))throw Error('Phiên không tồn tại hoặc là phiên đang dùng.');
  const tokens=rows.filter(row=>row.token!==current&&(!sessionId||row.id===sessionId)).map(row=>row.token);
  store.transaction(()=>{for(const token of tokens)store.db.prepare('DELETE FROM sessions WHERE token=?').run(token);event(store,id,'sessions-revoked');});
  return tokens;
}
export const sessionHash=digest;
