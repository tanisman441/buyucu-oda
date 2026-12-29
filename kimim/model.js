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
  const run = walk.clone(); run.name = 'Running_A';
  g.animations = [walk, run, clip('Idle', 4, 8, breathe), clip('Sit_Chair_Idle', 4, 8, a => { legs(); breathe(a); }),
    clip('Cheer', 1, 10, a => { legs(); const k = 1.9 + Math.sin(a * 2) * .3; turn(B('LeftArm'), Z, k); turn(B('RightArm'), Z, -k); turn(B('Spine'), X, -.08); }),
    clip('Hit_A', .9, 8, a => { legs(); turn(B('Spine'), X, .28 * (1 - Math.cos(a)) / 2); turn(B('Head'), X, .3 * (1 - Math.cos(a)) / 2); })];
  g.body = violet => { // a fresh body, in the professor's green or Alaz's violet robe
    const m = SkeletonUtils.clone(g.scene);
    m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.material = new THREE.MeshStandardMaterial({ map: violet ? alaz : o.material.map, roughness: .75 }); } });
    return m;
  };
  return g;
}
