export const BAND=520, WORLD_RADIUS=BAND*10;
export const LEVELS=[1,40,300,1800,8000,40000,180000,800000,3500000,15000000];
export const ZONES=['Vịnh san hô','Đồng cỏ biển','Rạn ngọc tím','Vườn hải quỳ','Hẻm cá mập','Biển hoàng hôn','Vực băng lam','Lãnh địa quái ngư','Rãnh bóng đêm','Vương quốc Leviathan'];
export const COLORS=['#78e8d3','#67dbae','#bc86fa','#fa75b9','#48d1f5','#ffba65','#75b9ff','#ba79f9','#6479d9','#ff727f'];
export type Point={x:number;y:number};
export type Fish=Point&{id:number;zone:number;power:number;gain:number;radius:number;angle:number;orbit:number;phase:number;predator:boolean;boss:boolean;alive:boolean;respawn:number};
export type Pickup=Point&{kind:'shield'|'magnet'|'dash';zone:number;active:boolean;respawn:number};
export type OceanEvent=Point&{kind:'eat'|'level'|'death'|'win'|'pickup';value:number;text:string};
export const zoneAt=(p:Point)=>Math.min(9,Math.max(0,Math.floor(Math.hypot(p.x,p.y)/BAND)));
export const levelAt=(power:number)=>LEVELS.reduce((level,value,i)=>power>=value?i:level,0);
export const sizeAt=(power:number)=>25+levelAt(power)*4;
export class OceanWorld{
  player={x:0,y:-220,power:10,angle:-Math.PI/2,radius:25};
  fish:Fish[]=[];pickups:Pickup[]=[];events:OceanEvent[]=[];time=0;eaten=0;status:'playing'|'dead'|'won'='playing';shield=2;magnet=0;dash=0;stamina=1;
  random:()=>number;
  constructor(random:()=>number=Math.random){
    this.random=random;
    for(let z=0;z<10;z++)for(let i=0;i<28;i++){const predator=i>=21,boss=z===9&&i===27;const f=this.makeFish(z,predator,boss);this.fish.push(f);}
    // A small first school teaches eating before introducing the outer predators.
    for(let i=0;i<8;i++){const f=this.fish[i];f.orbit=300+i*9;f.angle=-Math.PI/2+(i-3.5)*.075;f.x=Math.cos(f.angle)*f.orbit;f.y=Math.sin(f.angle)*f.orbit;}
    for(let z=0;z<10;z++)for(const kind of ['shield','magnet','dash'] as const){const a=-Math.PI+.18+this.random()*(Math.PI-.36),r=z*BAND+BAND*.55;this.pickups.push({x:Math.cos(a)*r,y:Math.sin(a)*r,zone:z,kind,active:true,respawn:0});}
  }
  makeFish(zone:number,predator:boolean,boss=false):Fish{
    const orbit=zone*BAND+BAND*(predator?.78+this.random()*.17:.15+this.random()*.6),angle=-Math.PI+.08+this.random()*(Math.PI-.16);
    return {id:Math.floor(this.random()*1e9),zone,power:boss?30000000:predator?(LEVELS[zone+1]??30000000):LEVELS[zone],gain:predator?Math.ceil((LEVELS[zone+1]??30000000)*.35):Math.max(3,Math.ceil(LEVELS[zone]*.5)),radius:predator?46+zone*4:14+zone*2.4,angle,orbit,phase:this.random()*Math.PI*2,x:Math.cos(angle)*orbit,y:Math.sin(angle)*orbit,predator,boss,alive:true,respawn:0};
  }
  step(dt:number,direction:Point,boost=false){
    this.events=[];if(this.status!=='playing')return this.events;
    dt=Math.max(0,Math.min(.05,Number.isFinite(dt)?dt:0));this.time+=dt;this.shield=Math.max(0,this.shield-dt);this.magnet=Math.max(0,this.magnet-dt);this.dash=Math.max(0,this.dash-dt);
    const p=this.player,len=Math.hypot(direction.x,direction.y),fast=this.dash>0||(boost&&this.stamina>.02);
    this.stamina=Math.max(0,Math.min(1,this.stamina+(boost&&len>0?-dt*.25:dt*.15)));
    if(len>0&&Number.isFinite(len)){const speed=185*(fast?1.85:1);p.x+=direction.x/len*speed*dt;p.y+=direction.y/len*speed*dt;p.angle=Math.atan2(direction.y,direction.x);}
    p.y=Math.min(-25,p.y);const r=Math.hypot(p.x,p.y);if(r>WORLD_RADIUS-35){p.x*=((WORLD_RADIUS-35)/r);p.y*=((WORLD_RADIUS-35)/r);}
    for(const f of this.fish){
      if(!f.alive){if(this.time>=f.respawn&&!f.boss){const fresh=this.makeFish(f.zone,f.predator);if(Math.hypot(fresh.x-p.x,fresh.y-p.y)>180)Object.assign(f,fresh);}continue;}
      f.angle+=Math.sin(this.time*.4+f.phase)*dt*(f.predator?.025:.06);f.angle=Math.max(-Math.PI+.04,Math.min(-.04,f.angle));
      f.x=Math.cos(f.angle)*f.orbit;f.y=Math.sin(f.angle)*f.orbit;
      const distance=Math.hypot(f.x-p.x,f.y-p.y),edible=p.power>=f.power;
      if(distance>(edible&&this.magnet>0?160:p.radius+f.radius*.65))continue;
      if(edible){const oldLevel=levelAt(p.power);f.alive=false;f.respawn=this.time+7;p.power+=f.gain;p.radius=sizeAt(p.power);this.eaten++;this.events.push({kind:'eat',x:f.x,y:f.y,value:f.gain,text:'+'+f.gain});
        if(levelAt(p.power)>oldLevel){this.shield=Math.max(this.shield,2);this.events.push({kind:'level',x:p.x,y:p.y,value:levelAt(p.power)+1,text:'TIẾN HÓA!'});}
        if(f.boss){this.status='won';this.events.push({kind:'win',x:p.x,y:p.y,value:p.power,text:'Chúa tể đại dương!'});break;}
      }else if(this.shield<=0){this.status='dead';this.events.push({kind:'death',x:p.x,y:p.y,value:f.power,text:`Cá ${f.power.toLocaleString('vi-VN')} mạnh hơn bạn!`});break;}
    }
    if(this.status!=='playing')return this.events;
    for(const item of this.pickups){if(!item.active){if(this.time>=item.respawn)item.active=true;continue;}if(Math.hypot(item.x-p.x,item.y-p.y)<p.radius+22){item.active=false;item.respawn=this.time+30;this[item.kind]=item.kind==='shield'?6:8;this.events.push({kind:'pickup',...p,value:0,text:item.kind==='shield'?'KHIÊN 6s':item.kind==='magnet'?'HÚT CÁ 8s':'TỐC ĐỘ 8s'});}}
    return this.events;
  }
}
