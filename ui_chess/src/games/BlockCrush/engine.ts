export type Cell = readonly [number, number];
export type Piece = { id: string; cells: Cell[]; color: number };
export type Mode = 'classic' | 'mosaic';
export type Game = { mode: Mode; size: number; board: number[]; tray: (Piece | null)[]; score: number; combo: number; lines: number; moves: number; level: number };
export const SHAPES: Cell[][] = [
  [[0,0]], [[0,0],[1,0]], [[0,0],[0,1]], [[0,0],[1,0],[2,0]], [[0,0],[0,1],[0,2]],
  [[0,0],[1,0],[0,1],[1,1]], [[0,0],[0,1],[1,1]], [[1,0],[0,1],[1,1]],
  [[0,0],[0,1],[0,2],[1,2]], [[0,0],[1,0],[2,0],[1,1]],
  [[1,0],[2,0],[0,1],[1,1]], [[0,0],[1,0],[1,1],[2,1]],
  [[0,0],[1,0],[2,0],[3,0]], [[0,0],[0,1],[0,2],[0,3]],
  [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]],
  [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2]],
];
export function rotate(cells: Cell[]): Cell[] { const raw=cells.map(([x,y])=>[-y,x] as Cell), minX=Math.min(...raw.map(c=>c[0])),minY=Math.min(...raw.map(c=>c[1]));return raw.map(([x,y])=>[x-minX,y-minY]); }
export function dimensions(cells: Cell[]) { return {width:Math.max(...cells.map(c=>c[0]))+1,height:Math.max(...cells.map(c=>c[1]))+1}; }
export function deal(random:()=>number=Math.random): Piece[] { return Array.from({length:3},(_,i)=>({id:`piece-${i}`,cells:SHAPES[Math.min(SHAPES.length-1,Math.floor(random()*SHAPES.length))].map(c=>[...c] as Cell),color:1+Math.floor(random()*6)})); }
// Every puzzle stores an exact, disjoint tiling; the silhouette is derived from it.
export const PUZZLES: {name:string; placements:{cells:Cell[];x:number;y:number}[]}[] = [
  {name:'Mầm nhỏ',placements:[{cells:SHAPES[5],x:1,y:1},{cells:SHAPES[5],x:3,y:1},{cells:SHAPES[5],x:1,y:3},{cells:SHAPES[5],x:3,y:3}]},
  {name:'Cánh bướm',placements:[{cells:SHAPES[6],x:1,y:1},{cells:SHAPES[7],x:3,y:1},{cells:rotate(SHAPES[6]),x:1,y:3},{cells:rotate(SHAPES[7]),x:3,y:3}]},
  {name:'Vườn nắng',placements:[{cells:SHAPES[9],x:0,y:1},{cells:SHAPES[9],x:3,y:1},{cells:rotate(rotate(SHAPES[9])),x:0,y:3},{cells:rotate(rotate(SHAPES[9])),x:3,y:3}]},
  {name:'Lâu đài',placements:[{cells:SHAPES[8],x:0,y:0},{cells:SHAPES[8],x:2,y:0},{cells:SHAPES[8],x:4,y:0},{cells:SHAPES[14],x:0,y:3},{cells:SHAPES[14],x:3,y:3}]},
  {name:'Dải lụa',placements:[{cells:SHAPES[10],x:0,y:0},{cells:SHAPES[11],x:3,y:0},{cells:SHAPES[11],x:0,y:2},{cells:SHAPES[10],x:3,y:2},{cells:SHAPES[3],x:1,y:4}]},
  {name:'Hộp bí mật',placements:[{cells:SHAPES[15],x:0,y:0},{cells:SHAPES[14],x:3,y:0},{cells:rotate(SHAPES[14]),x:0,y:3},{cells:SHAPES[5],x:2,y:3},{cells:SHAPES[8],x:4,y:2},{cells:SHAPES[3],x:2,y:5}]},
  {name:'Mộc giao duyên',placements:[
    {cells:[[1,0],[1,1],[1,2],[0,1]],x:1,y:0},
    {cells:[[0,2],[0,1],[0,0],[1,1]],x:3,y:0},
    {cells:SHAPES[5],x:0,y:2},{cells:SHAPES[5],x:4,y:2},
    {cells:[[1,0],[1,1],[1,2],[0,1]],x:1,y:3},
    {cells:[[0,2],[0,1],[0,0],[1,1]],x:3,y:3},
  ]},
];
// Appended rather than inserted so existing puzzle saves retain their level IDs.
export const FEATURED_PUZZLE=6;
export const puzzleNumber=(level:number)=>level===FEATURED_PUZZLE?1:level+2;
export function target(level:number): Set<number> { const result=new Set<number>();for(const p of PUZZLES[level].placements)for(const [x,y] of p.cells)result.add((y+p.y)*6+x+p.x);return result; }
export function createGame(mode:Mode,level=0,random:()=>number=Math.random):Game {
  const size=mode==='classic'?8:6;
  return{mode,size,board:Array(size*size).fill(0),tray:mode==='classic'?deal(random):PUZZLES[level].placements.map((p,i)=>({id:`puzzle-${i}`,cells:p.cells.map(c=>[...c] as Cell),color:i%6+1})).reverse(),score:0,combo:0,lines:0,moves:0,level};
}
export function canPlace(game:Game,piece:Piece,x:number,y:number):boolean {
  if(!Number.isInteger(x)||!Number.isInteger(y))return false;const mask=game.mode==='mosaic'?target(game.level):null;
  return piece.cells.every(([dx,dy])=>{const col=x+dx,row=y+dy,index=row*game.size+col;return col>=0&&row>=0&&col<game.size&&row<game.size&&game.board[index]===0&&(!mask||mask.has(index));});
}
export function findMove(game:Game):{slot:number;x:number;y:number}|null {
  for(let slot=0;slot<game.tray.length;slot++){const p=game.tray[slot];if(!p)continue;for(let y=0;y<game.size;y++)for(let x=0;x<game.size;x++)if(canPlace(game,p,x,y))return{slot,x,y};}return null;
}
export function place(game:Game,slot:number,x:number,y:number,random:()=>number=Math.random):{game:Game;cleared:number[];gain:number}|null {
  const p=game.tray[slot];if(!p||!canPlace(game,p,x,y))return null;const board=[...game.board],tray=[...game.tray];
  for(const [dx,dy]of p.cells)board[(y+dy)*game.size+x+dx]=p.color;tray[slot]=null;
  const cleared=new Set<number>();let lines=0;
  if(game.mode==='classic'){
    for(let r=0;r<game.size;r++)if(board.slice(r*game.size,(r+1)*game.size).every(Boolean)){lines++;for(let c=0;c<game.size;c++)cleared.add(r*game.size+c);}
    for(let c=0;c<game.size;c++)if(Array.from({length:game.size},(_,r)=>board[r*game.size+c]).every(Boolean)){lines++;for(let r=0;r<game.size;r++)cleared.add(r*game.size+c);}
  }
  const combo=lines?game.combo+1:0,gain=p.cells.length+lines*20*Math.max(1,combo)+Math.max(0,lines-1)*10;
  for(const i of cleared)board[i]=0;
  return{game:{...game,board,tray:game.mode==='classic'&&tray.every(p=>p===null)?deal(random):tray,score:game.score+gain,combo,lines:game.lines+lines,moves:game.moves+1},cleared:[...cleared],gain};
}
export function status(game:Game):'playing'|'won'|'over' {
  if(game.mode==='mosaic'&&game.tray.every(p=>!p))return'won';
  if(findMove(game))return'playing';
  // A puzzle must stay playable when its only remaining fit requires rotation.
  if(game.mode==='mosaic')for(const p of game.tray){if(!p)continue;let cells=p.cells;for(let turn=0;turn<3;turn++){cells=rotate(cells);for(let y=0;y<game.size;y++)for(let x=0;x<game.size;x++)if(canPlace(game,{...p,cells},x,y))return'playing';}}
  return'over';
}
