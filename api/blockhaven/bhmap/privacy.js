import {invalid} from '../importer/limits.js';
export const LICENSES=Object.freeze(['CC0-1.0','CC-BY-4.0','CC-BY-SA-4.0','MIT','Apache-2.0','LicenseRef-All-Rights-Reserved']);
export function publicText(value,max=128){
  if(typeof value!=='string'||!value.isWellFormed()||!value.trim()||value.length>max||/[\u0000-\u001f\u007f<>@/:\\]/u.test(value)||/\b(?:bearer|password|token|secret|cookie|session)\b/i.test(value)||/[a-f0-9]{32,}|[A-Za-z0-9_-]{48,}|\d[\d ().+-]{7,}\d/.test(value))invalid('Chỉ dùng tên map/bí danh công khai; không nhập email, liên hệ hoặc token.');
  return value.trim();
}
export function publicAttribution(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).sort().join(',')!=='author,license,title'||!LICENSES.includes(value.license))invalid('Thông tin tác giả/giấy phép bhmap không hợp lệ.');
  return {title:publicText(value.title),author:publicText(value.author,64),license:value.license};
}
