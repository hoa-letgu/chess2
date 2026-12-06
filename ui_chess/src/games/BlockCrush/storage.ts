import {PUZZLES,SHAPES,rotate,target,type Game,type Piece} from './engine.ts';
const KEY='blockcrush.save.v1',BEST='blockcrush.best.v1';
const integer=(v:unknown,max=1e9):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=max;
const signature=(cells:readonly (readonly number[])[])=>cells.map(c=>c.join(',')).sort().join(';');
const shapes=new Set(SHAPES.flatMap(s=>{const result:string[]=[];for(let i=0;i<4;i++){result.push(signature(s));s=rotate(s);}return result;}));
function piece(value:unknown):value is Piece {if(!value||typeof value!=='object')return false;const p=value as Partial<Piece>;return typeof p.id==='string'&&p.id.length<40&&integer(p.color,6)&&p.color>0&&Array.isArray(p.cells)&&p.cells.length>0&&p.cells.length<=9&&p.cells.every(c=>Array.isArray(c)&&c.length===2&&c.every(n=>integer(n,7)))&&shapes.has(signature(p.cells));}
export function validGame(value:unknown):value is Game {
  if(!value||typeof value!=='object')return false;const g=value as Partial<Game>;
  if((g.mode!=='classic'&&g.mode!=='mosaic')||g.size!==(g.mode==='classic'?8:6)||!integer(g.level,PUZZLES.length-1)||!Array.isArray(g.board)||g.board.length!==g.size*g.size||!g.board.every(n=>integer(n,6))||!Array.isArray(g.tray)||g.tray.length!==(g.mode==='classic'?3:PUZZLES[g.level].placements.length)||!g.tray.every(p=>p===null||piece(p))||![g.score,g.combo,g.lines,g.moves].every(n=>integer(n)))return false;
  if(g.mode==='mosaic'){const mask=target(g.level);if(g.board.some((n,i)=>n&&!mask.has(i)))return false;}
  return true;
}
export function loadGame():Game|null {try{const v:unknown=JSON.parse(localStorage.getItem(KEY)??'null');return validGame(v)?v:null;}catch{return null;}}
export function saveGame(game:Game):boolean {try{localStorage.setItem(KEY,JSON.stringify(game));return true;}catch{return false;}}
export function bestScore():number {try{const n=Number(localStorage.getItem(BEST));return integer(n)?n:0;}catch{return 0;}}
export function saveBest(n:number):void {try{localStorage.setItem(BEST,String(Math.max(bestScore(),n)));}catch{/* The game remains playable when storage is unavailable. */}}
