import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

test('geometry-only world bootstraps a fresh player with existing spawn hooks; native saves keep their loader',async()=>{
  let normal=0,fresh=false,readError=false,notice='',menu=false;
  class Game{async loadWorld(){normal++;}setupWorld(seed,dims){this.seed=seed;this.dims=dims;}findSpawn(){return[4.5,140,8.5];}async enterWorld(value){fresh=value;}constructor(){this.ui={async showWorlds(){menu=true;}};}}
  class Player{constructor(g,x,y,z){this.pos=[x,y,z];this.inventory={slots:Array(36).fill(null)};}}
  let meta={id:'map',seed:123,player:null,bhmapPublic:{author:'Alias'}};
  const context=vm.createContext({Game,Player,Map,SaveDB:{async getWorld(){if(readError)throw Error('network');return meta;},async getChunks(){return new Map([['nether:-1,2',{unchanged:true}]]);}},BHImporter:{notice(value){notice=value;}}});
  vm.runInContext(readFileSync(new URL('../../webcraft/js/importer/fresh-world.js',import.meta.url),'utf8'),context);
  const game=new Game();await game.loadWorld('map');assert.equal(fresh,true);assert.equal(normal,0);assert.deepEqual(game.player.pos,[4.5,141,8.5]);assert(game.player.inventory.slots.every(v=>v===null));assert.equal(meta.player,null);assert.equal(game.dims.nether.get('-1,2').unchanged,true);
  meta={...meta,player:{inv:[{id:'diamond',n:7}]}};await game.loadWorld('map');assert.equal(normal,1);assert.equal(meta.player.inv[0].n,7);
  readError=true;await game.loadWorld('map');assert.equal(menu,true);assert.equal(notice,'network');
});
