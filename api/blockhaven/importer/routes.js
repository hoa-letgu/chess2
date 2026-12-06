import express from 'express';
import { randomUUID } from 'node:crypto';
import { mapJob } from './pool.js';
import { LIMITS, invalid } from './limits.js';
import { REGISTRY_HASH } from './mapping.js';

export function installMapImporter(router,arena,worlds) {
  const db=arena.db;
  db.exec(`CREATE TABLE IF NOT EXISTS bh_maps(owner TEXT NOT NULL REFERENCES users(id),id TEXT NOT NULL,name TEXT NOT NULL,filename TEXT NOT NULL,summary TEXT NOT NULL,data BLOB NOT NULL,source BLOB NOT NULL,created INTEGER NOT NULL,PRIMARY KEY(owner,id));`);
  const get=(owner,id)=>{const row=db.prepare('SELECT * FROM bh_maps WHERE owner=? AND id=?').get(owner,id);if(!row)invalid('Không tìm thấy map của bạn.',404);return row;};
  const asyncRoute=fn=>async(req,res,next)=>{try{await fn(req,res);}catch(error){next(error);}};
  const download=(res,bytes,name)=>res.set({'Content-Type':'application/octet-stream','X-Content-Type-Options':'nosniff','Content-Disposition':`attachment; filename="map${name.slice(name.lastIndexOf('.')).replace(/[^a-z.]/gi,'')}"; filename*=UTF-8''${encodeURIComponent(name)}`}).send(Buffer.from(bytes));
  const attempts=new Map();
  const mapOptions=req=>Object.fromEntries(['title','author','license','compression'].filter(k=>req.query[k]!==undefined).map(k=>[k,String(req.query[k])]));
  const limit=(req,res,next)=>{const now=Date.now(),entry=attempts.get(req.bhOwner);if(!entry||now-entry.start>60000)attempts.set(req.bhOwner,{start:now,count:1});else if(++entry.count>10)return res.status(429).json({error:'Tối đa 10 file map mỗi phút.'});if(attempts.size>10000)for(const[k,v]of attempts)if(now-v.start>60000)attempts.delete(k);next();};
  router.get('/maps',asyncRoute(async(req,res)=>{
    const rows=db.prepare(`SELECT id,name,filename,created,json_extract(summary,'$.kind') kind,json_extract(summary,'$.unsupported') unsupported,json_extract(summary,'$.size') size,json_extract(summary,'$.chunks') chunks FROM bh_maps WHERE owner=? ORDER BY created DESC`).all(req.bhOwner);
    res.json({maps:rows.map(r=>({...r,size:r.size?JSON.parse(r.size):null}))});
  }));
  router.post('/maps/convert',limit,express.raw({type:'application/octet-stream',limit:LIMITS.file,inflate:false}),asyncRoute(async(req,res)=>{
    if(!Buffer.isBuffer(req.body)||!req.body.length)invalid('Thiếu dữ liệu map.');
    const result=await mapJob({action:'convert',filename:String(req.query.filename??''),bytes:req.body,options:mapOptions(req)});
    download(res,result.bytes,'blockhaven-map.bhmap');
  }));
  router.post('/maps/import',limit,express.raw({type:'application/octet-stream',limit:LIMITS.file,inflate:false}),asyncRoute(async(req,res)=>{
    const filename=String(req.query.filename??'').replaceAll('\\','/').split('/').at(-1).slice(0,128);
    if(!Buffer.isBuffer(req.body)||!req.body.length)invalid('Hãy chọn file map.');
    const result=await mapJob({action:'parse',filename,bytes:req.body});
    const id=randomUUID();
    arena.transaction(()=>{
      const quota=db.prepare('SELECT COUNT(*) n,COALESCE(SUM(length(data)+length(source)),0) bytes FROM bh_maps WHERE owner=?').get(req.bhOwner);
      if(quota.n>=200||quota.bytes+result.data.length+req.body.length>256*1024*1024)invalid('Thư viện map đạt giới hạn 200 file hoặc 256 MB.',413);
      db.prepare('INSERT INTO bh_maps VALUES(?,?,?,?,?,?,?,?)').run(req.bhOwner,id,filename,filename,JSON.stringify(result.summary),result.data,req.body,Date.now());
    });
    res.json({id,...result.summary});
  }));
  router.get('/maps/:id',asyncRoute(async(req,res)=>{const r=get(req.bhOwner,req.params.id);res.json({...JSON.parse(r.summary),id:r.id,name:r.name,filename:r.filename});}));
  router.get('/maps/:id/data',asyncRoute(async(req,res)=>{const r=get(req.bhOwner,req.params.id);if(JSON.parse(r.summary).registryHash!==REGISTRY_HASH)invalid('Registry đã thay đổi; cần import lại file nguồn.',409);const result=await mapJob({action:'data',data:r.data});res.json(result.asset);}));
  router.get('/maps/:id/source',asyncRoute(async(req,res)=>{const r=get(req.bhOwner,req.params.id);download(res,r.source,r.filename);}));
  router.get('/maps/:id/export',asyncRoute(async(req,res)=>{const r=get(req.bhOwner,req.params.id),format=String(req.query.format??'json'),result=await mapJob({action:'export',data:r.data,format,options:mapOptions(req),acceptLoss:req.query.acceptLoss==='1'});download(res,result.bytes,'blockhaven-map'+result.extension);}));
  router.post('/maps/:id/create-world',asyncRoute(async(req,res)=>{
    const r=get(req.bhOwner,req.params.id),summary=JSON.parse(r.summary);
    if(summary.kind!=='world'||summary.unsupported||summary.registryHash!==REGISTRY_HASH)invalid('World không tương thích registry; chỉ lưu file nguồn, không tạo bản có ID sai.',409);
    const {asset}=await mapJob({action:'restore',data:r.data}),id='w'+randomUUID().replaceAll('-',''),job=randomUUID();
    const meta={...asset.meta,id,lastPlayed:Date.now()};
    for(let i=0;i<asset.chunks.length;i+=8)worlds.stage(req.bhOwner,id,job,asset.chunks.slice(i,i+8));
    const result=worlds.commit(req.bhOwner,id,{meta,job,base:0,chunkCount:asset.chunks.length});
    res.json({id,...result});
  }));
  router.get('/worlds/:id/export',asyncRoute(async(req,res)=>{
    const snapshot=arena.transaction(()=>{
      const w=worlds.world(req.bhOwner,req.params.id),rows=db.prepare('SELECT k,data,bi,hash FROM bh_chunks WHERE owner=? AND world=? LIMIT 65').all(req.bhOwner,req.params.id);
      if(rows.length>LIMITS.chunks)invalid('World vượt giới hạn export 64 chunk đã sửa.',413);
      return{meta:w.meta,chunks:rows};
    });
    const format=String(req.query.format??'webcraft');if(!['webcraft','bhmap'].includes(format))invalid('Định dạng world không hỗ trợ.');
    const result=await mapJob({action:'exportWorld',...snapshot,format,options:mapOptions(req)});download(res,result.bytes,'blockhaven-world'+result.extension);
  }));
}
