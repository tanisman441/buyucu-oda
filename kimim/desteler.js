// The three card decks: 24 characters each, the questions that tell them apart, and the picture sheet they are cut from.
// kimim/kart/<id>.jpg holds the portraits in this order, 8 across and 3 down (made by tools/kartlar).
const has = f => c => c.x.includes(f), is = (k, v) => c => c[k] === v;
const qs = l => l.map(([label, text, test]) => ({ label, text, test }));
const rows = (raw, f) => raw.trim().split('\n').map(l => f(l.trim().split(',')));

// x: g glasses, s hat, b beard, m moustache, e earrings
const insan = rows(`Ahmet,siyah,kısa,kahverengi,gm
Elif,siyah,uzun,yeşil,e
Burak,kahverengi,kısa,mavi,b
Zeynep,kahverengi,uzun,kahverengi,g
Cem,kızıl,kısa,yeşil,b
Defne,kızıl,uzun,mavi,s
Hasan,beyaz,kel,kahverengi,b
Nermin,beyaz,kıvırcık,mavi,ge
Kaan,sarı,kısa,mavi,
Selin,sarı,uzun,yeşil,ge
Tarık,siyah,kıvırcık,kahverengi,m
Ayla,siyah,kıvırcık,yeşil,se
Orhan,kahverengi,kel,mavi,gm
Leyla,kahverengi,kıvırcık,kahverengi,e
Mert,kızıl,kıvırcık,mavi,g
Pelin,kızıl,uzun,kahverengi,e
Yusuf,beyaz,kısa,kahverengi,gb
Sevgi,beyaz,uzun,yeşil,
Deniz,sarı,kıvırcık,kahverengi,s
Ece,sarı,uzun,mavi,s
Rıza,siyah,kel,yeşil,b
Volkan,kahverengi,kısa,yeşil,sm
İpek,siyah,uzun,mavi,
Barış,sarı,kısa,kahverengi,b`, ([name, hair, style, eye, x]) => ({ name, hair, style, eye, x }));
const hair = h => c => c.style !== 'kel' && c.hair === h;

// x: m mammal, e eats meat, v lives in homes or farms, y lays eggs, d four legs, b horns, ç stripes, n spots, t orange, l green, w black and white, g grey, a beak, u flies, k heavier than a person, s lives in water too
const hayvan = rows(`Aslan,medk
Kaplan,medçtk
Fil,mdgk
Zürafa,mdbnk
Zebra,mdçwk
Panda,mdwk
Kurt,medg
Tilki,medt
Tavşan,mvdg
Kedi,mevdt
Köpek,mevd
At,mvdk
İnek,mvdbnwk
Koyun,mvd
Kartal,eyau
Baykuş,eygau
Papağan,vyau
Penguen,eywas
Timsah,eydlks
Kaplumbağa,ydl
Kurbağa,eydls
Ahtapot,eys
Yunus,megks
Yılan,eyl`, ([name, x]) => ({ name, x }));

// x: k woman, m eye mask, p cape, h helmet or hood, b beard, g glowing eyes, a fire, i ice or water, y lightning, w wings, r robot, u long hair
const kahraman = rows(`Kızılkor,kırmızı,ba
Alevra,kırmızı,kmau
Kalkan,kırmızı,mp
Demirci,kırmızı,gr
Kıvılcım,sarı,kmy
Yıldırım,sarı,pby
Şahin,sarı,hw
Güneş,sarı,kpga
Volta,mavi,khy
Buzkıran,mavi,pbi
Ayaz,mavi,kpiu
Dalga,mavi,mi
Kobalt,mavi,gr
Gölge,siyah,mph
Gece,siyah,kmgu
Kuzgun,siyah,mw
Pars,siyah,khg
Zümrüt,yeşil,kpgu
Sarmaşık,yeşil,ku
Kaya,yeşil,b
Çekirge,yeşil,h
Kozmo,mor,phg
Galaksi,mor,kmpu
Mekanik,mor,kru`, ([name, suit, x]) => ({ name, suit, x }));

export const DECKS = {
  insan: { name: 'İnsanlar', CH: insan, QS: qs([
    ['siyah saç', 'Saçı siyah mı?', hair('siyah')], ['kahverengi saç', 'Saçı kahverengi mi?', hair('kahverengi')], ['sarı saç', 'Saçı sarı mı?', hair('sarı')], ['kızıl saç', 'Saçı kızıl mı?', hair('kızıl')], ['beyaz saç', 'Saçı beyaz mı? (keller sayılmaz)', hair('beyaz')],
    ['uzun saç', 'Saçı uzun mu?', is('style', 'uzun')], ['kıvırcık saç', 'Saçı kıvırcık mı?', is('style', 'kıvırcık')], ['kel', 'Kel mi?', is('style', 'kel')],
    ['sakal', 'Sakalı var mı?', has('b')], ['yalnız bıyık', 'Sakalsız, sadece bıyıklı mı?', has('m')], ['mavi göz', 'Gözleri mavi mi?', is('eye', 'mavi')], ['yeşil göz', 'Gözleri yeşil mi?', is('eye', 'yeşil')], ['kahverengi göz', 'Gözleri kahverengi mi?', is('eye', 'kahverengi')],
    ['gözlük', 'Gözlüğü var mı?', has('g')], ['şapka', 'Şapkası var mı?', has('s')], ['küpe', 'Küpesi var mı?', has('e')]]) },
  hayvan: { name: 'Hayvanlar', CH: hayvan, QS: qs([
    ['memeli', 'Memeli mi?', has('m')], ['et yer', 'Et yer mi?', has('e')], ['evde ya da çiftlikte', 'Evde ya da çiftlikte yaşar mı?', has('v')], ['yumurtlar', 'Yumurtlar mı?', has('y')], ['dört ayaklı', 'Dört ayaklı mı?', has('d')],
    ['insandan ağır', 'İnsandan ağır mı?', has('k')], ['suda da yaşar', 'Suda da yaşar mı?', has('s')], ['uçar', 'Uçar mı?', has('u')], ['gaga', 'Gagası var mı?', has('a')], ['boynuz', 'Boynuzu var mı?', has('b')],
    ['çizgili', 'Çizgili mi?', has('ç')], ['benekli', 'Benekli mi?', has('n')], ['turuncu', 'Rengi turuncu mu?', has('t')], ['yeşil', 'Rengi yeşil mi?', has('l')], ['gri', 'Rengi gri mi?', has('g')], ['siyah beyaz', 'Siyah beyaz mı?', has('w')]]) },
  kahraman: { name: 'Süper kahramanlar', CH: kahraman, QS: qs([
    ['kadın', 'Kadın mı?', has('k')], ['maske', 'Göz maskesi var mı?', has('m')], ['pelerin', 'Pelerini var mı?', has('p')], ['kask ya da başlık', 'Kaskı ya da başlığı var mı?', has('h')], ['uzun saç', 'Saçı uzun mu?', has('u')], ['sakal', 'Sakalı var mı?', has('b')],
    ['parlayan göz', 'Gözleri parlıyor mu?', has('g')], ['robot', 'Robot mu?', has('r')], ['kanat', 'Kanatları var mı?', has('w')], ['ateş', 'Gücü ateş mi?', has('a')], ['buz ya da su', 'Gücü buz ya da su mu?', has('i')], ['şimşek', 'Gücü şimşek mi?', has('y')],
    ...['kırmızı', 'sarı', 'mavi', 'siyah', 'yeşil', 'mor'].map((c, i) => [c + ' kostüm', `Kostümü ${c} ${['mı', 'mı', 'mi', 'mı', 'mi', 'mu'][i]}?`, is('suit', c)])]) },
};

const W = 384, HH = 490, PW = 352, PH = 392;
export async function drawCards(id) { // 24 canvases: name strip on top, framed portrait below
  const img = new Image(); img.src = new URL(`./kart/${id}.jpg`, import.meta.url); await Promise.all([img.decode(), document.fonts.load('800 60px Nunito').catch(() => {})]);
  return DECKS[id].CH.map((c, i) => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = HH; const g = cv.getContext('2d');
    g.fillStyle = '#efe0bd'; g.fillRect(0, 0, W, HH); g.drawImage(img, i % 8 * PW, (i / 8 | 0) * PH, PW, PH, 16, 82, PW, PH);
    g.strokeStyle = '#a8772f'; g.lineWidth = 5; g.strokeRect(16, 82, PW, PH);
    g.fillStyle = '#33190c'; g.textAlign = 'center'; let k = 60; do g.font = `800 ${k}px Nunito, sans-serif`; while (g.measureText(c.name).width > W - 24 && (k -= 3) > 30);
    g.fillText(c.name, W / 2, 62); return cv;
  });
}
