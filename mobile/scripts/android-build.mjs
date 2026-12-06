import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const aab=process.argv[2]==='aab',dir=fileURLToPath(new URL('../android/',import.meta.url)),config=JSON.parse(await readFile(new URL('../capacitor.config.json',import.meta.url)));
if(aab&&config.server?.cleartext)throw Error('Release AAB cannot enable cleartext. Prepare with HTTPS production backend first.');
if(aab){const source=await readFile(new URL('../www/js/platform/config.js',import.meta.url),'utf8'),match=/globalThis.BH_APP_CONFIG=(\{[^;]+\});/.exec(source),app=match&&JSON.parse(match[1]);if(!app||app.development||!app.backend?.startsWith('https://'))throw Error('Release AAB requires a configured HTTPS backend.');}
const executable=process.platform==='win32'?'gradlew.bat':'./gradlew',args=[aab?'bundleRelease':'assembleDebug'];const result=spawnSync(executable,args,{cwd:dir,stdio:'inherit',shell:process.platform==='win32'});if(result.error)throw result.error;process.exitCode=result.status??1;
