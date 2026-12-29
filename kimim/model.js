// The Meshy-made models: game table, stool and the professor (who also lends his body to the bot Alaz).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const load = f => new GLTFLoader().loadAsync('models/' + f);
export const furniture = () => Promise.all([load('masa.glb'), load('tabure.glb')]).then(a => a.map(g => g.scene));

// The model comes with a walk only. Standing still is the average of the walk cycle; sitting is that with bent legs.
export async function wizard() {
  const [g, alaz] = await Promise.all([load('profesor.glb'), new THREE.TextureLoader().loadAsync('models/alaz.webp')]);
  alaz.colorSpace = THREE.SRGBColorSpace; alaz.flipY = false;
  const walk = g.animations[0]; walk.name = 'Walking_A';
  walk.tracks = walk.tracks.filter(t => !t.name.endsWith('.scale') && !(t.name.endsWith('.position') && !t.name.startsWith('Hips')));
  const rest = {}, q = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  for (const t of walk.tracks) {
    const n = t.getValueSize(), a = new Array(n).fill(0);
    for (let i = 0; i < t.values.length; i += n) { let s = 1; if (n === 4) { let d = 0; for (let k = 0; k < 4; k++) d += t.values[i + k] * t.values[k]; s = d < 0 ? -1 : 1; } for (let k = 0; k < n; k++) a[k] += s * t.values[i + k]; }
    const l = n === 4 ? Math.hypot(...a) : t.values.length / n; rest[t.name] = a.map(v => v / l);
    if (t.name === 'Hips.position') for (let i = 0; i < t.values.length; i += 3) { t.values[i] = rest[t.name][0]; t.values[i + 2] = rest[t.name][2]; } // walk on the spot
  }
  const pose = SkeletonUtils.clone(g.scene), B = n => pose.getObjectByName(n);
  const put = () => { for (const [k, v] of Object.entries(rest)) { const [n, p] = k.split('.'), b = B(n); if (b) b[p].fromArray(v); } pose.updateMatrixWorld(true); };
  const turn = (b, x, a) => { b.parent.getWorldQuaternion(q2); q1.copy(q2).invert().multiply(q.setFromAxisAngle(x, a)).multiply(q2); b.quaternion.premultiply(q1); b.updateMatrixWorld(true); };
  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  // each clip is a list of key poses: edit(t) bends the rest pose, and the loop is closed
  const clip = (name, dur, n, edit) => {
    const names = Object.keys(rest), out = names.map(() => []), times = [];
    for (let i = 0; i <= n; i++) { put(); edit(i / n * Math.PI * 2); times.push(dur * i / n); names.forEach((k, j) => { const [b, p] = k.split('.'); const o = B(b); out[j].push(...(o ? o[p].toArray().slice(0, p === 'quaternion' ? 4 : 3) : rest[k])); }); }
    return new THREE.AnimationClip(name, dur, names.map((k, j) => new (k.endsWith('quaternion') ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack)(k, times, out[j])));
  };
  const breathe = a => { turn(B('Spine02'), X, Math.sin(a) * .025); turn(B('LeftArm'), Z, .05 + Math.sin(a) * .02); turn(B('RightArm'), Z, -.05 - Math.sin(a) * .02); };
  const legs = () => { for (const s of ['Left', 'Right']) { turn(B(s + 'UpLeg'), X, -1.45); turn(B(s + 'Leg'), X, 1.45); } };
  const run = walk.clone(); run.name = 'Running_A'; for (const t of run.tracks) t.times = t.times.map(v => v * .62); run.resetDuration();
  const R = (n, a) => turn(B(n), X, a), up = a => Math.sin(a / 2); // up: 0 -> 1 -> 0 over a one-shot clip
  g.animations = [walk, run,
    clip('1H_Ranged_Aiming', 3, 6, a => { breathe(a); R('RightArm', -1.35 + Math.sin(a) * .02); }),
    clip('1H_Ranged_Shoot', .7, 10, a => { R('RightArm', -1.35 * Math.min(1, up(a) * 1.6) - .35 * up(a)); R('Spine', .1 * up(a)); }),
    clip('Spellcast_Raise', 1.1, 12, a => { R('RightArm', -2.5 * up(a)); R('Spine', -.1 * up(a)); R('Head', -.2 * up(a)); }),
    clip('PickUp', 1.1, 12, a => { const k = up(a); R('Spine', .75 * k); R('RightArm', -.75 * k); R('LeftArm', .3 * k); }),
    clip('Interact', .8, 10, a => { R('RightArm', -1.25 * up(a)); R('Spine', .1 * up(a)); }),
    clip('Jump_Idle', 1, 6, a => { R('LeftUpLeg', -.75); R('LeftLeg', 1); R('RightUpLeg', -.2); R('RightLeg', .7); turn(B('LeftArm'), Z, .9 + Math.sin(a) * .08); turn(B('RightArm'), Z, -.9 - Math.sin(a) * .08); }), clip('Idle', 4, 8, breathe), clip('Sit_Chair_Idle', 4, 8, a => { legs(); breathe(a); }),
    clip('Cheer', 1, 10, a => { legs(); const k = 1.9 + Math.sin(a * 2) * .3; turn(B('LeftArm'), Z, k); turn(B('RightArm'), Z, -k); turn(B('Spine'), X, -.08); }),
    clip('Hit_A', .9, 8, a => { legs(); turn(B('Spine'), X, .28 * (1 - Math.cos(a)) / 2); turn(B('Head'), X, .3 * (1 - Math.cos(a)) / 2); })];
  const robes = {}, src = (() => { let m; g.scene.traverse(o => { if (o.isMesh) m = o.material.map; }); return m; })();
  g.robe = (key, hs) => robes[key] ||= (() => { // the green cloth in a house's colour (gold trim, skin and beard stay)
    if (key === 'yilan') return src;
    const c = document.createElement('canvas'); c.width = src.image.width; c.height = src.image.height; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(src.image, 0, 0);
    const d = q.getImageData(0, 0, c.width, c.height), p = d.data, col = new THREE.Color(), light = key === 'porsuk' ? 1.7 : 1.1;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], gr = p[i + 1], b = p[i + 2], M = Math.max(r, gr, b), m = Math.min(r, gr, b); if (gr !== M || M - m < M * .2 || b < r * .8) continue;
      const l = (M + m) / 510, s = (M - m) / (l > .5 ? 510 - M - m : M + m); col.setHSL(hs.hue, Math.min(1, s * 1.1), Math.min(1, l * light), THREE.LinearSRGBColorSpace); p[i] = col.r * 255; p[i + 1] = col.g * 255; p[i + 2] = col.b * 255;
    }
    q.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  g.wand = (m, { hand: H = 'RightHand', arm = 'RightForeArm' } = {}) => { // put a wand in the right hand of a body that stands in its idle pose; returns it and its tip
    m.updateMatrixWorld(true); const at = n => m.getObjectByName(n).getWorldPosition(new THREE.Vector3()), hand = at(H), dir = hand.clone().sub(at(arm)).normalize(); dir.z += .35; dir.normalize();
    const w = new THREE.Group(), tip = new THREE.Object3D(), wood = new THREE.MeshStandardMaterial({ color: 0x4a2a16, roughness: .5 }), brass = new THREE.MeshStandardMaterial({ color: 0xc3933c, roughness: .35, metalness: .7 });
    const part = (r0, r1, h, y, mat) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 12), mat); o.position.y = y; o.castShadow = true; w.add(o); };
    part(.007, .014, .36, .26, wood); part(.018, .021, .13, .02, wood); part(.021, .021, .018, .085, brass); tip.position.y = .45; w.add(tip);
    w.position.copy(hand).addScaledVector(dir, .07); w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); w.updateMatrixWorld(true); m.getObjectByName(H).attach(w); w.visible = false; return { wand: w, tip };
  };
  g.body = violet => { // a fresh body, in the professor's green, Alaz's violet (true) or a given robe texture
    const m = SkeletonUtils.clone(g.scene);
    m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material = new THREE.MeshStandardMaterial({ map: violet === true ? alaz : violet || src, roughness: .75 }); } });
    return m;
  };
  return g;
}
