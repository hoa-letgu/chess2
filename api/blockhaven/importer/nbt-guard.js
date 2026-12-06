import { gunzipSync } from 'node:zlib';
import { LIMITS, invalid } from './limits.js';

export function expand(input) {
  const bytes = Buffer.from(input);
  if (bytes.length > LIMITS.file) invalid('File vượt 8 MB.', 413);
  try { return bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes, { maxOutputLength: LIMITS.expanded }) : bytes; }
  catch { invalid('File gzip hỏng hoặc dữ liệu giải nén vượt 32 MB.', 413); }
}
// Validate declared lengths/depth BEFORE Prismarine allocates objects or arrays.
export function guardNBT(buffer) {
  let offset = 0, tags = 0;
  const need = n => { if (!Number.isSafeInteger(n) || n < 0 || offset + n > buffer.length) invalid('NBT bị cắt hoặc khai báo độ dài không hợp lệ.'); };
  const skip = n => { need(n); offset += n; };
  const byte = () => { need(1); return buffer[offset++]; };
  const count = () => { need(4); const n = buffer.readInt32BE(offset); offset += 4; if (n < 0 || n > LIMITS.expanded) invalid('Mảng NBT vượt giới hạn.'); return n; };
  const string = (name=false) => { need(2); const n = buffer.readUInt16BE(offset); offset += 2; need(n); if(name&&['__proto__','prototype','constructor'].includes(buffer.toString('utf8',offset,offset+n))) invalid('Tên thẻ NBT không được phép.'); skip(n); };
  function payload(type, depth) {
    if (depth > LIMITS.depth || ++tags > LIMITS.tags) invalid('NBT vượt giới hạn độ sâu hoặc số thẻ.');
    if ([1,2,3,4,5,6].includes(type)) return skip([0,1,2,4,8,4,8][type]);
    if (type === 7 || type === 11 || type === 12) return skip(count() * (type === 7 ? 1 : type === 11 ? 4 : 8));
    if (type === 8) return string();
    if (type === 9) { const child = byte(), n = count(); if (n && (!child || child > 12) || n > LIMITS.voxels * 5) invalid('Danh sách NBT không hợp lệ.'); for (let i=0;i<n;i++) payload(child,depth+1); return; }
    if (type === 10) { for (;;) { const child=byte(); if (!child) return; if(child>12) invalid('Loại thẻ NBT không hợp lệ.'); string(true); payload(child,depth+1); } }
    invalid('Loại thẻ NBT không hợp lệ.');
  }
  if (byte() !== 10) invalid('Root schematic phải là NBT compound big-endian.');
  string(true); payload(10,0);
  if (offset !== buffer.length) invalid('NBT có dữ liệu thừa ở cuối file.');
}
