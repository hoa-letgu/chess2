import {useId} from 'react';
import {dimensions,type Piece} from './engine';
import {outline} from './wood-shapes';
import {WOOD_MATERIALS,woodTexture} from './wood-materials';
export default function WoodPiece({piece,unit=48}:{piece:Piece;unit?:number}){
  const id=useId().replaceAll(':',''),{width,height}=dimensions(piece.cells),d=outline(piece.cells,48),material=WOOD_MATERIALS[piece.color];
  return <svg className="bc-wood-piece" width={width*unit} height={height*unit} viewBox={`-5 -6 ${width*48+10} ${height*48+22}`} aria-hidden="true" data-material={material.name}>
    <defs>
      <pattern id={`${id}surface`} width="192" height="192" patternUnits="userSpaceOnUse"><rect width="192" height="192" fill={material.face}/><image href={woodTexture(material.name)} width="192" height="192" preserveAspectRatio="none"/><rect width="192" height="192" fill={material.face} opacity={material.tint}/></pattern>
      <linearGradient id={`${id}light`} x1="0" y1="0" x2=".3" y2="1"><stop stopColor="#fff8d0" stopOpacity=".16"/><stop offset=".3" stopColor="#fff" stopOpacity="0"/><stop offset="1" stopColor="#381603" stopOpacity=".13"/></linearGradient>
      <linearGradient id={`${id}bevel`} x1="0" y1="0" x2=".3" y2="1"><stop stopColor="#fff2b6" stopOpacity=".7"/><stop offset=".35" stopColor="#fff" stopOpacity=".12"/><stop offset="1" stopColor={material.edge}/></linearGradient>
      <linearGradient id={`${id}side`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={material.face}/><stop offset=".6" stopColor={material.edge}/><stop offset="1" stopColor="#261504"/></linearGradient>
    </defs>
    <path d={d} fill="#2b1707" opacity=".4" transform="translate(3 14)"/>
    <path d={d} fill={`url(#${id}side)`} transform="translate(0 11)" stroke={material.edge} strokeWidth="1.4" strokeLinejoin="round"/>
    <path d={d} fill={`url(#${id}surface)`} stroke={`url(#${id}bevel)`} strokeWidth="3.5" strokeLinejoin="round"/>
    <path d={d} fill={`url(#${id}light)`}/>
  </svg>;
}
