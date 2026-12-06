export type Mark='X'|'O';
export type Cell=Mark|null;
export type Difficulty='easy'|'medium'|'hard';
export type Opponent='bot'|'local';
export const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
export function result(board:Cell[]):{winner:Mark|'draw'|null;line:number[]}{for(const line of LINES){const [a,b,c]=line;if(board[a]&&board[a]===board[b]&&board[a]===board[c])return {winner:board[a],line};}return {winner:board.every(Boolean)?'draw':null,line:[]};}
export const boardFrom=(moves:number[]):Cell[]=>{const board:Cell[]=Array(9).fill(null);moves.forEach((pos,i)=>{board[pos]=i%2?'O':'X';});return board;};
const order=[4,0,2,6,8,1,3,5,7];
export function chooseMove(board:Cell[],mark:Mark,difficulty:Difficulty='hard',random:()=>number=Math.random):number|null{
  if(result(board).winner)return null;const legal=order.filter(i=>!board[i]),other:Mark=mark==='X'?'O':'X';
  const pick=()=>legal[Math.min(legal.length-1,Math.max(0,Math.floor(random()*legal.length)))];
  if(difficulty==='easy')return pick();
  for(const side of [mark,other])for(const i of legal){const next=[...board];next[i]=side;if(result(next).winner===side)return i;}
  if(difficulty==='medium')return pick();
  const memo=new Map<string,number>();
  function search(b:Cell[],turn:Mark,depth:number):number{const done=result(b).winner;if(done)return done==='draw'?0:done===mark?10-depth:depth-10;const key=b.map(v=>v??'-').join('')+turn;const cached=memo.get(key);if(cached!==undefined)return cached;const values=order.filter(i=>!b[i]).map(i=>{const next=[...b];next[i]=turn;return search(next,turn==='X'?'O':'X',depth+1);});const value=turn===mark?Math.max(...values):Math.min(...values);memo.set(key,value);return value;}
  let best=legal[0],value=-Infinity;for(const i of legal){const next=[...board];next[i]=mark;const v=search(next,other,1);if(v>value){value=v;best=i;}}return best;
}
export type State={moves:number[];human:Mark;opponent:Opponent;difficulty:Difficulty;scores:{X:number;O:number;draw:number};revision:number};
export const newGame=():State=>({moves:[],human:'X',opponent:'bot',difficulty:'hard',scores:{X:0,O:0,draw:0},revision:0});
export function undoIndex(state:State){if(state.opponent==='local')return Math.max(0,state.moves.length-1);for(let i=state.moves.length-1;i>=0;i--)if((i%2?'O':'X')===state.human)return i;return state.moves.length;}
type Action={type:'place';at:number;revision:number}|{type:'undo'}|{type:'round'}|{type:'configure';human?:Mark;opponent?:Opponent;difficulty?:Difficulty}|{type:'clear-scores'};
export function reducer(state:State,action:Action):State{
  const board=boardFrom(state.moves),outcome=result(board).winner;
  if(action.type==='place'){
    if(action.revision!==state.revision||outcome||!Number.isInteger(action.at)||action.at<0||action.at>8||board[action.at])return state;
    const moves=[...state.moves,action.at],done=result(boardFrom(moves)).winner,scores={...state.scores};if(done)scores[done]++;return {...state,moves,scores,revision:state.revision+1};
  }
  if(action.type==='undo'){const at=undoIndex(state);if(at===state.moves.length)return state;const scores={...state.scores};if(outcome)scores[outcome]=Math.max(0,scores[outcome]-1);return {...state,moves:state.moves.slice(0,at),scores,revision:state.revision+1};}
  if(action.type==='round')return {...state,moves:[],revision:state.revision+1};
  if(action.type==='clear-scores')return {...state,scores:{X:0,O:0,draw:0}};
  const {type,...settings}=action;void type;return {...state,...settings,moves:[],scores:{X:0,O:0,draw:0},revision:state.revision+1};
}
