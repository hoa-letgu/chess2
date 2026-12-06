import { COLORS } from './engine';
import {FISH_ATLAS,fishCell} from './species';
function fallbackFish(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,angle:number,tier:number,predator=false,player=false,time=0){
  ctx.save();ctx.translate(x,y);const flip=Math.cos(angle)<0;ctx.scale(flip?-1:1,1);ctx.rotate(Math.sin(angle)*.16*(flip?-1:1));
  const color=player?'#ff941f':COLORS[tier],tail=Math.sin(time*9+x)*.13;
  ctx.fillStyle=player?'#fb681e':color;ctx.strokeStyle=player?'#a44317':'#123b6555';ctx.lineWidth=r*.04;ctx.save();ctx.translate(-r*.8,0);ctx.rotate(tail);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-r*.8,-r*.65);ctx.quadraticCurveTo(-r*.48,0,-r*.8,r*.65);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  ctx.beginPath();ctx.moveTo(-r*.1,-r*.53);ctx.quadraticCurveTo(-r*.6,-r*1.04,r*.47,-r*.48);ctx.fill();
  const gradient=ctx.createLinearGradient(0,-r*.65,0,r*.65);gradient.addColorStop(0,player?'#ffc94f':color);gradient.addColorStop(1,player?'#e96711':predator?'#173455':color+'bb');
  ctx.fillStyle=gradient;ctx.beginPath();ctx.ellipse(0,0,r*1.08,r*.67,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  if(player){ctx.strokeStyle='#914015';ctx.lineWidth=r*.19;for(const v of [-.5,.05]){ctx.beginPath();ctx.moveTo(r*v,-r*.5);ctx.quadraticCurveTo(r*(v-.25),0,r*v,r*.5);ctx.stroke();}ctx.strokeStyle='#fff4dc';ctx.lineWidth=r*.115;for(const v of [-.5,.05]){ctx.beginPath();ctx.moveTo(r*v,-r*.5);ctx.quadraticCurveTo(r*(v-.25),0,r*v,r*.5);ctx.stroke();}}
  ctx.fillStyle=predator?'#0e2947':'#ffffff66';ctx.beginPath();ctx.ellipse(r*.7,r*.25,r*.38,r*(predator?.35:.13),-.3,0,Math.PI*2);ctx.fill();
  if(predator){ctx.fillStyle='#fff8da';for(let i=0;i<4;i++){const a=r*(.4+i*.17);ctx.beginPath();ctx.moveTo(a,r*.05);ctx.lineTo(a+r*.12,r*.03);ctx.lineTo(a+r*.04,r*.22);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(a,r*.48);ctx.lineTo(a+r*.12,r*.45);ctx.lineTo(a+r*.04,r*.3);ctx.closePath();ctx.fill();}}
  ctx.fillStyle='white';ctx.beginPath();ctx.ellipse(r*.48,-r*.23,r*.24,r*.3,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=predator?'#e3476c':'#173c56';ctx.beginPath();ctx.ellipse(r*.56,-r*.2,r*.115,r*.17,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(r*.59,-r*.26,r*.045,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=player?'#f46b17':color;ctx.beginPath();ctx.ellipse(-r*.15,r*.32,r*.3,r*.15,-.3,0,Math.PI*2);ctx.fill();ctx.restore();
}
const atlas=new Image();atlas.src=FISH_ATLAS;
export function drawFish(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,angle:number,tier:number,predator=false,player=false,time=0){
  if(!atlas.complete||!atlas.naturalWidth){fallbackFish(ctx,x,y,r,angle,tier,predator,player,time);return;}
  const cell=fishCell(tier,predator,player),size=atlas.naturalWidth/4;
  ctx.save();ctx.translate(x,y);const flip=Math.cos(angle)<0;ctx.scale(flip?-1:1,1);ctx.rotate(Math.sin(angle)*.28*(flip?-1:1));
  ctx.scale(1+Math.sin(time*6+x*.02)*.015,1+Math.sin(time*7+x*.03)*.025);
  ctx.drawImage(atlas,cell%4*size,Math.floor(cell/4)*size,size,size,-r*1.7,-r*1.7,r*3.4,r*3.4);ctx.restore();
}
