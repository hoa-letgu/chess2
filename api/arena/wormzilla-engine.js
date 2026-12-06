export const WORLD=2400, STEP=.05, MAX_PLAYERS=16;
import catalog from '../../ui_chess/src/games/Wormzilla/skins.json' with {type:'json'};
export const SKINS=catalog.map(s=>s.colors[0]);
export const FOOD_COLORS=5;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export class WormWorld {
  constructor(random=Math.random){this.random=random;this.players=new Map();this.food=[];this.tick=0;this.fill();}
  point(){return {x:50+this.random()*(WORLD-100),y:50+this.random()*(WORLD-100)};}
  pellet(point=this.point(),value=1){return {...point,value,color:Math.floor(this.random()*FOOD_COLORS)};}
  fill(){while(this.food.length<380)this.food.push(this.pellet());}
  spawn(id,name,skin=0){
    skin=Number.isInteger(skin)&&catalog[skin]?.id===skin?skin:0;
    if(this.players.has(id))return this.players.get(id);
    if(this.players.size>=MAX_PLAYERS)throw Error('Phòng đã đủ 16 người.');
    let point;
    for(let i=0;i<100;i++){point=this.point();if([...this.players.values()].every(w=>w.body.every(b=>distance(point,b)>130)))break;if(i===99)throw Error('Đang tìm vị trí an toàn. Hãy thử lại.');}
    const angle=this.random()*Math.PI*2;
    const p={id,name,skin:SKINS[skin],skinId:skin,...point,angle,target:angle,boost:false,score:20,peak:20,kills:0,age:0,body:[{...point}]};this.players.set(id,p);return p;
  }
  input(id,input){const p=this.players.get(id);if(!p||typeof input?.angle!=='number'||!Number.isFinite(input.angle)||typeof input.boost!=='boolean')return false;p.target=Math.atan2(Math.sin(input.angle),Math.cos(input.angle));p.boost=input.boost;return true;}
  remove(id){this.players.delete(id);}
  step(){
    this.tick++;const dead=new Map();
    for(const p of this.players.values()){
      p.age++;const delta=Math.atan2(Math.sin(p.target-p.angle),Math.cos(p.target-p.angle));p.angle+=Math.max(-.22,Math.min(.22,delta));
      const fast=p.boost&&p.score>20,speed=fast?230:135;p.x+=Math.cos(p.angle)*speed*STEP;p.y+=Math.sin(p.angle)*speed*STEP;
      if(fast&&this.tick%3===0){p.score--;if(this.food.length<900)this.food.push(this.pellet(p.body.at(-1),1));}
      p.body.unshift({x:p.x,y:p.y});p.body.length=Math.min(p.body.length,Math.min(220,12+Math.floor(p.score/3)));
      if(p.x<12||p.y<12||p.x>WORLD-12||p.y>WORLD-12)dead.set(p.id,{id:p.id,killer:null,reason:'Bạn đã chạm rìa đấu trường.'});
    }
    // Collisions use a common snapshot: resolution order cannot grant immunity.
    for(const p of this.players.values())for(const other of this.players.values()){
      if(p.id===other.id||p.age<35||other.age<35)continue;
      if(distance(p,other)<23){dead.set(p.id,{id:p.id,killer:null,reason:'Va chạm trực diện!'});continue;}
      if(other.body.some((b,i)=>i>=3&&distance(p,b)<19))dead.set(p.id,{id:p.id,killer:other.id,reason:`Bạn đã chạm vào ${other.name}.`});
    }
    for(const event of dead.values()){
      const p=this.players.get(event.id);event.score=p.score;event.peak=p.peak;event.kills=p.kills;
      if(event.killer&&!dead.has(event.killer))this.players.get(event.killer).kills++;
      for(let i=0;i<p.body.length;i+=2)if(this.food.length<900)this.food.push(this.pellet(p.body[i],3));this.players.delete(event.id);
    }
    const eaten=new Set();for(const p of this.players.values())this.food.forEach((f,i)=>{if(!eaten.has(i)&&distance(p,f)<24){p.score+=f.value;eaten.add(i);}});
    for(const p of this.players.values())p.peak=Math.max(p.peak,p.score);
    this.food=this.food.filter((_,i)=>!eaten.has(i));this.fill();return [...dead.values()];
  }
  snapshot(){const point=p=>({x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10});return {tick:this.tick,size:WORLD,players:[...this.players.values()].map(p=>({id:p.id,name:p.name,skin:p.skin,skinId:p.skinId,...point(p),angle:Math.round(p.angle*1000)/1000,score:p.score,kills:p.kills,boost:p.boost&&p.score>20,body:p.body.map(point)})),food:this.food.map(p=>({...point(p),value:p.value,color:p.color}))};}
}
