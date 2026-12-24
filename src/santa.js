// サンタクロース（SDF造形＋骨格＋毛並み）
import * as THREE from 'three';
import { S, meshSDF, furShells } from './sdf.js';
import { mat } from './materials.js';
import { Batch, makeRig } from './build.js';
import { srgb, noise3 } from './util.js';
const RED = srgb(0xb80f14), RED2 = srgb(0xa00c12), WHITE = srgb(0xf6f1ea), SKIN = srgb(0xf0b592), PINK = srgb(0xe8705c), NOSE = srgb(0xe2604f), BLACK = srgb(0x15120f), GLOVE = srgb(0x1f4a30);
const defs = [['root', -1, [0, 0, 0]], ['hips', 0, [0, .66, 0]], ['spine', 1, [0, .88, 0]], ['chest', 2, [0, 1.12, 0]], ['neck', 3, [0, 1.36, 0]], ['head', 4, [0, 1.46, .02]],
  ['armL', 3, [.32, 1.23, 0]], ['foreL', 6, [.56, 1.08, .02]], ['handL', 7, [.77, .93, .07]], ['armR', 3, [-.32, 1.23, 0]], ['foreR', 9, [-.56, 1.08, .02]], ['handR', 10, [-.77, .93, .07]],
  ['legL', 1, [.16, .6, 0]], ['shinL', 12, [.17, .34, .02]], ['footL', 13, [.175, .1, .03]], ['legR', 1, [-.16, .6, 0]], ['shinR', 15, [-.17, .34, .02]], ['footR', 16, [-.175, .1, .03]],
  ['hat1', 5, [0, 1.84, -.02]], ['hat2', 18, [.06, 1.99, -.07]], ['hat3', 19, [.18, 2.02, -.11]], ['beard', 5, [0, 1.47, .12]]];
let cache;
function geos() {
  if (cache) return cache;
  const P = [], add = (f, c, b, o = {}) => P.push({ f, c, b, k: .05, ...o });
  // --- 胴体 ---
  add(S.ell([0, .86, .05], [.42, .40, .40]), RED, 2, { bw: [[1, .35], [2, .65]], rm: [.88, 0] });
  add(S.ell([0, 1.14, .01], [.345, .30, .29]), RED, 3, { k: .12, rm: [.88, 0] });
  for (const s of [1, -1]) { const L = s > 0; const [a, f, h, l, sh, ft] = L ? [6, 7, 8, 12, 13, 14] : [9, 10, 11, 15, 16, 17];
    add(S.cap([s * .3, 1.25, 0], [s * .55, 1.085, .02], .125, .108), RED, a, { k: .09, bs: .03, rm: [.88, 0] });
    add(S.cap([s * .56, 1.08, .02], [s * .72, .965, .055], .108, .094), RED, f, { k: .03, bs: .025, rm: [.88, 0] });
    add(S.cap([s * .695, .983, .05], [s * .728, .960, .057], .108, .108), WHITE, f, { k: .01, fur: .035, bs: .02 });
    add(S.cap([s * .775, .925, .068], [s * .835, .88, .08], .074, .07), GLOVE, h, { k: .03, bs: .012, rm: [.7, 0] });
    add(S.cap([s * .79, .915, .125], [s * .845, .895, .165], .030, .026), GLOVE, h, { k: .03, bs: .012, rm: [.7, 0] });
    add(S.cap([s * .84, .875, .08], [s * .895, .83, .095], .062, .046), GLOVE, h, { k: .03, bs: .012, rm: [.7, 0] });
    add(S.cap([s * .16, .62, .02], [s * .17, .36, .02], .15, .125), RED2, l, { k: .04, bs: .04, rm: [.9, 0] });
    add(S.cap([s * .17, .36, .02], [s * .175, .12, .02], .12, .105), BLACK, sh, { k: .015, bs: .03, rm: [.28, 0] });
    add(S.ell([s * .18, .085, .1], [.105, .085, .19]), BLACK, ft, { k: .05, bs: .02, rm: [.26, 0] });
    add((x, y, z) => Math.max(S.ell([s * .18, .03, .098], [.112, .2, .2])(x, y, z), y - .034, -y), srgb(0x0a0807), ft, { k: .004, bs: .02, rm: [.6, 0] });
    add(S.tor([s * .17, .365, .02], .118, .036, null), WHITE, sh, { k: .01, fur: .03, bs: .02 });
  }
  add(S.tor([0, .56, .04], .355, .052, null, [1.03, .98]), WHITE, 1, { k: .012, fur: .042, bs: .06 });
  // 前立て・襟・ベルト
  const belly = S.ell([0, .86, .05], [.42, .40, .40]), chest = S.ell([0, 1.14, .01], [.345, .30, .29]);
  const torso = (x, y, z) => { const a = belly(x, y, z), b = chest(x, y, z), h = Math.max(.12 - Math.abs(a - b), 0) / .12; return Math.min(a, b) - h * h * .03; };
  add((x, y, z) => Math.max(torso(x, y, z) - .02, Math.abs(x) - .055, -z, y - 1.4, .56 - y), WHITE, 2, { k: .012, fur: .038, bw: [[1, .2], [2, .5], [3, .3]] });
  add((x, y, z) => Math.max(torso(x, y, z) - .032, Math.abs(y - .80 - z * .03) - .055), BLACK, 2, { k: .004, rm: [.32, 0], cs: .003, bw: [[1, .35], [2, .65]] });
  add(S.tor([0, 1.375, .03], .17, .062, [.12, 0, 0]), WHITE, 3, { k: .02, fur: .045 });
  const body = meshSDF(P, { min: [-1.0, -.03, -.5], max: [1.0, 1.55, .6], cell: .0135, cs: .005, disp: (x, y, z, d) => (y > .45 && y < 1.35 ? noise3(x * 7, y * 5, z * 7) * .006 + noise3(x * 15 + 3, y * 9, z * 15) * .003 : 0) });
  // --- 頭 ---
  const Q = [], h = (f, c, o = {}) => Q.push({ f, c, b: 5, k: .03, bs: .02, ...o });
  h(S.ell([0, 1.60, .025], [.178, .2, .182]), SKIN, { rm: [.52, 0] });
  h(S.ell([0, 1.56, .15], [.12, .075, .07]), SKIN, { k: .05, rm: [.52, 0] });
  for (const s of [1, -1]) {
    h(S.ell([s * .098, 1.567, .158], [.056, .048, .045]), PINK, { k: .04, cs: .02, rm: [.5, 0] });
    h(S.ell([s * .182, 1.60, .02], [.022, .045, .032]), PINK, { k: .02, rm: [.5, 0] });
    h(S.cap([s * .038, 1.708, .196], [s * .082, 1.716, .180], .013, .015), WHITE, { k: .008, fur: .019 }); h(S.cap([s * .082, 1.716, .180], [s * .128, 1.690, .142], .015, .008), WHITE, { k: .008, fur: .019 });
    h(S.cap([s * .172, 1.66, .045], [s * .15, 1.50, .11], .034, .05), WHITE, { k: .03, fur: .035, b: 5 });
    h(S.ell([s * .068, 1.633, .198], [.043, .040, .022]), SKIN, { op: 'sub', k: .02 });
    // 口ひげ
    h(S.cap([s * .012, 1.538, .238], [s * .08, 1.520, .222], .026, .034), WHITE, { k: .02, fur: .02 });
    h(S.cap([s * .08, 1.520, .222], [s * .165, 1.548, .165], .033, .008), WHITE, { k: .02, fur: .018 });
  }
  h(S.ell([0, 1.585, .238], [.038, .034, .036]), NOSE, { k: .018, cs: .012, rm: [.38, 0] });
  // あごひげ: 流れる溝をもつ房
  const beard = (f) => (x, y, z) => { const a = Math.atan2(x, z + .02), w = Math.sin(a * 21 + Math.sin(y * 19 + x * 9) * 1.5) * .0065 + Math.sin(a * 43 - y * 26) * .0028; return f(x, y, z) - (z > .02 && y < 1.53 ? w : 0); };
  h(beard(S.ell([0, 1.455, .12], [.172, .095, .11])), WHITE, { fur: .034, k: .04, bw: [[5, .7], [21, .3]] });
  h(beard(S.ell([0, 1.36, .165], [.165, .14, .095])), WHITE, { fur: .042, k: .06, b: 21 });
  h(beard(S.ell([0, 1.23, .195], [.105, .135, .072])), WHITE, { fur: .046, k: .07, b: 21 });
  h(beard(S.cap([0, 1.16, .20], [.012, 1.07, .215], .05, .012)), WHITE, { fur: .04, k: .06, b: 21 });
  h((x, y, z) => S.ell([0, 1.484, .232], [.062, .017, .036])(x, y - x * x * 7, z), srgb(0x5a1212), { op: 'paint', cs: .002, rm: [.35, 0] });
  // 帽子
  h(S.tor([0, 1.765, .004], .170, .044, [-.2, 0, 0]), WHITE, { k: .012, fur: .036 });
  h(S.cap([0, 1.76, 0], [0, 1.87, -.025], .178, .135), RED, { k: .02, rm: [.88, 0], bw: [[5, .8], [18, .2]] });
  h(S.cap([0, 1.87, -.025], [.06, 1.99, -.07], .135, .092), RED, { k: .03, b: 18, bs: .04, rm: [.88, 0] });
  h(S.cap([.06, 1.99, -.07], [.18, 2.02, -.11], .09, .06), RED, { k: .04, b: 19, bs: .03, rm: [.88, 0] });
  h(S.cap([.18, 2.02, -.11], [.265, 1.93, -.12], .058, .036), RED, { k: .03, b: 20, bs: .03, rm: [.88, 0] });
  h(S.ell([.295, 1.865, -.12], .056), WHITE, { k: .008, b: 20, fur: .04 });
  const head = meshSDF(Q, { min: [-.32, 1.0, -.28], max: [.42, 2.14, .36], cell: .0078, cs: .004, disp: (x, y, z) => (y > 1.8 ? noise3(x * 14, y * 14, z * 14) * .004 : 0) });
  const comb = (x, y, z) => y > 1.6 ? [x * 2, -.2, 0] : y > 1.5 && z > .15 ? [Math.sign(x) * .9, -.25, 0] : [x * -.6, -1.1, .1];
  return cache = { body, head, bodyFur: furShells(body, 14, [0, -.35, 0]), headFur: furShells(head, 18, comb) };
}
let M;
export function makeSanta() {
  const g = geos(), rig = makeRig(defs), { B, attach, skin } = rig;
  M = M || { cloth: mat({ vc: 1, rm: 1, sheen: .5, sheenColor: 0xff8a7a, local: 1, village: 1,
      normal_: `if(vRM.x>.85){ vec3 q=vLP*150.; float a=n3(q),b=n3(q+vec3(1.,0.,0.)),c=n3(q+vec3(0.,1.,0.)); normal=normalize(normal+(vec3(a-b,a-c,0.))*.16); }` }),
    fur: mat({ vc: 1, rm: 1, fur: 1, local: 1, furDens: 330, village: 1, env: 1.25 }),
    furHead: mat({ vc: 1, rm: 1, fur: 1, local: 1, furDens: 430, village: 1, env: 1.25, furDark: .62 }) };
  const o = new THREE.Group(); o.add(rig.bones[0], skin(g.body, M.cloth), skin(g.head, M.cloth));
  const f1 = skin(g.bodyFur, M.fur), f2 = skin(g.headFur, M.furHead); f1.castShadow = f2.castShadow = false; o.add(f1, f2);
  // 目・まぶた
  const eyeMat = mat({ rough: .12, clearcoat: 1, local: 1, village: 1, color_: `{ vec3 n=normalize(vLP); float r=length(n.xy)*step(0.,n.z)+step(n.z,0.)*2.; vec3 ir=mix(vec3(.10,.28,.42),vec3(.03,.09,.18),smoothstep(.25,.5,r)); ir*=.7+.6*n3(vec3(atan(n.y,n.x)*7.,r*3.,1.)); diffuseColor.rgb=r<.29?vec3(.004):r<.56?ir:vec3(.86,.85,.83); }`,
    emis_: `{ vec3 n=normalize(vLP); if(length(n.xy-vec2(-.22,.26))<.12&&n.z>0.) totalEmissiveRadiance+=vec3(.55); }` });
  const lidMat = mat({ color: 0xe9a784, rough: .55, village: 1 }); const eyes = [], lids = [], low = [];
  for (const s of [1, -1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(.0400, 32, 24), eyeMat); attach('head', e, [s * .068, 1.634, .166]); eyes.push(e);
    const l = new THREE.Mesh(new THREE.SphereGeometry(.0424, 24, 12, 0, 6.2832, 0, Math.PI / 2), lidMat); attach('head', l, [s * .068, 1.634, .165]); lids.push(l);
    const w = new THREE.Mesh(new THREE.SphereGeometry(.0424, 24, 12, 0, 6.2832, 0, Math.PI / 2), lidMat); attach('head', w, [s * .068, 1.634, .165]); low.push(w);
  }
  // 眼鏡・バックル
  const gold = mat({ vc: 1, rm: 1, village: 1 }); const b = new Batch(), G = 0xe0a83a, gm = { rough: .22, metal: 1 };
  for (const s of [1, -1]) { b.tor(.053, .0036, [s * .070, 1.612, .226], G, { ...gm, seg: 40 }, [-.12, s * .16, 0]); b.tube([[s * .116, 1.62, .215], [s * .165, 1.635, .13], [s * .18, 1.635, .03]], .003, G, gm); }
  b.tube([[-.026, 1.62, .236], [0, 1.628, .243], [.026, 1.62, .236]], .0036, G, gm);
  const gl = b.mesh(gold); const hb = B.head.userData.bind; gl.position.set(-hb.x, -hb.y, -hb.z); B.head.add(gl);
  const bk = new Batch(); for (const [w, h, x, y] of [[.17, .026, 0, .062], [.17, .026, 0, -.062], [.026, .15, .072, 0], [.026, .15, -.072, 0], [.085, .014, .03, 0]]) bk.box(w, h, .026, [x, y, 0], G, { ...gm, bevel: .006 });
  attach('spine', bk.mesh(gold), [0, .815, .487], [-.02, 0, 0]);
  const R = { obj: o, ...rig, eyes, lids, low, fur: M.furHead.userData.u };
  const v = () => new THREE.Vector3(), t1 = v(), t2 = v(), t3 = v(), t4 = v(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  R.reset = () => { rig.bones.forEach(k => { k.rotation.set(0, 0, 0); k.position.copy(k.userData.p0); k.scale.set(1, 1, 1); }); R.blink(0); R.look(0, 0); };
  R.blink = (c, smile = .25) => { for (const i of [0, 1]) { const k = Array.isArray(c) ? c[i] : c; lids[i].rotation.set(-.60 + k * 1.63, 0, (i ? 1 : -1) * .12); low[i].rotation.set(Math.PI + .60 - smile * .55 - k * .30, 0, 0); } };
  R.look = (yaw, pitch) => eyes.forEach(e => e.rotation.set(-pitch, yaw, 0));
  // 腕のIK: 目標はワールド座標
  const len = k => { const a = B['arm' + k].userData.bind, b = B['fore' + k].userData.bind, c = B['hand' + k].userData.bind; return [t1.subVectors(b, a).clone(), t1.subVectors(c, b).clone()]; }; const LL = { L: len('L'), R: len('R') };
  R.reach = (k, target, pole = [k === 'L' ? .8 : -.8, -1, -.3], hand) => {
    B.chest.updateWorldMatrix(true, false); const tg = t1.copy(target); B.chest.worldToLocal(tg); const sh = B['arm' + k].position, [u0, f0] = LL[k], a = u0.length(), c = f0.length();
    const d = t2.subVectors(tg, sh); let L = Math.min(d.length(), (a + c) * .995); L = Math.max(L, Math.abs(a - c) + .02); d.normalize();
    const pl = t3.set(...pole); pl.addScaledVector(d, -pl.dot(d)).normalize(); const ca = (a * a + L * L - c * c) / (2 * a * L), sa = Math.sqrt(Math.max(0, 1 - ca * ca));
    const e = t4.copy(d).multiplyScalar(ca * a).addScaledVector(pl, sa * a); q1.setFromUnitVectors(u0.clone().normalize(), e.clone().normalize()); B['arm' + k].quaternion.copy(q1);
    const w = d.multiplyScalar(L).sub(e).normalize(); q2.setFromUnitVectors(f0.clone().normalize(), w); B['fore' + k].quaternion.copy(q1.clone().invert().multiply(q2));
    if (hand) B['hand' + k].quaternion.copy(q2.clone().invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...hand))));
  };
  R.sit = () => { for (const k of 'LR') { const s = k === 'L' ? 1 : -1; B['leg' + k].rotation.set(-1.35, s * .12, s * .1); B['shin' + k].rotation.set(1.2, 0, 0); } };
  R.reset(); return R;
}
