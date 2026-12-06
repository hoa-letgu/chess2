// Historical one-time migration, before the library UI folder move. Do not rerun. Never changes save data.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const path='ui_chess/src/App.tsx';let app=readFileSync(path,'utf8');
mkdirSync('ui_chess/src/features/library',{recursive:true});
if(app.includes('const games:')){
  const start=app.indexOf('const games:'),arrayStart=app.indexOf('= [',start)+2,end=app.indexOf('\n];',arrayStart)+3;
  const array=app.slice(arrayStart,end);
  writeFileSync('ui_chess/src/features/library/catalog.ts',`import type {LibraryGame} from '../arena/game-types';\nexport interface LobbyGame { id:LibraryGame;title:string;subtitle:string;description:string;image:string;accent:string;number:string;secondaryLabel?:string;primaryLabel?:string;solo?:boolean }\nexport const games:LobbyGame[] = ${array}\n`);
  app=app.slice(0,start)+app.slice(end);
  app=`import {games} from '@/features/library/catalog';\n`+app;
}
if(!app.includes('const BlockCrushGame')){
  app=app.replace('const OceanEaterGame',`const BlockCrushGame = lazy(() => import('@/games/BlockCrush/BlockCrushGame'));\nconst OceanEaterGame`);
  app=app.replace('const [oceanOpen',`const [blockCrushOpen,setBlockCrushOpen]=useState(false);\n  const [oceanOpen`);
  app=app.replace("if(id==='blockhaven'){", "if(id==='blockcrush'){setBlockCrushOpen(true);return;}if(id==='blockhaven'){");
  app=app.replace('  if(ticOpen)',`  if(blockCrushOpen)return <Suspense fallback={<p role="status">Đang chuẩn bị bàn ghép gỗ…</p>}><BlockCrushGame onExit={()=>setBlockCrushOpen(false)}/></Suspense>;\n  if(ticOpen)`);
  app=app.replaceAll("if(id==='blockhaven')openBlockhaven();", "if(id==='blockcrush')setBlockCrushOpen(true);else if(id==='blockhaven')openBlockhaven();");
}
writeFileSync(path,app);
let catalog=readFileSync('ui_chess/src/features/library/catalog.ts','utf8');
if(!catalog.includes('id:"blockcrush"'))catalog=catalog.replace('= [','= [\n  {id:"blockcrush",title:"Block Crush",subtitle:"WOODEN PUZZLE · XẾP KHỐI & GHÉP KHUÔN",description:"Ghép từng khối gỗ, xóa hàng thật đã. Thư giãn với bàn 8×8 hoặc thử tài ghép kín khuôn.",image:"/blockcrush/cover.svg",accent:"gold",number:"18",primaryLabel:"Xếp khối · Ghép khuôn",secondaryLabel:"Chơi đơn miễn phí",solo:true},');
const lobbyPath='ui_chess/src/components/game-lobby.tsx';let lobby=readFileSync(lobbyPath,'utf8');
if(lobby.includes('export interface LobbyGame')){
  const start=lobby.indexOf('export interface LobbyGame'),end=lobby.indexOf('const categories',start);
  lobby=lobby.slice(0,start)+lobby.slice(end);
  const cs=lobby.indexOf('const categories'),ce=lobby.indexOf('\n];',cs)+3;
  catalog+='\nexport '+lobby.slice(cs,ce).replace("'blockhaven']","'blockhaven', 'blockcrush']")+'\n';
  lobby=lobby.slice(0,cs)+lobby.slice(ce);
  lobby="import {categories,type LobbyGame} from '@/features/library/catalog';\n"+lobby;
}
writeFileSync('ui_chess/src/features/library/catalog.ts',catalog);writeFileSync(lobbyPath,lobby);
const types='ui_chess/src/features/arena/game-types.ts';let t=readFileSync(types,'utf8');if(!t.includes("| 'blockcrush'"))t=t.replace("| 'blockhaven';","| 'blockhaven' | 'blockcrush';");writeFileSync(types,t);
const maintenance='api/arena/game-maintenance.js';let m=readFileSync(maintenance,'utf8');if(!m.includes("blockcrush:"))m=m.replace("blockhaven:'BLOCK HAVEN'","blockhaven:'BLOCK HAVEN', blockcrush:'Block Crush'");m=m.replace("['oceaneater','tictactoe']","['oceaneater','tictactoe','blockcrush']");writeFileSync(maintenance,m);
