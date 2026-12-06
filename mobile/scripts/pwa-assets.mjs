import {readdir,readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(new URL('../../api/package.json',import.meta.url)),sharp=require('sharp'),root=new URL('../../webcraft/',import.meta.url);
export async function generatePWA(){
  await mkdir(new URL('assets/pwa/',root),{recursive:true});const icon=await readFile(new URL('assets/icon.svg',root));for(const n of[192,512])await sharp(icon).resize(n,n).png().toFile(fileURLToPath(new URL('assets/pwa/icon-'+n+'.png',root)));
  const small=await sharp(icon).resize(320,320).png().toBuffer();await sharp({create:{width:512,height:512,channels:4,background:'#102620'}}).composite([{input:small,left:96,top:96}]).png().toFile(fileURLToPath(new URL('assets/pwa/maskable-512.png',root)));
  const files=['index.html','three.min.js','manifest.webmanifest','LICENSE'];async function visit(path){for(const entry of await readdir(new URL(path,root),{withFileTypes:true})){const p=path+entry.name;if(entry.name.startsWith('.')||p.includes('/vanilla/')||p.includes('node_modules'))continue;if(entry.isDirectory())await visit(p+'/');else if(/\.(?:js|css|png|svg|json|bhmap|md|html)$/.test(p)||entry.name.includes('LICENSE'))files.push(p);}}
  for(const path of['js/','css/','assets/','maps/','map-format/','community/'])await visit(path);files.sort();const hash=createHash('sha256');let bytes=0;for(const file of files){const b=await readFile(new URL(file,root));hash.update(file).update(b);bytes+=b.length;}const result={version:hash.digest('hex').slice(0,16),files};await writeFile(new URL('pwa-assets.json',root),JSON.stringify(result));const swFile=new URL('service-worker.js',root),sw=await readFile(swFile,'utf8');await writeFile(swFile,sw.replace(/const VERSION='(?:__BH_VERSION__|[a-f0-9]{16})';/,"const VERSION='"+result.version+"';"));return{...result,bytes};
}
if(process.argv[1]?.endsWith('pwa-assets.mjs'))console.log(await generatePWA());
