'use strict';
const BHMapCore = {
  rotate(x,z,size,turn) {
    return turn===1?[size[2]-1-z,x]:turn===2?[size[0]-1-x,size[2]-1-z]:turn===3?[z,size[0]-1-x]:[x,z];
  },
  metadata(mapping,turn) {
    const m=mapping.target.meta;
    if(!turn)return m;
    if(mapping.rotation==='none')throw Error('import.rotationUnsupported');
    if(mapping.rotation==='cardinal')return (m&~3)|((m+turn)&3);
    if(mapping.rotation==='torch'&&m){let v=m;for(let i=0;i<turn;i++)v=({4:1,1:3,3:2,2:4})[v];if(v===undefined)throw Error('import.rotationUnsupported');return v;}
    return m;
  },
  plan(asset,mappings,origin,turn,includeAir) {
    if(!Array.isArray(origin)||origin.length!==3||origin.some(v=>!Number.isInteger(v))||Math.abs(origin[0])>1000000||Math.abs(origin[2])>1000000||origin[1]<0||origin[1]+asset.size[1]>384||![0,1,2,3].includes(turn))throw Error('import.bounds');
    const raw=Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0)),view=new DataView(raw.buffer),chunks=new Map();let total=0;
    const rotatedMeta=mappings.map(m=>m.target?this.metadata(m,turn):0);
    for(let i=0;i<view.byteLength/2;i++){
      const index=view.getUint16(i*2,true),target=mappings[index]?.target;
      if(!target||(!includeAir&&!target.id))continue;
      const x=i%asset.size[0],z=Math.floor(i/asset.size[0])%asset.size[2],y=Math.floor(i/(asset.size[0]*asset.size[2]));
      const [rx,rz]=this.rotate(x,z,asset.size,turn),wx=rx+origin[0],wy=y+origin[1],wz=rz+origin[2],cx=wx>>4,cz=wz>>4,key=cx+','+cz;
      if(!chunks.has(key))chunks.set(key,{cx,cz,ops:[]});
      chunks.get(key).ops.push((wy<<8)|((wz&15)<<4)|(wx&15),target.id,rotatedMeta[index]);total++;
    }
    if(chunks.size>64)throw Error('import.chunkLimit');if(!total)throw Error('import.empty');
    const tiles=[];
    for(const t of asset.tiles??[]){const [x,y,z]=t.pos,i=x+z*asset.size[0]+y*asset.size[0]*asset.size[2],mapping=mappings[view.getUint16(i*2,true)];if(!mapping?.target?.id)continue;const [rx,rz]=this.rotate(x,z,asset.size,turn);tiles.push({key:[rx+origin[0],y+origin[1],rz+origin[2]].join(','),value:t.value});}
    return {chunks:[...chunks.values()].map(c=>({...c,ops:new Uint32Array(c.ops)})),tiles,total};
  },
};
