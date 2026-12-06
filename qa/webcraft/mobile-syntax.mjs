import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {resolve,dirname,relative} from 'node:path';
import {spawnSync} from 'node:child_process';
import vm from 'node:vm';
const files=[],optionalMissing=[];let count=0;
for(const html of['webcraft/index.html','webcraft/community/index.html']){
  for(const match of readFileSync(html,'utf8').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
    const src=/\bsrc="([^"]+)"/.exec(match[1]);
    if(src){if(/^(?:https?:|\/)/.test(src[1]))continue;const path=resolve(dirname(html),src[1].split(/[?#]/)[0]);if(!existsSync(path)&&src[1].includes('assets/vanilla/')){optionalMissing.push(src[1]);continue;}new vm.Script(readFileSync(path,'utf8'),{filename:path});files.push(relative(process.cwd(),path));}
    else if(match[2].trim())new vm.Script(match[2]);count++;
  }
}
const modules=['api/blockhaven/mobile-auth.js','api/blockhaven/exploration.js','api/blockhaven/routes.js','api/blockhaven/multiplayer/runtime.js','api/blockhaven/community/auth.js','api/blockhaven/community/openapi.js','api/arena/server.js','mobile/scripts/prepare.mjs','mobile/scripts/android-build.mjs','mobile/scripts/pwa-assets.mjs'];
for(const file of modules){const result=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});if(result.status!==0)throw Error(result.stderr||result.error?.message||file);}
const result={ok:true,htmlScriptCount:count,files,modules,optionalMissing};writeFileSync('qa/webcraft/mobile-syntax.json',JSON.stringify(result,null,2));console.log(JSON.stringify({ok:true,htmlScriptCount:count,modules:modules.length,optionalMissing}));
