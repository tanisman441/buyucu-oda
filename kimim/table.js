// The Kimim Ben table: card boards, secret cards and the people (or bot) sitting across.
// Local space: the player sits at +z looking toward -z; the whole set is moved into the dormitory by `at`.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { drawCards } from './desteler.js';
import { furniture } from './model.js';

export const N = 24, COLS = 8, TOP = .8, TZ = -1.17;
const CW = .108, CHH = .138, UP = -.42, DOWN = 1.5;

export function createTable({ scene, at, mesh: castleMesh, canvasTex, houses, woodDark, woodMid, gold, glowTex, flameTex, renderer }) {
  const G = new THREE.Group(); G.position.copy(at); scene.add(G);
  const mesh = (geo, mat, x = 0, y = 0, z = 0, parent = G) => castleMesh(geo, mat, x, y, z, parent);
  const COLORS = Object.fromEntries(Object.entries(houses).map(([k, h]) => [k, [h.a, h.hue, h.b]]));
  const red = new THREE.MeshPhysicalMaterial({ color: 0x7a1414, roughness: .8, sheen: 1, sheenColor: new THREE.Color(0xff6a5a), sheenRoughness: .45 });

  // table and stool: plain ones first, swapped for the carved models once those have loaded
  const plain = new THREE.Group(); G.add(plain);
  const slab = mesh(new RoundedBoxGeometry(2.0, .07, 1.36, 4, .025), woodMid, 0, TOP - .035, TZ); slab.userData.solid = true;
  mesh(new THREE.BoxGeometry(1.8, .1, 1.16), woodDark, 0, TOP - .12, TZ, plain);
  furniture().then(([t, s]) => {
    for (const o of [t, s]) o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.material.roughness = .7; m.material.metalness = 0; } });
    const fit = (o, w, h, d, x, y, z) => { const b = new THREE.Box3().setFromObject(o), c = b.getSize(new THREE.Vector3()); const g = new THREE.Group(); o.position.sub(b.getCenter(new THREE.Vector3())); g.add(o); g.scale.set(w / c.x, h / c.y, d / c.z); g.position.set(x, y + h / 2, z); G.add(g); };
    fit(t, 2.12, TOP + .004, 1.46, 0, 0, TZ); fit(s, .62, .5, .56, 0, 0, .03); plain.visible = slab.visible = false;
  }).catch(() => {});
  for (const x of [-.88, .88]) for (const z of [-.56, .56]) mesh(new THREE.CylinderGeometry(.045, .035, TOP - .08, 14), woodDark, x, (TOP - .08) / 2, TZ + z, plain);
  const cloth = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#4b0f12'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c3933c'; g.lineWidth = 8; g.strokeRect(18, 18, w - 36, h - 36); g.lineWidth = 2; g.strokeRect(34, 34, w - 68, h - 68);
    g.fillStyle = '#c3933c'; for (let x = 60; x < w - 40; x += 42) for (const y of [52, h - 52]) { g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 8, y); g.lineTo(x, y + 9); g.lineTo(x - 8, y); g.fill(); }
    for (let i = 0; i < 30000; i++) { g.fillStyle = `rgba(${i % 2 ? '0,0,0' : '255,210,170'},.07)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  });
  mesh(new RoundedBoxGeometry(1.5, .006, 1.3, 1, .002), [red, red, new THREE.MeshStandardMaterial({ map: cloth, roughness: 1 }), red, red, red], 0, TOP + .006, TZ);
  // candle on the table, with a pile of books and a coin purse's worth of coins
  mesh(new THREE.CylinderGeometry(.06, .075, .02, 20), gold, -.72, TOP + .012, -1.3);
  mesh(new THREE.CylinderGeometry(.024, .026, .13, 14), new THREE.MeshStandardMaterial({ color: 0xf3e8d0, roughness: .6, emissive: 0x6a3a10, emissiveIntensity: .3 }), -.72, TOP + .085, -1.3);
  const pile = new THREE.Group(); G.add(pile); pile.userData.eski = 'yigin'; pile.position.set(.83, TOP, -1.45);
  [0x1f3b5a, 0x6b1d1d, 0x2d4a2a].forEach((c, i) => { const b = mesh(new RoundedBoxGeometry(.24 - i * .02, .045, .17, 2, .008), new THREE.MeshStandardMaterial({ color: c, roughness: .7 }), 0, .025 + i * .046, 0, pile); b.rotation.y = .25 - i * .3; });
  for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(.018, .018, .005, 18), gold, -.86 + (i % 3) * .042, TOP + .005 + (i / 3 | 0) * .005, -1.02 + (i % 2) * .035);
  // two high-backed chairs' worth of seats: the far one for the opponent, a stool on the player's side
  const throne = new THREE.Group(); G.add(throne); throne.userData.eski = 'karsi'; // oda/oda.js brings a carved chair
  for (const x of [-.27, .27]) { mesh(new THREE.CylinderGeometry(.028, .028, 1.35, 12), woodDark, x, .675, -2.52, throne); mesh(new THREE.SphereGeometry(.045, 14, 10), gold, x, 1.38, -2.52, throne); }
  mesh(new RoundedBoxGeometry(.5, .62, .05, 3, .02), red, 0, .98, -2.52, throne);
  mesh(new RoundedBoxGeometry(.6, .07, .5, 3, .025), red, 0, .4, -2.28, throne);
  mesh(new RoundedBoxGeometry(.5, .07, .36, 3, .025), red, 0, .42, .02, plain);
  for (const x of [-.2, .2]) for (const z of [-.1, .14]) mesh(new THREE.CylinderGeometry(.025, .02, .4, 10), woodDark, x, .2, z, plain);
  // candle flame and the lamp that lights the cards while someone plays
  const sprite = (map, color, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity })); G.add(s); return s; };
  const flame = sprite(flameTex, 0xffc070), halo = sprite(glowTex, 0xff9a40, .35);
  flame.position.set(-.72, TOP + .185, -1.3); halo.position.copy(flame.position); halo.scale.setScalar(.35);
  const lamp = new THREE.SpotLight(0xffd9a8, 0, 5, .75, .8, 1.6); lamp.position.set(-.55, 2.75, .35); lamp.target.position.set(0, TOP, -.95);
  lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -.0006; lamp.shadow.normalBias = .01; lamp.shadow.radius = 4; lamp.shadow.autoUpdate = false; lamp.shadow.needsUpdate = true; G.add(lamp, lamp.target);
  const glow = new THREE.PointLight(0xffb870, 2.4, 3.4, 1.7); glow.position.set(-.3, 1.5, -1.25); G.add(glow);
  // a slowly turning golden question mark shows where the game is
  const markTex = canvasTex(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = '#ffdc8c'; g.font = '600 230px "Cormorant Garamond", Georgia, serif'; g.textAlign = 'center'; g.fillText('?', w / 2, 205); });
  const mark = sprite(markTex, 0xffd27a, .95), markGlow = sprite(glowTex, 0xffb84a, .3); mark.scale.setScalar(.42); markGlow.scale.setScalar(.9);

  const backTex = col => canvasTex(256, 328, (g, w, h) => {
    g.fillStyle = col[0]; g.fillRect(0, 0, w, h); g.strokeStyle = col[2]; g.lineWidth = 7; g.strokeRect(14, 14, w - 28, h - 28); g.lineWidth = 2; g.strokeRect(26, 26, w - 52, h - 52);
    g.save(); g.beginPath(); g.rect(27, 27, w - 54, h - 54); g.clip(); g.globalAlpha = .22; for (let i = -14; i < 20; i++) { g.beginPath(); g.moveTo(i * 24, 0); g.lineTo(i * 24 + h, h); g.moveTo(i * 24, h); g.lineTo(i * 24 + h, 0); g.stroke(); } g.restore();
    g.fillStyle = col[0]; g.beginPath(); g.arc(w / 2, h / 2, 62, 0, 7); g.fill(); g.lineWidth = 5; g.stroke();
    g.fillStyle = col[2]; g.font = '600 100px "Cormorant Garamond", serif'; g.textAlign = 'center'; g.fillText('?', w / 2, h / 2 + 33);
  });

  // the portraits are painted a moment after the castle has loaded; until then the cards are blank parchment
  const blank = canvasTex(8, 8, (g, w, h) => { g.fillStyle = '#efe0bd'; g.fillRect(0, 0, w, h); });
  const maps = Array.from({ length: N }, () => blank);
  const faceM = maps.map(map => new THREE.MeshStandardMaterial({ map, color: 0xdcdcdc, roughness: .8, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .06 }));
  const edge = new THREE.MeshStandardMaterial({ color: 0xd8bd86, roughness: .6 });
  const cardGeo = new THREE.BoxGeometry(CW, CHH, .006).translate(0, CHH / 2, 0);
  cardGeo.clearGroups(); cardGeo.addGroup(0, 24, 0); cardGeo.addGroup(24, 6, 1); cardGeo.addGroup(30, 6, 2); // edges, face, back

  function Board(z, turned, col) {
    const g = new THREE.Group(); g.position.set(0, TOP + .006, z); g.rotation.y = turned ? Math.PI : 0; G.add(g);
    const frame = new THREE.MeshPhysicalMaterial({ color: COLORS[col][0], roughness: .5, clearcoat: .35, clearcoatRoughness: .3 });
    const back = new THREE.MeshStandardMaterial({ map: backTex(COLORS[col]), roughness: .6 });
    for (let r = 0; r < 3; r++) mesh(new RoundedBoxGeometry(1.0, .03 + (2 - r) * .036, .155, 3, .01), frame, 0, (.03 + (2 - r) * .036) / 2, (r - 1) * .15 + .01, g);
    for (const s of [-1, 1]) { mesh(new RoundedBoxGeometry(.026, .125, .49, 3, .01), woodDark, s * .51, .06, 0, g); mesh(new THREE.SphereGeometry(.016, 14, 10), gold, s * .51, .13, .22, g); }
    const cards = Array.from({ length: N }, (_, i) => {
      const r = i / COLS | 0, c = i % COLS, m = new THREE.Mesh(cardGeo, [edge, faceM[i], back]);
      m.castShadow = m.receiveShadow = true; m.position.set((c - 3.5) * .12, .034 + (2 - r) * .036, (r - 1) * .15); m.rotation.x = UP; m.userData = { i, a: UP, to: UP, v: 0, y: m.position.y, z: m.position.z, lift: 0, liftTo: 0 }; g.add(m); return m;
    });
    const b = {
      g, cards, onFall: null,
      set(closed) { cards.forEach((m, i) => { m.userData.to = closed[i] === '1' ? DOWN : UP; }); },
      hover(i) { cards.forEach((m, k) => { m.userData.liftTo = k === i && m.userData.to === UP ? 1 : 0; }); },
      recolor(c) { frame.color.set(COLORS[c][0]); back.map.dispose(); back.map = backTex(COLORS[c]); },
      tick(dt) {
        for (const m of cards) {
          const u = m.userData, d = u.to - u.a;
          if (Math.abs(d) > .002 || Math.abs(u.v) > .01) { // falls with weight, rises softly
            if (u.to === DOWN) { u.v += dt * 34; u.a += u.v * dt; if (u.a >= DOWN) { u.a = DOWN; if (u.v > 1.6) { b.onFall?.(m, u.v); u.v *= -.22; } else u.v = 0; } }
            else { u.v = 0; u.a += d * Math.min(1, dt * 9); }
          }
          u.lift += (u.liftTo - u.lift) * Math.min(1, dt * 14);
          m.rotation.x = u.a - u.lift * .1; m.position.y = u.y + u.lift * .022; m.position.z = u.z - .016 * Math.max(0, u.a - UP) / (DOWN - UP); m.scale.setScalar(1 + u.lift * .1);
        }
      },
      at(i, v = new THREE.Vector3()) { const m = cards[i]; return m.localToWorld(v.set(0, CHH * .7, 0)); },
    };
    return b;
  }
  const mine = Board(-.8, false, 'aslan'), theirs = Board(-1.53, true, 'kartal');
  // secret cards in small brass stands
  function Secret(x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, TOP + .005, z); g.rotation.y = ry; G.add(g);
    mesh(new RoundedBoxGeometry(.1, .018, .05, 2, .006), gold, 0, .01, 0, g);
    const m = new THREE.Mesh(cardGeo, [edge, edge, new THREE.MeshStandardMaterial({ map: backTex(COLORS.kartal), roughness: .6 })]);
    m.castShadow = true; m.position.y = .012; m.rotation.x = -.16; m.scale.setScalar(1.15); g.add(m); g.visible = false;
    return { g, m, to: ry, show(i) { g.visible = i !== null; if (i !== null && i >= 0) m.material[1] = faceM[i]; }, tick(dt) { g.rotation.y += (this.to - g.rotation.y) * Math.min(1, dt * 4); } };
  }
  const oppSecret = Secret(.64, -1.3, Math.PI);

  const orb = sprite(glowTex, 0xffd27a, 0); orb.scale.setScalar(.11); // the opponent's glowing fingertip

  // ---- people: the same wizard model walks around the castle and sits at the table
  const HAND_REST = new THREE.Vector3(-.3, TOP + .1, -1.84).add(at);
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
  function makeBody(gltf, model, scale, chair) {
    const B = n => model.getObjectByName(n), bones = { head: B('Head'), up: B('upperarm_r') || B('RightArm'), low: B('lowerarm_r') || B('RightForeArm'), hand: B('hand_r') || B('RightHand') };
    const b = { root: new THREE.Group(), model, bones, sitting: null, hover: null, pose: null, hand: HAND_REST.clone(), look: new THREE.Vector3(0, 1.3, 0).add(at), lookTo: new THREE.Vector3(), tails: [] };
    b.root.add(model); b.root.visible = false; scene.add(b.root);
    const mixer = new THREE.AnimationMixer(model), A = {};
    for (const [k, n] of [['idle', 'Idle'], ['walk', 'Walking_A'], ['run', 'Running_A'], ['sit', 'Sit_Chair_Idle'], ['cheer', 'Cheer'], ['hit', 'Hit_A']]) A[k] = mixer.clipAction(gltf.animations.find(a => a.name === n));
    for (const k of ['idle', 'walk', 'run', 'sit']) A[k].play().setEffectiveWeight(0);
    const base = [bones.head, bones.up, bones.low].map(o => [o, o.quaternion.clone()]);
    let once = null, m = 0, side = 1; const rest = HAND_REST.clone(); // side: 1 = far chair, -1 = near stool
    b.play = k => { once?.stop(); once = A[k]; const n = k === 'cheer' ? 3 : 1; once.reset().setLoop(THREE.LoopRepeat, n).setEffectiveWeight(1).play(); once.u = once.getClip().duration * n; };
    const turn = (bone, q) => { bone.parent.getWorldQuaternion(q2); q1.copy(q2).invert().multiply(q).multiply(q2); bone.quaternion.premultiply(q1); bone.updateMatrixWorld(true); };
    b.sit = on => { if (b.sitting === on) return; b.sitting = on; model.scale.setScalar(on ? chair.scale : scale); if (on) { side = on === 'near' ? -1 : 1; b.root.position.set(0, chair.y, side > 0 ? -2.2 : -.1).add(at); b.root.rotation.y = side > 0 ? 0 : Math.PI; rest.copy(HAND_REST); if (side < 0) rest.set(at.x * 2 - rest.x, rest.y, (at.z + TZ) * 2 - rest.z); b.hand.copy(rest); } else if (b.pose) b.root.position.set(b.pose.x, b.pose.y, b.pose.z); };
    b.tick = (dt, t) => {
      if (!b.root.visible) return;
      if (once && (once.u -= dt) <= 0) { once.stop(); once = null; }
      const w = once ? .02 : 1;
      if (!b.sitting && b.pose) { // walk toward the last reported position
        const p = b.pose, r = b.root; v1.set(p.x, p.y, p.z); if (v1.distanceTo(r.position) > 3) r.position.copy(v1); else r.position.lerp(v1, Math.min(1, dt * 10));
        const d = p.ry - r.rotation.y; r.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 12);
        m += (p.m - m) * Math.min(1, dt * 8);
      }
      const walk = b.sitting ? 0 : THREE.MathUtils.clamp(m / 1.2, 0, 1), run = THREE.MathUtils.clamp((m - 1.6) / 1.1, 0, 1);
      A.sit.setEffectiveWeight(b.sitting ? w : 0); A.idle.setEffectiveWeight(b.sitting ? 0 : w * (1 - walk)); A.walk.setEffectiveWeight(w * walk * (1 - run)); A.run.setEffectiveWeight(w * walk * run);
      A.walk.timeScale = THREE.MathUtils.clamp(m / 1.45, .7, 1.3);
      for (const [o, q] of base) o.quaternion.copy(q); // the mixer skips unchanged values, so undo last frame's turns first
      mixer.update(dt);
      for (const [o, q] of base) q.copy(o.quaternion);
      b.tails.forEach((o, i) => { o.rotation.x = -.1 - (i ? .55 : .3) * Math.min(1, m / 2.2) * (b.sitting ? 0 : 1); });
      if (!b.sitting) return;
      const over = b.hover !== null;
      if (over) { (side > 0 ? theirs : mine).at(b.hover, v1); b.hand.lerp(v2.set(v1.x, v1.y + .06, v1.z - .1 * side), Math.min(1, dt * 9)); b.lookTo.copy(v1); }
      else { b.hand.lerp(rest, Math.min(1, dt * 4)); b.lookTo.set(Math.sin(t * .4) * .25, 1.35 + Math.sin(t * .27) * .08, side > 0 ? 0 : -2.34).add(at); }
      b.look.lerp(b.lookTo, Math.min(1, dt * 6)); b.root.updateMatrixWorld(true);
      if (!once) for (let k = 0; k < 5; k++) for (const j of [bones.low, bones.up]) { // small CCD solver: the hand follows the card being pointed at
        j.getWorldPosition(v1); bones.hand.getWorldPosition(v2); turn(j, Q.setFromUnitVectors(v2.sub(v1).normalize(), v3.copy(b.hand).sub(v1).normalize()));
      }
      bones.head.getWorldPosition(v1); v1.y += .2; v2.copy(b.look).sub(v1); v2.x *= side; v2.z *= side;
      turn(bones.head, Q.setFromEuler(E.set(THREE.MathUtils.clamp(-Math.atan2(v2.y, Math.hypot(v2.x, v2.z)), -.3, .45) * .75 * side, THREE.MathUtils.clamp(Math.atan2(v2.x, v2.z), -.7, .7), 0)));
    };
    b.head = v => bones.head.getWorldPosition(v);
    return b;
  }

  let deck = null; const drawn = {}, lit = { k: 0 };
  function setDeck(id) { // paint a deck's portraits onto the cards (each deck is drawn once)
    deck = id;
    (drawn[id] ||= drawCards(id).then(cv => ({ cv, tex: cv.map(c => { const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = renderer.capabilities.getMaxAnisotropy(); return m; }) })))
      .then(d => { if (deck === id) d.tex.forEach((m, i) => { faceM[i].map = faceM[i].emissiveMap = m; faceM[i].needsUpdate = true; }); }, () => { delete drawn[id]; });
    return drawn[id];
  }
  return {
    mine, theirs, oppSecret, COLORS, makeBody, at, setDeck,
    tick(dt, t, playing, body) {
      mine.tick(dt); theirs.tick(dt); oppSecret.tick(dt);
      lit.k += ((playing ? 1 : 0) - lit.k) * Math.min(1, dt * 3); lamp.intensity = 4.6 * lit.k; lamp.shadow.autoUpdate = playing;
      flame.scale.set(.05 + Math.sin(t * 13) * .006, .1 + Math.sin(t * 17) * .015, 1); glow.intensity = 1.1 + Math.sin(t * 9) * .08;
      mark.position.set(0, 1.62 + Math.sin(t * 1.6) * .05, TZ); markGlow.position.copy(mark.position); mark.material.opacity = .95 * (1 - lit.k); markGlow.material.opacity = .3 * (1 - lit.k); mark.scale.x = .42 * (.35 + .65 * Math.abs(Math.cos(t * .9)));
      const over = body?.sitting && body.root.visible && body.hover !== null;
      if (over) { theirs.at(body.hover, v1).sub(at); orb.position.lerp(v1, Math.min(1, dt * 12)); }
      orb.material.opacity += ((over ? .75 + Math.sin(t * 6) * .12 : 0) - orb.material.opacity) * Math.min(1, dt * 8);
    },
  };
}
