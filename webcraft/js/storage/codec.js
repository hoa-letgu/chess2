'use strict';
const BHChunkCodec = {
  uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const hex = [...b].map(v => v.toString(16).padStart(2, '0')).join('');
    return hex.slice(0,8) + '-' + hex.slice(8,12) + '-' + hex.slice(12,16) + '-' + hex.slice(16,20) + '-' + hex.slice(20);
  },
  base64(bytes) {
    let result = '';
    for (let i = 0; i < bytes.length; i += 16384) result += String.fromCharCode(...bytes.subarray(i, i + 16384));
    return btoa(result);
  },
  bytes(value) { return Uint8Array.from(atob(value), c => c.charCodeAt(0)); },
  blockBytes(blocks) {
    const bytes = new Uint8Array(blocks.length * 2), view = new DataView(bytes.buffer);
    for (let i = 0; i < blocks.length; i++) view.setUint16(i * 2, blocks[i], true);
    return bytes;
  },
  async hash(c) {
    const b = this.blockBytes(c.b), m = c.m, bi = new TextEncoder().encode(JSON.stringify(c.bi));
    const data = new Uint8Array(b.length + m.length + bi.length);
    data.set(b); data.set(m, b.length); data.set(bi, b.length + m.length);
    if (!crypto.subtle) return BHSHA256(data);
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(v => v.toString(16).padStart(2, '0')).join('');
  },
  encode(c) { return { k: c.k, b: this.base64(this.blockBytes(c.b)), m: this.base64(c.m), bi: c.bi }; },
  decode(c) {
    const bytes = this.bytes(c.b), view = new DataView(bytes.buffer), b = new Uint16Array(bytes.length / 2);
    for (let i = 0; i < b.length; i++) b[i] = view.getUint16(i * 2, true);
    return { k: c.k, b, m: this.bytes(c.m), bi: c.bi, hash: c.hash };
  },
};
