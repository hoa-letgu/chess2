import {createRequire} from 'node:module';
const sharp=createRequire(new URL('../../api/package.json',import.meta.url))('sharp');
import {mkdirSync,writeFileSync} from 'node:fs';
const input='qa/blockcrush/generated/material-atlas-source.png',out='ui_chess/public/blockcrush/materials-v2';
mkdirSync(out,{recursive:true});
const meta=await sharp(input).metadata(),width=meta.width,height=meta.height;
const names=['cork','walnut','gold','orange','olive','purple','blue','vermilion'];
const report=[];
for(let i=0;i<names.length;i++){
  const col=i%4,row=Math.floor(i/4),left=Math.round(width*col/4)+3,top=Math.round(height*row/2)+3,right=Math.round(width*(col+1)/4)-3,bottom=Math.round(height*(row+1)/2)-3;
  const info=await sharp(input).extract({left,top,width:right-left,height:bottom-top}).resize(384,384).webp({quality:83}).toFile(`${out}/${names[i]}.webp`);
  report.push({file:`${names[i]}.webp`,bytes:info.size,width:info.width,height:info.height});
}
writeFileSync('qa/blockcrush/materials-report.json',JSON.stringify({source:{width,height},files:report,totalBytes:report.reduce((n,f)=>n+f.bytes,0)},null,2));
console.log(JSON.stringify(report));
