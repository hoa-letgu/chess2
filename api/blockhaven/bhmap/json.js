import {invalid,LIMITS} from '../importer/limits.js';

// JSON.parse accepts duplicate keys and substitutes malformed UTF-8. Public files must reject both.
export function parsePublicJSON(bytes){
  let source,value;try{source=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);value=JSON.parse(source);}catch{invalid('bhmap: JSON UTF-8 không hợp lệ (không BOM).');}
  let pos=0,nodes=0;
  const space=()=>{while(/\s/.test(source[pos]??'')&&pos<source.length)pos++;};
  function string(){const start=pos++;while(pos<source.length){const c=source[pos++];if(c==='\\')pos++;else if(c==='"')return JSON.parse(source.slice(start,pos));}invalid('bhmap: chuỗi JSON hỏng.');}
  function scan(depth){
    if(depth>LIMITS.depth||++nodes>8000000)invalid('bhmap: JSON quá phức tạp.');space();
    if(source[pos]==='{'){
      pos++;space();const keys=new Set();if(source[pos]==='}'){pos++;return;}
      for(;;){space();const key=string();if(keys.has(key))invalid('bhmap: khóa JSON bị lặp.');keys.add(key);space();pos++;scan(depth+1);space();if(source[pos++]==='}')return;}
    }
    if(source[pos]==='['){pos++;space();if(source[pos]===']'){pos++;return;}for(;;){scan(depth+1);space();if(source[pos++ ]===']')return;}}
    if(source[pos]==='"'){const text=string();if(!text.isWellFormed())invalid('bhmap: Unicode surrogate không hợp lệ.');return;}
    while(pos<source.length&&!/[\s,}\]]/.test(source[pos]))pos++;
  }
  scan(0);return value;
}
