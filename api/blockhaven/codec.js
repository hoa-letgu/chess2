import { createHash } from 'node:crypto';
import { deflateSync, inflateSync } from 'node:zlib';

export const CELLS = 16 * 16 * 384;
export function fail(status, message) { throw Object.assign(Error(message), { status }); }
export function checkedId(id) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) fail(400, 'Mã thế giới không hợp lệ.');
  return id;
}
function bytes(value, length) {
  if (typeof value !== 'string' || value.length !== Math.ceil(length / 3) * 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) fail(400, 'Dữ liệu chunk không hợp lệ.');
  const data = Buffer.from(value, 'base64');
  if (data.length !== length || data.toString('base64') !== value) fail(400, 'Kích thước chunk không hợp lệ.');
  return data;
}
export function packChunk(chunk) {
  if (!chunk || typeof chunk.k !== 'string' || !/^(?:[a-z][a-z0-9_]{0,63}:)?-?\d{1,9},-?\d{1,9}$/.test(chunk.k)) fail(400, 'Tọa độ chunk không hợp lệ.');
  const b = bytes(chunk.b, CELLS * 2), m = bytes(chunk.m, CELLS);
  if (!Array.isArray(chunk.bi) || chunk.bi.length !== 256 || chunk.bi.some(v => v !== null && (typeof v !== 'string' || v.length > 128))) fail(400, 'Dữ liệu quần xã không hợp lệ.');
  const bi = JSON.stringify(chunk.bi), hash = createHash('sha256').update(b).update(m).update(bi).digest('hex');
  return { k: chunk.k, data: deflateSync(Buffer.concat([b, m]), { level: 1 }), bi, hash };
}
export function unpackChunk(row) {
  const data = inflateSync(row.data, { maxOutputLength: CELLS * 3 });
  if (data.length !== CELLS * 3) fail(500, 'Chunk lưu trữ bị lỗi.');
  return { k: row.k, b: data.subarray(0, CELLS * 2).toString('base64'), m: data.subarray(CELLS * 2).toString('base64'), bi: JSON.parse(row.bi), hash: row.hash };
}
export function checkedMeta(meta, id) {
  if (!meta || meta.id !== id || meta.ver !== 2 || !Number.isInteger(meta.seed) || meta.seed < -2147483648 || meta.seed > 2147483647 || typeof meta.name !== 'string' || !meta.name.trim() || meta.name.length > 256) fail(400, 'Thông tin thế giới WebCraft không hợp lệ.');
  if (meta.player !== null && (!meta.player || !Array.isArray(meta.player.pos) || meta.player.pos.length !== 3 || meta.player.pos.some(v => !Number.isFinite(v)) || !Array.isArray(meta.player.inv) || meta.player.inv.length > 256)) fail(400, 'Dữ liệu nhân vật không hợp lệ.');
  const json = JSON.stringify(meta);
  if (Buffer.byteLength(json) > 2 * 1024 * 1024) fail(413, 'Thông tin thế giới vượt quá 2 MB.');
  return json;
}
