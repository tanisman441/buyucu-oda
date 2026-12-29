// The 24 characters, the questions, and their 3D-rendered portrait cards.
import * as THREE from 'three';

// name, hair colour, hair style, eyes, extras (g glasses, s hat, b beard, m moustache, e earrings), skin, shirt
const RAW = `Ahmet,siyah,kısa,kahverengi,gm,1,2a5d6b
Elif,siyah,uzun,yeşil,e,0,8a2f3b
Burak,kahverengi,kısa,mavi,b,1,3d5a80
Zeynep,kahverengi,uzun,kahverengi,g,2,b5762a
Cem,kızıl,kısa,yeşil,b,0,33513a
Defne,kızıl,uzun,mavi,s,0,5b3a6e
Hasan,beyaz,kel,kahverengi,bm,2,6b3a24
Nermin,beyaz,kıvırcık,mavi,ge,0,7a3b52
Kaan,sarı,kısa,mavi,,1,a3392b
Selin,sarı,uzun,yeşil,ge,0,2f6f73
Tarık,siyah,kıvırcık,kahverengi,m,3,c08a2e
Ayla,siyah,kıvırcık,yeşil,se,3,8c2f45
Orhan,kahverengi,kel,mavi,gm,1,41506b
Leyla,kahverengi,kıvırcık,kahverengi,e,2,3f7a6a
Mert,kızıl,kıvırcık,mavi,g,0,2c3e63
Pelin,kızıl,uzun,kahverengi,e,1,355c3f
Yusuf,beyaz,kısa,kahverengi,gb,3,7b2d26
Sevgi,beyaz,uzun,yeşil,,1,4a4e8c
Deniz,sarı,kıvırcık,kahverengi,s,1,2d6a6a
Ece,sarı,uzun,mavi,s,0,b0482f
Rıza,siyah,kel,yeşil,b,3,8a6a2c
Volkan,kahverengi,kısa,yeşil,sm,2,5a2f2f
İpek,siyah,uzun,mavi,,2,a0522d
Barış,sarı,kısa,kahverengi,bm,1,2f4a3a`;
export const CH = RAW.split('\n').map(l => { const [name, hair, style, eye, x, skin, shirt] = l.split(','); return { name, hair, style, eye, x, skin: +skin, shirt: '#' + shirt }; });
const has = f => c => c.x.includes(f), hair = h => c => c.style !== 'kel' && c.hair === h, sty = s => c => c.style === s, eye = e => c => c.eye === e;
export const QS = [
  ['Saç', 'siyah saç', 'Saçı siyah mı?', hair('siyah')], ['Saç', 'kahverengi saç', 'Saçı kahverengi mi?', hair('kahverengi')], ['Saç', 'sarı saç', 'Saçı sarı mı?', hair('sarı')],
  ['Saç', 'kızıl saç', 'Saçı kızıl mı?', hair('kızıl')], ['Saç', 'beyaz saç', 'Saçı beyaz mı?', hair('beyaz')],
  ['Saç', 'uzun saç', 'Saçı uzun mu?', sty('uzun')], ['Saç', 'kıvırcık saç', 'Saçı kıvırcık mı?', sty('kıvırcık')], ['Saç', 'kel', 'Kel mi?', sty('kel')],
  ['Yüz', 'sakal', 'Sakalı var mı?', has('b')], ['Yüz', 'bıyık', 'Bıyığı var mı?', has('m')], ['Yüz', 'mavi göz', 'Gözleri mavi mi?', eye('mavi')],
  ['Yüz', 'yeşil göz', 'Gözleri yeşil mi?', eye('yeşil')], ['Yüz', 'kahverengi göz', 'Gözleri kahverengi mi?', eye('kahverengi')],
  ['Aksesuar', 'gözlük', 'Gözlüğü var mı?', has('g')], ['Aksesuar', 'şapka', 'Şapkası var mı?', has('s')], ['Aksesuar', 'küpe', 'Küpesi var mı?', has('e')],
].map(([group, label, text, test]) => ({ group, label, text, test }));

const SKIN = ['#f3c9a8', '#e3ab82', '#bd7f56', '#80502f'], HAIR = { siyah: '#1d1a20', kahverengi: '#5c3519', sarı: '#e0b04a', kızıl: '#b8441a', beyaz: '#e6e2da' }, EYE = { mavi: '#2f86d6', yeşil: '#3f9a4a', kahverengi: '#6b3a17' };
const BACK = ['#3c5a63', '#6a2b2b', '#8a672c', '#35456b', '#4d5a38'];

function bust(c) {
  const g = new THREE.Group();
  const M = (color, roughness = .65, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, ...o });
  const put = (geo, mat, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const ball = new THREE.SphereGeometry(1, 40, 28);
  const skin = M(SKIN[c.skin], .55, { sheen: .5, sheenColor: new THREE.Color('#ffb090') }), hairM = M(HAIR[c.hair], .5, { sheen: .8, sheenColor: new THREE.Color(HAIR[c.hair]).lerp(new THREE.Color('#fff'), .35) });
  const goldM = new THREE.MeshStandardMaterial({ color: '#f0b944', metalness: .7, roughness: .25 }), dark = M('#1b1512', .3);
  // body
  const shirt = M(c.shirt, .85, { sheen: 1, sheenColor: new THREE.Color(c.shirt).lerp(new THREE.Color('#fff'), .4) });
  put(new THREE.CylinderGeometry(.36, .42, .7, 24), skin, [0, -1.15, -.05]);
  put(ball, shirt, [0, -2.15, -.1], [1.45, .95, .75]);
  put(new THREE.TorusGeometry(.46, .13, 12, 32), shirt, [0, -1.32, -.03], [1, 1, 1], [Math.PI / 2, 0, 0]);
  // head
  put(ball, skin, [0, 0, 0], [.93, 1.05, .9]);
  for (const s of [-1, 1]) {
    put(ball, skin, [s * .93, -.03, -.02], [.13, .23, .17]);
    put(ball, M('#fbf7ef', .2), [s * .34, .08, .74], [.19, .22, .11]);
    put(ball, M(EYE[c.eye], .15), [s * .33, .07, .825], [.125, .14, .05]);
    put(ball, dark, [s * .33, .07, .865], [.062, .072, .03]);
    put(ball, new THREE.MeshBasicMaterial({ color: '#fff' }), [s * .33 + .045, .125, .89], [.026, .026, .02]);
    put(new THREE.CapsuleGeometry(.045, .22, 6, 12), c.style === 'kel' && !c.x.includes('b') && !c.x.includes('m') ? dark : hairM, [s * .35, .4, .81], [1, 1, .7], [0, 0, Math.PI / 2 - s * .14]);
    put(ball, M(new THREE.Color(SKIN[c.skin]).lerp(new THREE.Color('#e0503c'), .28), .8), [s * .55, -.24, .645], [.16, .1, .06], [0, s * .6, 0]);
    if (c.x.includes('e')) put(new THREE.TorusGeometry(.14, .038, 10, 28), goldM, [s * .97, -.4, .06], [1, 1, 1], [0, s * .5, 0]);
  }
  put(ball, skin, [0, -.13, .92], [.12, .12, .12]);
  const beard = c.x.includes('b');
  put(new THREE.TorusGeometry(.21, .035, 8, 24, Math.PI), M('#8c2a26', .5), [0, -.34, beard ? .97 : .85], [1, .75, 1], [beard ? 0 : .3, 0, Math.PI]);
  if (beard) {
    put(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 1.88, Math.PI - 1.88), hairM, [0, 0, .01], [.99, 1.2, .99]);
    for (const s of [-1, 1]) put(ball, hairM, [s * .84, -.28, .1], [.12, .3, .26]);
  }
  if (c.x.includes('m')) for (const s of [-1, 1]) put(ball, hairM, [s * .17, -.29, .95], [.22, .085, .1], [0, 0, -s * .3]);
  // hair
  const cap = (k = 1) => {
    put(new THREE.SphereGeometry(1, 40, 24, 0, Math.PI * 2, 0, 1.2), hairM, [0, .05, -.05], [1.0 * k, 1.1 * k, 1.0 * k], [-.32, 0, 0]);
    put(new THREE.SphereGeometry(1, 40, 24, Math.PI, Math.PI, 0, 2.05), hairM, [0, .04, .1], [1.02 * k, 1.09 * k, 1.05 * k]);
  };
  if (c.style === 'kısa') { cap(); for (let i = 0; i < 5; i++) put(ball, hairM, [-.5 + i * .25, .74 - Math.abs(i - 1) * .035, .55 - Math.abs(i - 2) * .06], [.27, .17, .25], [.2, 0, -.35]); }
  if (c.style === 'uzun') {
    cap(1.03); put(ball, hairM, [0, -.55, -.45], [1.08, 1.35, .48]);
    for (const s of [-1, 1]) { put(new THREE.CapsuleGeometry(.23, 1.25, 8, 20), hairM, [s * .95, -.55, .05], [1, 1, 1.1], [0, 0, s * .06]); put(ball, hairM, [s * .47, .66, .5], [.5, .22, .3], [.35, 0, -s * .55]); }
  }
  if (c.style === 'kıvırcık') for (let i = 0; i < 150; i++) {
    const y = 1 - 2 * (i + .5) / 150, r = Math.sqrt(1 - y * y), a = i * 2.39996, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (y > .5 || (z < .15 && y > -.5)) put(new THREE.SphereGeometry(1, 14, 10), hairM, [x * 1.02, y * 1.08 + .06, z * .98 - .04], Array(3).fill(.2 + (i * 7 % 5) * .018));
  }
  if (c.x.includes('g')) {
    for (const s of [-1, 1]) { put(new THREE.TorusGeometry(.265, .034, 12, 40), dark, [s * .34, .07, .98]); put(new THREE.BoxGeometry(.04, .04, .95), dark, [s * .76, .1, .5], [1, 1, 1], [0, s * .32, 0]); }
    put(new THREE.CapsuleGeometry(.03, .1, 4, 8), dark, [0, .1, 1], [1, 1, 1], [0, 0, Math.PI / 2]);
  }
  if (c.x.includes('s')) {
    const h = new THREE.Color(c.shirt).multiplyScalar(.75), hm = M(h, .8, { sheen: 1, sheenColor: h.clone().lerp(new THREE.Color('#fff'), .4) });
    put(new THREE.CylinderGeometry(1.42, 1.42, .07, 48), hm, [0, .66, 0], [1, 1, .95], [-.1, 0, 0]);
    put(new THREE.CylinderGeometry(.78, .97, .62, 40), hm, [0, .97, -.04], [1, 1, 1], [-.1, 0, 0]);
    put(new THREE.CylinderGeometry(.95, .985, .15, 40), goldM, [0, .77, -.02], [1, 1, 1], [-.1, 0, 0]);
  }
  return g;
}

const W = 384, HH = 490;
export function makeFaces() {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(352, 392);
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const cam = new THREE.PerspectiveCamera(28, 352 / 392, .1, 30); cam.position.set(0, .05, 6.9); cam.lookAt(0, -.12, 0);
  const out = CH.map((c, i) => {
    const s = new THREE.Scene(), bg = new THREE.Color(BACK[(i * 3 + (i / 8 | 0)) % 5]);
    s.background = bg; s.add(new THREE.HemisphereLight('#fff1dc', '#5a3a28', 1.5));
    const key = new THREE.DirectionalLight('#ffe2b8', 3); key.position.set(-2.4, 3, 4.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.002; key.shadow.normalBias = .03; key.shadow.radius = 5;
    const rim = new THREE.DirectionalLight('#ff9a50', 2.4); rim.position.set(3.5, 1.5, -2.5); s.add(key, rim);
    const b = bust(c); b.rotation.y = -.16 + (i % 3) * .16; s.add(b); r.render(s, cam);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = HH; const g = cv.getContext('2d');
    g.fillStyle = '#efe0bd'; g.fillRect(0, 0, W, HH); g.drawImage(r.domElement, 16, 82, 352, 392);
    const v = g.createRadialGradient(192, 262, 130, 192, 272, 310); v.addColorStop(0, 'rgba(20,8,2,0)'); v.addColorStop(1, 'rgba(20,8,2,.5)'); g.fillStyle = v; g.fillRect(16, 82, 352, 392);
    g.strokeStyle = '#a8772f'; g.lineWidth = 5; g.strokeRect(16, 82, 352, 392);
    g.fillStyle = '#33190c'; g.font = '800 60px Nunito, sans-serif'; g.textAlign = 'center'; g.fillText(c.name, W / 2, 62);
    s.traverse(o => o.geometry?.dispose());
    return cv;
  });
  r.dispose(); r.forceContextLoss();
  return out;
}
