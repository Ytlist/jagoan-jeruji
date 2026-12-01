# JAGOAN JERUJI

![bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)
![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Ytlist/jagoan-jeruji/rank.svg)
![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Ytlist/jagoan-jeruji/reward.svg)

Jago si ayam penjaga kandang menangkap telur emas yang jatuh dari langit — dan
menghindari rubah yang mengintai dari tepi kandang. Dibangun untuk bounty
[Make the best arcade game](https://make.fun) di make.fun.

> **Satu lompatan nekat, sepuluh telur emas, atau jadi santapan rubah.**

## Cara main

- **← → / A D** — lari
- **Spasi** — lompat (lompat untuk melompati rubah!)
- **R** — restart instan
- **Enter** — mulai dari layar judul

## Aturan

**Tangkap telur di udara, jangan sampai disentuh rubah — telur yang menyentuh
tanah PECAH.** Hanya tangkapan udara yang memberi poin: telur emas **+25**,
telur berlian yang jatuh cepat **+50**, near-miss saat rubah lewat tipis
**+25**, kombo beruntun sampai **x5**, dan bonus wave bersih **+100 × nomor
wave**. Satu sentuhan rubah = 1 nyawa hilang dan kombo reset; 3 nyawa habis,
permainan selesai.

Tiap wave makin ramai: satu rubah lambat di awal, lalu dua rubah, lalu Rubah
Lompat, lalu Rubah Bayangan yang nyaris tak terlihat dari jauh — semua makin
cepat **+10% tiap wave**. Rubah terdekat selalu ditandai cincin merah
berdenyut dan tanda **"!"**.

## Menjalankan

```sh
node serve.ts
```

Lalu buka http://localhost:8080 — game berjalan sepenuhnya offline dari file
statis di `game/`, tanpa build step dan tanpa request jaringan.

## Struktur

- `game/index.html` — halaman game
- `game/src/main.js` — loop, state, input, HUD
- `game/src/config.js` — konstanta dan tabel wave
- `game/src/rooster.js` — Jago: gerak, lompat, gambar
- `game/src/fox.js` — rubah: pejalan, pelompat, bayangan
- `game/src/egg.js` — telur emas/berlian, pecah di tanah
- `game/src/score.js` — skor, kombo, pengali, nyawa
- `game/src/particles.js` — kilau, label melayang, cincin bahaya
- `game/src/audio.js` — suara sintetis WebAudio
- `game/src/capture.js` — staging screenshot deterministik (`?shot=`)
- `main.ts` — program entri (menyalin game + screenshot, menulis dossier)
- `screenshots/` — 4 render asli dari kode game
- `shots.json` — definisi tiap screenshot

Semua sprite digambar prosedural dari canvas dan semua suara disintesis
dengan WebAudio — ide, art, suara, dan nama asli, bukan tiruan game mana pun.

Lisensi: MIT.
