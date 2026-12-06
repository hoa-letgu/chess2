import {randomUUID} from 'node:crypto';
import {invalid} from '../importer/limits.js';
import {CATEGORIES} from './config.js';
export const mapId=id=>{if(typeof id!=='string'||!/^[-a-f0-9]{36}$/.test(id))invalid('Map ID không hợp lệ.');return id;};
export function text(v,max=2000){if(typeof v!=='string'||v.length>max||!v.isWellFormed()||/[\u0000-\u0008\u000b-\u001f<>]/u.test(v))invalid('Văn bản không hợp lệ.');return v.trim();}
export class CommunityStore{
  constructor(arena,config){this.arena=arena;this.db=arena.db;this.config=config;
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS bhc_maps(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES users(id),title TEXT NOT NULL,description TEXT NOT NULL,category TEXT NOT NULL,visibility TEXT NOT NULL,latest INTEGER NOT NULL DEFAULT 0,revision INTEGER NOT NULL DEFAULT 1,hidden INTEGER NOT NULL DEFAULT 0,deleted INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL,updated INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS bhc_catalog ON bhc_maps(visibility,hidden,deleted,updated DESC);
      CREATE INDEX IF NOT EXISTS bhc_owner ON bhc_maps(owner,updated DESC);
      CREATE TABLE IF NOT EXISTS bhc_versions(map TEXT NOT NULL REFERENCES bhc_maps(id),version INTEGER NOT NULL,hash TEXT NOT NULL,bytes INTEGER NOT NULL,manifest TEXT NOT NULL,summary TEXT NOT NULL,changelog TEXT NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(map,version));
      CREATE TABLE IF NOT EXISTS bhc_ratings(map TEXT NOT NULL REFERENCES bhc_maps(id),user TEXT NOT NULL REFERENCES users(id),score INTEGER NOT NULL CHECK(score BETWEEN 1 AND 5),PRIMARY KEY(map,user));
      CREATE TABLE IF NOT EXISTS bhc_favorites(map TEXT NOT NULL REFERENCES bhc_maps(id),user TEXT NOT NULL REFERENCES users(id),PRIMARY KEY(map,user));
      CREATE TABLE IF NOT EXISTS bhc_reports(id TEXT PRIMARY KEY,map TEXT NOT NULL REFERENCES bhc_maps(id),version INTEGER NOT NULL,reporter TEXT NOT NULL REFERENCES users(id),reason TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS bhc_audit(id TEXT PRIMARY KEY,map TEXT NOT NULL,actor TEXT NOT NULL,action TEXT NOT NULL,created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS bhc_plays(owner TEXT NOT NULL REFERENCES users(id),request TEXT NOT NULL,map TEXT NOT NULL,version INTEGER NOT NULL,world TEXT NOT NULL,PRIMARY KEY(owner,request));
      CREATE TABLE IF NOT EXISTS bhc_tokens(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES users(id),hash TEXT UNIQUE NOT NULL,name TEXT NOT NULL,scopes TEXT NOT NULL,expires INTEGER NOT NULL,created INTEGER NOT NULL);
    `);
  }
  audit(id,owner,action){this.db.prepare('INSERT INTO bhc_audit VALUES(?,?,?,?,?)').run(randomUUID(),id,owner,action,Date.now());}
  get(id,user,ownerOnly=false){mapId(id);const row=this.db.prepare('SELECT * FROM bhc_maps WHERE id=?').get(id);if(!row||row.deleted||ownerOnly&&row.owner!==user?.id||row.owner!==user?.id&&(row.visibility!=='public'||row.hidden||!row.latest))invalid('Không tìm thấy map hoặc bạn không có quyền truy cập.',404);return row;}
  version(row,n){const version=n===undefined||n==='latest'?row.latest:Number(n);if(!Number.isInteger(version)||version<1)invalid('Phiên bản không hợp lệ.');const v=this.db.prepare('SELECT * FROM bhc_versions WHERE map=? AND version=?').get(row.id,version);if(!v)invalid('Không tìm thấy phiên bản map.',404);return v;}
  describe(row,user,version){const v=version??(row.latest?this.version(row):null),stats=this.db.prepare('SELECT COUNT(*) count,COALESCE(AVG(score),0) average FROM bhc_ratings WHERE map=?').get(row.id);
    return {id:row.id,title:v?JSON.parse(v.manifest).title:row.title,description:row.description,category:row.category,visibility:row.visibility,latestVersion:row.latest,revision:row.revision,hidden:!!row.hidden,owned:row.owner===user?.id,created:row.created,updated:row.updated,version:v?{number:v.version,sha256:v.hash,bytes:v.bytes,manifest:JSON.parse(v.manifest),changelog:v.changelog,created:v.created,kind:JSON.parse(v.summary).kind,unsupported:JSON.parse(v.summary).unsupported}:null,rating:{count:stats.count,average:stats.average,mine:user?this.db.prepare('SELECT score FROM bhc_ratings WHERE map=? AND user=?').get(row.id,user.id)?.score??null:null},favorite:user?!!this.db.prepare('SELECT 1 FROM bhc_favorites WHERE map=? AND user=?').get(row.id,user.id):false,favorites:this.db.prepare('SELECT COUNT(*) n FROM bhc_favorites WHERE map=?').get(row.id).n};
  }
  list(query,user){
    const q=text(String(query.q??''),100),category=String(query.category??''),scope=String(query.scope??'public'),page=Number(query.page??1),limit=24;
    if(!['public','mine','favorites'].includes(scope)||!Number.isInteger(page)||page<1||page>1000||category&&!CATEGORIES.includes(category))invalid('Bộ lọc không hợp lệ.');
    if(scope!=='public'&&!user)invalid('Vui lòng đăng nhập.',401);
    const where=['m.deleted=0'],params=[];
    if(scope==='mine'){where.push('m.owner=?');params.push(user.id);}else if(scope==='favorites'){where.push("((m.visibility='public' AND m.hidden=0 AND m.latest>0) OR m.owner=?)");params.push(user.id);where.push('EXISTS(SELECT 1 FROM bhc_favorites f WHERE f.map=m.id AND f.user=?)');params.push(user.id);}else where.push("m.visibility='public' AND m.hidden=0 AND m.latest>0");
    if(category){where.push('m.category=?');params.push(category);}
    if(q){where.push("(m.title LIKE ? ESCAPE '\\' OR m.description LIKE ? ESCAPE '\\')");const pattern='%'+q.replace(/[\\%_]/g,'\\$&')+'%';params.push(pattern,pattern);}
    const sql=where.join(' AND '),total=this.db.prepare('SELECT COUNT(*) n FROM bhc_maps m WHERE '+sql).get(...params).n;
    const rows=this.db.prepare('SELECT m.* FROM bhc_maps m WHERE '+sql+' ORDER BY m.updated DESC,m.id LIMIT ? OFFSET ?').all(...params,limit,(page-1)*limit);
    return {maps:rows.map(r=>this.describe(r,user)),page,pageSize:limit,total};
  }
  create(user,body){
    if(body.rightsConfirmed!==true)invalid('Cần xác nhận quyền sử dụng/chia sẻ bản đồ.');
    const category=body.category??'building',visibility=body.visibility??'private',description=text(body.description??'');
    if(!CATEGORIES.includes(category)||!['private','public'].includes(visibility))invalid('Phân loại/hiển thị không hợp lệ.');
    const id=randomUUID(),now=Date.now();this.arena.transaction(()=>{if(this.db.prepare('SELECT COUNT(*) n FROM bhc_maps WHERE owner=? AND deleted=0').get(user.id).n>=this.config.maxMaps)invalid('Đạt giới hạn 200 map.',413);this.db.prepare('INSERT INTO bhc_maps(id,owner,title,description,category,visibility,created,updated) VALUES(?,?,?,?,?,?,?,?)').run(id,user.id,'Bản đồ mới',description,category,visibility,now,now);this.audit(id,user.id,'create');});return this.describe(this.get(id,user),user);
  }
  quota(user,bytes){const total=this.db.prepare('SELECT COALESCE(SUM(v.bytes),0) n FROM bhc_versions v JOIN bhc_maps m ON m.id=v.map WHERE m.owner=?').get(user.id).n;if(total+bytes>this.config.maxOwnerBytes)invalid('Kho riêng đạt giới hạn 256 MiB.',413);}
  addVersion(id,user,expected,hash,bytes,analysis,changelog,rights){return this.arena.transaction(()=>{
    const row=this.get(id,user,true);if(row.revision!==expected)invalid('Map đã thay đổi. Tải lại trước khi lưu phiên bản.',409);
    if(!rights)invalid('Cần xác nhận quyền với phiên bản mới.');if(row.latest>=this.config.maxVersions)invalid('Map đạt 50 phiên bản.',413);this.quota(user,bytes);
    if(row.visibility==='public'&&analysis.manifest.license==='LicenseRef-All-Rights-Reserved')invalid('Map công khai cần giấy phép cho phép chia sẻ; chọn riêng tư nếu giữ mọi quyền.',409);
    const n=row.latest+1;this.db.prepare('INSERT INTO bhc_versions VALUES(?,?,?,?,?,?,?,?)').run(id,n,hash,bytes,JSON.stringify(analysis.manifest),JSON.stringify(analysis.summary),text(changelog??'',500),Date.now());
    this.db.prepare('UPDATE bhc_maps SET latest=?,revision=revision+1,title=?,updated=? WHERE id=?').run(n,analysis.manifest.title,Date.now(),id);this.audit(id,user.id,'version:'+n);return this.describe(this.get(id,user),user);
  });}
  update(id,user,body){return this.arena.transaction(()=>{const row=this.get(id,user,true);if(row.revision!==body.expectedRevision)invalid('Map đã thay đổi. Tải lại trước khi sửa.',409);const category=body.category??row.category,visibility=body.visibility??row.visibility;
    if(!CATEGORIES.includes(category)||!['private','public'].includes(visibility))invalid('Phân loại/hiển thị không hợp lệ.');
    const restricted=visibility==='public'&&this.db.prepare("SELECT 1 FROM bhc_versions WHERE map=? AND json_extract(manifest,'$.license')='LicenseRef-All-Rights-Reserved' LIMIT 1").get(row.id);
    if(visibility==='public'&&(body.rightsConfirmed!==true||!row.latest||restricted))invalid('Mọi phiên bản cần giấy phép chia sẻ và xác nhận quyền trước khi công khai. Giữ map này riêng tư nếu có bản giữ mọi quyền.',409);
    this.db.prepare('UPDATE bhc_maps SET category=?,visibility=?,description=?,revision=revision+1,updated=? WHERE id=?').run(category,visibility,text(body.description??row.description),Date.now(),id);this.audit(id,user.id,'update:'+visibility);return this.describe(this.get(id,user),user);
  });}
}
