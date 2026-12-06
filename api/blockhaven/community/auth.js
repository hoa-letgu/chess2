import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {invalid} from '../importer/limits.js';
import {text} from './store.js';
import {mobileOrigin,mobileUser,mobileCors} from '../mobile-auth.js';
const hash=t=>createHash('sha256').update(t).digest('hex');
export function communityAuth(router,arena,config){
  router.use((req,res,next)=>{
    res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
    const origin=req.headers.origin;let same=true;try{same=!origin||new URL(origin).origin===req.protocol+'://'+req.headers.host;}catch{same=false;}
    const native=mobileOrigin(req),cross=!!origin&&!same;if(cross&&!native&&!config.origins.has(origin))return res.status(403).json({error:'Origin không được phép.'});
    if(native)mobileCors(req,res);
    if(cross)res.set({'Access-Control-Allow-Origin':origin,'Vary':'Origin'});
    if(req.method==='OPTIONS'){if(!native)res.set({'Access-Control-Allow-Methods':'GET,POST,PUT,PATCH,DELETE,OPTIONS','Access-Control-Allow-Headers':'Authorization,Content-Type,X-Arena-Request,X-Filename'});return res.sendStatus(204);}
    try{
      if(native&&req.headers.authorization?.startsWith('BHSession ')){req.communityUser=mobileUser(arena,req);if(!req.communityUser)invalid('Phiên ứng dụng đã hết hạn.',401);req.communityScopes=['read','write','interact'];req.communityBearer=true;}
      else if(req.headers.authorization){const token=/^Bearer (bhm_[a-f0-9]{64})$/.exec(req.headers.authorization)?.[1];const row=token&&arena.db.prepare('SELECT * FROM bhc_tokens WHERE hash=? AND expires>?').get(hash(token),Date.now());if(!row)invalid('API token không hợp lệ hoặc hết hạn.',401);req.communityUser=arena.publicUser(row.owner);req.communityScopes=JSON.parse(row.scopes);req.communityBearer=true;}
      else if(!cross){const token=/(?:^|;\s*)arena_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie??'')?.[1];req.communityUser=arena.authenticate(token);req.communityScopes=['read','write','interact'];}
      if(req.headers['x-bh-owner']&&req.headers['x-bh-owner']!==req.communityUser?.id)invalid('Tài khoản đã thay đổi.',403);
      if(['GET','HEAD'].includes(req.method)&&req.communityBearer&&!req.communityScopes.includes('read'))invalid('API token thiếu scope read.',403);
      if(!['GET','HEAD'].includes(req.method)&&!req.communityBearer&&(!same||req.headers['x-arena-request']!=='1'))invalid('Yêu cầu cần cùng origin và xác nhận CSRF.',403);
      next();
    }catch(e){next(e);}
  });
}
export function requireScope(scope){return(req,res,next)=>{try{if(!req.communityUser)invalid('Vui lòng đăng nhập.',401);if(!req.communityScopes.includes(scope))invalid('API token không có quyền này.',403);next();}catch(e){next(e);}};}
export function cookieOnly(req,res,next){if(req.communityBearer)return res.status(403).json({error:'Thao tác này cần phiên đăng nhập cùng origin.'});next();}
export function issueToken(arena,user,body){
  const scopes=body.scopes;if(!Array.isArray(scopes)||!scopes.length||scopes.some(s=>!['read','write','interact'].includes(s))||new Set(scopes).size!==scopes.length)invalid('Scope token không hợp lệ.');
  if(arena.db.prepare('SELECT COUNT(*) n FROM bhc_tokens WHERE owner=? AND expires>?').get(user.id,Date.now()).n>=20)invalid('Tối đa 20 API token còn hiệu lực.',413);
  const token='bhm_'+randomBytes(32).toString('hex'),id=randomUUID(),expires=Date.now()+90*86400000;
  arena.db.prepare('INSERT INTO bhc_tokens VALUES(?,?,?,?,?,?,?)').run(id,user.id,hash(token),text(body.name??'Ứng dụng',80),JSON.stringify(scopes),expires,Date.now());return{id,token,scopes,expires};
}
