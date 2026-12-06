import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {SPECIES,fishCell} from '../../ui_chess/src/games/OceanEater/species.ts';
const sharp=createRequire(new URL('../../api/package.json',import.meta.url))('sharp');
test('fish atlas is transparent, has 12 square cells, and every evolution/target maps to a complete cell',async()=>{
  const image=await sharp('ui_chess/public/ocean-eater/art-v2/fish-atlas.webp').metadata();assert.equal(image.hasAlpha,true);assert.equal(image.width/4,image.height/3);assert.equal(new Set(SPECIES.map(s=>s.cell)).size,10);
  for(let tier=0;tier<10;tier++)for(const predator of[true,false])for(const player of[true,false]){const cell=fishCell(tier,predator,player);assert.ok(Number.isInteger(cell)&&cell>=0&&cell<12);}
  const cover=await sharp('ui_chess/public/ocean-eater/art-v2/cover.webp').metadata();assert.equal(cover.width,960);assert.equal(cover.height,600);
});
