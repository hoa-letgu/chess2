import type {Cell} from './engine';
/** Perimeter edges only: adjacent cells share one continuous wooden surface. */
export function outline(cells:Cell[],unit=1):string {
  const occupied=new Set(cells.map(([x,y])=>`${x},${y}`));
  const edges:{a:Cell;b:Cell}[]=[];
  for(const [x,y]of cells){
    if(!occupied.has(`${x},${y-1}`))edges.push({a:[x,y],b:[x+1,y]});
    if(!occupied.has(`${x+1},${y}`))edges.push({a:[x+1,y],b:[x+1,y+1]});
    if(!occupied.has(`${x},${y+1}`))edges.push({a:[x+1,y+1],b:[x,y+1]});
    if(!occupied.has(`${x-1},${y}`))edges.push({a:[x,y+1],b:[x,y]});
  }
  let result='';
  while(edges.length){let e=edges.pop()!;const start=e.a;result+=`M${start[0]*unit} ${start[1]*unit}`;
    for(;;){result+=`L${e.b[0]*unit} ${e.b[1]*unit}`;if(e.b[0]===start[0]&&e.b[1]===start[1]){result+='Z';break;}
      const i=edges.findIndex(n=>n.a[0]===e.b[0]&&n.a[1]===e.b[1]);if(i<0)break;e=edges.splice(i,1)[0];}
  }
  return result;
}
