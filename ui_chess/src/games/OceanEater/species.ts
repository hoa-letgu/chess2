export const FISH_ATLAS='/ocean-eater/art-v2/fish-atlas.webp';
export const SPECIES=[
  {name:'Cá hề Cam Cam',subtitle:'Nhỏ mà có võ',cell:0},
  {name:'Cá vàng Nắng Mai',subtitle:'Lấp lánh giữa làn nước',cell:1},
  {name:'Cá tím Mộng Mơ',subtitle:'Sắc tím của rạn san hô',cell:2},
  {name:'Cá nóc Lục Ngọc',subtitle:'Tròn xinh, đầy bản lĩnh',cell:3},
  {name:'Piranha Lam Ngọc',subtitle:'Hàm răng nhỏ, tham vọng lớn',cell:4},
  {name:'Piranha San Hô',subtitle:'Ngọn lửa của đại dương',cell:5},
  {name:'Cá mập Sóng Bạc',subtitle:'Lướt sóng, săn mồi',cell:6},
  {name:'Orca Bóng Đêm',subtitle:'Kẻ thống trị làn nước sâu',cell:7},
  {name:'Cá búa Đại Dương',subtitle:'Bản lĩnh của biển cả',cell:9},
  {name:'Long Ngư Tinh Tú',subtitle:'Huyền thoại nơi tận cùng biển',cell:11},
] as const;
export function speciesAt(level:number){return SPECIES[Math.min(9,Math.max(0,Math.floor(Number.isFinite(level)?level:0)))];}
export function fishCell(tier:number,predator=false,player=false){if(player)return speciesAt(tier).cell;const zone=Math.min(9,Math.max(0,Math.floor(Number.isFinite(tier)?tier:0)));return predator?(zone>=8?10:zone>=6?8:zone>=3?6:4):[1,2,3,5,4,6,7,8,9,11][zone];}
export function powerText(n:number){return new Intl.NumberFormat('vi-VN').format(n);}
export function elapsedText(seconds:number){const s=Math.max(0,Math.floor(seconds));return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
