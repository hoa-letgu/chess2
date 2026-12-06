// MIT Copyright (c) 2026 Multiplayer Agent. Unmodified pure-function excerpt, commit ccd1b045862887a216aa625e0a7ae50fe9492fe5.
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function makeIslands(seed) {
  const r = mulberry32(seed), out = [];
  for (let tries = 0; out.length < CONFIG.islands && tries < 500; tries++) {
    const a = r() * TAU, d = 20 + r() * (CONFIG.world - 30), rad = 4 + r() * 6.5, x = Math.sin(a) * d, z = Math.cos(a) * d;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + rad + 13)) continue;
    out.push({ x, z, r: rad, p1: r() * TAU, p2: r() * TAU, hill: 0.35 + r() * 0.4, peak: r() < 0.3, hut: r() < 0.4, palms: 1 + Math.floor(rad / 2.6) });
  }
  return out;
}
