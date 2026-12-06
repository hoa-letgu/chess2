import type {CSSProperties} from 'react';
import {dimensions,type Piece} from './engine';
export default function BlockPiece({piece,unit=26}:{piece:Piece;unit?:number}){
  const {width,height}=dimensions(piece.cells);
  return <span className="bc-piece" style={{width:width*unit,height:height*unit,'--unit':`${unit}px`} as CSSProperties} aria-hidden="true">{piece.cells.map(([x,y])=><i key={`${x}-${y}`} className={`bc-block bc-color-${piece.color}`} style={{left:x*unit,top:y*unit,width:unit,height:unit}}/>)}</span>;
}
