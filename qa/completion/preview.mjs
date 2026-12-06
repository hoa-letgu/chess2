import {Server} from '../../api/node_modules/socket.io/dist/index.js';
import registerChessServer from '../../api/games/chess.server.js';
import registerXiangqiServer from '../../api/games/xiangqi.server.js';
import registerGoServer from '../../api/games/go.server.js';
import registerGomokuServer from '../../api/games/gomoku.server.js';
import express from '../../api/node_modules/express/index.js';
import {createServer} from 'node:http';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {installArena} from '../../api/arena/server.js';
import {GAME_NAMES} from '../../api/arena/games.js';
import * as chem from '../../api/arena/rules/cochem.js';
import * as up from '../../api/arena/rules/coup.js';
import * as shogi from '../../api/arena/rules/shogi.js';
import * as checkers from '../../api/arena/rules/checkers.js';
import * as othello from '../../api/arena/rules/othello.js';
const dir=mkdtempSync(join(tmpdir(),'arena-completion-'));
const app=express(),http=createServer(app);let offset=0;
const arena=installArena(app,http,{dbPath:join(dir,'test.sqlite'),now:()=>Date.now()+offset});
const legacy=new Server(http);legacy.on('connection',socket=>{registerChessServer(legacy,socket);registerXiangqiServer(legacy,socket);registerGoServer(legacy,socket);registerGomokuServer(legacy,socket);});
const a=arena.store.register('qa_player_a','Qa_Local_12345').user,b=arena.store.register('qa_player_b','Qa_Local_12345').user,admin=arena.store.register('qa_admin','Qa_Local_12345').user;
arena.store.db.prepare('UPDATE users SET is_admin=1 WHERE id=?').run(admin.id);
for(const game of Object.keys(GAME_NAMES)){
  const waiting=arena.store.create(a.id,{game,name:'QA Replay '+game,stake:0,clockControl:'none'});let m=arena.store.join(b.id,waiting.id),command;
  if(game==='chess')command={from:[6,4],to:[4,4]};
  if(game==='xiangqi')command={from:[6,0],to:[5,0]};
  if(game==='go')command={to:[4,4]};
  if(game==='gomoku')command={to:[7,7]};
  if(game==='ludo'||game==='tycoon')command={op:'roll'};
  if(game==='oanquan')command={op:'sow',pit:0,direction:1};
  if(game==='cochem')command={op:'step',...chem.legalMoves(m.state.native)[0]};
  if(game==='coup'){for(let from=0;from<90;from++){const to=up.pieceTargets(m.state.native,from)[0];if(to!==undefined){command={op:'step',from,to};break;}}}
  if(game==='shogi'){const move=shogi.legalMoves(m.state.native)[0];command={op:'step',from:move.from,to:move.to,promote:move.promote};}
  if(game==='checkers')command={op:'step',...checkers.legalSteps(m.state.native)[0]};
  if(game==='othello')command={op:'place',to:othello.legalMoves(m.state.native.board,0)[0].at};
  if(command)m=arena.store.action(a.id,m.id,{...command,type:'move',version:m.version});
  arena.store.action(b.id,m.id,{type:'resign',version:m.version});
}
app.post('/qa/advance',express.json(),(req,res)=>{offset+=Number(req.body.ms)||0;arena.sweep();res.json({ok:true});});
http.listen(3002,'127.0.0.1',()=>console.log('Isolated completion QA API ready at 3002 (test accounts and temporary SQLite only)'));
let closing=false;const close=async()=>{if(closing)return;closing=true;legacy.close();await arena.close();if(http.listening)await new Promise(resolve=>http.close(resolve));if(!dir.startsWith(join(tmpdir(),'arena-completion-')))throw Error('Unexpected cleanup path');rmSync(dir,{recursive:true,force:true});process.exit(0);};process.on('SIGINT',close);process.on('SIGTERM',close);
