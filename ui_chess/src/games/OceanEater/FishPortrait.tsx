import {FISH_ATLAS,speciesAt} from './species';
export default function FishPortrait({level=0,cell,label,className=''}:{level?:number;cell?:number;label?:string;className?:string}){
  const species=speciesAt(level),index=cell??species.cell;
  return <span role="img" aria-label={label??species.name} className={`oe-fish-portrait ${className}`} style={{backgroundImage:`url(${FISH_ATLAS})`,backgroundPosition:`${(index%4)/3*100}% ${Math.floor(index/4)/2*100}%`}}/>;
}
