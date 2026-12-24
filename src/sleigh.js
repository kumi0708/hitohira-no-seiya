// ソリ・手綱・隊列
import * as THREE from 'three';
import { mat } from './materials.js';
import { Batch, mtx } from './build.js';
import { S, meshSDF } from './sdf.js';
import { makeSanta } from './santa.js';
import { makeDeer } from './reindeer.js';
import { srgb, noise3, rng } from './util.js';
const T = THREE;
export function gift(b, w, h, d, p, c1, c2, r = [0, 0, 0]) { // リボン付きの箱
  const save = b.m.clone(); b.m = b.m.clone().multiply(mtx(p, r)); const o = { rough: .45, bevel: Math.min(w, h, d) * .06 };
  b.box(w, h, d, [0, h / 2, 0], c1, o).box(w * 1.05, h * .2, d * 1.05, [0, h * .9, 0], c1, o); const rb = { rough: .25, metal: .35 };
  b.box(w * .17, h * 1.03, d * 1.07, [0, h * .505, 0], c2, rb).box(w * 1.07, h * 1.03, d * .17, [0, h * .505, 0], c2, rb); const s = Math.min(w, d);
  for (const a of [-1, 1]) b.add(new T.TorusGeometry(s * .16, s * .045, 6, 16), c2, rb, mtx([a * s * .15, h * 1.02 + s * .12, 0], [0, 0, a * -.5], [1, .8, 1.6])); b.sph(s * .07, [0, h * 1.03 + s * .04, 0], c2, rb); b.m = save;
}
export function makeSleigh() {
  const o = new T.Group(), b = new Batch(), RED = 0xa30d14, GOLD = 0xe2ab3e, gm = { rough: .22, metal: 1 }, lac = { rough: .22 };
  const pr = new T.Shape(); pr.moveTo(-.86, .42); pr.lineTo(.62, .42); pr.bezierCurveTo(1.0, .42, 1.28, .62, 1.30, .98); pr.bezierCurveTo(1.31, 1.18, 1.12, 1.22, 1.08, 1.08); pr.bezierCurveTo(1.0, .86, .6, .80, .25, .80); pr.bezierCurveTo(-.25, .80, -.4, 1.05, -.62, 1.34); pr.bezierCurveTo(-.78, 1.55, -1.12, 1.58, -1.14, 1.42); pr.bezierCurveTo(-1.16, 1.0, -1.1, .42, -.86, .42);
  const side = new T.ExtrudeGeometry(pr, { depth: .05, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 3, curveSegments: 24 });
  const toZ = x => new T.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x, 0, 0); // 形状XY→世界ZY
  const q = pr.getSpacedPoints(120);
  for (const s of [1, -1]) { b.add(side, RED, lac, toZ(s * .56 + .025)); b.tube(q.map(p => [s * .605, p.y, p.x]), .017, GOLD, { ...gm, closed: true, n: 240 });
    const sw = (cx, cy, k, f) => { const P = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 7.5, r = k * (1 - i / 30); P.push([s * .602, cy + Math.sin(a) * r, cx + f * Math.cos(a) * r]); } b.tube(P, .009, GOLD, { ...gm, n: 90, seg: 6 }); };
    sw(-.75, .95, .2, 1); sw(-.2, .62, .12, -1); sw(.25, .61, .12, 1); sw(.85, .72, .17, -1);
    b.tube([[s * .5, .09, -1.35], [s * .5, .07, -.9], [s * .5, .07, .4], [s * .5, .08, 1.1], [s * .5, .2, 1.58], [s * .5, .52, 1.78], [s * .5, .78, 1.62], [s * .5, .74, 1.42], [s * .5, .62, 1.46]], .027, GOLD, { ...gm, n: 90 });
    for (const z of [-.7, -.05, .6]) { b.tube([[s * .5, .08, z - .12], [s * .5, .26, z], [s * .52, .44, z + .02]], .018, GOLD, gm); b.tube([[s * .5, .08, z + .14], [s * .5, .26, z + .02], [s * .52, .44, z + .02]], .018, GOLD, gm); }
    b.cyl(.012, .012, .3, [s * .66, 1.16, 1.12], GOLD, gm, [0, 0, 0]); b.cyl(.05, .06, .025, [s * .66, 1.32, 1.12], GOLD, gm); b.cyl(.012, .05, .05, [s * .66, 1.5, 1.12], GOLD, gm); for (let i = 0; i < 4; i++) b.cyl(.005, .005, .14, [s * .66 + Math.cos(i * 1.57 + .78) * .045, 1.4, 1.12 + Math.sin(i * 1.57 + .78) * .045], GOLD, gm);
    b.tube([[s * .58, 1.05, 1.18], [s * .66, 1.02, 1.12]], .012, GOLD, gm); }
  // 前・床・背の板
  const strip = (pts, c, off = 0) => { const n = pts.length, P = [], N = [], I = []; for (let i = 0; i < n; i++) for (const x of [-.55, .55]) { P.push(x, pts[i][1] + off, pts[i][0]); } for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); b.add(g, c, lac); const h = g.clone(); h.setIndex(I.map((_, i) => I[i - i % 3 + 2 - i % 3])); h.computeVertexNormals(); b.add(h, c, lac); };
  const outer = pr.getPoints(24).map(p => [p.x, p.y]); const cut = outer.findIndex(p => p[1] > 1.15); strip(outer.slice(0, cut + 6), 0x7e0a10); strip(outer.slice(-26).concat([outer[0]]), 0x7e0a10);
  b.box(1.08, .16, .5, [0, .66, -.22], 0x4a0c10, { rough: .9, bevel: .05 }); b.box(1.08, .52, .13, [0, .98, -.52], 0x5a0e13, { rough: .9, bevel: .05 }, [-.28, 0, 0]);
  const m = b.mesh(mat({ vc: 1, rm: 1, clearcoat: .7, village: 1 })); o.add(m);
  // ランタンの火
  const lb = new Batch(); for (const s of [1, -1]) lb.sph(.034, [s * .66, 1.39, 1.12], [1, .55, .18], { em: 14 }, [1, 1.5, 1]); o.add(lb.mesh(mat({ vc: 1, rm: 1 })));
  // 袋とプレゼント
  const cl = srgb(0x7a4a22), cl2 = srgb(0x8f1a1c); const fold = f => (x, y, z) => { const a = Math.atan2(z + .82, x); return f(x, y, z) + Math.sin(a * 9 + y * 3) * .014 * Math.max(0, Math.min(1, (y - .9) * 2.2)) + noise3(x * 6, y * 6, z * 6) * .02; };
  const bag = meshSDF([{ f: fold(S.ell([0, 1.0, -.86], [.47, .45, .33])), c: cl, k: .1, rm: [.95, 0] }, { f: fold(S.cap([0, 1.3, -.84], [.03, 1.56, -.80], .27, .13)), c: cl, k: .16, rm: [.95, 0] }, { f: S.tor([.03, 1.56, -.8], .13, .024, [.1, 0, .1]), c: srgb(0xd9a441), k: .01, rm: [.6, 0] }, { f: fold(S.cap([.03, 1.6, -.8], [.05, 1.74, -.79], .1, .21)), c: cl, k: .05, rm: [.95, 0] }], { min: [-.62, .4, -1.4], max: [.62, 2.02, -.38], cell: .021 });
  const bm = new T.Mesh(bag, mat({ vc: 1, rm: 1, village: 1, local: 1, normal_: `{ vec3 q=vLP*vec3(170.); float a=sin(q.x)*sin(q.y)*sin(q.z*.9); normal=normalize(normal+vec3(dFdx(a),dFdy(a),0.)*.22); }` })); bm.castShadow = bm.receiveShadow = true; o.add(bm);
  const gb = new Batch(); gift(gb, .3, .24, .28, [.33, 1.36, -.72], 0x176b3a, 0xf0c24a, [.2, .5, -.2]); gift(gb, .24, .3, .24, [-.36, 1.33, -.76], 0x2352a8, 0xf2f2f2, [.1, .3, .22]); gift(gb, .2, .2, .2, [-.13, 1.74, -.82], 0xc22026, 0xf0c24a, [.3, .2, .2]); gift(gb, .19, .24, .19, [.17, 1.73, -.80], 0x6d2a8c, 0xf0c24a, [-.2, .7, -.25]);
  o.add(gb.mesh(mat({ vc: 1, rm: 1, village: 1 }))); return o;
}
// 隊列: 先頭1頭 + 4組8頭。pathFn(s) は経路距離 s の位置と姿勢を返す
export function makeTeam() {
  const g = new T.Group(), sl = new T.Group(), sleigh = makeSleigh(), santa = makeSanta(); sl.add(sleigh, santa.obj); g.add(sl); santa.obj.position.set(0, .2, -.08); santa.sit();
  const deer = [], slots = [[0, 10.9]]; for (let r = 0; r < 4; r++) for (const s of [1, -1]) slots.push([s * .52, 9.0 - r * 1.95]);
  slots.forEach(([x, z], i) => { const h = new T.Group(), d = makeDeer(i === 0, i < 5); h.add(d.obj); g.add(h); deer.push({ ...d, h, x, z, ph: (i * .37) % 1 }); });
  const nR = 46, rs = 6, ropes = []; const rm = new T.MeshStandardMaterial({ color: 0x5a1512, roughness: .5 });
  for (let k = 0; k < 4; k++) { const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(nR * rs * 3), 3)); geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(nR * rs * 3), 3)); const I = []; for (let i = 0; i < nR - 1; i++) for (let j = 0; j < rs; j++) { const a = i * rs + j, b = i * rs + (j + 1) % rs; I.push(a, a + rs, b, b, a + rs, b + rs); } geo.setIndex(I); const m = new T.Mesh(geo, rm); m.frustumCulled = false; m.castShadow = true; g.add(m); ropes.push(m); }
  const A = new T.Vector3(), Bv = new T.Vector3(), C = new T.Vector3(), up = new T.Vector3(0, 1, 0), t = new T.Vector3(), n = new T.Vector3(), bi = new T.Vector3();
  const rope = (m, pts, sag, r) => { const P = m.geometry.attributes.position, N = m.geometry.attributes.normal, seg = pts.length - 1, L = []; for (let i = 0; i < nR; i++) { const u = i / (nR - 1) * seg, k = Math.min(seg - 1, Math.floor(u)), f = u - k; const v = pts[k].clone().lerp(pts[k + 1], f); v.y -= sag * 4 * f * (1 - f) * (k === 0 ? 1.6 : 1); L.push(v); }
    for (let i = 0; i < nR; i++) { t.subVectors(L[Math.min(nR - 1, i + 1)], L[Math.max(0, i - 1)]).normalize(); bi.crossVectors(t, up).normalize(); n.crossVectors(bi, t); for (let j = 0; j < rs; j++) { const a = j / rs * 6.2832, c = Math.cos(a), s = Math.sin(a), x = bi.x * c + n.x * s, y = bi.y * c + n.y * s, z = bi.z * c + n.z * s; P.setXYZ(i * rs + j, L[i].x + x * r, L[i].y + y * r, L[i].z + z * r); N.setXYZ(i * rs + j, x, y, z); } } P.needsUpdate = N.needsUpdate = true; };
  const team = { obj: g, sl, santa, deer };
  // place(s)-> {p:Vector3, q:Quaternion}
  team.pose = (place, t, { gait = 1, freq = 2.2, reins = true, oneHand = false } = {}) => {
    const a = place(0); sl.position.copy(a.p); sl.quaternion.copy(a.q);
    deer.forEach((d, i) => { const e = place(d.z); d.h.position.copy(e.p).addScaledVector(C.set(1, 0, 0).applyQuaternion(e.q), d.x); d.h.quaternion.copy(e.q); if (gait > 0) d.gallop(t * freq + d.ph, gait); else d.idle(t, i * 1.7); });
    if (reins) { g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(); const hand = k => santa.B['hand' + k].localToWorld(new T.Vector3(0, -.05, .04)).applyMatrix4(inv);
      for (const [k, s] of [[0, 1], [1, -1]]) { const P = [hand(s > 0 || oneHand ? 'L' : 'R')], P2 = [sl.localToWorld(new T.Vector3(s * .5, .5, 1.6)).applyMatrix4(inv)]; for (let r = 3; r >= 0; r--) { const d = deer[1 + r * 2 + (s > 0 ? 0 : 1)]; const w = d.B.body.localToWorld(new T.Vector3(s * .2, .2, .2)).applyMatrix4(inv); P.push(w); P2.push(d.B.body.localToWorld(new T.Vector3(s * .25, -.02, .16)).applyMatrix4(inv)); } const l = deer[0]; P.push(l.B.body.localToWorld(new T.Vector3(s * .2, .2, .2)).applyMatrix4(inv)); P2.push(l.B.body.localToWorld(new T.Vector3(s * .25, -.02, .16)).applyMatrix4(inv)); rope(ropes[k], P, .09, .011); rope(ropes[k + 2], P2, .06, .014); } }
  };
  return team;
}
