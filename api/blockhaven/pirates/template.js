// Voxel adaptation of Pirate Seas island/hull geometry. See SOURCE.md and LICENSE in webcraft/maps/pirates.
import {REGISTRY} from '../importer/mapping.js';
import {makeIslands,mulberry32,outline} from './islands.js';
const CELLS=98304,SEA=127;
export function pirateTemplate(){
  const ids=Object.fromEntries(REGISTRY.map(b=>[b.name,b.id]));
  const need=['air','bedrock','stone','sand','dirt','grass_block','water','oak_log','oak_leaves','oak_planks','spruce_planks','white_wool','black_wool','iron_block','chest','gold_block'];for(const n of need)if(ids[n]===undefined)throw Error('Unknown block '+n);
  const columns=new Map();for(let cz=-4;cz<4;cz++)for(let cx=-4;cx<4;cx++)columns.set(cx+','+cz,{k:cx+','+cz,b:new Uint16Array(CELLS),m:new Uint8Array(CELLS),bi:Array(256).fill('ocean')});
  const set=(x,y,z,id)=>{x=Math.round(x);y=Math.round(y);z=Math.round(z);const c=columns.get((x>>4)+','+(z>>4));if(c&&y>=0&&y<384)c.b[(y<<8)|((z&15)<<4)|(x&15)]=id;};
  const get=(x,y,z)=>columns.get((x>>4)+','+(z>>4))?.b[(y<<8)|((z&15)<<4)|(x&15)]??0;
  const home={x:8,z:0,r:13,p1:1.2,p2:2.1,hill:.45,peak:false,hut:true,palms:5};
  const islands=[home,...makeIslands(7319,{islands:8,world:50}).filter(o=>Math.hypot(o.x-home.x,o.z-home.z)>o.r+home.r+3&&!(o.x>18&&Math.abs(o.z)<17))];
  const height=(x,z)=>{let h=SEA-8;for(const o of islands){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),r=o.r*outline(o,Math.atan2(dx,dz));if(d>r+2)continue;const hill=Math.sqrt(Math.max(0,1-(d/(r*.78))**2))*r*.78*o.hill;h=Math.max(h,Math.floor(SEA+(d<r?1+hill:-2)));}return h;};
  for(let z=-64;z<64;z++)for(let x=-64;x<64;x++){
    const h=height(x,z);for(let y=0;y<=Math.max(h,SEA);y++)set(x,y,z,y===0?ids.bedrock:y>h?ids.water:y===h?(h>SEA+1?ids.grass_block:ids.sand):y>h-4?(h>SEA+1?ids.dirt:ids.sand):ids.stone);
    if(h>SEA)columns.get((x>>4)+','+(z>>4)).bi[((z&15)<<4)|(x&15)]='plains';
  }
  const box=(x0,y0,z0,x1,y1,z1,id)=>{for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)set(x,y,z,id);};
  const treasures=[],rng=mulberry32(7319^0x5eed);
  for(const o of islands){
    const ox=Math.round(o.x),oz=Math.round(o.z),ground=height(ox,oz);
    if(o.peak)for(let dy=1;dy<6;dy++){const r=3-dy/2;for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)if(dx*dx+dz*dz<r*r)set(ox+dx,ground+dy,oz+dz,ids.stone);}
    if(o.hut&&!o.peak){const x=ox-4,z=oz+3,h=height(x,z);box(x-2,h,z-2,x+2,h,z+2,ids.oak_planks);for(let y=1;y<=3;y++)for(let d=-2;d<=2;d++){set(x+d,h+y,z-2,ids.oak_planks);set(x+d,h+y,z+2,ids.oak_planks);set(x-2,h+y,z+d,ids.oak_planks);set(x+2,h+y,z+d,ids.oak_planks);}box(x,h+1,z-2,x,h+2,z-2,ids.air);box(x-3,h+4,z-3,x+3,h+4,z+3,ids.spruce_planks);}
    for(let i=0;i<o.palms;i++){const a=rng()*Math.PI*2,d=o.r*(.45+rng()*.25),x=Math.round(o.x+Math.sin(a)*d),z=Math.round(o.z+Math.cos(a)*d),h=height(x,z);if(h<=SEA)continue;for(let j=1;j<=5;j++)set(x,h+j,z,ids.oak_log);for(let k=-3;k<=3;k++){set(x+k,h+5-(Math.abs(k)===3?1:0),z,ids.oak_leaves);set(x,h+5-(Math.abs(k)===3?1:0),z+k,ids.oak_leaves);}set(x,h+6,z,ids.oak_leaves);}
    const chest=[ox+2,height(ox+2,oz-2)+1,oz-2];set(...chest,ids.chest);treasures.push(chest);set(ox+3,chest[1]-1,oz-2,ids.gold_block);
  }
  // Voxelize the upstream hullShape quadratic outline at 3 blocks/source unit.
  const polygon=[];const quad=(a,c,b)=>{for(let i=0;i<=16;i++){const t=i/16,u=1-t;polygon.push([u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]]);}};
  quad([0,3.5],[1.25,2.4],[1.15,.3]);polygon.push([1,-2.7],[-1,-2.7],[-1.15,.3]);quad([-1.15,.3],[-1.25,2.4],[0,3.5]);
  const inside=(x,z)=>{let yes=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const[a,b]=polygon[i],[c,d]=polygon[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes;}return yes;};
  const ship=[27,129,0];for(let z=-9;z<=11;z++)for(let x=-4;x<=4;x++)if(inside(x/3,z/3)){for(let y=126;y<=129;y++){const k=(y-126)/3;if(inside(x/(3*(.55+.45*k)),z/(3*(.8+.2*k))))set(ship[0]+x,y,z,ids.oak_planks);}if(!inside((x+1)/3,z/3)||!inside((x-1)/3,z/3)||!inside(x/3,(z+1)/3)||!inside(x/3,(z-1)/3))set(ship[0]+x,130,z,ids.spruce_planks);}
  box(19,129,0,25,129,1,ids.oak_planks);box(26,130,-7,28,132,-4,ids.spruce_planks);box(25,133,-8,29,133,-3,ids.oak_planks);box(27,130,2,27,140,2,ids.oak_log);box(23,138,2,31,138,2,ids.oak_log);
  for(let y=133;y<=137;y++)for(let x=24;x<=30;x++)set(x,y,3+(Math.abs(x-27)<2?1:0),ids.white_wool);
  box(28,139,2,30,140,2,ids.black_wool);set(29,140,2,ids.white_wool);for(const x of[24,30])for(const z of[-2,1,5])set(x,130,z,ids.iron_block);
  // Keep the landing center clear; only new template columns are affected.
  for(let x=6;x<=10;x++)for(let z=-2;z<=2;z++)for(let y=height(x,z)+1;y<150;y++)set(x,y,z,ids.air);
  const chunks=[...columns.values()].map(c=>{const b=Buffer.alloc(CELLS*2);for(let i=0;i<CELLS;i++)b.writeUInt16LE(c.b[i],i*2);return{k:c.k,b:b.toString('base64'),m:Buffer.from(c.m).toString('base64'),bi:c.bi};});
  return{asset:{kind:'world',meta:{ver:2,seed:12345},registry:REGISTRY.map(({id,name})=>({id,name})),chunks},info:{seed:12345,bounds:[-64,63],seaLevel:SEA,spawn:[8,height(8,0)+1,0],islands:islands.map(({x,z,r})=>({x,z,r})),ship,treasures,sourceCommit:'ccd1b045862887a216aa625e0a7ae50fe9492fe5'},sample:get};
}
