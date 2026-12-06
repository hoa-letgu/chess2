import type { XiangqiPieceKey } from './pieces';
type TypedBoard=(XiangqiPieceKey|null|'')[][];
//cloneBoard.ts
export function cloneBoard(board:TypedBoard) {
  return board.map(row => [...row]);
}
