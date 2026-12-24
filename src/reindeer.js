// トナカイ
import * as THREE from 'three';
import { S, meshSDF, furShells } from './sdf.js';
import { mat } from './materials.js';
import { Batch, makeRig } from './build.js';
import { srgb } from './util.js';
const BR = srgb(0x7a4a2a), BR2 = srgb(0x5b3520), CR = srgb(0xe6d3b8), HF = srgb(0x1c130e), AN = srgb(0xc9a87c);
const defs = [['body', -1, [0, 1.05, 0]], ['chest', 0, [0, 1.08, .3]], ['neck', 1, [0, 1.18, .48]], ['head', 2, [0, 1.62, .70]]];
for (const [n, x, zU, zM, zH] of [['FL', .13, .4, .43, .40], ['FR', -.13, .4, .43, .40], ['BL', .13, -.42, -.52, -.46], ['BR', -.13, -.42, -.52, -.46]]) { const f = n[0] === 'F', i = defs.length; defs.push(['u' + n, f ? 1 : 0, [x, .92, zU]], ['l' + n, i, [x, .55, zM]], ['h' + n, i + 1, [x, .2, zH]]); }
defs.push(['tail', 0, [0, 1.15, -.56]], ['earL', 3, [.09, 1.71, .64]], ['earR', 3, [-.09, 1.71, .64]]);
const ix = n => defs.findIndex(d => d[0] === n);
let g;
function geos() {
  if (g) return g; const P = [], a = (f, c, b, o = {}) => P.push({ f, c, b: ix(b), k: .06, fur: .024, bs: .05, rm: [.85, 0], cs: .02, ...o });
  a(S.ell([0, 1.05, -.02], [.205, .225, .47]), BR, 'body'); a(S.ell([0, 1.07, .33], [.195, .25, .23]), BR, 'chest', { k: .1 }); a(S.ell([0, 1.08, -.36], [.2, .22, .21]), BR, 'body', { k: .1 });
  a(S.ell([0, .93, -.02], [.15, .13, .36]), CR, 'body', { k: .04 });
  a(S.cap([0, 1.17, .44], [0, 1.60, .65], .150, .10), BR, 'neck', { k: .1 }); a(S.ell([0, 1.10, .52], [.12, .2, .10], [-.35, 0, 0]), CR, 'chest', { k: .07, fur: .06 }); a(S.cap([0, 1.25, .60], [0, 1.48, .70], .085, .06), CR, 'neck', { k: .06, fur: .05 });
  a(S.ell([0, 1.66, .70], [.115, .12, .135]), BR, 'head', { k: .06, fur: .016 }); a(S.cap([0, 1.625, .78], [0, 1.555, .97], .09, .066), BR, 'head', { k: .06, fur: .010 }); a(S.ell([0, 1.545, .985], [.07, .06, .062]), CR, 'head', { k: .03, fur: .006 });
  for (const s of [1, -1]) { const e = s > 0 ? 'earL' : 'earR'; a(S.ell([s * .165, 1.715, .62], [.105, .046, .026], [0, s * .35, s * .22]), BR, e, { k: .03, bs: .02, fur: .014 });
    a(S.ell([s * .072, 1.685, .785], [.034, .036, .026]), BR2, 'head', { k: .02, fur: .004 });
    const an = (p, q, r1, r2) => a(S.cap(p, q, r1, r2), AN, 'head', { k: .02, fur: 0, bs: .01, rm: [.55, 0], cs: .006 }), X = (x, y, z) => [s * x, y, z];
    an(X(.05, 1.75, .66), X(.13, 1.92, .57), .024, .022); an(X(.13, 1.92, .57), X(.25, 2.08, .55), .022, .019); an(X(.25, 2.08, .55), X(.27, 2.27, .63), .019, .009);
    an(X(.13, 1.92, .57), X(.12, 1.99, .76), .018, .008); an(X(.25, 2.08, .55), X(.39, 2.19, .55), .017, .008); an(X(.2, 2.02, .555), X(.17, 2.18, .49), .016, .008); an(X(.265, 2.19, .6), X(.36, 2.33, .60), .013, .007); }
  for (const [n, x, zU, zM, zH] of [['FL', .13, .4, .43, .40], ['FR', -.13, .4, .43, .40], ['BL', .13, -.42, -.52, -.46], ['BR', -.13, -.42, -.52, -.46]]) { const f = n[0] === 'F';
    a(S.cap([x * .9, .98, zU], [x, .57, zM], f ? .1 : .135, .052), BR, 'u' + n, { k: .08, bs: .03 }); a(S.cap([x, .56, zM], [x, .22, zH], .05, .037), BR2, 'l' + n, { k: .03, bs: .02, fur: .012 }); a(S.cap([x, .23, zH], [x, .13, zH + .02], .042, .045), CR, 'h' + n, { k: .02, bs: .015, fur: .02 }); a(S.cap([x, .09, zH + .03], [x, .045, zH + .045], .042, .054), HF, 'h' + n, { k: .008, bs: .015, fur: 0, rm: [.3, 0], cs: .004 }); }
  a(S.cap([0, 1.16, -.55], [0, 1.10, -.66], .06, .035), CR, 'tail', { k: .04, fur: .045 });
  const body = meshSDF(P, { min: [-.5, -.03, -.78], max: [.5, 2.42, 1.12], cell: .0165 });
  return g = { body, hi: furShells(body, 14, [0, -.25, -.65]), lo: furShells(body, 6, [0, -.25, -.65]) };
}
let M;
export function makeDeer(red = false, hi = false) {
  const G = geos(), rig = makeRig(defs), { B, attach, skin } = rig, o = new THREE.Group();
  M = M || { b: mat({ vc: 1, rm: 1, village: 1 }), f: mat({ vc: 1, rm: 1, fur: 1, local: 1, furDens: 190, village: 1, env: 1.2 }), eye: mat({ color: 0x0a0503, rough: .06, clearcoat: 1, emissive: 0x000000, local: 1, emis_: `{ vec3 n=normalize(vLP); if(length(n.xy-vec2(-.1,.4))<.17&&n.z>-.3) totalEmissiveRadiance+=vec3(.7); }` }), g: mat({ vc: 1, rm: 1, village: 1 }) };
  o.add(rig.bones[0], skin(G.body, M.b)); const f = skin(hi ? G.hi : G.lo, M.f); f.castShadow = false; o.add(f);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.037, 20, 16), M.eye); attach('head', e, [s * .083, 1.685, .79], [0, s * .75, 0]); }
  const noseMat = new THREE.MeshStandardMaterial({ color: red ? 0xff1408 : 0x120a08, roughness: .15, emissive: red ? 0xff1205 : 0, emissiveIntensity: 0 });
  attach('head', new THREE.Mesh(new THREE.SphereGeometry(red ? .046 : .034, 20, 16), noseMat), [0, 1.565, 1.045]);
  // 馬具と鈴
  const h = new Batch(), gold = 0xe6b040, R = 0xa81016, L = 0x8c1015; const gm = { rough: .2, metal: 1 };
  h.add(new THREE.TorusGeometry(.232, .024, 8, 36), R, { rough: .5 }, new THREE.Matrix4().makeRotationX(.0).setPosition(0, 1.075, .17).scale(new THREE.Vector3(1.03, 1.17, 1.6)));
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .36; h.sph(.028, [Math.cos(a) * .268, 1.075 + Math.sin(a) * .30, .17], gold, gm); }
  const hm = h.mesh(M.g), cb = B.body.userData.bind; hm.position.set(-cb.x, -cb.y, -cb.z); B.body.add(hm);
  const c = new Batch(); c.add(new THREE.TorusGeometry(.182, .022, 8, 32), L, { rough: .5 }, new THREE.Matrix4().makeRotationX(-1.116).setPosition(0, 1.30, .515)); c.sph(.05, [0, 1.20, .70], gold, gm);
  const cm = c.mesh(M.g), nb = B.neck.userData.bind; cm.position.set(-nb.x, -nb.y, -nb.z); B.neck.add(cm);
  const D = { obj: o, ...rig, noseMat, f };
  D.reset = () => rig.bones.forEach(k => { k.rotation.set(0, 0, 0); k.position.copy(k.userData.p0); });
  // 駆け足: ph は周期(0-1)、amp は大きさ
  D.gallop = (ph, amp = 1) => { D.reset(); const w = ph * Math.PI * 2, s = Math.sin, c = Math.cos;
    for (const [n, off] of [['FL', 0], ['FR', .55], ['BL', 3.3], ['BR', 3.85]]) { const f = n[0] === 'F', q = w + off; B['u' + n].rotation.x = (-s(q) * .72 - (f ? .18 : -.12)) * amp; B['l' + n].rotation.x = (f ? (.55 + .75 * c(q)) : (.35 + .55 * c(q))) * amp * (f ? 1 : 1); B['h' + n].rotation.x = (.4 + .5 * c(q + .5)) * amp; }
    B.body.rotation.x = s(w + .7) * .075 * amp; B.body.position.y += s(w) * .06 * amp; B.chest.rotation.x = -s(w + 1.) * .06 * amp; B.neck.rotation.x = (.1 + s(w + 1.6) * .11) * amp; B.head.rotation.x = (-.05 - s(w + 1.9) * .10) * amp; B.tail.rotation.x = -.5 * amp + s(w * 2) * .2 * amp; B.earL.rotation.z = -.3 * amp; B.earR.rotation.z = .3 * amp; B.earL.rotation.y = -.5 * amp; B.earR.rotation.y = .5 * amp; };
  D.idle = (t, ph) => { D.reset(); const s = Math.sin; B.neck.rotation.x = s(t * .9 + ph) * .05; B.neck.rotation.y = s(t * .5 + ph * 3) * .16; B.head.rotation.x = s(t * .7 + ph * 2) * .08; B.head.rotation.y = s(t * .43 + ph) * .18; B.earL.rotation.y = Math.pow(Math.max(0, s(t * 2.1 + ph * 5)), 8) * .7; B.earR.rotation.y = -Math.pow(Math.max(0, s(t * 1.7 + ph * 4)), 8) * .7; B.chest.scale.set(1, 1 + s(t * 2 + ph) * .012, 1); const p = Math.max(0, s(t * 1.3 + ph * 7)) ** 6; B.uFR.rotation.x = -p * .5; B.lFR.rotation.x = p * .9; B.tail.rotation.y = s(t * 6 + ph) * .25 * Math.max(0, s(t * .8 + ph)); };
  D.reset(); return D;
}
