// 乱数・ノイズ・イージングなどの共通関数（すべて決定的）
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smoother = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
export const lin = (a, b, x) => clamp((x - a) / (b - a));
export const easeOut = (t, p = 3) => 1 - Math.pow(1 - clamp(t), p);
export const easeIn = (t, p = 3) => Math.pow(clamp(t), p);
export const pulse = (x, c, w) => Math.exp(-((x - c) * (x - c)) / (w * w));
const fr = x => x - Math.floor(x);
export const hash3 = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
export function noise3(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const h = (i, j, k) => hash3(X + i, Y + j, Z + k);
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v),
    lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w) * 2 - 1;
}
export const fbm = (x, y, z, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); x = x * 2.03 + 1.7; y = y * 2.03 + 9.2; z = z * 2.03 + 3.1; a *= .5; } return s; };
// キーフレーム補間（Catmull-Rom、値は数値または配列）
export function keys(list, t) {
  const n = list.length;
  if (t <= list[0][0]) return [].concat(list[0][1]).slice();
  if (t >= list[n - 1][0]) return [].concat(list[n - 1][1]).slice();
  let i = 0; while (t > list[i + 1][0]) i++;
  const [t1, a] = list[i], [t2, b] = list[i + 1];
  const [t0, z] = list[Math.max(0, i - 1)], [t3, c] = list[Math.min(n - 1, i + 2)];
  const u = (t - t1) / (t2 - t1), u2 = u * u, u3 = u2 * u, d = t2 - t1;
  const A = [].concat(a), B = [].concat(b), Z = [].concat(z), C = [].concat(c);
  return A.map((p1, k) => {
    const p2 = B[k];
    const m1 = i === 0 ? 0 : (p2 - Z[k]) / (t2 - t0) * d, m2 = i + 2 >= n ? 0 : (C[k] - p1) / (t3 - t1) * d;
    return (2 * u3 - 3 * u2 + 1) * p1 + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2 + (u3 - u2) * m2;
  });
}
export const srgb = hex => { const f = c => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };
  return [f(hex >> 16 & 255), f(hex >> 8 & 255), f(hex & 255)]; };
