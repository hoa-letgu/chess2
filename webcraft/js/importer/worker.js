'use strict';
importScripts('./core.js','../storage/sha256.js','../storage/codec.js');
onmessage=async event=>{
  try {
    const j=event.data;
    if(j.action==='plan'){const plan=BHMapCore.plan(j.asset,j.mappings,j.origin,j.turn,j.includeAir);postMessage({ok:true,plan},plan.chunks.map(c=>c.ops.buffer));return;}
    let asset;
    if(j.action==='world'){
      if(j.chunks.length>64)throw Error('import.nativeLimit');
      asset={format:'blockhaven.world',version:1,worldVersion:2,meta:j.meta,chunks:j.chunks.map(c=>BHChunkCodec.encode(c)),registry:j.registry};
    }else if(j.action==='region'){
      const palette=[],ids=new Map(),data=new Uint8Array(j.b.length*2),view=new DataView(data.buffer);
      for(let i=0;i<j.b.length;i++){
        const id=j.b[i],meta=j.m[i],key=id+':'+meta;if(!j.registry[id])throw Error('import.registry');
        if(!ids.has(key)){if(palette.length>=4096)throw Error('import.paletteLimit');ids.set(key,palette.length);palette.push({source:'webcraft',name:j.registry[id].name,id,meta});}view.setUint16(i*2,ids.get(key),true);
      }
      asset={format:'blockhaven.structure',version:1,size:j.size,palette,data:BHChunkCodec.base64(data),tiles:j.tiles,offset:[0,0,0]};
    }else throw Error('import.invalid');
    const bytes=new TextEncoder().encode(JSON.stringify(asset));if(bytes.byteLength>32*1024*1024)throw Error('import.expandedLimit');
    let output=bytes,ext='.json';
    if(j.gzip){if(typeof CompressionStream==='undefined')throw Error('import.compression');output=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());ext='.webcraft';}
    if(output.byteLength>8*1024*1024)throw Error('import.fileLimit');
    postMessage({ok:true,bytes:output,ext},[output.buffer]);
  }catch(error){postMessage({ok:false,error:error.message});}
};
