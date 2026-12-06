import {skinById,type WormSkin} from './skins';
type Point={x:number;y:number};
const segments=new Map<string,HTMLCanvasElement>(),sprites=new Map<string,HTMLImageElement>();
for(const color of ['green','yellow'])for(const part of ['head','blob']){const image=new Image();image.onload=()=>segments.clear();image.src=`/wormzilla/skins/snake_${color}_${part}_64.png`;sprites.set(color+'-'+part,image);}
function segment(skin:WormSkin,index:number){
  const variant=skin.pattern==='solid'?0:index%skin.colors.length,key=skin.id+':'+variant;const existing=segments.get(key);if(existing)return existing;
  const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d')!;c.translate(32,32);
  const color=skin.colors[variant],other=skin.colors[(variant+1)%skin.colors.length];c.shadowColor=color;c.shadowBlur=8;c.fillStyle=color;c.beginPath();c.arc(0,0,21,0,Math.PI*2);c.fill();c.shadowBlur=0;
  const image=sprites.get(skin.sprite+'-blob');if(skin.sprite&&image?.complete&&image.naturalWidth){c.drawImage(image,-22,-22,44,44);}else{
    const gradient=c.createRadialGradient(-7,-9,1,0,1,23);gradient.addColorStop(0,'#ffffff');gradient.addColorStop(.23,color);gradient.addColorStop(1,skin.pattern==='solid'?other:'#101c39');c.fillStyle=gradient;c.beginPath();c.arc(0,0,20,0,Math.PI*2);c.fill();
    c.strokeStyle=other;c.fillStyle=other;c.lineWidth=2;
    if(skin.pattern==='rings'){c.beginPath();c.arc(0,0,13,0,Math.PI*2);c.stroke();}
    if(skin.pattern==='diamond'||skin.pattern==='armor'){c.beginPath();c.moveTo(0,-14);c.lineTo(12,0);c.lineTo(0,14);c.lineTo(-12,0);c.closePath();c.stroke();if(skin.pattern==='armor'){c.beginPath();c.moveTo(-18,0);c.lineTo(18,0);c.stroke();}}
    if(skin.pattern==='stars'){for(const[x,y]of [[-7,-5],[8,7]]){c.beginPath();c.moveTo(x,y-5);c.lineTo(x+2,y-1);c.lineTo(x+5,y);c.lineTo(x+1,y+2);c.lineTo(x,y+5);c.lineTo(x-2,y+1);c.lineTo(x-5,y);c.lineTo(x-1,y-2);c.closePath();c.fill();}}
    if(skin.pattern==='flame'){c.beginPath();c.moveTo(-10,10);c.quadraticCurveTo(-13,-3,0,-14);c.quadraticCurveTo(0,-2,8,-6);c.quadraticCurveTo(17,10,0,14);c.closePath();c.fill();}
  }
  segments.set(key,cv);return cv;
}
export function drawWormSkin(ctx:CanvasRenderingContext2D,body:Point[],angle:number,id:unknown,boost=false){
  const skin=skinById(id);ctx.save();
  for(let i=body.length-1;i>=0;i--){const radius=Math.max(6,13-i/body.length*4),size=radius*64/21;ctx.drawImage(segment(skin,i),body[i].x-size/2,body[i].y-size/2,size,size);}
  const head=body[0];if(!head){ctx.restore();return;}ctx.translate(head.x,head.y);ctx.rotate(angle);
  if(boost||skin.ornament==='halo'){ctx.strokeStyle=skin.colors[0];ctx.globalAlpha=.6;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,19,17,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
  const headImage=sprites.get(skin.sprite+'-head');
  if(skin.sprite&&headImage?.complete&&headImage.naturalWidth){ctx.save();ctx.rotate(Math.PI/2);ctx.drawImage(headImage,-16,-16,32,32);ctx.restore();}else{
    for(const y of[-6,6]){ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(6,y,6,5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#14231c';ctx.beginPath();ctx.arc(8,y,2.5,0,Math.PI*2);ctx.fill();}
  }
  if(skin.ornament==='horns'){ctx.fillStyle=skin.colors[1];for(const sign of[-1,1]){ctx.beginPath();ctx.moveTo(-5,sign*9);ctx.lineTo(1,sign*24);ctx.lineTo(7,sign*10);ctx.closePath();ctx.fill();}}
  if(skin.ornament==='crown'){ctx.fillStyle='#ffdb6e';ctx.strokeStyle='#925c20';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-12,-11);ctx.lineTo(-15,-23);ctx.lineTo(-7,-18);ctx.lineTo(0,-27);ctx.lineTo(7,-18);ctx.lineTo(15,-23);ctx.lineTo(12,-11);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#fe78a6';ctx.fillRect(-2,-19,4,5);}
  ctx.restore();
}
