export const LIMITS = Object.freeze({ file: 8 * 1024 * 1024, expanded: 32 * 1024 * 1024, voxels: 262144, palette: 4096, chunks: 64, depth: 32, tags: 200000, preview: 4096 });
export function invalid(message, status = 400) { throw Object.assign(Error(message), { status }); }
export function dimensions(size) {
  if (!Array.isArray(size) || size.length !== 3 || size.some(n => !Number.isInteger(n) || n < 1 || n > 512) || size.reduce((a,b) => a*b, 1) > LIMITS.voxels) invalid('Kích thước công trình không hợp lệ hoặc vượt 262.144 ô.');
  return size.reduce((a,b) => a*b, 1);
}
export function jsonTree(value, depth = 0, budget = { n: 0 }) {
  if (++budget.n > 8000000 || depth > LIMITS.depth) invalid('Cấu trúc JSON quá phức tạp.');
  if (typeof value === 'number' && !Number.isFinite(value)) invalid('JSON chứa số không hợp lệ.');
  if (Array.isArray(value)) { for(const v of value)jsonTree(v,depth+1,budget); }
  else if (value && typeof value === 'object') for (const [k,v] of Object.entries(value)) { if (['__proto__','prototype','constructor'].includes(k)) invalid('Khóa JSON không được phép.'); jsonTree(v, depth + 1, budget); }
}
export function decode64(value, size) {
  if (typeof value !== 'string' || value.length !== Math.ceil(size / 3) * 4) invalid('Độ dài dữ liệu block không hợp lệ.');
  const b = Buffer.from(value, 'base64');
  if (b.length !== size || b.toString('base64') !== value) invalid('Dữ liệu base64 không hợp lệ.');
  return b;
}
