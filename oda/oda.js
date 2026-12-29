// Dresses the castle with Poly Haven's CC0 furniture and photographed materials (models/oda, models/doku).
// Everything here replaces a plain built-in piece: those are tagged userData.eski = <kind> in index.html and stay
// visible until their successor has loaded, so the castle still works when a download fails.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const HALF = Math.PI / 2;
export async function furnish({ scene, box, mats, maps, S, H, T, CX0, CZ1, DORM, HALL, HD_XC, BED_X, dormA, dormB, gold, glowTex, canvasTex, folds, rooms }) {
  // ---- materials: stone, floors, ceilings and all the wood at once
  const tl = new THREE.TextureLoader(), tex = async (n, k) => { const t = await tl.loadAsync(`models/doku/${n}_${k}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (k === 'renk') t.colorSpace = THREE.SRGBColorSpace; return t; };
  const set = async n => { const [map, normalMap, arm] = await Promise.all(['renk', 'normal', 'arm'].map(k => tex(n, k))); return { map, normalMap, aoMap: arm, roughnessMap: arm }; };
  const wear = (m, s, rep, color, o = {}) => { // rep: tiles per UV unit
    for (const [k, t] of Object.entries(s)) { m[k] = t.clone(); m[k].repeat.set(rep, rep); }
    Object.assign(m, { bumpMap: null, roughness: 1, metalness: 0, ...o }); m.color.setRGB(...color); m.needsUpdate = true; return m;
  };
  const surfaces = Promise.all(['duvar', 'blok', 'parke', 'tahta', 'tas'].map(set)).then(([duvar, blok, parke, tahta, tas]) => {
    wear(mats.stone, blok, .55, [.86, .83, .8], { normalScale: new THREE.Vector2(.75, .75) }); wear(mats.flag, tas, .42, [.72, .68, .64]);
    wear(mats.floor, parke, 2 * S / 3, [1.7, 1.25, .95]);
    wear(mats.woodDark, tahta, .6, [1.25, .9, .68]); wear(mats.woodMid, tahta, .6, [1.9, 1.3, .9]);
    const inMetres = new THREE.MeshStandardMaterial(), ceil = wear(new THREE.MeshStandardMaterial(), tahta, .5, [1, .78, .62]), ceil0 = wear(new THREE.MeshStandardMaterial(), tahta, 4, [1, .78, .62]);
    wear(inMetres, parke, 1 / 3, [1.7, 1.25, .95]);
    const done = new Set();
    scene.traverse(o => {
      const m = o.material; if (!o.isMesh || !m || Array.isArray(m)) return;
      if (m.name === 'tugla') { if (!m.normalMap) wear(m, duvar, .55, [.5, .5, .5]); boxUV(o.geometry, done); }
      else if (m === mats.woodDark || m === mats.woodMid) { if (!o.isInstancedMesh) boxUV(o.geometry, done); }
      else if (m !== mats.floor && m.map?.source === maps.floor.source) o.material = inMetres;
      else if (m.map?.source === maps.ceil.source) o.material = m.map === maps.ceil && o === mats.ceilMesh ? ceil0 : ceil;
    });
  });

  // ---- models
  const gl = new GLTFLoader(), names = 'yatak dolap komodin sehpa koltuk puf avize fener kapi kitaplik saat cerceve tablo bust heykel kalkan fici sandik vazo kazan sandalye masa2'.split(' '), M = {};
  const models = Promise.all(names.map(n => gl.loadAsync(`models/oda/${n}.glb`).then(g => { M[n] = g.scene; g.scene.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); }, () => {})));
  const placed = [];
  const put = (n, x, y, z, ry = 0, s = 1, o = {}) => {
    if (!M[n]) return null;
    const g = new THREE.Group(); g.add(M[n].clone()); g.position.set(x, y, z); g.rotation.y = ry; Array.isArray(s) ? g.scale.set(...s) : g.scale.setScalar(s);
    if (o.quiet) g.traverse(c => { c.castShadow = false; });
    (o.parent || scene).add(g); placed.push(g); if (o.box) box(x - o.box[0], x + o.box[0], z - o.box[1], z + o.box[1]); return g;
  };
  const retire = (kind, ok, each) => { if (ok) scene.traverse(o => { if (o.userData.eski !== kind) return; const hide = c => { if (c.userData.kal) { if (Array.isArray(c.userData.kal)) c.position.set(...c.userData.kal); } else if (c.isMesh || c.isSprite && kind === 'avize') c.visible = false; }; o.isGroup ? o.children.forEach(hide) : hide(o); retired.push([o, each]); }); };
  const retired = [], swap = (kind, n, each) => { retire(kind, M[n], each); for (const [o, f] of retired.splice(0)) f?.(o); };
  const glow = (x, y, z, s, o) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffa850, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); m.position.set(x, y, z); m.scale.setScalar(s); scene.add(m); };

  await Promise.all([surfaces.catch(e => console.warn('doku', e)), models, props(gl, tl, M).catch(e => console.warn('esya', e))]);
  const z0 = DORM.z0, beds = [];
  // house dormitory
  swap('dYatak', 'yatak', g => put('yatak', 0, 0, .0, 0, [.8, .95, .97], { parent: g }));
  swap('kYatak', 'yatak', g => put('yatak', 0, 0, 0, 0, [1.02, 1.05, 1.05], { parent: g }));
  const throwOver = (g, w, len, z, m) => { // a blanket that follows the bed below it
    g.updateMatrixWorld(true); const geo = new THREE.PlaneGeometry(w, len, 26, 18).rotateX(-HALF), p = geo.attributes.position, ray = new THREE.Raycaster(), o = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
    for (let i = 0; i < p.count; i++) { o.set(p.getX(i), 1.2, p.getZ(i) + z); ray.set(g.localToWorld(o), down); const h = ray.intersectObject(g.children.at(-1), true)[0]; p.setY(i, h ? Math.min(.8, 1.2 - h.distance) + .015 : .5); }
    geo.computeVertexNormals(); const b = new THREE.Mesh(geo, m); b.position.z = z; b.castShadow = b.receiveShadow = true; g.add(b); placed.push(b);
  };
  if (M.yatak) scene.traverse(o => { if (o.userData.eski === 'dYatak') beds.push([o, 1.0, 1.0, .3, dormA]); if (o.userData.eski === 'kYatak') beds.push([o, 1.3, 1.1, .3, mats.red]); });
  for (const b of beds) throwOver(...b);
  swap('dSehpa', 'sehpa', g => put('sehpa', 0, 0, 0, 0, [.72, .79, .8], { parent: g }));
  swap('dSandik', 'sandik', g => put('sandik', 0, 0, 0, 0, [1.05, 1.15, 1.1], { parent: g }));
  if (M.yatak) for (const x of BED_X) { // a house-coloured drape on the wall over each headboard, a throw across the bed
    const d = new THREE.Mesh(folds(1.25, 2.1, 7, .035), dormA); d.position.set(x, 2.3, z0 + .07); d.receiveShadow = true; scene.add(d);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1.45, 10), gold); rod.rotation.z = HALF; rod.position.set(x, 3.36, z0 + .1); scene.add(rod);
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.045, 14, 10), gold); b.position.set(x + s * .74, 3.36, z0 + .1); scene.add(b); }
  }
  put('komodin', DORM.x0 + .3, 0, -.1, HALF, .9, { box: [.3, .56] }); put('vazo', DORM.x0 + .3, 1.09, .28, 0, .62); put('bust', DORM.x0 + .3, 1.09, -.45, HALF, .7);
  put('dolap', 10, 0, DORM.z1 - .5, Math.PI, [.85, .95, .8], { box: [.74, .46] });
  swap('koltuk', 'koltuk', g => put('koltuk', 0, 0, 0, 0, 1.02, { parent: g }));
  swap('avize', 'avize', null); put('avize', 8.1, H, .4, 0, 1.7, { quiet: true }); glow(8.1, H - 1.35, .4, 2.2, .3);
  swap('taht', 'koltuk', null);

  // tower room
  if (M.yatak) { const d = new THREE.Mesh(folds(1.7, 2.5, 9, .04), mats.red); d.position.set(-2.2, 2.45, -S + .08); scene.add(d); const rod = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.9, 10), gold); rod.rotation.z = HALF; rod.position.set(-2.2, 3.72, -S + .11); scene.add(rod); }
  swap('kSandik', 'sandik', g => put('sandik', 0, 0, 0, 0, [1.08, 1.3, 1.2], { parent: g }));
  swap('kMasa', 'masa2', null); put('masa2', -3.1, 0, 1.3, HALF, [1.2, 1, 1.05]);
  swap('kSandalye', 'sandalye', g => put('sandalye', 0, 0, 0, -HALF, 1, { parent: g }));
  put('koltuk', 1.45, 0, -1.35, .83, 1.02, { box: [.42, .42] }); put('puf', 2.05, 0, -.72, .83, .6, { box: [.24, .24] });
  swap('sTablo', 'cerceve', null); put('cerceve', S - .43, 2.4, .2, -HALF, 1.9);
  put('avize', .3, H, .2, 0, 1.35, { quiet: true }); glow(.3, H - 1.05, .2, 1.8, .22);

  // corridor
  swap('zirh', 'bust', g => { const p = new THREE.Mesh(new THREE.BoxGeometry(.5, 1.05, .5), mats.stone); p.position.y = .525; p.castShadow = p.receiveShadow = true; g.add(p); put('bust', 0, 1.05, 0, 0, 1.35, { parent: g }); });
  swap('kTablo', 'tablo', null);
  if (M.tablo) { // portraits: faces from the people deck
    const im = new Image(); im.src = 'kimim/kart/insan.jpg'; await im.decode().catch(() => {});
    [[-4.4, 6], [2.6, 7]].forEach(([x, i]) => {
      put('tablo', x, 2.3, S + T + .03, 0, 1.55);
      const t = canvasTex(352, 512, (g, w, h) => { g.fillStyle = '#1d120b'; g.fillRect(0, 0, w, h); g.drawImage(im, i % 8 * 352 + 28, (i / 8 | 0) * 392, 270, 392, 0, 0, w, h); g.fillStyle = 'rgba(70,35,10,.22)'; g.fillRect(0, 0, w, h); });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(.78, 1.16), new THREE.MeshStandardMaterial({ map: t, roughness: .7 })); p.position.set(x, 2.3, S + T + .062); scene.add(p);
    });
  }
  put('kalkan', 1.1, 2.35, S + T + .08, 0, .85); put('kalkan', 3.9, 2.35, S + T + .08, 0, .85);
  put('saat', -3.1, 0, S + T + .22, 0, 1.12, { box: [.36, .26] });
  put('vazo', 5.5, 1.0, CZ1 + .08, 0, .8);
  for (const x of [-6.2, -.8, 4.6]) { put('fener', x, H, 5.6, 0, 1.3, { quiet: true }); glow(x, H - .8, 5.6, 1, .4); }

  // library, classroom, potions, Great Hall
  put('fener', 10.2, H, 5.65, 0, 1.5, { quiet: true }); glow(10.2, H - .95, 5.65, 1.2, .4);
  for (const x of [9.8, 10.6]) { put('sandalye', x, 0, 5.05, Math.PI, 1, { box: [.22, .26] }); put('sandalye', x, 0, 6.25, 0, 1, { box: [.22, .26] }); }
  put('fener', -6.2, H, 10.4, 0, 1.5, { quiet: true }); glow(-6.2, H - .95, 10.4, 1.2, .4);
  put('sandalye', -7.7, 0, 12.72, Math.PI, 1);
  const k = put('kitaplik', -4.4, 0, 8.12, 0, 1.05, { box: [.72, .32] }); if (k) shelve(k, scene);
  put('fener', 1.5, H, 10.3, 0, 1.4, { quiet: true }); put('fici', 2.05, 0, 12.35, .5, .95, { box: [.36, .36] }); put('kazan', 1.02, .855, 12.25, .4, .85);
  swap('hKoltuk', 'sandalye', g => put(g.userData.big && M.koltuk ? 'koltuk' : 'sandalye', 0, 0, 0, 0, 1.2, { parent: g }));
  for (const z of [-1.5, 1.5]) { put('avize', HD_XC, HALL.h, z, 0, 2, { quiet: true }); glow(HD_XC, HALL.h - 1.6, z, 2.6, .3); }

  // terrace
  put('kapi', CX0 - T - .1, .03, -2, -HALF, 1.25);
  for (const z of [3.3, 7.95]) put('heykel', CX0 - T - .85, .02, z, -HALF, 1, { box: [.72, .7] });
  put('fici', CX0 - T - .5, 0, 9.6, 1, 1, { box: [.4, .4] }); put('fici', CX0 - T - .5, 0, 10.45, 2.4, 1, { box: [.4, .4] });

  // ---- Quaternius' props and plants (models/esya)
  const many = (n, at, room, tint, metal) => { // one instanced draw per material; at: matrices
    if (!M[n]) return; const g = new THREE.Group(), c = new THREE.Color();
    M[n].traverse(o => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry, metal || o.material, at.length); at.forEach((m, i) => { im.setMatrixAt(i, m); if (tint) im.setColorAt(i, c.setHex(tint[i])); }); im.castShadow = im.receiveShadow = true; g.add(im); });
    scene.add(g); g.userData.at = room; placed.push(g);
  };
  const mat = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
  const each = (kind, f) => scene.traverse(o => { if (o.userData.eski === kind) f(o); });
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // corridor: torches, bench, stool
  swap('mesale', 'Torch_Metal', g => { const [x, z, dir] = g.userData.at; put('Torch_Metal', x, 2.12, z + dir * .02, dir > 0 ? 0 : Math.PI, .85, { quiet: true }); });
  swap('kSira', 'Bench', null); put('Bench', -.5, 0, CZ1 - .3, 0, [.52, .94, .85]);
  swap('tabure', 'Stool', g => put('Stool', 0, 0, 0, 0, .8, { parent: g }));
  // cauldrons, with the glowing brew lifted to the new rim
  swap('kazan', 'Cauldron', g => { put('Cauldron', 0, 0, 0, .4, .74, { parent: g }); for (const c of g.children) if (c.userData.kal) { c.position.y = .47; c.scale.setScalar(1.45); } });
  // library: rows of modelled books, tables
  if (M.BookGroup_Medium_1) {
    const sets = [[], [], []]; let k = 0;
    each('kitap', b => { for (const [g, y] of b.userData.rows) for (const x of [-.4, .4]) { g.updateMatrixWorld(true); sets[k++ % 3].push(mat(x + (rnd() - .5) * .04, y + .02, -.03, Math.PI, [.7, 1.1 + rnd() * .2, 1]).premultiply(g.matrixWorld)); } });
    swap('kitap', 'BookGroup_Medium_1', null); sets.forEach((s, i) => many('BookGroup_Medium_' + (i + 1), s, [10.2, 1, 5.6]));
  }
  swap('oMasa', 'Table_Large', null); for (const z of [4.35, 6.95]) { put('Table_Large', 10.2, 0, z, 0, [.55, .98, .76]); put('Book_Stack_2', 9.65, .795, z - .22, .5, .9); }
  // Great Hall: tables, benches, plates, goblets, high table, lectern
  swap('uMasa', 'Table_Large', g => { put('Table_Large', 0, 0, 0, HALF, [1.2, .98, .74], { parent: g }); for (const x of [-.62, .62]) put('Bench', x, 0, 0, HALF, [1.2, .92, .66], { parent: g }); });
  const seats = []; for (const tx of [-7.9, -5.4]) for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) seats.push([tx, sx, -.6 + k * .65]);
  swap('tabak', 'Table_Plate', null); many('Table_Plate', seats.map(([x, s, z]) => mat(x + s * .23, .797, z, 0, .8)), [HD_XC, 1, 0], null, gold);
  swap('kadeh', 'Chalice', null); many('Chalice', seats.map(([x, s, z]) => mat(x + s * .2, .797, z + .25, z, .72)), [HD_XC, 1, 0], null, gold);
  for (const tx of [-7.9, -5.4]) for (const z of [-.3, 1.7]) put('CandleStick_Triple', tx, .797, z, HALF, .8);
  swap('yMasa', 'Table_Large', null); put('Table_Large', HD_XC, .3, -3.85, 0, [1.12, 1, .68]);
  for (const x of [-1.1, 1.1]) put('CandleStick_Triple', HD_XC + x, 1.11, -3.85, 0, .9);
  swap('kursu', 'BookStand', g => put('BookStand', 0, 0, 0, 0, .95, { parent: g }));
  // classroom
  swap('dSira', 'Table_Large', g => { put('Table_Large', 0, 0, 0, HALF, [.39, .94, .46], { parent: g }); put('Chair_1', .5, 0, 0, -HALF, .9, { parent: g }); });
  swap('oDesk', 'Workbench', null); put('Workbench', -7.7, 0, 12.15, 0, [.76, .94, .74]); put('Book_Stack_1', -8.2, .835, 12.2, .3, .9);
  // potions: bottles on the shelves, bench, cupboard
  const P0 = [], brews = [[], [], []], tints = [[], [], []], hues = [0x9dffc0, 0xd0a8ff, 0xffb070, 0x90d0ff, 0xff98b0, 0xf6f690];
  each('sise', o => { if (P0.length) return; const m = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); const v = new THREE.Vector3().setFromMatrixPosition(m), s = new THREE.Vector3().setFromMatrixScale(m); P0.push([v.x, v.y - .1 * s.y, v.z]); } });
  P0.forEach(([x, y, z], i) => { const k = i * 7 % 3; brews[k].push(mat(x, y, z, rnd() * 6, .9 + rnd() * .3)); tints[k].push(hues[i * 5 % 6]); });
  swap('sise', 'Potion_1', null); ['Potion_1', 'Potion_2', 'Potion_4'].forEach((n, k) => many(n, brews[k], [1.5, 1, 10.3], tints[k]));
  swap('iMasa', 'Workbench', null); each('iMasa', o => { if (!o.parent.userData.dolu) { o.parent.userData.dolu = true; put('Workbench', 0, 0, 0, 0, [.95, .955, .7], { parent: o.parent }); put('SmallBottles_1', -.25, .86, -.18, .2, 1, { parent: o.parent }); put('Scroll_1', .2, .86, .2, .5, 1, { parent: o.parent }); } });
  swap('iDolap', 'Bookcase_2', g => { const c = put('Bookcase_2', 0, 0, .05, Math.PI, [.86, .92, 1.1], { parent: g }); ledges(c).forEach((y, r) => { for (let i = 0; i < 5; i++) put(['Potion_1', 'Potion_4', 'Potion_2', 'SmallBottles_1', 'Book_Stack_1'][(i * 3 + r) % 5], -.4 + i * .2, y, .02, i, .8, { parent: g, quiet: true }); }); });
  // terrace: tree, meadow, benches, lamps, practice dummies, crates
  const GX = -17.5, GZ = 6, spot = (r0, r1) => { const a = rnd() * 6.283, r = r0 + Math.sqrt(rnd()) * (r1 - r0); return [GX + Math.cos(a) * r, .01, GZ + Math.sin(a) * r]; }, field = [-17.5, 1, 6];
  swap('agac', 'CommonTree_1', null); put('CommonTree_1', GX + .3, .1, GZ - .5, .7, .68);
  swap('cim', 'Grass_Common_Short', null);
  many('Grass_Common_Short', Array.from({ length: 420 }, () => mat(...spot(0, 4.35), rnd() * 6, .22 + rnd() * .16)), field);
  many('Grass_Wispy_Short', Array.from({ length: 70 }, () => mat(...spot(.6, 4), rnd() * 6, .22 + rnd() * .14)), field);
  many('Flower_3_Group', Array.from({ length: 16 }, () => mat(...spot(1, 4.1), rnd() * 6, .16 + rnd() * .07)), field);
  many('Flower_4_Group', Array.from({ length: 12 }, () => mat(...spot(1, 4.1), rnd() * 6, .14 + rnd() * .06)), field);
  many('Fern_1', Array.from({ length: 8 }, () => mat(...spot(.5, 3.6), rnd() * 6, .2 + rnd() * .1)), field);
  for (const [n, x, z, s] of [['Bush_Common_Flowers', .85, -.95, .3], ['Bush_Common', -.2, -.85, .34], ['Rock_Medium_1', .35, .05, .16]]) put(n, GX + x, .06, GZ + z, x * 5, s);
  swap('tBank', 'Bench', g => put('Bench', 0, 0, 0, 0, [.68, .94, .9], { parent: g }));
  swap('direk', 'Lantern_Wall', o => put('Lantern_Wall', o.position.x, 1.95, o.position.z, Math.atan2(GX - o.position.x, GZ - o.position.z), .62));
  each('hedef', () => {}); swap('hedef', 'Dummy', g => { const d = put('Dummy', 0, -.06, 0, 0, .92, { parent: g }), i = g.children.find(c => c.userData.dummy !== undefined).userData.dummy; d.traverse(o => { o.userData.dummy = i; }); });
  swap('kasa', 'Crate_Wooden', g => { const s = g.userData.size; put('Crate_Wooden', 0, .05 * s, 0, 0, [s / .84, s / .93, s / .91], { parent: g }); });
  swap('sepet', 'FarmCrate_Apple', g => fitBox(put(['FarmCrate_Apple', 'FarmCrate_Carrot', 'Bucket_Wooden_1'][g.userData.no], 0, 0, 0, 0, 1, { parent: g }), .5));
  put('Barrel_Apples', CX0 - T - .5, 0, 11.3, 0, .9, { box: [.36, .36] });
  // game table
  swap('karsi', 'sandalye', g => put('sandalye', 0, 0, -2.3, 0, [1.15, 1, 1.05], { parent: g })); swap('yigin', 'Book_Stack_1', g => put('Book_Stack_1', 0, 0, 0, .3, .9, { parent: g }));

  // draw only what can be seen: the wizard's own room, the corridor and terrace, and rooms whose door stands open
  const v = new THREE.Vector3(), byRoom = new Map();
  scene.updateMatrixWorld(true);
  for (const g of placed) { g.userData.at ? v.set(...g.userData.at) : g.getWorldPosition(v); const r = rooms.find(r => inside(r, v)) || null; (byRoom.get(r) || byRoom.set(r, []).get(r)).push(g); }
  let last = '';
  return p => {
    const here = rooms.find(r => inside(r, p)), out = !here || here.door.open > .02;
    const key = rooms.map(r => r === here || out && r.door.open > .02 ? 1 : 0).join('') + +out;
    if (key === last) return; last = key;
    for (const [r, gs] of byRoom) { const on = r ? r === here || out && r.door.open > .02 : out; for (const g of gs) g.visible = on; }
  };
}
const inside = (r, p) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1;

function boxUV(g, done) { // UVs in metres on box shapes, planks running along the longest side
  if (done.has(g) || !/Box/.test(g.type) || !g.attributes.uv) return; done.add(g); g.computeBoundingBox();
  const s = g.boundingBox.getSize(new THREE.Vector3()).toArray(), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, off = (s[0] * 7.3 + s[1] * 3.1 + s[2] * 5.7) % 1;
  for (let i = 0; i < p.count; i++) {
    const a = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs), k = a.indexOf(Math.max(...a)), [u, v] = [0, 1, 2].filter(j => j !== k).sort((x, y) => s[y] - s[x]), q = [p.getX(i), p.getY(i), p.getZ(i)];
    uv.setXY(i, q[u] + off, q[v] + off * 1.7);
  }
  uv.needsUpdate = true;
}
function shelve(shelf, scene) { // books on every board of a shelf model
  shelf.updateMatrixWorld(true); const ray = new THREE.Raycaster(shelf.localToWorld(new THREE.Vector3(.1, 3, 0)), new THREE.Vector3(0, -1, 0)), ys = [];
  for (const h of ray.intersectObject(shelf, true)) if (h.face.normal.y > .5 && h.point.y > .02 && h.point.y < 1.95 && !ys.some(y => Math.abs(y - h.point.y) < .15)) ys.push(h.point.y);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .75 }), 200), m = new THREE.Matrix4(), c = new THREE.Color(), cols = [0x6b1d1d, 0x1f3b5a, 0x2d4a2a, 0x5a3b1a, 0x3e2a4f, 0x7a5a20]; let n = 0;
  ys.forEach((y, r) => { for (let x = -.56; x < .5 && n < 200;) { const w = .035 + (n * 7 % 5) * .009, h = .19 + (n * 11 % 6) * .014; if (n * 13 % 17 === 0) x += .12; m.makeScale(w, h, .2).setPosition(shelf.position.x + x + w / 2, y + h / 2, shelf.position.z); mesh.setMatrixAt(n, m); mesh.setColorAt(n++, c.setHex(cols[(n + r) * 5 % 6])); x += w + .004; } });
  mesh.count = n; mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
}

// the prop pack: every model is a named node of one file, all sharing a few trim-sheet textures
async function props(gl, tl, M) {
  const D = 'models/esya/', tex = async (n, colour) => { const t = await tl.loadAsync(D + n + '.webp'); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const trim = async n => { const [map, normalMap, arm] = await Promise.all([tex(n + '_renk', 1), tex(n + '_normal'), tex(n + '_arm')]); return { map, normalMap, aoMap: arm, roughnessMap: arm, metalnessMap: arm, metalness: 1 }; };
  const leafy = async (n, o = {}) => ({ map: await tex(n, 1), alphaTest: .45, side: THREE.DoubleSide, roughness: .85, ...o });
  const [prop, doga, F, Me, C, P, l1, l2, fl, gr, le, ro, ba] = await Promise.all([gl.loadAsync(D + 'prop.glb'), gl.loadAsync(D + 'doga.glb'), trim('Furniture'), trim('Metal'), trim('Cloth'), trim('Props'), leafy('Leaves_NormalTree'), leafy('Leaves_TwistedTree'), leafy('Flowers'), leafy('Grass', { alphaTest: 0 }), leafy('Leaves'), leafy('Rocks', { alphaTest: 0 }), leafy('Bark_NormalTree', { alphaTest: 0 })]);
  const mt = o => new THREE.MeshStandardMaterial(o), T = { MI_Trim_Furniture: mt(F), MI_Trim_Metal: mt(Me), MI_Trim_Cloth: mt(C), MI_Banner: mt({ ...C, side: THREE.DoubleSide }), MI_Trim_Props: mt(P), MI_Trim_Props_Vertex: mt({ ...P, vertexColors: true, color: new THREE.Color(2.8, 2.8, 2.8) }), MI_Trim_Metal_Vertex: mt({ ...Me, vertexColors: true }), MI_Page_Empty: mt({ color: 0xe8d8b0, roughness: .9 }),
    Leaves_NormalTree: mt(l1), Leaves_TwistedTree: mt(l2), Flowers: mt(fl), Grass: mt(gr), Leaves: mt(le), Rocks: mt(ro), Bark_NormalTree: mt(ba) };
  for (const g of [prop, doga]) for (const n of [...g.scene.children]) {
    n.traverse(o => { if (!o.isMesh) return; const m = T[o.material.name]; if (m) o.material = m; if (m?.vertexColors && !o.geometry.attributes.color) o.material = o.material.name === '' && /Metal/.test(o.name) ? T.MI_Trim_Metal : T.MI_Trim_Props; o.castShadow = o.receiveShadow = true; });
    n.updateMatrixWorld(true); // instancing uses the bare geometry, so bake each mesh's own transform into it
    n.traverse(o => { if (o.isMesh && !o.matrixWorld.equals(new THREE.Matrix4())) { const g = o.geometry = o.geometry.clone(); for (const k of ['position', 'normal']) { const a = g.attributes[k], f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); } g.setAttribute(k, new THREE.BufferAttribute(f, 3)); } g.applyMatrix4(o.matrixWorld); } });
    const flat = new THREE.Group(); n.traverse(o => { if (o.isMesh) { const m = new THREE.Mesh(o.geometry, o.material); m.castShadow = m.receiveShadow = true; flat.add(m); } }); M[n.name] = flat;
  }
}
function fitBox(g, w) { if (!g) return; const b = new THREE.Box3().setFromObject(g.children[0]), s = b.getSize(new THREE.Vector3()); g.scale.setScalar(w / Math.max(s.x, s.z) * g.scale.x); }
function ledges(g) { // heights of a cupboard's boards, seen from above
  g.updateMatrixWorld(true); const o = g.localToWorld(new THREE.Vector3(.07, 4, 0)), ys = [];
  for (const h of new THREE.Raycaster(o, new THREE.Vector3(0, -1, 0)).intersectObject(g, true)) if (h.face.normal.y > .5 && !ys.some(y => Math.abs(y - h.point.y) < .2)) ys.push(h.point.y);
  return ys;
}
