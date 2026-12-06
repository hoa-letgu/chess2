import {cp,mkdir,readFile,writeFile,rm,lstat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,relative} from 'node:path';
import {build} from 'esbuild';
import {generatePWA} from './pwa-assets.mjs';
const root=new URL('../../webcraft/',import.meta.url),dir=new URL('../',import.meta.url),www=new URL('www/',dir),offline=process.argv.includes('--offline'),dev=process.argv.includes('--dev');
const backend=process.env.BH_BACKEND_URL??'';
if(!offline){const u=new URL(backend);if(u.username||u.password||u.pathname!=='/'||u.search||u.hash||u.protocol!=='https:'&&!(dev&&u.protocol==='http:'&&['localhost','127.0.0.1','10.0.2.2'].includes(u.hostname)))throw Error('Set BH_BACKEND_URL to an HTTPS origin (or --offline).');}
const target=resolve(fileURLToPath(www)),parent=resolve(fileURLToPath(dir));if(relative(parent,target)!=='www'||await lstat(target).then(s=>s.isSymbolicLink()).catch(()=>false))throw Error('Unsafe package output path');
const pwa=await generatePWA();await rm(target,{recursive:true,force:true});await mkdir(www,{recursive:true});
// Package only the public asset inventory; never copy arbitrary folders or .env files.
for(const name of[...pwa.files,'pwa-assets.json','service-worker.js']){const output=new URL(name,www);await mkdir(new URL('./',output),{recursive:true});await cp(new URL(name,root),output);}
const config={backend:offline?'':new URL(backend).origin,development:dev};await writeFile(new URL('js/platform/config.js',www),'globalThis.BH_APP_CONFIG='+JSON.stringify(config)+';\n');await build({entryPoints:[fileURLToPath(new URL('native-entry.js',import.meta.url))],bundle:true,platform:'browser',format:'iife',outfile:fileURLToPath(new URL('js/platform/native-bridge.js',www)),legalComments:'inline'});
let html=await readFile(new URL('index.html',www),'utf8');html=html.replace(/<script[^>]+src="[^"]*assets\/vanilla\/[^\"]+"[^>]*><\/script>/g,'');await writeFile(new URL('index.html',www),html);
const capacitor=JSON.parse(await readFile(new URL('capacitor.config.json',dir),'utf8'));capacitor.server={...capacitor.server,androidScheme:'https',cleartext:dev};capacitor.android={...capacitor.android,allowMixedContent:dev};delete capacitor.server.url;await writeFile(new URL('capacitor.config.json',dir),JSON.stringify(capacitor,null,2)+'\n');console.log(JSON.stringify({assets:pwa.files.length,bytes:pwa.bytes,offline,development:dev,backend:config.backend,output:target}));
