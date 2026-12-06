import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { invalid } from './limits.js';
export const REGISTRY = JSON.parse(readFileSync(new URL('./registry.json', import.meta.url), 'utf8')).blocks;
export const REGISTRY_HASH = createHash('sha256').update(JSON.stringify(REGISTRY.map(({id,name})=>({id,name})))).digest('hex');
const names = new Map(REGISTRY.map(b=>[b.name,b]));
const aliases = { cave_air:'air',void_air:'air',stone_brick_stairs:'stone_brick_stairs',stone_brick_slab:'stone_brick_slab',short_grass:'short_grass',grass:'short_grass',wall_torch:'torch' };
const facing = { north:2,east:3,south:0,west:1 };
export function parseState(state) {
  if (typeof state !== 'string' || state.length > 512 || !/^[a-z0-9_.-]+:[a-z0-9_/.-]+(?:\[[a-z0-9_,=.-]+\])?$/.test(state)) invalid('Tên block state không hợp lệ.');
  const [name,tail] = state.split('['), props = {};
  if(tail) for(const pair of tail.slice(0,-1).split(',')) { const [k,v,...extra] = pair.split('='); if(!k||!v||extra.length||Object.hasOwn(props,k)) invalid('Thuộc tính block không hợp lệ.'); props[k]=v; }
  return { name,props };
}
export function mapBlock(entry) {
  if (entry.source === 'webcraft') {
    const block = names.get(entry.name);
    if (!block || (entry.id !== undefined && block.id !== entry.id)) return { target:null, reason:'ID/tên WebCraft không khớp registry hiện tại.' };
    if (!Number.isInteger(entry.meta) || entry.meta<0 || entry.meta>255) invalid('Metadata WebCraft phải là Uint8.');
    return { target:{id:block.id,name:block.name,meta:entry.meta,shape:block.shape}, rotation: rotationType(block) };
  }
  const {name,props:p} = parseState(entry.name);
  if (!name.startsWith('minecraft:')) return {target:null,reason:'Block từ mod/namespace chưa hỗ trợ.'};
  let key = name.slice(10), meta=0; key=aliases[key]||key;
  if(key==='grass_block'&&p.snowy==='true') key='snowy_grass';
  if(['furnace','smoker','blast_furnace','redstone_lamp','redstone_torch'].includes(key)&&p.lit==='true') key=key==='redstone_lamp'?'lit_redstone_lamp':key==='redstone_torch'?key:'lit_'+key;
  let block=names.get(key);
  if (!block) return {target:null,reason:'Chưa có block tương ứng trong WebCraft.'};
  const allowed = new Set(['waterlogged']);
  if(p.waterlogged && p.waterlogged!=='false') return {target:null,reason:'Chưa hỗ trợ block chứa nước.'};
  if(block.shape==='stairs') {
    if(p.half&&p.half!=='bottom'||p.shape&&p.shape!=='straight') return {target:null,reason:'Engine chưa biểu diễn cầu thang trên/góc.'};
    if(p.facing && facing[p.facing]===undefined) return {target:null,reason:'Hướng cầu thang không hợp lệ.'};
    meta=facing[p.facing??'north']; ['facing','half','shape'].forEach(k=>allowed.add(k));
  } else if(block.shape==='slab') {
    allowed.add('type');
    if(p.type==='double') {const base=key.replace(/_slab$/,'');block=names.get(base==='oak'?'oak_planks':base==='stone_brick'?'stone_bricks':base);if(!block)return {target:null,reason:'Chưa map phiến đôi.'};}
    else if(!p.type||p.type==='bottom') meta=0; else if(p.type==='top') meta=1; else return {target:null,reason:'Loại phiến không hợp lệ.'};
  } else if(['chest','furnace','lit_furnace','smoker','lit_smoker','blast_furnace','lit_blast_furnace'].includes(key)) {
    if(p.facing&&facing[p.facing]===undefined)return {target:null,reason:'Hướng container không hợp lệ.'};
    if(p.type&&p.type!=='single')return {target:null,reason:'Rương đôi chưa tương thích.'};
    meta=facing[p.facing??'south']; ['facing','type','lit'].forEach(k=>allowed.add(k));
  } else if(key==='torch') {allowed.add('facing');meta=p.facing?{east:1,west:2,south:3,north:4}[p.facing]:0;if(meta===undefined)return {target:null,reason:'Hướng đuốc không hợp lệ.'};}
  if(p.axis) {allowed.add('axis');if(p.axis!=='y')return {target:null,reason:'Trục ngang chưa được engine biểu diễn.'};}
  if(key==='grass_block'||key==='snowy_grass')allowed.add('snowy');
  const unknown=Object.keys(p).filter(k=>!allowed.has(k));
  if(unknown.length)return {target:null,reason:'Thuộc tính chưa map: '+unknown.join(', ')};
  return {target:{id:block.id,name:block.name,meta,shape:block.shape},rotation:rotationType(block)};
}
function rotationType(b) {
  if(b.shape==='stairs'||/^(?:lit_)?(?:furnace|smoker|blast_furnace)$/.test(b.name)||b.name==='chest'||/_door$|_trapdoor$|_fence_gate$/.test(b.name))return 'cardinal';
  if(b.name==='torch')return 'torch';
  if(/piston|observer|repeater|comparator|lever|anvil|rail|bed|redstone/.test(b.name))return 'none';
  return 'fixed';
}
export function minecraftState(entry) {
  if(entry.source!=='webcraft') return entry.name;
  const b=names.get(entry.name);if(!b || b.id!==entry.id && entry.id!==undefined)return null;
  let name=b.name, props=[];
  if(name==='snowy_grass'){name='grass_block';props=['snowy=true'];}
  if(name.startsWith('lit_')){name=name.slice(4);props.push('lit=true');}
  if(b.shape==='stairs'){if(entry.meta>3)return null;props.push('facing='+['south','west','north','east'][entry.meta&3],'half=bottom','shape=straight');}
  else if(b.shape==='slab'){if(entry.meta>1)return null;props.push('type='+(entry.meta&1?'top':'bottom'));}
  else if(['chest','furnace','lit_furnace','smoker','lit_smoker','blast_furnace','lit_blast_furnace'].includes(b.name)){if(entry.meta>3)return null;props.push('facing='+['south','west','north','east'][entry.meta&3]);}
  else if(b.name==='torch'&&entry.meta){if(entry.meta>4)return null;name='wall_torch';props.push('facing='+{1:'east',2:'west',3:'south',4:'north'}[entry.meta]);}
  else if(entry.meta!==0)return null;
  return 'minecraft:'+name+(props.length?'['+props.join(',')+']':'');
}
