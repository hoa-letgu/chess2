import express from 'express';
import {randomUUID} from 'node:crypto';
import {CommunityStore,mapId,text} from './store.js';
import {MapFiles} from './files.js';
import {communityConfig,API_PATH,CATEGORIES} from './config.js';
import {communityAuth,requireScope} from './auth.js';
import {installInteractions} from './interactions.js';
import {mapJob} from '../importer/pool.js';
import {invalid,LIMITS} from '../importer/limits.js';
import {openAPI} from './openapi.js';
import {checkedMeta} from '../codec.js';

export function installCommunity(app,arena,worlds,options={}){
  const config=communityConfig(arena,options),store=new CommunityStore(arena,config),files=new MapFiles(config.storageDir),router=express.Router();
  communityAuth(router,arena,config);
  const wrap=fn=>async(req,res,next)=>{try{await fn(req,res);}catch(e){next(e);}};
  const attempts=new Map();router.use((req,res,next)=>{if(['GET','HEAD'].includes(req.method))return next();const key=req.communityUser?.id??req.ip,now=Date.now(),previous=attempts.get(key);const entry=previous&&now-previous.start<60000?previous:{start:now,count:0};entry.count++;attempts.set(key,entry);if(attempts.size>10000)for(const[k,v]of attempts)if(now-v.start>60000)attempts.delete(k);if(entry.count>60)return res.status(429).json({error:'Tối đa 60 thao tác mỗi phút. Hãy thử lại sau.'});next();});
  router.use(express.json({limit:'16kb',strict:true}));
  router.get('/openapi.json',(req,res)=>res.json(openAPI));
  router.get('/repositories',(req,res)=>res.json({repositories:config.repositories,categories:CATEGORIES,limits:{fileBytes:LIMITS.file,worldChunks:64,ownerBytes:config.maxOwnerBytes},apiVersion:1}));
  router.get('/session',(req,res)=>res.json({signedIn:!!req.communityUser,admin:!!req.communityUser?.is_admin}));
  router.get('/maps',wrap(async(req,res)=>res.json(store.list(req.query,req.communityUser))));
  router.post('/maps',requireScope('write'),wrap(async(req,res)=>res.status(201).json(store.create(req.communityUser,req.body??{}))));
  router.get('/maps/:id',wrap(async(req,res)=>{const row=store.get(req.params.id,req.communityUser);if(!row.latest)return res.json({...store.describe(row,req.communityUser),summary:null});const v=store.version(row,req.query.version);res.json({...store.describe(row,req.communityUser,v),summary:JSON.parse(v.summary)});}));
  router.patch('/maps/:id',requireScope('write'),wrap(async(req,res)=>res.json(store.update(req.params.id,req.communityUser,req.body??{}))));
  router.delete('/maps/:id',requireScope('write'),wrap(async(req,res)=>{arena.transaction(()=>{const row=store.get(req.params.id,req.communityUser,true);if(row.revision!==req.body?.expectedRevision)invalid('Map đã thay đổi.',409);store.db.prepare("UPDATE bhc_maps SET deleted=1,visibility='private',revision=revision+1 WHERE id=?").run(row.id);store.audit(row.id,req.communityUser.id,'delete');});res.json({deleted:true});}));
  router.get('/maps/:id/versions',wrap(async(req,res)=>{const row=store.get(req.params.id,req.communityUser);const list=store.db.prepare('SELECT version,hash,bytes,manifest,changelog,created FROM bhc_versions WHERE map=? ORDER BY version DESC').all(row.id);res.json({versions:list.map(v=>({number:v.version,sha256:v.hash,bytes:v.bytes,manifest:JSON.parse(v.manifest),changelog:v.changelog,created:v.created}))});}));
  const uploads=new Map();const uploadLimit=(req,res,next)=>{const now=Date.now(),old=uploads.get(req.communityUser.id),e=old&&now-old.start<60000?old:{start:now,count:0};e.count++;uploads.set(req.communityUser.id,e);if(uploads.size>10000)for(const[k,v]of uploads)if(now-v.start>60000)uploads.delete(k);if(e.count>10)return res.status(429).json({error:'Tối đa 10 file mỗi phút.'});next();};
  router.put('/maps/:id/versions',requireScope('write'),uploadLimit,express.raw({type:'application/octet-stream',limit:LIMITS.file,inflate:false}),wrap(async(req,res)=>{
    const row=store.get(req.params.id,req.communityUser,true),expected=Number(req.query.expectedRevision);
    if(row.revision!==expected)invalid('Map đã thay đổi. Tải lại trước khi upload.',409);
    if(!Buffer.isBuffer(req.body)||!req.body.length||!String(req.headers['x-filename']??'').toLowerCase().endsWith('.bhmap'))invalid('Chỉ upload .bhmap dưới dạng application/octet-stream.');
    if(req.query.rightsConfirmed!=='true')invalid('Cần xác nhận quyền với file upload.');store.quota(req.communityUser,req.body.length);
    const analysis=await mapJob({action:'community',bytes:req.body});
    if(row.visibility==='public'&&analysis.manifest.license==='LicenseRef-All-Rights-Reserved')invalid('Map công khai cần giấy phép chia sẻ.',409);
    const hash=await files.put(req.body);const result=store.addVersion(row.id,req.communityUser,expected,hash,req.body.length,analysis,req.query.changelog??'',true);
    res.status(201).json(result);
  }));
  router.get('/maps/:id/versions/:version/download',wrap(async(req,res)=>{const row=store.get(req.params.id,req.communityUser),v=store.version(row,req.params.version),bytes=await files.read(v.hash);
    // Recheck after async I/O so unpublishing/takedowns cannot leave a stale authorization decision.
    store.get(row.id,req.communityUser);res.set({'Content-Type':'application/octet-stream','Content-Disposition':`attachment; filename="blockhaven-${row.id}-v${v.version}.bhmap"`,'ETag':'"'+v.hash+'"','Cache-Control':'private, no-store'}).send(bytes);
  }));
  router.get('/maps/:id/versions/:version/placement',requireScope('read'),wrap(async(req,res)=>{const row=store.get(req.params.id,req.communityUser),v=store.version(row,req.params.version),bytes=await files.read(v.hash);const parsed=await mapJob({action:'parse',filename:'community.bhmap',bytes});const {asset}=await mapJob({action:'data',data:parsed.data});store.get(row.id,req.communityUser);res.json({asset,summary:parsed.summary});}));
  router.post('/maps/:id/play',requireScope('write'),requireScope('read'),wrap(async(req,res)=>{
    const user=req.communityUser,row=store.get(req.params.id,user),v=store.version(row,req.body?.version),request=req.body?.requestId;
    if(typeof request!=='string'||!/^[-a-f0-9]{36}$/.test(request))invalid('requestId phải là UUID cho retry an toàn.');
    const previous=store.db.prepare('SELECT * FROM bhc_plays WHERE owner=? AND request=?').get(user.id,request);
    if(previous){if(previous.map!==row.id||previous.version!==v.version)invalid('requestId đã dùng cho map khác.',409);return res.json({worldId:previous.world,kind:JSON.parse(v.summary).kind,version:v.version});}
    const bytes=await files.read(v.hash),prepared=await mapJob({action:'communityPlay',bytes});
    const id='w'+randomUUID().replaceAll('-',''),meta={...prepared.meta,id,lastPlayed:Date.now()},json=checkedMeta(meta,id);
    // Destination world and idempotency receipt commit together; compression was done in the worker.
    const result=arena.transaction(()=>{store.get(row.id,user);const old=store.db.prepare('SELECT * FROM bhc_plays WHERE owner=? AND request=?').get(user.id,request);if(old){if(old.map!==row.id||old.version!==v.version)invalid('requestId đã dùng cho map khác.',409);return{worldId:old.world,kind:prepared.kind,version:v.version};}
      store.db.prepare('INSERT INTO bh_worlds VALUES(?,?,?,?,?)').run(user.id,id,json,1,Date.now());
      const insert=store.db.prepare('INSERT INTO bh_chunks VALUES(?,?,?,?,?,?)');for(const c of prepared.chunks)insert.run(user.id,id,c.k,c.data,c.bi,c.hash);
      store.db.prepare('INSERT INTO bhc_plays VALUES(?,?,?,?,?)').run(user.id,request,row.id,v.version,id);return{worldId:id,kind:prepared.kind,version:v.version};});
    res.json(result);
  }));
  installInteractions(router,store);
  router.use((error,req,res,next)=>{if(res.headersSent)return next(error);const status=error.status??500;if(status>=500)console.error('Community Maps:',error.code??error.message);res.status(status).json({error:status>=500?'Kho map chưa sẵn sàng; dữ liệu hiện tại được giữ nguyên.':error.type==='entity.too.large'?'File/request vượt giới hạn.':error.message});});
  router.use((req,res)=>res.status(404).json({error:'Community API route không tồn tại.'}));
  app.use(API_PATH,router);return {store,files,config};
}
