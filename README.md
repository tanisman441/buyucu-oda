# Büyücünün Odası

Tarayıcıda çalışan küçük bir 3D büyücü oyunu (Three.js + cannon-es).
Kule odası, ortak koridor ve bulutların üstünde bir teras; asa, Lumos, güç topu,
eşyaları tutup taşıma, perdeler, şömine ve mumlarla ışığı değiştirme.

**Oyna:** https://tanisman441.github.io/buyucu-oda/ (her push'ta otomatik güncellenir, sağ altta sürüm yazar)

Güncelleme süreci: [MUSE.md](MUSE.md) · Claude için notlar: [CLAUDE.md](CLAUDE.md)

## Yerelde çalıştırma

```bash
python -m http.server 5071
```

Sonra tarayıcıda `http://localhost:5071` adresini aç.

## Kontroller

- WASD: yürü, Shift: koş, Boşluk: zıpla
- Fare: kamera, tekerlek: yakınlaş
- E: etkileşim (asa, kapı, perdeler, şömine, mumlar)
- F: Lumos
- Sol tık / Q: güç topu
- Sağ tık (basılı): eşyayı tut, taşı; perdeyi çek

## Kimim Ben? masası

Yatakhanede (koridorun doğu ucuna yakın kapı) iki kişilik bir kart oyunu masası var. Masaya yaklaşıp **E: Kimim Ben oyununa başla**. Üç kart modu var: İnsanlar, Hayvanlar, Süper kahramanlar; mod masada, karakter seçilirken değiştirilir.
Tek başınaysan bilgisayara karşı oynarsın.

Arkadaşlarını çağırmak için **I** tuşuna bas (ya da sağ üstteki **Davet et**), çıkan bağlantıyı gönder. Bağlantıyı açanlar aynı şatoya,
masanın yanına gelir; şatoda en fazla **8 kişi** olur ve herkes birbirini görür. Masada iki kişi oynar. Masa doluyken **E** ile oyunu
izlersin, biri kalkınca yerine oturabilirsin. İzleyenler soruları, cevapları ve kapanan kartları görür, gizli karakterleri görmez.

Davet eden sekme açık kalmalı, çünkü herkes ona bağlanır (PeerJS); bazı mobil ve iş yeri ağları buna izin vermez.

## Kaynaklar

Öğrenciler, eşyalar ve bitkiler: Quaternius, CC0; mobilyalar: Poly Haven, CC0 (`models/CREDITS.txt`).
