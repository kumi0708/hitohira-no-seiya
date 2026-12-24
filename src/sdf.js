// 距離関数でなめらかな造形を行い、Surface Netsでメッシュ化。色・毛・骨の重みも同時に求める
import * as THREE from 'three';
const { sqrt, abs, max, min, hypot, exp, cos, sin } = Math;
const rotInv = r => { // XYZオイラー角の逆回転関数
  if (!r) return null; const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).invert().elements;
  return (x, y, z) => [m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z];
};
export const S = {
  ell: (c, r, rot) => { const R = rotInv(rot); if (typeof r === 'number') return (x, y, z) => hypot(x - c[0], y - c[1], z - c[2]) - r;
    return (x, y, z) => { let a = x - c[0], b = y - c[1], d = z - c[2]; if (R) [a, b, d] = R(a, b, d);
      const k0 = hypot(a / r[0], b / r[1], d / r[2]), k1 = hypot(a / (r[0] * r[0]), b / (r[1] * r[1]), d / (r[2] * r[2])); return k1 < 1e-9 ? -min(...r) : k0 * (k0 - 1) / k1; }; },
  cap: (a, b, r1, r2 = r1) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], L = bx * bx + by * by + bz * bz;
    return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2]; const h = max(0, min(1, (px * bx + py * by + pz * bz) / L)); return hypot(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h); }; },
  box: (c, h, r = .01, rot) => { const R = rotInv(rot); return (x, y, z) => { let a = x - c[0], b = y - c[1], d = z - c[2]; if (R) [a, b, d] = R(a, b, d);
    const qx = abs(a) - h[0] + r, qy = abs(b) - h[1] + r, qz = abs(d) - h[2] + r; return hypot(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r; }; },
  tor: (c, R0, r, rot, sc = [1, 1]) => { const R = rotInv(rot); return (x, y, z) => { let a = x - c[0], b = y - c[1], d = z - c[2]; if (R) [a, b, d] = R(a, b, d); // Y軸まわりの(楕円)トーラス
    a /= sc[0]; d /= sc[1]; return hypot(hypot(a, d) - R0, b) - r; }; },
  shell: (f, t) => (x, y, z) => f(x, y, z) - t,
  isect: (f, g) => (x, y, z) => max(f(x, y, z), g(x, y, z)),
};
const smin = (a, b, k) => { if (k <= 0) return min(a, b); const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };

// prims: {f, k, c:[r,g,b], b:骨番号, fur, rm:[粗さ,金属], op:'add'|'sub'|'paint'}
export function meshSDF(prims, { min: mn, max: mx, cell, cs = .008, bs = .04, disp }) {
  const solid = prims.filter(p => p.op !== 'paint'), adds = prims.filter(p => !p.op), paints = prims.filter(p => p.op === 'paint');
  const D = (x, y, z) => { let d = 1e9; for (const p of solid) { if (p.op === 'sub') { const e = -p.f(x, y, z), k = p.k || .001; const h = max(k - abs(d - e), 0) / k; d = max(d, e) + h * h * k * .25; } else d = smin(d, p.f(x, y, z), p.k ?? .02); } return disp ? d + disp(x, y, z, d) : d; };
  const n = [0, 1, 2].map(i => Math.ceil((mx[i] - mn[i]) / cell) + 1), [nx, ny, nz] = n, B = 6;
  const val = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = (B - 1) / 2; const d = D(mn[0] + (i + c) * cell, mn[1] + (j + c) * cell, mn[2] + (k + c) * cell);
    const skip = abs(d) > cell * B * 1.75 + .02;
    for (let z = k; z < min(nz, k + B); z++) for (let y = j; y < min(ny, j + B); y++) for (let x = i; x < min(nx, i + B); x++)
      val[at(x, y, z)] = skip ? d : D(mn[0] + x * cell, mn[1] + y * cell, mn[2] + z * cell);
  }
  const idx = new Int32Array(nx * ny * nz).fill(-1), P = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; const v = []; for (let q = 0; q < 8; q++) { const a = val[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; v.push(a); if (a < 0) m++; }
    if (m === 0 || m === 8) continue;
    let sx = 0, sy = 0, sz = 0, c = 0;
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) if (!(a & bit)) { const b = a | bit; if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]);
      sx += (a & 1) + (bit === 1 ? t : 0); sy += (a >> 1 & 1) + (bit === 2 ? t : 0); sz += (a >> 2) + (bit === 4 ? t : 0); c++; } }
    idx[at(i, j, k)] = P.length / 3; P.push(mn[0] + (i + sx / c) * cell, mn[1] + (j + sy / c) * cell, mn[2] + (k + sz / c) * cell);
  }
  const I = []; const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = val[at(i, j, k)] < 0;
    if (s !== val[at(i + 1, j, k)] < 0) quad(idx[at(i, j - 1, k - 1)], idx[at(i, j, k - 1)], idx[at(i, j, k)], idx[at(i, j - 1, k)], s);
    if (s !== val[at(i, j + 1, k)] < 0) quad(idx[at(i - 1, j, k - 1)], idx[at(i - 1, j, k)], idx[at(i, j, k)], idx[at(i, j, k - 1)], s);
    if (s !== val[at(i, j, k + 1)] < 0) quad(idx[at(i - 1, j - 1, k)], idx[at(i, j - 1, k)], idx[at(i, j, k)], idx[at(i - 1, j, k)], s); }
  const N = P.length / 3, nor = new Float32Array(N * 3), col = new Float32Array(N * 3), rm = new Float32Array(N * 3), fur = new Float32Array(N), si = new Uint16Array(N * 4), sw = new Float32Array(N * 4), e = cell * .6;
  for (let i = 0; i < N; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    for (let it = 0; it < 2; it++) { const d = D(x, y, z); let gx = D(x + e, y, z) - D(x - e, y, z), gy = D(x, y + e, z) - D(x, y - e, z), gz = D(x, y, z + e) - D(x, y, z - e); const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (it === 0) { const s = max(-cell, min(cell, d)) * .8; x -= gx * s; y -= gy * s; z -= gz * s; } else nor.set([gx, gy, gz], i * 3); }
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
    const ds = adds.map(p => p.f(x, y, z)), dm = min(...ds); let W = 0, r = 0, g = 0, b = 0, ro = 0, me = 0, em = 0, fu = 0; const bw = {}; let BW = 0;
    adds.forEach((p, q) => { const w = exp(-(ds[q] - dm) / (p.cs || cs)); W += w; r += w * p.c[0]; g += w * p.c[1]; b += w * p.c[2]; ro += w * (p.rm ? p.rm[0] : .8); me += w * (p.rm ? p.rm[1] : 0); em += w * (p.em || 0); fu += w * (p.fur || 0);
      const v = exp(-(ds[q] - dm) / (p.bs || bs)); (p.bw || [[p.b || 0, 1]]).forEach(([bi, k]) => { bw[bi] = (bw[bi] || 0) + v * k; }); });
    r /= W; g /= W; b /= W; ro /= W; me /= W; em /= W; fu /= W;
    for (const p of paints) { const d = p.f(x, y, z), w = 1 / (1 + exp(max(-40, min(40, d / (p.cs || .003))))); r += (p.c[0] - r) * w; g += (p.c[1] - g) * w; b += (p.c[2] - b) * w; ro += ((p.rm ? p.rm[0] : .8) - ro) * w; me += ((p.rm ? p.rm[1] : 0) - me) * w; fu += ((p.fur || 0) - fu) * w; }
    col.set([r, g, b], i * 3); rm.set([ro, me, em], i * 3); fur[i] = fu < .0025 ? 0 : fu;
    const top = Object.entries(bw).sort((a, c) => c[1] - a[1]).slice(0, 4); top.forEach(t => BW += t[1]); top.forEach((t, q) => { si[i * 4 + q] = +t[0]; sw[i * 4 + q] = t[1] / BW; });
  }
  const G = new THREE.BufferGeometry(); const A = (n, a, s) => G.setAttribute(n, new THREE.BufferAttribute(a, s));
  A('position', new Float32Array(P), 3); A('normal', nor, 3); A('color', col, 3); A('aRM', rm, 3); A('aFur', fur, 1); A('skinIndex', si, 4); A('skinWeight', sw, 4);
  G.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); G.computeBoundingSphere(); return G;
}

// 毛のある面だけを取り出し、層（シェル）として複製する
// 毛並みの層は「3つおき」の順に並べ、描画範囲を縮めるだけで間引けるようにする
const furs = []; export const setFurDetail = f => furs.forEach(([g, len, layers]) => g.setDrawRange(0, f >= 1 ? Infinity : len * Math.ceil(layers * f)));
export function furShells(g, layers, comb = [0, -.5, 0]) {
  const F = g.attributes.aFur, I = g.index.array, keep = [], map = new Map(), vs = [];
  for (let i = 0; i < I.length; i += 3) if (F.array[I[i]] > 0 && F.array[I[i + 1]] > 0 && F.array[I[i + 2]] > 0) for (let q = 0; q < 3; q++) { const v = I[i + q]; if (!map.has(v)) { map.set(v, vs.length); vs.push(v); } keep.push(map.get(v)); }
  const n = vs.length, G = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) { const s = a.itemSize, out = new a.array.constructor(n * layers * s); for (let l = 0; l < layers; l++) for (let i = 0; i < n; i++) for (let q = 0; q < s; q++) out[(l * n + i) * s + q] = a.array[vs[i] * s + q]; G.setAttribute(name, new THREE.BufferAttribute(out, s)); }
  const sh = new Float32Array(n * layers), cb = new Float32Array(n * layers * 3), idx = new Uint32Array(keep.length * layers);
  const cf = typeof comb === 'function' ? comb : () => comb, pa = g.attributes.position.array;
  const order = []; for (let k = 0; k < 3; k++) for (let l = layers - 1 - k; l >= 0; l -= 3) order.push(l);
  for (let l = 0; l < layers; l++) { for (let i = 0; i < n; i++) { sh[l * n + i] = (l + 1) / layers; cb.set(cf(pa[vs[i] * 3], pa[vs[i] * 3 + 1], pa[vs[i] * 3 + 2]), (l * n + i) * 3); } const at = order.indexOf(l); for (let i = 0; i < keep.length; i++) idx[at * keep.length + i] = keep[i] + l * n; }
  G.setAttribute('aShell', new THREE.BufferAttribute(sh, 1)); G.setAttribute('aComb', new THREE.BufferAttribute(cb, 3)); G.setIndex(new THREE.BufferAttribute(idx, 1)); furs.push([G, keep.length, layers]); return G;
}
