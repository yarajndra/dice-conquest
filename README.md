# 🎲 Dice Conquest

Web-based turn-based strategy game bergaya war-room. Kuasai peta heksagonal dengan taktik probabilitas dadu. Terinspirasi Risk & Dice Wars, tapi disetel agar padat dan strategis — bukan berlarut-larut.

## Menjalankan (di VS Code)

```bash
npm install
npm run dev
```

Buka URL yang muncul (biasanya http://localhost:5173).

## Menu

Saat mulai, kamu memilih:
- **Mode** — Lawan AI atau Multiplayer Lokal (gantian di satu perangkat)
- **Jumlah faksi** — 2, 3, atau 4
- **Warna** (mode AI) atau **jumlah pemain manusia** (mode multiplayer)

## Mekanik

- **Peta**: grid heksagonal, hingga 4 faksi (Merah/Biru/Hijau/Kuning).
- **Invasi**: pilih wilayahmu (min. 2 pasukan) → serang tetangga musuh yang menyala.
  Sistem mengocok dadu sebanyak tumpukan tiap sisi. Total penyerang > bertahan = wilayah direbut.
  Seri atau kalah = pasukan penyerang menyusut jadi 1.
- **Reinforcement**: akhiri giliran → dapat pasukan sebanyak wilayah terhubung terbesarmu.
  **Surplus** yang tak muat (semua wilayah penuh) disimpan sebagai **cadangan (◆)** dan
  ditaruh di giliran berikutnya — mendorong momentum, bukan kebuntuan.
- **Menang**: sapu bersih semua faksi lain.

## Balancing

Disetel lewat simulasi ~1000 game otomatis. Hasil durasi (satu ronde = semua faksi jalan sekali):

| Konfigurasi | Median | p90 | Semua selesai |
|---|---|---|---|
| 2 faksi | 7 ronde | 16 | ✅ |
| 3 faksi | 10 ronde | 19 | ✅ |
| 4 faksi | 12 ronde | 29 | ✅ |

Tiga mekanik mencegah game macet:
1. **Cadangan surplus** — kekuatan tidak terbuang, selalu ada tekanan.
2. **Sudden Death** (mulai ronde 12) — reinforcement digenjot progresif agar konflik pecah.
3. **AI adaptif** — makin lama game, AI makin agresif; di fase akhir ia memaksa resolusi
   alih-alih saling menahan diri.

## Desain

Tema *war room*: latar biru-tua dengan aksen emas, hex bergradasi timbul dengan glow saat
aktif/dapat diserang, dadu pip 3D beranimasi lempar, dan bar keseimbangan kekuatan real-time.
Tipografi Chivo (display) + Inter (body) + JetBrains Mono (angka).

## Struktur Proyek

```
src/
├── game/
│   ├── board.js     # peta hex, adjacency, distribusi, area terhubung, warna faksi
│   └── engine.js    # RNG, invasi, giliran, reinforcement+cadangan, sudden death
├── ai/
│   └── bot.js       # AI: probabilitas menang (konvolusi d6) + agresivitas adaptif
├── components/
│   ├── Menu.jsx         # layar awal (mode, faksi, warna)
│   ├── Board.jsx        # grid heksagonal SVG bergradasi
│   ├── Sidebar.jsx      # giliran, power bar, cadangan, ronde
│   └── BattlePopup.jsx  # notifikasi dadu pip beranimasi
├── styles/index.css
├── App.jsx          # state (ref-based), orkestrasi giliran AI
└── main.jsx
```

## Menyesuaikan

- Ukuran peta: `cols`/`rows` di `newGame()`.
- Ambang sudden death: `SUDDEN_DEATH_ROUND` di engine.js.
- Agresivitas AI dasar: argumen ketiga `chooseMove(state, ai, 0.5)` di App.jsx (0–1).
- Maksimum pasukan per wilayah: `MAX_DICE` di board.js.
