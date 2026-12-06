import { isInCheck } from './isInCheck';
import { generateAllMoves } from './rules';
import type { XiangqiPieceKey } from './pieces';
export function isCheckmate(board:(XiangqiPieceKey|null|'')[][],side:'red'|'black'){
  return isInCheck(board,side)&&generateAllMoves(board,side).length===0;
}
