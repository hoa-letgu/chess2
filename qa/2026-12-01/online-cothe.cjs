const fs=require('node:fs'),{pathToFileURL}=require('node:url');
const pw=require('C:/Users/hoale/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/playwright');
const base='http://127.0.0.1:3317',results=[],errors=[];let browser;
async function request(p,path,body){const r=await p.context().request.fetch(base+'/api/arena'+path,{method:body===undefined?'GET':'POST',headers:{'X-Arena-Request':'1',Origin:base},...(body===undefined?{}:{data:body})});const j=await r.json();if(!r.ok())throw Error(r.status()+': '+JSON.stringify(j));return j;}
async function check(name,fn){try{results.push({name,status:'pass',detail:await fn()});console.log('PASS',name)}catch(e){results.push({name,status:'fail',error:e.message});console.log('FAIL',name,e.message.slice(0,200))}}
(async()=>{
browser=await pw.chromium.connectOverCDP('http://127.0.0.1:9223');const contexts=await Promise.all([0,1].map(()=>browser.newContext({viewport:{width:1366,height:900}}))),[a,b]=await Promise.all(contexts.map(c=>c.newPage()));
for(const [i,p]of [a,b].entries()){p.setDefaultTimeout(7000);p.setDefaultNavigationTimeout(15000);p.on('pageerror',e=>errors.push(e.message));await request(p,'/auth/login',{username:i?'qa_player_b':'qa_player_a',password:'Qa_Local_12345'});}
const names={chess:'Cờ vua',xiangqi:'Cờ tướng',go:'Cờ vây',gomoku:'Cờ caro',ludo:'Cờ cá ngựa',oanquan:'Ô ăn quan',cochem:'Cờ chém',coup:'Cờ úp',tycoon:'Cờ tỷ phú',shogi:'Shogi',checkers:'Cờ Đam',othello:'Othello',cothe:'Cờ thế'};
const nativeRules={};for(const [id,file]of Object.entries({coup:'coup',shogi:'shogi',cothe:'cothe'}))nativeRules[id]=await import(pathToFileURL(require('node:path').resolve(__dirname,'../../api/arena/rules/'+file+'.js')));
await check('wallet-demo-topup-ui',async()=>{await a.goto(base);await a.getByRole('button',{name:/Cờ vua/i}).first().click();await a.getByRole('button',{name:/Đấu online|Online · Đấu/}).click();await a.getByRole('button',{name:'+1.000',exact:true}).click();await a.waitForTimeout(250);return (await request(a,'/me')).user.balance;});
for(const [id,title]of Object.entries(names).filter(([id])=>!process.env.QA_GAME||id===process.env.QA_GAME))await check('online-'+id,async()=>{
 for(const p of [a,b]){await p.goto(base);await p.evaluate(()=>sessionStorage.removeItem('arena-game'));await p.reload();await p.getByRole('button',{name:new RegExp(title,'i')}).first().click();await p.getByRole('button',{name:/Đấu online|Online · Đấu/}).click();}
 await a.getByLabel('Tên bàn').fill('QA '+id);await a.getByRole('button',{name:'Tạo bàn miễn phí'}).click();await b.getByRole('button',{name:'Vào bàn',exact:true}).first().click();
 let room=(await request(a,'/rooms')).current;if(!room||room.status!=='playing')throw Error('Room did not start');
 let command={};const n=room.state.native;
 if(id==='chess')command={from:[6,4],to:[4,4]};else if(id==='xiangqi')command={from:[6,0],to:[5,0]};else if(id==='go'||id==='gomoku')command={to:[3,3]};else if(id==='ludo'||id==='tycoon')command={op:'roll'};else if(id==='oanquan')command={op:'sow',pit:1,direction:1};else if(id==='cochem')command={op:'step',from:15,to:16};else if(id==='checkers')command={op:'step',from:40,to:33};else if(id==='othello')command={op:'place',to:26};else if(id==='coup')command={op:'step',...nativeRules.coup.legalUpMoves(n)[0]};else if(id==='shogi'){const m=nativeRules.shogi.legalMoves(n)[0];command=m.type==='move'?{op:'step',from:m.from,to:m.to,promote:m.promote}:{op:'drop',kind:m.kind,to:m.to};}else command=nativeRules.cothe.legalMoves(room.state.board,0)[0];
 const moved=await request(a,`/rooms/${room.id}/action`,{type:'move',version:room.version,...command});room=moved.room;
 await b.waitForTimeout(800);const other=(await request(b,'/rooms/'+room.id)).room;if(other.version!==room.version||JSON.stringify(other.state)!==JSON.stringify(room.state))throw Error('Clients differ');
 await b.locator('[data-arena-board-surface]').first().waitFor();await b.screenshot({path:__dirname+'/online-'+id+'.png'});
 const broken=await b.locator('img').evaluateAll(es=>es.filter(e=>e.complete&&e.naturalWidth===0).map(e=>e.src));
 if(room.status==='playing'){await a.getByRole('button',{name:'Đầu hàng',exact:true}).click();await a.getByRole('button',{name:'Xác nhận',exact:true}).click();await a.waitForTimeout(200);room=(await request(a,'/rooms/'+room.id)).room;if(room.status!=='finished')throw Error('Resign did not finish');}
 return {version:other.version,matched:true,broken,finished:room.status};
});
await check('logout',async()=>{await request(a,'/auth/logout',{});const r=await a.context().request.get(base+'/api/arena/me');if(r.status()!==401)throw Error('Session survived logout');return 401;});
for(const c of contexts)await c.close();await browser.close();fs.writeFileSync(__dirname+'/online-cothe-results.json',JSON.stringify({results,errors,method:'UI create/join/resign, canonical legal first move via authenticated HTTP, two isolated browser sessions'},null,2));
})().catch(e=>{fs.writeFileSync(__dirname+'/online-cothe-results.json',JSON.stringify({results,errors,fatal:e.stack},null,2));console.error(e);process.exitCode=1});


