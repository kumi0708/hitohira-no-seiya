// 小さな部品を1メッシュに束ねるビルダー
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { srgb } from './util.js';
const T = THREE;
export const mtx = (p = [0, 0, 0], r = [0, 0, 0], s = 1) => new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s));
export class Batch {
  constructor() { this.g = []; this.m = new T.Matrix4(); }
  add(geo, color, { rough = .8, metal = 0, em = 0 } = {}, m) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    const n = g.attributes.position.count; if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
    const c = Array.isArray(color) ? color : srgb(color), C = new Float32Array(n * 3), R = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { C.set(c, i * 3); R[i * 3] = rough; R[i * 3 + 1] = metal; R[i * 3 + 2] = em; }
    g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('aRM', new T.BufferAttribute(R, 3));
    g.morphAttributes = {}; g.groups = [];
    if (m) g.applyMatrix4(m); g.applyMatrix4(this.m); this.g.push(g); return this;
  }
  box(w, h, d, p, color, o = {}, r) { return this.add(o.bevel ? new RoundedBoxGeometry(w, h, d, 2, o.bevel) : new T.BoxGeometry(w, h, d), color, o, mtx(p, r)); }
  cyl(r1, r2, h, p, color, o = {}, r) { return this.add(new T.CylinderGeometry(r1, r2, h, o.seg || 14), color, o, mtx(p, r)); }
  sph(r, p, color, o = {}, s = 1) { return this.add(new T.SphereGeometry(r, o.seg || 16, o.seg2 || 12), color, o, mtx(p, [0, 0, 0], s)); }
  tube(pts, r, color, o = {}, m) { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), !!o.closed, 'centripetal'); return this.add(new T.TubeGeometry(c, o.n || pts.length * 8, r, o.seg || 8, !!o.closed), color, o, m); }
  tor(R, r, p, color, o = {}, rot) { return this.add(new T.TorusGeometry(R, r, o.seg2 || 10, o.seg || 28, o.arc || Math.PI * 2), color, o, mtx(p, rot)); }
  mesh(material) { const m = new T.Mesh(mergeGeometries(this.g), material); m.castShadow = m.receiveShadow = true; this.g = []; return m; }
  geo() { const g = mergeGeometries(this.g); this.g = []; return g; }
}
// 骨格の生成: defs=[[名前, 親番号, [x,y,z]]...]
export function makeRig(defs) {
  const bones = defs.map(([n]) => { const b = new T.Bone(); b.name = n; return b; }), B = {};
  defs.forEach(([n, p, pos], i) => { B[n] = bones[i]; bones[i].userData.bind = new T.Vector3(...pos); if (p >= 0) { bones[p].add(bones[i]); const q = defs[p][2]; bones[i].position.set(pos[0] - q[0], pos[1] - q[1], pos[2] - q[2]); } else bones[i].position.set(...pos); bones[i].userData.p0 = bones[i].position.clone(); });
  bones[0].updateMatrixWorld(true); const skeleton = new T.Skeleton(bones);
  const attach = (name, obj, p, r) => { const b = B[name].userData.bind; obj.position.set(p[0] - b.x, p[1] - b.y, p[2] - b.z); if (r) obj.rotation.set(...r); B[name].add(obj); return obj; };
  const skin = (g, m) => { const s = new T.SkinnedMesh(g, m); s.bind(skeleton, new T.Matrix4()); s.frustumCulled = false; s.castShadow = s.receiveShadow = true; return s; };
  return { bones, B, skeleton, attach, skin };
}
