import catalog from './skins.json';
export const WORM_SKINS=catalog;
export type WormSkin=typeof catalog[number];
export const RARITY_LABELS:Record<string,string>={classic:'Cơ bản',rare:'Hiếm',epic:'Sử thi',legendary:'Huyền thoại',mythic:'Thần thoại'};
export const skinById=(id:unknown):WormSkin=>typeof id==='number'&&Number.isInteger(id)&&catalog[id]?.id===id?catalog[id]:catalog[0];
export function savedSkin(){try{return skinById(Number(localStorage.getItem('wormzilla.skin.v1')??0)).id;}catch{return 0;}}
