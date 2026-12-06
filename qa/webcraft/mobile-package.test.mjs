import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const json=p=>JSON.parse(readFileSync(p,'utf8'));
test('mobile wrapper shares public WebCraft assets, keeps native assets local, excludes private files and rejects unsafe release',()=>{
  const config=json('mobile/capacitor.config.json'),manifest=json('webcraft/manifest.webmanifest'),assets=json('webcraft/pwa-assets.json');assert.equal(config.server.url,undefined);assert.equal(config.server.cleartext,false);assert.equal(config.plugins.CapacitorHttp.enabled,true);assert.equal(manifest.display,'standalone');assert.equal(manifest.scope,'/blockhaven/');
  assert.ok(assets.files.includes('js/platform/socket.io.min.js'));assert.ok(assets.files.includes('assets/CREDITS.md'));assert.ok(assets.files.every(f=>!f.includes('vanilla/')&&!f.split('/').some(n=>n.startsWith('.'))));
  assert.ok(existsSync('mobile/android/gradlew.bat'));assert.ok(existsSync('mobile/ios/App/App.xcodeproj/project.pbxproj'));
  if(existsSync('mobile/www/index.html')){const files=readdirSync('mobile/www',{recursive:true}).map(String);assert.ok(!files.some(f=>/(?:^|[\\/])(?:\.env|vanilla|node_modules|\.git)(?:$|[\\/])/.test(f)));for(const name of['js/world.js','js/player.js','js/mesher.js','js/blocks.js'])assert.equal(readFileSync('mobile/www/'+name,'utf8'),readFileSync('webcraft/'+name,'utf8'));
    const publicConfig=readFileSync('mobile/www/js/platform/config.js','utf8');assert.ok(!/token|password|secret/i.test(publicConfig));if(publicConfig.includes('"backend":""'))assert.throws(()=>execFileSync(process.execPath,['mobile/scripts/android-build.mjs','aab'],{stdio:'pipe'}),/HTTPS backend/);
  }
});
