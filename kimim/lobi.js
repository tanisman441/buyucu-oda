// Dresses the room around the game table: chandelier, lantern strings, house bunting, deck posters, armchairs, floating candles.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DECKS } from './desteler.js';

export function dressLobby({ scene, mesh, box, canvasTex, houses, gold, woodDark, glowTex, flameTex, room, table, height }) {
  const add = (map, color, s, x, y, z, o = 1) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); m.scale.set(...(Array.isArray(s) ? s : [s, s]), 1); scene.add(m); return m; };
  const wax = new THREE.MeshStandardMaterial({ color: 0xf6ead0, roughness: .55, emissive: 0x7a4a18, emissiveIntensity: .45 }), iron = new THREE.MeshStandardMaterial({ color: 0x2b2320, roughness: .45, metalness: .75 });
  const flames = [], cGeo = new THREE.CylinderGeometry(.026, .03, .17, 12), fly = [];
  const candle = (x, y, z, parent) => { const c = mesh(cGeo, wax, x, y, z, parent); c.castShadow = false; return c; };
  // chandelier: two iron rings on chains
  const cx = table.x, cz = table.z, cy = 3.05, n0 = scene.children.length;
  for (const [R, y, n] of [[.82, cy, 10], [.45, cy + .32, 6]]) {
    const ring = mesh(new THREE.TorusGeometry(R, .028, 12, 64), iron, cx, y, cz); ring.rotation.x = Math.PI / 2;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R;
      mesh(new THREE.CylinderGeometry(.06, .035, .035, 14), gold, x, y + .035, z); candle(x, y + .13, z);
      flames.push([add(flameTex, 0xffc070, [.06, .12], x, y + .27, z), i * 1.7, y + .27]); add(glowTex, 0xff9a40, .42, x, y + .26, z, .22);
    }
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4, p = new THREE.Vector3(cx + Math.cos(a) * R, y, cz + Math.sin(a) * R), q = new THREE.Vector3(cx, y + .55, cz), m = mesh(new THREE.CylinderGeometry(.009, .009, p.distanceTo(q), 6), iron); m.position.copy(p).lerp(q, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize()); }
  }
  mesh(new THREE.CylinderGeometry(.014, .014, height - cy - .5, 8), iron, cx, (height + cy + .5) / 2, cz); mesh(new THREE.SphereGeometry(.09, 20, 14), gold, cx, cy + .02, cz);
  for (const o of scene.children.slice(n0)) o.userData.eski = 'avize'; // oda/oda.js hangs a better one
  const light = new THREE.PointLight(0xffc27a, 3.4, 8, 1.6); light.position.set(cx, cy - .35, cz); scene.add(light);
  // strings between the walls: lanterns and pennants in the four house colours
  const hs = Object.values(houses), V = THREE.Vector3;
  const pennant = new THREE.Shape([new THREE.Vector2(-.13, 0), new THREE.Vector2(.13, 0), new THREE.Vector2(0, -.32)]), pg = new THREE.ShapeGeometry(pennant), bulbs = [];
  const line = (a, b, sag, flags) => {
    const c = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, .5).setY(Math.min(a.y, b.y) - sag), b), m = mesh(new THREE.TubeGeometry(c, 40, .008, 5), iron); m.castShadow = false;
    const n = Math.round(a.distanceTo(b) / (flags ? .36 : .62)), yaw = Math.atan2(-(b.z - a.z), b.x - a.x);
    for (let i = 1; i < n; i++) {
      const p = c.getPoint(i / n);
      if (flags) { const f = mesh(pg, new THREE.MeshStandardMaterial({ color: i % 2 ? hs[(i >> 1) % 4].a : hs[(i >> 1) % 4].b, roughness: .9, side: THREE.DoubleSide }), p.x, p.y, p.z); f.rotation.y = yaw; f.castShadow = false; fly.push([f, i]); }
      else { const l = mesh(new THREE.SphereGeometry(.055, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffa040, emissiveIntensity: 1.5 }), p.x, p.y - .07, p.z); l.castShadow = false; bulbs.push([add(glowTex, 0xffa850, .5, p.x, p.y - .07, p.z, .4), i]); }
    }
  };
  const { x0, x1, z0, z1 } = room, y = height - .55;
  line(new V(x0 + .05, y, z1 - .1), new V(x1 - .05, y, z1 - .1), .35, true); line(new V(x0 + .06, y, z1 - .1), new V(x0 + .06, y, z0 + 1.2), .3, true);
  line(new V(x0 + .05, y + .1, z1 - .3), new V(cx, y + .25, cz), .35); line(new V(x1 - .05, y + .1, z1 - .3), new V(cx, y + .25, cz), .35); line(new V(x0 + .05, y + .1, -1.6), new V(cx, y + .25, cz), .35); line(new V(x1 - .05, y + .1, -1.9), new V(cx, y + .25, cz), .35);
  // posters of the three decks on the west wall
  const picks = { insan: [6, 5, 11], hayvan: [0, 4, 1], kahraman: [13, 11, 16] };
  Object.entries(DECKS).forEach(([id, d], k) => {
    const t = canvasTex(512, 704, (g, w, h) => { g.fillStyle = '#efe0bd'; g.fillRect(0, 0, w, h); });
    const cv = t.image, g = cv.getContext('2d'), im = new Image(); im.src = new URL(`./kart/${id}.jpg`, import.meta.url);
    im.decode().then(() => document.fonts.load('600 60px "Cormorant Garamond"')).then(() => {
      const c = i => [i % 8 * 352, (i / 8 | 0) * 392, 352, 392];
      g.drawImage(im, ...c(picks[id][0]), 28, 28, 456, 392); g.drawImage(im, ...c(picks[id][1]), 28, 424, 226, 176); g.drawImage(im, ...c(picks[id][2]), 258, 424, 226, 176);
      g.strokeStyle = '#a8772f'; g.lineWidth = 6; g.strokeRect(25, 25, 462, 578); g.fillStyle = '#3a1c0d'; g.textAlign = 'center'; g.font = '600 58px "Cormorant Garamond", serif'; g.fillText(d.name, 256, 668, 460); t.needsUpdate = true;
    }).catch(() => {});
    const z = [-1.35, -.1, 1.15][k]; mesh(new RoundedBoxGeometry(.05, 1.42, 1.06, 3, .015), gold, x0 + .03, 1.95, z);
    const p = mesh(new THREE.PlaneGeometry(.96, 1.32), new THREE.MeshStandardMaterial({ map: t, roughness: .8 }), x0 + .06, 1.95, z); p.rotation.y = Math.PI / 2; p.castShadow = false;
  });
  // two armchairs for the people waiting their turn
  const chair = (x, z, ry, h) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); g.userData.eski = 'koltuk';
    const m = new THREE.MeshPhysicalMaterial({ color: h.a, roughness: .7, sheen: 1, sheenColor: new THREE.Color(h.a).lerp(new THREE.Color('#fff'), .45), sheenRoughness: .4 }), R = (w, hh, d, r) => new RoundedBoxGeometry(w, hh, d, 5, r);
    mesh(R(.74, .24, .7, .09), m, 0, .3, 0, g); mesh(R(.6, .16, .58, .07), m, 0, .46, .05, g); const b = mesh(R(.74, .86, .2, .1), m, 0, .78, -.3, g); b.rotation.x = -.12;
    for (const s of [-1, 1]) { mesh(R(.17, .4, .7, .08), m, s * .38, .46, 0, g); const w = mesh(R(.14, .5, .3, .06), m, s * .35, .92, -.2, g); w.rotation.y = s * -.25; for (const q of [-.25, .27]) mesh(new THREE.CylinderGeometry(.035, .025, .18, 10), woodDark, s * .3, .09, q, g); }
    const c = mesh(R(.36, .36, .13, .06), new THREE.MeshStandardMaterial({ color: h.b, roughness: .9 }), .08, .7, -.12, g); c.rotation.set(-.25, 0, .3);
    box(x - .42, x + .42, z - .42, z + .42);
  };
  chair(11.2, 1.55, -2.35, hs[3]); chair(6.55, 1.72, Math.PI - .35, hs[1]);
  // candles drifting under the ceiling
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, r = 1.5 + (i * .37 % 1.5), g = new THREE.Group(); g.position.set(Math.min(x1 - .4, Math.max(x0 + .4, cx + Math.cos(a) * r * 1.35)), 2.45 + (i * .53 % .95), Math.min(z1 - .4, cz + Math.sin(a) * r)); scene.add(g);
    candle(0, 0, 0, g); const f = add(flameTex, 0xffc070, [.055, .11], 0, .135, 0), h = add(glowTex, 0xff9a40, .4, 0, .13, 0, .3); g.add(f, h); fly.push([g, i, g.position.y]);
  }
  return t => {
    for (const [f, k, y0] of flames) { f.scale.set(.06 + Math.sin(t * 12 + k) * .007, .12 + Math.sin(t * 15 + k * 2) * .015, 1); f.position.y = y0; }
    for (const [o, k, y0] of fly) y0 ? o.position.y = y0 + Math.sin(t * .6 + k) * .07 : o.rotation.x = Math.sin(t * .9 + k * .7) * .12;
    for (const [s, k] of bulbs) s.material.opacity = .36 + Math.sin(t * 1.7 + k) * .08;
    light.intensity = 3.4 + Math.sin(t * 8) * .3;
  };
}
