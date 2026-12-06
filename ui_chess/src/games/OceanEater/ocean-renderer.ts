import {BAND,WORLD_RADIUS,LEVELS,levelAt,type OceanWorld,type OceanEvent} from './engine';
import {drawFish} from './fish-art';
import {powerText} from './species';
export type Camera={x:number;y:number;zoom:number};
export type OceanEffect=OceanEvent&{life:number;duration:number};
const reef=new Image();reef.src='/ocean-eater/art-v2/reef.webp';
const zoneTints=['#36f4ec','#22e1c6','#a588ff','#ff8bd2','#1fbcff','#ffbb78','#5baeff','#9067e9','#556caa','#704dce'];
function backdrop(ctx:CanvasRenderingContext2D,w:number,h:number){
  const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#49e7ee');bg.addColorStop(1,'#008fd3');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  if(reef.complete&&reef.naturalWidth){const scale=Math.max(w/reef.naturalWidth,h/reef.naturalHeight);ctx.drawImage(reef,(w-reef.naturalWidth*scale)/2,(h-reef.naturalHeight*scale)/2,reef.naturalWidth*scale,reef.naturalHeight*scale);}
}
function pickup(ctx:CanvasRenderingContext2D,kind:string,x:number,y:number,time:number){
  ctx.save();ctx.translate(x,y);const r=27+Math.sin(time*3+x)*2,g=ctx.createRadialGradient(-8,-10,1,0,0,r);g.addColorStop(0,'#ffffff77');g.addColorStop(.6,'#5be9ff44');g.addColorStop(1,'#d4ffffbb');ctx.fillStyle=g;ctx.strokeStyle='#dfffff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(-1,-2,r*.7,-2.5,-1.8);ctx.stroke();
  ctx.fillStyle=kind==='magnet'?'#f88cbd':kind==='shield'?'#d7ffff':'#ffe15a';ctx.strokeStyle='#046c9d';ctx.lineWidth=2;ctx.beginPath();
  if(kind==='dash'){ctx.moveTo(4,-16);ctx.lineTo(-11,3);ctx.lineTo(-1,3);ctx.lineTo(-5,16);ctx.lineTo(12,-5);ctx.lineTo(2,-5);}
  else if(kind==='shield'){ctx.moveTo(0,-15);ctx.lineTo(12,-9);ctx.lineTo(10,6);ctx.quadraticCurveTo(5,14,0,17);ctx.quadraticCurveTo(-10,9,-12,-9);}
  else {ctx.moveTo(-13,-12);ctx.lineTo(-5,-12);ctx.lineTo(-5,4);ctx.quadraticCurveTo(0,13,5,4);ctx.lineTo(5,-12);ctx.lineTo(13,-12);ctx.lineTo(13,4);ctx.quadraticCurveTo(0,26,-13,4);}
  ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
export function drawOcean(ctx:CanvasRenderingContext2D,w:number,h:number,game:OceanWorld,cam:Camera,effects:OceanEffect[],numbers:boolean,menu:boolean,time:number){
  backdrop(ctx,w,h);
  if(menu){ctx.save();ctx.globalAlpha=.35;for(let i=0;i<9;i++){const x=(w*.12+i*w*.13+Math.sin(time*.3+i)*22)%(w+150)-75,y=h*(.24+(i%4)*.16);drawFish(ctx,x,y,15+i%3*4,i%2?0:Math.PI,i%4,false,false,time);}ctx.restore();return;}
  const p=game.player;ctx.save();ctx.translate(w/2-cam.x*cam.zoom,h*.52-cam.y*cam.zoom);ctx.scale(cam.zoom,cam.zoom);
  const left=cam.x-w/cam.zoom/2-180,right=cam.x+w/cam.zoom/2+180,top=cam.y-h/cam.zoom,bottom=cam.y+h/cam.zoom;
  ctx.save();ctx.globalAlpha=.10;for(let z=9;z>=0;z--){const r=(z+1)*BAND,inner=z*BAND;ctx.beginPath();ctx.moveTo(-r,0);ctx.arc(0,0,r,Math.PI,Math.PI*2);if(inner){ctx.lineTo(inner,0);ctx.arc(0,0,inner,Math.PI*2,Math.PI,true);}else ctx.lineTo(0,0);ctx.closePath();ctx.fillStyle=zoneTints[z];ctx.fill();}ctx.restore();
  for(let z=0;z<10;z++){const r=(z+1)*BAND;if(Math.abs(r-Math.hypot(p.x,p.y))>Math.hypot(w,h)/cam.zoom)continue;ctx.beginPath();ctx.arc(0,0,r,Math.PI,Math.PI*2);ctx.strokeStyle='#e5ffff88';ctx.lineWidth=3;ctx.setLineDash([3,16]);ctx.stroke();ctx.setLineDash([]);const a=Math.atan2(p.y,p.x),x=Math.cos(a)*r,y=Math.sin(a)*r;if((y-cam.y)*cam.zoom+h*.52<210)continue;ctx.font='900 15px system-ui';ctx.textAlign='center';ctx.strokeStyle='#057faaa6';ctx.lineWidth=5;const label=z===9?'TẬN CÙNG ĐẠI DƯƠNG':`VÙNG ${z+2} · ${powerText(LEVELS[z+1])}`;ctx.strokeText(label,x,y-20);ctx.fillStyle='#fff';ctx.fillText(label,x,y-20);}
  // Keep the engine's real semicircle boundary visible; artwork never adds an obstacle.
  ctx.fillStyle='#f0dcb0';ctx.fillRect(-WORLD_RADIUS,0,WORLD_RADIUS*2,600);ctx.strokeStyle='#b1f3e8';ctx.lineWidth=15;ctx.beginPath();ctx.moveTo(-WORLD_RADIUS,0);ctx.lineTo(WORLD_RADIUS,0);ctx.stroke();ctx.strokeStyle='#226d96';ctx.lineWidth=70;ctx.beginPath();ctx.arc(0,0,WORLD_RADIUS+30,Math.PI,Math.PI*2);ctx.stroke();
  for(let x=Math.floor(left/140)*140;x<right;x+=140){ctx.fillStyle='#dec49a';ctx.beginPath();ctx.ellipse(x+40,22,46,17,-.1,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#38b9a8';ctx.lineWidth=7;ctx.lineCap='round';for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(x+i*12,3);ctx.quadraticCurveTo(x-12+i*15,-17,x+10+i*10,-31-i*13);ctx.stroke();}}
  for(let i=0;i<25;i++){const x=(i*163)%1600-800+Math.floor(cam.x/1600)*1600,y=((i*229-time*14)%1600+1600)%1600+Math.floor(cam.y/1600)*1600;ctx.strokeStyle='#eaffff55';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(x,y,3+i%4,0,7);ctx.stroke();}
  for(const item of game.pickups){if(item.active&&item.x>left&&item.x<right&&item.y>top&&item.y<bottom)pickup(ctx,item.kind,item.x,item.y,time);}
  for(const f of game.fish){if(!f.alive||f.x<left||f.x>right||f.y<top||f.y>bottom)continue;const a=Math.sin(game.time*.4+f.phase)>0?f.angle+Math.PI/2:f.angle-Math.PI/2;
    ctx.save();ctx.fillStyle='#004f7224';ctx.beginPath();ctx.ellipse(f.x+4,f.y+f.radius*.9,f.radius*.8,f.radius*.2,0,0,Math.PI*2);ctx.fill();ctx.restore();drawFish(ctx,f.x,f.y,f.radius,a,f.boss?9:f.zone,f.predator,false,time);
    if(numbers){ctx.textAlign='center';ctx.font=`900 ${f.predator?21:15}px system-ui`;ctx.strokeStyle='#073b57';ctx.lineWidth=4;ctx.lineJoin='round';const label=powerText(f.power);ctx.strokeText(label,f.x,f.y-f.radius-11);ctx.fillStyle=p.power>=f.power?'#bfff79':'#fff';ctx.fillText(label,f.x,f.y-f.radius-11);}
  }
  if(game.magnet>0){ctx.strokeStyle='#b386ff99';ctx.lineWidth=3;ctx.setLineDash([5,10]);ctx.beginPath();ctx.arc(p.x,p.y,160,0,7);ctx.stroke();ctx.setLineDash([]);}
  ctx.fillStyle='#036a8e24';ctx.beginPath();ctx.ellipse(p.x,p.y+p.radius,p.radius,p.radius*.3,0,0,7);ctx.fill();
  if(game.shield>0){const r=p.radius*1.65;const g=ctx.createRadialGradient(p.x-r*.3,p.y-r*.4,1,p.x,p.y,r);g.addColorStop(0,'#fff2');g.addColorStop(.8,'#b7ffff11');g.addColorStop(1,'#f4ffb2cc');ctx.fillStyle=g;ctx.strokeStyle='#fffbb4';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,r,0,7);ctx.fill();ctx.stroke();}
  drawFish(ctx,p.x,p.y,p.radius,p.angle,levelAt(p.power),false,true,time);ctx.textAlign='center';ctx.font='900 27px system-ui';ctx.strokeStyle='#8f4a18';ctx.lineWidth=5;ctx.strokeText(powerText(p.power),p.x,p.y-p.radius*1.45-10);ctx.fillStyle='#fff19a';ctx.fillText(powerText(p.power),p.x,p.y-p.radius*1.45-10);
  for(const e of effects){const progress=1-e.life/e.duration;ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,e.life*3));ctx.strokeStyle=e.kind==='level'?'#ffed86':'#d7ffff';ctx.lineWidth=e.kind==='level'?4:2;ctx.beginPath();ctx.arc(e.x,e.y,10+progress*(e.kind==='level'?90:32),0,7);ctx.stroke();for(let i=0;i<5;i++){const a=i*Math.PI*.4;ctx.fillStyle=i%2?'#fff':'#ffe27a';ctx.beginPath();ctx.arc(e.x+Math.cos(a)*progress*38,e.y+Math.sin(a)*progress*38,2*(1-progress)+.5,0,7);ctx.fill();}ctx.font=`900 ${e.kind==='level'?26:22}px system-ui`;ctx.strokeStyle='#087ca4';ctx.lineWidth=4;ctx.strokeText(e.text,e.x,e.y-progress*45-20);ctx.fillStyle=e.kind==='level'?'#fff49b':'#fff';ctx.fillText(e.text,e.x,e.y-progress*45-20);ctx.restore();}
  ctx.restore();
}
