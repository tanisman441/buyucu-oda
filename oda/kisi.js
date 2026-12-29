// The students: Quaternius' CC0 hooded outfit, faces and hair on one skeleton, plus his animation library
// (models/kisi, assembled from three packs; see models/CREDITS.txt). Cloth takes the house colour, skin and hair are tinted.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const D = 'models/kisi/';
export const HEIGHT = { kiz: .93, erkek: .93 }; // scale of the ~1.75 m models in the castle
const SKIN = { acik: [1.6, 1.68, 1.78], bugday: [1.25, 1.18, 1.1], esmer: [.78, .66, .58], koyu: [.42, .33, .29] };

export async function students(houses, hairColour) {
  const gl = new GLTFLoader(), tl = new THREE.TextureLoader(), tex = async (n, colour) => { const t = await tl.loadAsync(D + n + '.webp'); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const [kiz, erkek, moves, cloth, clothN, clothA, skinK, skinE, skinKN, skinEN, eye, h1, h1n, h2, h2n] = await Promise.all([gl.loadAsync(D + 'kiz.glb'), gl.loadAsync(D + 'erkek.glb'), gl.loadAsync(D + 'hareket.glb'),
    tex('kiyafet_renk', 1), tex('kiyafet_normal'), tex('kiyafet_arm'), tex('kiz_ten', 1), tex('erkek_ten', 1), tex('kiz_normal'), tex('erkek_normal'), tex('goz', 1), tex('sac1_renk', 1), tex('sac1_normal'), tex('sac2_renk', 1), tex('sac2_normal')]);
  // losing at the table: the flinch was recorded standing, so hips and legs stay as they are when seated
  const clip = n => moves.animations.find(c => c.name === n), hit = clip('Hit_A'), sit = clip('Sit_Chair_Idle'), low = /^(root|pelvis|thigh|calf|foot|ball)/;
  hit.tracks = hit.tracks.filter(t => !low.test(t.name)).concat(sit.tracks.filter(t => low.test(t.name)).map(t => { const n = t.getValueSize(); return new t.constructor(t.name, [0, hit.duration], [...t.values.slice(0, n), ...t.values.slice(0, n)]); }));
  // the green cloth in each house's colour; leather, buckles and stitching keep theirs
  const cloths = {}, clothOf = k => cloths[k] ||= (() => {
    const im = cloth.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height), p = px.data, col = new THREE.Color(), hs = houses[k];
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], gr = p[i + 1], b = p[i + 2]; const top = Math.max(r, gr, b), low = Math.min(r, gr, b); if (gr < r * 1.12 || gr < b * 1.08 || top - low < top * .3) { if (gr > r && top - low < top * .3) p[i] = p[i + 1] = p[i + 2] = top * .85; continue; } // steel loses its green cast
      const l = (top + low) / 510, d = THREE.MathUtils.smoothstep(l, .08, .2); // dark trousers and sleeves, bright hood and tunic
      col.setHSL(hs.hue, THREE.MathUtils.lerp(.22, Math.min(.85, hs.sat), d), l * THREE.MathUtils.lerp(.9, k === 'porsuk' ? 1.25 : .85, d) + .015, THREE.LinearSRGBColorSpace);
      p[i] = col.r * 255; p[i + 1] = col.g * 255; p[i + 2] = col.b * 255;
    }
    g.putImageData(px, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, normalMap: clothN, aoMap: clothA, roughnessMap: clothA, metalnessMap: clothA, metalness: 1, side: THREE.DoubleSide });
  })();
  const eyeM = new THREE.MeshStandardMaterial({ map: eye, roughness: .25 }), S = { kiz: [kiz.scene, skinK, skinKN], erkek: [erkek.scene, skinE, skinEN] };
  const masks = {}, mask = (tip, m) => masks[tip] ||= (() => { // inside the hood only the front of the head is kept, so the skull cannot poke through
    const g = m.userData.full.clone(), p = g.attributes.position, I = g.index, keep = [], v = new THREE.Vector3(), b = new THREE.Box3(); for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i));
    const y1 = THREE.MathUtils.lerp(b.min.y, b.max.y, .93), z0 = THREE.MathUtils.lerp(b.min.z, b.max.z, .42);
    for (let i = 0; i < I.count; i += 3) { const t = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (t.every(k => p.getY(k) < y1 && p.getZ(k) > z0)) keep.push(...t); }
    g.setIndex(keep); return g;
  })();
  const make = tip => { // a fresh body; w.paint(house, look) dresses it
    const [src, map, normalMap] = S[tip], model = SkeletonUtils.clone(src), face = new THREE.MeshStandardMaterial({ map, normalMap, roughness: .62 });
    const hair = [[h1, h1n], [h2, h2n]].map(([map, normalMap]) => new THREE.MeshStandardMaterial({ map, normalMap, roughness: .6, side: THREE.DoubleSide })), part = {};
    model.traverse(o => { if (!o.isMesh) return; let n = o; while (n && !/^(kiyafet|kapuson|kas|goz|yuz|sac_\w+|sakal)$/.test(n.name)) n = n.parent; const k = n?.name || 'kiyafet'; part[k] = o; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (k === 'goz') o.material = eyeM; else if (k === 'yuz') o.material = face; else if (/sac|kas|sakal/.test(k)) o.material = hair[/2/.test(o.material.name) ? 1 : 0]; });
    model.scale.setScalar(HEIGHT[tip]); part.sakal.visible = false; part.yuz.userData.full = part.yuz.geometry;
    const paint = (house, l) => {
      part.kiyafet.material = part.kapuson.material = clothOf(houses[house] ? house : 'aslan'); face.color.setRGB(...(SKIN[l.ten] || SKIN.acik));
      for (const m of hair) { m.color.set(hairColour(l.sac)); m.color.multiplyScalar(1.9); } const hood = l.stil === 'kapuson' || !part['sac_' + l.stil]; part.yuz.geometry = hood ? mask(tip, part.yuz) : part.yuz.userData.full;
      part.kapuson.visible = hood; for (const k of ['kisa', 'uzun', 'topuz']) part['sac_' + k].visible = !hood && l.stil === k;
    };
    return { model, w: { paint } };
  };
  return { animations: moves.animations, make, wandAt: { hand: 'hand_l', arm: 'lowerarm_l' } };
}
