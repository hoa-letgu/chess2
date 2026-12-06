import express from 'express';
const ORIGINS=new Set(['https://localhost','capacitor://localhost']);
export function mobileEnabled(){return process.env.BH_MOBILE_API==='1';}
export function mobileOrigin(req){const secure=req.secure||req.socket?.encrypted||req.socket?.remoteAddress?.match(/^(127\.|::1$|::ffff:127\.)/)&&req.headers['x-forwarded-proto']==='https',dev=process.env.BH_MOBILE_DEV==='1'&&process.env.NODE_ENV!=='production';return mobileEnabled()&&(secure||dev)&&ORIGINS.has(req.headers.origin??req.headers['x-bh-app-origin']);}
export function mobileToken(req){return /^BHSession ([a-f0-9]{64})$/.exec(req.headers.authorization??'')?.[1];}
export function mobileUser(arena,req){return mobileOrigin(req)?arena.authenticate(mobileToken(req)):null;}
export function mobileCors(req,res){if(!mobileOrigin(req))return false;const origin=req.headers.origin;if(origin)res.set({'Access-Control-Allow-Origin':origin,Vary:'Origin'});res.set({'Access-Control-Allow-Methods':'GET,POST,PUT,PATCH,DELETE,OPTIONS','Access-Control-Allow-Headers':'Authorization,Content-Type,X-BH-App-Origin,X-BH-Owner,X-Arena-Request,X-Filename','Cache-Control':'no-store'});return true;}
export function installMobileAuth(app,arena){
  const router=express.Router(),rates=new Map();
  router.use((req,res,next)=>{
    if(!mobileCors(req,res))return res.status(403).json({error:'Kết nối ứng dụng chưa được máy chủ cho phép.'});
    const dev=process.env.BH_MOBILE_DEV==='1'&&process.env.NODE_ENV!=='production',secure=req.secure||req.socket.encrypted||req.socket.remoteAddress?.match(/^(127\.|::1$|::ffff:127\.)/)&&req.headers['x-forwarded-proto']==='https';
    if(!secure&&!dev)return res.status(403).json({error:'Ứng dụng cần kết nối API qua HTTPS.'});
    if(req.method==='OPTIONS')return res.sendStatus(204);if(req.headers['x-arena-request']!=='1')return res.status(403).json({error:'Thiếu xác nhận thao tác.'});next();
  });
  router.use(express.json({limit:'2kb'}));
  for(const action of['login','register'])router.post('/'+action,(req,res)=>{
    const key=req.ip??'local',now=Date.now(),entry=rates.get(key);if(entry&&now-entry.start<60000&&entry.count>=10)return res.status(429).json({error:'Hãy chờ một phút trước khi thử lại.'});if(!entry||now-entry.start>=60000)rates.set(key,{start:now,count:1});else entry.count++;if(rates.size>10000)for(const[k,v]of rates)if(now-v.start>60000)rates.delete(k);
    try{const result=arena[action](req.body?.username,req.body?.password);res.json({token:result.token,user:{id:result.user.id,username:result.user.username}});}catch(e){res.status(400).json({error:e.message});}
  });
  router.get('/me',(req,res)=>{const user=mobileUser(arena,req);if(!user)return res.status(401).json({error:'Hãy đăng nhập lại trên ứng dụng.'});res.json({user:{id:user.id,username:user.username}});});
  router.post('/logout',(req,res)=>{arena.logout(mobileToken(req));res.json({ok:true});});
  router.use((err,req,res,next)=>{if(!res.headersSent)res.status(400).json({error:'Yêu cầu đăng nhập không hợp lệ.'});});
  app.use('/api/blockhaven/mobile/auth',router);
}
