import {ArenaStore} from '../../api/arena/store.js';
import {MultiplayerStore} from '../../api/blockhaven/multiplayer/store.js';
import {RoomWorld} from '../../api/blockhaven/multiplayer/world.js';
import {ChunkGenerator} from '../../api/blockhaven/multiplayer/generator.js';
import {mkdtempSync,rmSync,writeFileSync,statSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {gzip} from 'node:zlib';
import {promisify} from 'node:util';
import {installMultiplayer} from '../../api/blockhaven/multiplayer/runtime.js';
import {REGISTRY_HASH} from '../../api/blockhaven/importer/mapping.js';
const require=createRequire(new URL('../../api/package.json',import.meta.url)),{Server}=require('socket.io'),{io:connect}=require('socket.io-client');
const phase=process.argv[2]??'before',dir=mkdtempSync(join(tmpdir(),'bh-perf-')),path=join(dir,'qa.sqlite'),arena=new ArenaStore(path),generator=new ChunkGenerator();
const stats=a=>{a.sort((a,b)=>a-b);return{n:a.length,p50:a[Math.floor((a.length-1)*.5)],p95:a[Math.floor((a.length-1)*.95)],max:a.at(-1)};};
// Baseline fixture: the exact pre-cache packet method, only in this isolated QA process.
if(phase==='before'){const zip=promisify(gzip);RoomWorld.prototype.packet=async function(c){const revision=c.revision,raw=Buffer.alloc(98304*3);for(let i=0;i<98304;i++)raw.writeUInt16LE(c.b[i],i*2);raw.set(c.m,98304*2);return{cx:c.cx,cz:c.cz,revision,bi:c.bi,bytes:await zip(raw,{level:1})};};}
let network;
try{
  const store=new MultiplayerStore(arena),account=arena.register('perf_qa','password123'),user=account.user,room=store.create(user,{name:'Benchmark',seed:12345,pvp:true},[8.5,134,8.5]),w=new RoomWorld(store,generator,store.room(room.id));
  const generation=[];for(const[x,z]of[[0,0],[-1,0],[1,0],[0,-1],[0,1]]){const t=performance.now();await w.chunk(x,z);generation.push(performance.now()-t);}const c=await w.chunk(0,0),cpu=process.cpuUsage(),packets=[];let packet;for(let i=0;i<100;i++){const t=performance.now();packet=await w.packet(c);packets.push(performance.now()-t);}const cpuPacket=process.cpuUsage(cpu);
  const writes=[],state=store.member(room.id,user.id).state;for(let i=0;i<1000;i++){state.yaw=i/1000;const t=performance.now();store.state(room.id,user.id,state);writes.push(performance.now()-t);}const load=[];for(let i=0;i<100;i++){w.cache.clear();const t=performance.now();await w.chunk(0,0);load.push(performance.now()-t);}
  const server=createServer(),io=new Server(server,{path:'/arena-socket'}),runtime=installMultiplayer(io,arena,()=>true);network={io,runtime};await new Promise(r=>server.listen(0,'127.0.0.1',r));const socket=connect('http://127.0.0.1:'+server.address().port+'/blockhaven',{path:'/arena-socket',transports:['websocket'],extraHeaders:{Cookie:'arena_session='+account.token},forceNew:true,reconnection:false});network.socket=socket;await new Promise((resolve,reject)=>{socket.once('connect',resolve);socket.once('connect_error',reject);});const call=(event,input)=>new Promise((resolve,reject)=>socket.timeout(15000).emit(event,input,(e,r)=>e?reject(e):r.ok?resolve(r):reject(Error(r.error))));await call('mp:join',{id:room.id,registryHash:REGISTRY_HASH});const rtt=[];let networkBytes=0;for(let i=0;i<20;i++){const t=performance.now(),r=await call('mp:chunks',{keys:[[0,0]]});rtt.push(performance.now()-t);networkBytes+=r.chunks[0].bytes.byteLength;}
  const report={phase,runtime:process.version,device:'Windows Node, temporary on-disk SQLite WAL, localhost; no phone or Internet measurement',generationAndPersistMs:stats(generation),sameRevisionPacketMs:stats(packets),packetCpuMs:{user:cpuPacket.user/1000,system:cpuPacket.system/1000},sqliteStateWriteMs:stats(writes),sqliteChunkReadInflateMs:stats(load),localhostChunkRoundTripMs:stats(rtt),snapshotBinaryBytes20Requests:networkBytes,memory:process.memoryUsage(),dbBytes:statSync(path).size,walBytes:existsSync(path+'-wal')?statSync(path+'-wal').size:0,chunkRawBytes:294912,chunkWireBytes:packet.bytes.length};
  writeFileSync(new URL('./performance-server-'+phase+'.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
}finally{if(network){network.socket?.disconnect();network.runtime.close();await new Promise(r=>network.io.close(r));}generator.close();arena.close();rmSync(dir,{recursive:true,force:true});}
