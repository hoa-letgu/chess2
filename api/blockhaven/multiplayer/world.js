import {gzip,gunzipSync} from 'node:zlib';
import {promisify} from 'node:util';
import {REGISTRY} from '../importer/mapping.js';
import {invalid} from '../importer/limits.js';
const zip=promisify(gzip),CELLS=98304;
export const BUILD_NAMES=['stone','dirt','cobblestone','oak_planks','glass','bricks'];
export const BUILD_IDS=BUILD_NAMES.map(n=>REGISTRY.find(b=>b.name===n).id);
export class RoomWorld{
  constructor(store,generator,room){this.store=store;this.generator=generator;this.room=room;this.cache=new Map();this.pending=new Map();this.players=new Map();}
  async chunk(cx,cz){if(!Number.isInteger(cx)||!Number.isInteger(cz)||Math.abs(cx)>38||Math.abs(cz)>38)invalid('Chunk ngoài vùng tải của phòng.');const key=cx+','+cz;
    if(this.cache.has(key)){const c=this.cache.get(key);this.cache.delete(key);this.cache.set(key,c);return c;}if(this.pending.has(key))return this.pending.get(key);
    const task=this.load(cx,cz,key);this.pending.set(key,task);try{return await task;}finally{this.pending.delete(key);}
  }
  async load(cx,cz,key){
    let row=this.store.db.prepare('SELECT * FROM bhmp_chunks WHERE room=? AND k=?').get(this.room.id,key),b,m,bi;
    if(row){const raw=gunzipSync(row.data,{maxOutputLength:CELLS*3});if(raw.length!==CELLS*3)throw Error('Chunk server hỏng.');b=new Uint16Array(CELLS);for(let i=0;i<CELLS;i++)b[i]=raw.readUInt16LE(i*2);m=Uint8Array.from(raw.subarray(CELLS*2));bi=JSON.parse(row.bi);}
    else{const result=await this.generator.generate(this.room.seed,cx,cz);b=result.b;m=result.m;bi=result.bi;const raw=Buffer.alloc(CELLS*3);for(let i=0;i<CELLS;i++)raw.writeUInt16LE(b[i],i*2);raw.set(m,CELLS*2);const data=await zip(raw,{level:1});this.store.db.prepare('INSERT OR IGNORE INTO bhmp_chunks VALUES(?,?,?,?,?)').run(this.room.id,key,data,JSON.stringify(bi),0);row=this.store.db.prepare('SELECT * FROM bhmp_chunks WHERE room=? AND k=?').get(this.room.id,key);}
    for(const e of this.store.db.prepare('SELECT * FROM bhmp_edits WHERE room=? AND k=?').all(this.room.id,key)){b[e.idx]=e.id;m[e.idx]=e.meta;}
    const c={cx,cz,key,b,m,bi,revision:row.revision};this.cache.set(key,c);this.evict();return c;
  }
  evict(){if(this.cache.size<=256)return;for(const[k,c]of this.cache){if([...this.players.values()].some(p=>Math.abs((Math.floor(p.state.pos[0])>>4)-c.cx)<=2&&Math.abs((Math.floor(p.state.pos[2])>>4)-c.cz)<=2))continue;this.cache.delete(k);if(this.cache.size<=256)break;}}
  block(x,y,z){if(y<0||y>=384)return 7;return this.cache.get((x>>4)+','+(z>>4))?.b[(y<<8)|((z&15)<<4)|(x&15)]??null;}
  clearBody(pos){const [x,y,z]=pos;for(let yy=Math.floor(y+.02);yy<=Math.floor(y+1.78);yy++)for(let zz=Math.floor(z-.29);zz<=Math.floor(z+.29);zz++)for(let xx=Math.floor(x-.29);xx<=Math.floor(x+.29);xx++){const id=this.block(xx,yy,zz);if(id===null||REGISTRY[id]?.solid)return false;}return true;}
  line(from,to,ignoreEnd=false){const length=Math.hypot(...to.map((v,i)=>v-from[i])),steps=Math.max(1,Math.ceil(length*8)),end=to.map(Math.floor);for(let i=1;i<=steps;i++){const p=to.map((v,j)=>from[j]+(v-from[j])*i/steps).map(Math.floor);if(ignoreEnd&&p.every((v,j)=>v===end[j]))continue;const id=this.block(...p);if(id===null||REGISTRY[id]?.solid)return false;}return true;}
  packet(c){
    if(c.packetCache?.revision===c.revision)return c.packetCache.promise;
    const revision=c.revision,raw=Buffer.alloc(CELLS*3);for(let i=0;i<CELLS;i++)raw.writeUInt16LE(c.b[i],i*2);raw.set(c.m,CELLS*2);
    const promise=zip(raw,{level:1}).then(bytes=>({cx:c.cx,cz:c.cz,revision,bi:c.bi,bytes})).catch(error=>{if(c.packetCache?.promise===promise)c.packetCache=null;throw error;});
    c.packetCache={revision,promise};return promise;
  }
  edit(player,input){const {x,y,z,id,expected,revision,request}=input??{};
    if(player.role==='viewer')invalid('Bạn chưa được cấp quyền xây dựng.',403);
    if(![x,y,z,id,expected,revision].every(Number.isInteger)||y<1||y>381||Math.abs(x)>495||Math.abs(z)>495||typeof request!=='string'||!/^[-a-f0-9]{36}$/.test(request))invalid('Hành động block không hợp lệ.');
    const receipt=this.store.db.prepare('SELECT result FROM bhmp_receipts WHERE room=? AND user=? AND request=?').get(this.room.id,player.user,request);if(receipt)return JSON.parse(receipt.result);
    if(id!==0&&!BUILD_IDS.includes(id))invalid('Block không thuộc bộ xây dựng của phòng.',403);
    const c=this.cache.get((x>>4)+','+(z>>4));if(!c)invalid('Chunk chưa tải.');const idx=(y<<8)|((z&15)<<4)|(x&15),old=c.b[idx];
    const cellRevision=this.store.db.prepare('SELECT revision FROM bhmp_edits WHERE room=? AND k=? AND idx=?').get(this.room.id,c.key,idx)?.revision??0;
    if(revision<0||revision>c.revision||cellRevision>revision||old!==expected)return{conflict:true,cx:c.cx,cz:c.cz,index:idx,id:old,meta:c.m[idx],revision:c.revision};
    const eye=[player.state.pos[0],player.state.pos[1]+1.62,player.state.pos[2]],target=[x+.5,y+.5,z+.5];
    if(Math.hypot(...target.map((v,i)=>v-eye[i]))>6||!this.line(eye,target,true))invalid('Block quá xa hoặc bị che khuất.',403);
    if(old===7||old===0&&id===0||old!==0&&id!==0)invalid('Chỉ đào block hiện có hoặc đặt vào ô trống.');
    if(id&&[...this.players.values()].some(p=>x+1>p.state.pos[0]-.3&&x<p.state.pos[0]+.3&&z+1>p.state.pos[2]-.3&&z<p.state.pos[2]+.3&&y+1>p.state.pos[1]&&y<p.state.pos[1]+1.8))invalid('Không đặt block chồng lên người chơi.');
    const now=Date.now();if(now-player.lastEdit<150)invalid('Đào/xây quá nhanh.',429);player.lastEdit=now;
    const result={cx:c.cx,cz:c.cz,index:idx,id,meta:0,revision:c.revision+1};
    this.store.arena.transaction(()=>{this.store.db.prepare('INSERT INTO bhmp_edits VALUES(?,?,?,?,?,?) ON CONFLICT(room,k,idx) DO UPDATE SET id=excluded.id,meta=excluded.meta,revision=excluded.revision').run(this.room.id,c.key,idx,id,0,result.revision);this.store.db.prepare('UPDATE bhmp_chunks SET revision=? WHERE room=? AND k=?').run(result.revision,this.room.id,c.key);this.store.db.prepare('INSERT INTO bhmp_receipts VALUES(?,?,?,?,?)').run(this.room.id,player.user,request,JSON.stringify(result),now);});c.b[idx]=id;c.m[idx]=0;c.revision=result.revision;return result;
  }
}
