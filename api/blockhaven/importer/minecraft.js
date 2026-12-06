import nbt from 'prismarine-nbt';
import schematic from 'prismarine-schematic';
import mcData from 'minecraft-data';
import { gzipSync,gunzipSync } from 'node:zlib';
import { guardNBT } from './nbt-guard.js';
import { dimensions, LIMITS, invalid } from './limits.js';
import { structure } from './schema.js';
import { parseState, minecraftState } from './mapping.js';
import {publicAttribution} from '../bhmap/privacy.js';
const { Schematic } = schematic;

function strictVarints(bytes, volume, paletteSize) {
  if(!Array.isArray(bytes)&&!ArrayBuffer.isView(bytes))invalid('Thiếu mảng BlockData.');
  if(bytes.length>volume*5)invalid('BlockData vượt giới hạn.');
  let count=0;
  for(let i=0;i<bytes.length;){let value=0,shift=0,finished=false;for(let j=0;j<5&&i<bytes.length;j++){const b=bytes[i++]&255;if(j===4&&(b&0xf0))invalid('Varint vượt Uint32.');value+=(b&127)*2**shift;shift+=7;if(!(b&128)){finished=true;break;}}if(!finished||value>=paletteSize)invalid('Varint hỏng hoặc ngoài palette.');count++;}
  if(count!==volume)invalid('BlockData không đủ số ô theo kích thước.');
}
export async function readMinecraft(raw, ext) {
  guardNBT(raw);
  let root;try{root=nbt.simplify(nbt.parseUncompressed(raw,'big'));}catch{invalid('Không đọc được NBT schematic.');}
  const s=root.Schematic??root;
  if(!s||typeof s!=='object'||['Width','Height','Length'].some(k=>!Number.isInteger(s[k])||s[k]<-32768||s[k]>32767))invalid('Kích thước NBT phải là short hợp lệ.');
  const size=[s.Width&65535,s.Height&65535,s.Length&65535],volume=dimensions(size);
  const extras={entities:(s.Entities??[]).length,blockEntities:(s.Blocks?.BlockEntities??s.BlockEntities??s.TileEntities??[]).length,biomes:!!s.Biomes};
  let palette, indices, source;
  if(ext==='.schematic') {
    if(s.Materials!=='Alpha'||!Array.isArray(s.Blocks)||!Array.isArray(s.Data)||s.Blocks.length!==volume||s.Data.length!==volume||s.AddBlocks&&s.AddBlocks.length!==Math.ceil(volume/2))invalid('Schema MCEdit Alpha không hợp lệ.');
    palette=[];indices=Buffer.alloc(volume*2);const byName=new Map();let unknown=0;
    for(let i=0;i<volume;i++){
      const high=s.AddBlocks?((s.AddBlocks[i>>1]>>(i&1?4:0))&15):0,id=(s.Blocks[i]&255)|(high<<8),meta=s.Data[i]&255;
      if(meta>15)invalid('Metadata MCEdit phải nằm trong 0–15.');
      // Legacy stairs store facing/half only; corner shape was inferred from neighbours.
      const state=(mcData.legacy.pc.blocks[id+':'+meta]??'legacy:block_'+id+'_meta_'+meta).replace(/shape=(?:inner|outer)_(?:left|right)/,'shape=straight');
      if(state.startsWith('legacy:'))unknown++;
      if(!byName.has(state)){if(palette.length>=LIMITS.palette)invalid('Palette quá lớn.');byName.set(state,palette.length);palette.push({source:'minecraft',name:state});}
      indices.writeUInt16LE(byName.get(state),i*2);
    }
    // Reuse the MCEdit reader where its byte IDs are lossless; never use its fallback-to-stone output.
    if(!s.AddBlocks&&!unknown){const parsed=await Schematic.read(raw,'1.13.2');if(parsed.blocks.length!==volume)invalid('Prismarine từ chối kích thước MCEdit.');}
    source={format:'MCEdit Alpha',minecraft:'1.12.2 legacy IDs',extras};
  } else {
    if(![1,2,3].includes(s.Version))invalid('Chỉ hỗ trợ Sponge Schematic v1, v2 và v3.');
    const pal=s.Version===3?s.Blocks?.Palette:s.Palette, bytes=s.Version===3?s.Blocks?.Data:s.BlockData;
    if(!pal||typeof pal!=='object'||Array.isArray(pal))invalid('Thiếu Sponge Palette.');
    const entries=Object.entries(pal);if(!entries.length||entries.length>LIMITS.palette)invalid('Palette quá lớn.');
    palette=new Array(entries.length);
    for(const [name,index]of entries){parseState(name);if(!Number.isInteger(index)||index<0||index>=entries.length||palette[index])invalid('Palette index phải liên tục, không trùng.');palette[index]={source:'minecraft',name};}
    if(s.Version<3 && s.PaletteMax!==entries.length)invalid('PaletteMax không khớp palette.');
    strictVarints(bytes,volume,palette.length);
    const version=s.DataVersion===undefined&&s.Version===1?'1.13.2':mcData.versions.pc.find(v=>v.dataVersion===s.DataVersion)?.minecraftVersion;
    if(!version||!mcData(version))invalid('Minecraft DataVersion chưa được bộ dữ liệu hiện tại hỗ trợ.');
    const normalized={type:'compound',name:'Schematic',value:{Version:{type:'int',value:2},DataVersion:{type:'int',value:s.DataVersion??1631},Width:{type:'short',value:size[0]},Height:{type:'short',value:size[1]},Length:{type:'short',value:size[2]},PaletteMax:{type:'int',value:palette.length},Palette:{type:'compound',value:Object.fromEntries(entries.map(([k,v])=>[k,{type:'int',value:v}]))},BlockData:{type:'byteArray',value:bytes}}};
    // Sponge v3 layout adapter only. Original palette names survive Prismarine's stateId fallbacks.
    const parsed=await Schematic.read(nbt.writeUncompressed(normalized),version);
    if(parsed.blocks.length!==volume)invalid('Số block Prismarine đọc không khớp.');
    indices=Buffer.alloc(volume*2);parsed.blocks.forEach((v,i)=>indices.writeUInt16LE(v,i*2));
    source={format:'Sponge v'+s.Version,dataVersion:s.DataVersion??null,minecraft:version,extras};
  }
  const offset=s.Offset??[s.WEOffsetX??s.Metadata?.WEOffsetX??0,s.WEOffsetY??s.Metadata?.WEOffsetY??0,s.WEOffsetZ??s.Metadata?.WEOffsetZ??0];
  const result=structure({format:'blockhaven.structure',version:1,size,palette,data:indices.toString('base64'),offset},source);
  if(s.BHMap!==undefined){const p=s.BHMap;result.asset.publicMap=publicAttribution({title:p.Title,author:p.Author,license:p.License});result.summary.publicMap=result.asset.publicMap;}
  return result;
}
function canonical(state) {const {name,props}=parseState(state);if(props.waterlogged==='false')delete props.waterlogged;return name+'['+Object.entries(props).sort().map(([k,v])=>k+'='+v).join(',')+']';}
async function writeMinecraftData(asset, format, acceptLoss=false) {
  if(asset.kind!=='structure')invalid('Chỉ xuất schematic cho công trình; world dùng WebCraft.');
  if((asset.extras?.entities||asset.extras?.blockEntities||asset.extras?.biomes||asset.tiles.length)&&!acceptLoss)invalid('Schematic không chuyển container/entity WebCraft. Dùng JSON hoặc tải file nguồn để giữ toàn bộ dữ liệu.',409);
  const states=asset.palette.map(minecraftState), missing=states.map((s,i)=>!s?asset.palette[i].name:null).filter(Boolean);
  if(missing.length)invalid('Chưa map sang Minecraft: '+missing.slice(0,8).join(', '),409);
  const blocks=Buffer.from(asset.data,'base64'),size=asset.size;
  if(format==='schematic') {
    const legacy=new Map();for(const [key,raw]of Object.entries(mcData.legacy.pc.blocks)){const state=raw.replace(/shape=(?:inner|outer)_(?:left|right)/,'shape=straight');const [id,meta]=key.split(':').map(Number);if(id<=4095&&meta<=15&&!legacy.has(canonical(state)))legacy.set(canonical(state),[id,meta]);}
    const mapped=states.map(s=>legacy.get(canonical(s)));if(mapped.some(v=>!v))invalid('Có block/state không tồn tại trong MCEdit 1.12.2; dùng .schem hoặc JSON.',409);
    const volume=dimensions(size),b=Buffer.alloc(volume),m=Buffer.alloc(volume),add=Buffer.alloc(Math.ceil(volume/2));let high=false;
    for(let i=0;i<volume;i++){const [id,meta]=mapped[blocks.readUInt16LE(i*2)];b[i]=id&255;m[i]=meta;if(id>255){high=true;add[i>>1]|=(id>>8)<<(i&1?4:0);}}
    const signed=b=>Array.from(b,n=>n>127?n-256:n);
    const value={Width:{type:'short',value:size[0]},Height:{type:'short',value:size[1]},Length:{type:'short',value:size[2]},Materials:{type:'string',value:'Alpha'},Blocks:{type:'byteArray',value:signed(b)},Data:{type:'byteArray',value:signed(m)},Entities:{type:'list',value:{type:'compound',value:[]}},TileEntities:{type:'list',value:{type:'compound',value:[]}}};
    if(high)value.AddBlocks={type:'byteArray',value:signed(add)};
    return gzipSync(nbt.writeUncompressed({type:'compound',name:'Schematic',value}));
  }
  const data=mcData('1.20.4');
  const converted=states.map(s=>{const {name,props}=parseState(s);if(!name.startsWith('minecraft:')||!data.blocksByName[name.slice(10)])return null;return{name:name.slice(10),props};});
  if(converted.every(Boolean)&&asset.palette.every(p=>p.source==='webcraft')) {
    const target=new Schematic('1.20.4',{x:size[0],y:size[1],z:size[2]},{x:0,y:0,z:0},[],[]);
    target.palette=converted.map(v=>{
      // fromProperties fills omitted booleans with the first enum (often true), not Minecraft's default state.
      const defaults=target.Block.fromStateId(data.blocksByName[v.name].defaultState,0).getProperties();
      const props=Object.fromEntries(Object.entries(v.props).map(([k,p])=>[k,p==='true'?true:p==='false'?false:/^\d+$/.test(p)?Number(p):p]));
      return target.Block.fromProperties(v.name,{...defaults,...props},0).stateId;
    });
    target.blocks=Array.from({length:blocks.length/2},(_,i)=>blocks.readUInt16LE(i*2));
    return target.write();
  }
  // Preserve unknown Minecraft/mod states verbatim rather than replacing them with air.
  if(converted.some((v,i)=>!v&&asset.palette[i].source==='webcraft'))invalid('Có block WebCraft không có trong Minecraft 1.20.4; dùng JSON.',409);
  const bytes=[];for(let i=0;i<blocks.length/2;i++){let n=blocks.readUInt16LE(i*2);do{let b=n&127;n>>>=7;if(n)b|=128;bytes.push(b>127?b-256:b);}while(n);}
  return gzipSync(nbt.writeUncompressed({type:'compound',name:'Schematic',value:{Version:{type:'int',value:2},DataVersion:{type:'int',value:asset.source?.dataVersion??3700},Width:{type:'short',value:size[0]},Height:{type:'short',value:size[1]},Length:{type:'short',value:size[2]},PaletteMax:{type:'int',value:states.length},Palette:{type:'compound',value:Object.fromEntries(states.map((s,i)=>[s,{type:'int',value:i}]))},BlockData:{type:'byteArray',value:bytes}}}));
}
export async function writeMinecraft(asset,format,acceptLoss=false){
  const bytes=await writeMinecraftData(asset,format,acceptLoss);
  if(!asset.publicMap)return bytes;
  const p=publicAttribution(asset.publicMap),tag=nbt.parseUncompressed(gunzipSync(bytes,{maxOutputLength:LIMITS.expanded}),'big');
  tag.value.BHMap={type:'compound',value:Object.fromEntries(Object.entries({Title:p.title,Author:p.author,License:p.license}).map(([k,v])=>[k,{type:'string',value:v}]))};
  return gzipSync(nbt.writeUncompressed(tag));
}
