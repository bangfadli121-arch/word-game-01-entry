# BUILD REPORT — SPELLCRAFT: Tactical Word Deck

**Kompetisi:** Build a Word Game People Want to Play (`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`)
**Final:** 7 Des 2026, 03:00 WIB (6 Des 20:00 UTC) · hanya top 10 dibayar ($100 total)
**Status entri lama:** WORDCLIMB rank 1227/9.678 (ronde 2) — entri ini adalah rebuild total dari nol di sesi builder segar ini.
**Status build ini:** SELESAI — build + playtest headless 49/49 lolos, 0 console error, 0 page error. TIDAK di-submit / di-bundle / di-push (menunggu preview fadli).

## Game yang dibangun

**SPELLCRAFT: Tactical Word Deck** — game merangkai kata taktis arcade-roguelike ringan (Balatro / Wordle / SpellTower), dimainkan penuh dari judul sampai layar akhir.

- **Rak 9 ubin berenergi** (10 dengan relic Grand Rack). Tiap ubin punya nilai poin (ala Scrabble) + efek khusus:
  - **Flame Tile** — menggandakan skor kata x2 (eksplisit)
  - **Gold Tile** — +5 poin dan +10 koin
  - **Prism Wildcard** — ubin prisma pelangi, menjadi huruf apa pun yang diketik pemain
  - Ubin biasa obsidian, huruf gading
- **Kamus Inggris built-in instan, tanpa loading:** 2.552 kata dasar tulisan tangan (3–8 huruf) + bentuk jamak reguler yang diturunkan saat load (dengan pengecualian kata yang tidak berjamak, mis. SHEEPS ditolak) → **4.658 kata** tervalidasi. Kata umum (WORDS, GAMES, BOXES, BABIES, CHURCHES, PLAYED, FORGING) semuanya diterima.
- **Kombo & streak:** kata 5–6 huruf x2, 7 huruf x3, 8 huruf x5; streak 3+ kata valid beruntun = ON FIRE x2; Flame x2 menumpuk.
- **Koin:** tiap 10 koin dicairkan jadi +15 poin saat babak selesai.
- **Relic draft 1-dari-3 antar-babak:** setelah target skor babak tercapai, pemain memilih 1 dari 3 kartu relic **berilustrasi SVG** (bukan teks polos). 9 relic: Vowel Charm (+15/huruf vokal), Multiplier Blast (kata 5+ dapat +x1 multiplier), Prism Pouch, Ember Core, Extra Time (+20 dtk), Golden Quill (+25% semua skor), Coin Purse, Longword Lore (kata 7+ dapat +50), Grand Rack (rak 10 ubin). Relic bertahan sepanjang run.
- **Babak:** 8 ronde, 90 detik per ronde, target naik: 120 → 260 → 450 → 700 → 1000 → 1400 → 1900 → 2600. Waktu habis sebelum target = layar akhir (skor final, ronde yang dilewati, kata terbaik, akurasi, koin, relic).
- **Kontrol:** keyboard langsung (ketik A–Z, Backspace, Enter = CAST, Esc = clear) ATAU tap/drag ubin di layar sentuh; tombol besar SHUFFLE / CLEAR / CAST.
- **Audio prosedural penuh (Web Audio API, tanpa file):** klik ubin kayu/mekanik, denting kombo yang nadanya naik per huruf, buzz kata invalid, suara kartu relic (flip + shimmer), fanfare kemenangan, detak waktu menipis, nada kalah. Tombol SOUND ON/OFF.
- **Juice (spek v3):** ubin valid menyala DAN MELOMPAT berurutan (stagger 70 ms), partikel api/emas di Canvas (DPR-aware, tajam di Retina), angka skor RAKSASA animasi pop (+45, x4), screen-shake halus saat kombo besar, kilau hologram menyapu ubin saat hover/sentuh, ubin 3D bevel tajam dengan bayangan berlapis.

## Visual (spek v3 HD)

- Papan gelap MEWAH: gradasi slate-biru + cahaya ambient hangat (amber), tekstur felt halus (noise SVG data-URI), panel kaca blur.
- Tipografi Retina tajam: Georgia serif untuk judul/angka besar, system-ui untuk UI; antialiasing aktif.
- Ubin seperti kepingan gading/obsidian 3D: gradasi gelap, bevel inset, bayangan bawah 6px, kilau hologram saat disentuh, animasi memantul fisik saat masuk ke slot kata.
- Judul emas gradasi "SPELLCRAFT" + ubin demo S-P-E-L-L-★ di layar judul.

## File yang dibuat (semua ditulis dari nol di sesi ini)

```
game/
  index.html            (7,2 KB)  struktur: HUD, tray, rak, tombol, log, relic, overlay judul/akhir
  style.css             (24 KB)   visual HD v3 lengkap + responsif mobile
  data/words.js         (32 KB)   kamus 2.552 kata dasar tulisan tangan
  src/rng.js            seeded RNG deterministik (mulberry32)
  src/dictionary.js     validasi instan + derivasi jamak (4.658 kata efektif)
  src/letters.js        nilai huruf, jenis ubin, deal rak
  src/scoring.js        semua rumus poin (kombo, Flame, streak, relic, koin)
  src/sound.js          semua SFX prosedural Web Audio
  src/particles.js      partikel Canvas DPR-aware + screen shake
  src/relics.js         9 relic + ilustrasi SVG tiap kartu + draft 1-dari-3
  src/game.js           state machine, ronde, timer, input, render, debug API
  src/main.js           boot
screenshots/ (JPEG q82, 1280x800, semua ≤256 KiB — lihat catatan format di bawah)
  1-cover.jpg (99 KiB)   gameplay tengah babak: tray WORDS, rak Flame/Gold/Prism, HUD penuh, log terisi
  2-howto.jpg (70 KiB)   layar judul + cara main 4 langkah
  3-combo.jpg (105 KiB)  momen kombo: +33 pts x4, partikel api/emas, FLAME x2 + GOLD +10c
  4-end.jpg   (63 KiB)   draft relic antar-babak: 3 kartu berilustrasi (Prism Pouch / Golden Quill / Longword Lore)
tests/playtest.mjs      playtest headless Playwright (bukan bagian entri)
```

**Catatan format screenshot:** brief meminta nama `*.png`, tetapi PNG 1280×800 game ini berukuran 271–592 KiB (tekstur noise + gradasi) dan gate membatasi tiap screenshot ≤256 KiB. Gate mengizinkan PNG **atau** JPEG, jadi file disimpan sebagai JPEG kualitas 82 dengan nama yang sama urutannya (`1-cover.jpg` dst.). Cover tetap file pertama menurut nama.

## Hasil playtest headless (Playwright + Chromium, serve lokal :8905)

**49/49 tes lolos, 0 console error, 0 page error, 0 network request eksternal** — `tests/playtest.mjs`, dijalankan 3x (terakhir setelah semua perbaikan).

Yang diuji: boot + layar judul + how-to; determinisme (seed sama → rak awal sama); keyboard (ketik kata → tray → Enter → skor naik + log terisi); mouse/touch (klik ubin → tray; CLEAR; Backspace); SHUFFLE (mengubah urutan); kata invalid ditolak (skor tetap, streak reset, log "not in spellbook"); kombo 5 huruf + Flame (x2 panjang × x2 Flame = x4, Gold +10 koin); kata 8 huruf = x5; target tercapai → draft relic (tepat 3 kartu berilustrasi SVG, nama berbeda) → pilih relic → ronde 2, target naik, relic tersimpan; timeout → layar akhir + statistik → PLAY AGAIN restart bersih; mobile 390×844 (tanpa overflow horizontal, SHUFFLE/CLEAR/CAST terlihat penuh, ubin ≥40px, bisa main); ukuran screenshot ≤256 KiB.

Bug yang ditemukan & diperbaiki selama tes:
1. `ReferenceError: t is not defined` di loop partikel (`update._last = t` memakai `t` di luar scope) — diperbaiki, 0 error sejak itu.
2. 404 favicon — ditambah `<link rel="icon" href="data:,">`.
3. `getState()` tidak menyertakan `id` ubin — ditambahkan (hook tes).
4. Port 8901 ternyata dipakai server lama (AETHER DRIFT, tugas lain) — tes pindah ke port 8905, server lama tidak disentuh.
5. Kata jamak umum (WORDS, GAMES) tidak ada di kamus — ditambah derivasi jamak + daftar bentuk jamak/verb, dengan pengecualian (SHEEPS ditolak).

## Iterasi visual (2x, sesuai spek)

- **Iterasi 1 (setelah screenshot pertama):** kolom permainan punya ruang kosong gelap besar di bawah tombol. Ditambah strip statistik run live (BEST WORD / WORDS FORGED / ACCURACY / ROUND x/8) di bawah pesan; score pop dipindah sedikit ke atas (34% → 29%) dan diperkecil (84→76px) supaya label "x4" tidak menimpa ubin rak; staging cover diubah — tray menampilkan kata WORDS yang sedang dirangkai (bukan kosong pasca-cast).
- **Iterasi 2 (setelah review cover + contact sheet):** panel permainan tidak lagi meregang mengikuti kolom samping (`align-items: start`) sehingga tidak ada ruang kosong di dalam panel; kamus diperluas dengan jamak (2.552 → 4.658 kata efektif, WORDS kini "in the spellbook"); strip statistik dibuat wrap 2×2 di mobile. Cover dicek ulang pada ukuran contact sheet (768×480): skor, target, tray WORDS, log, dan tombol CAST tetap terbaca.

## grade-local

Dicoba: `node cli/makefun.mjs grade-local --help` menunjukkan perintah itu menilai **bot agen** (program/v1) — kompetisi ini menyimpan scorer-nya di server ("its scorer and reference data stay on the server"), jadi tidak ada grade-local yang berlaku untuk entri game statis ini. Playtest headless 49/49 di atas adalah penggantinya (sesuai arahan tugas). Tidak ada klaim grade-local yang dibuat-buat.

## Cara main (untuk preview)

1. Serve `game/` dengan server HTTP statis apa pun, buka `game/index.html` di Chrome desktop.
2. Klik **START FORGING** (atau tekan Enter).
3. Ketik huruf (A–Z) atau tap ubin → kata 3–8 huruf muncul di tray → **CAST** (atau Enter).
4. Kejar target skor sebelum waktu habis → pilih 1 dari 3 kartu relic → ronde berikut, target naik.
5. `?seed=<angka>` di URL membuat rak awal deterministik (dipakai playtest).

## Yang membuat game ini lebih kuat dari WORDCLIMB

- **Twist yang kelihatan dalam satu frame:** rak berenergi (Flame x2 / Gold / Prism pelangi) + kombo x2/x3/x5 + draft relic berilustrasi — bukan sekadar tebak kata dengan skin baru.
- **Roguelike ringan yang lengkap:** 8 ronde dengan target naik + 9 relic permanen + ekonomi koin — ada alasan bermain lebih dari satu ronde.
- **Umpan balik di setiap aksi:** skor pop raksasa, ubin melompat berurutan, partikel api/emas, chime naik, shake kombo, log lengkap dengan angka — juri melihat semuanya tanpa memainkan game.
- **Kamus yang tidak mengecewakan:** 4.658 kata efektif termasuk jamak — pemain tidak ditolak saat mengetik kata umum seperti WORDS.
- **Selesai end-to-end:** judul → 8 ronde → draft relic → layar akhir → main lagi, semuanya teruji otomatis 49/49 tanpa error.

---

## Final polish (5 Des ~20:20 WIB, sesi polish — BUKAN build baru)

Perintah fadli 20:16–20:17 WIB: kamus 10.000+, live score di baris status, gap header STREAK–COINS, lalu STOP di preview (tidak ada push/bundle/check/submit di putaran ini).

- **Kamus 23.898 kata efektif** (dari 4.658): `game/data/words.js` +~500 kata dasar baru (total dasar 7.307) + `game/src/dictionary.js` ditulis ulang dengan mesin infleksi programatik: -S/-ES (jamak), -ED, -ING, -ER, -EST, -LY, -NESS, -MENT, dengan aturan drop-e, y→i, CVC doubling, dan guard anti-turunan-ganda (`isDerived`/`looksDerived`) supaya bentuk salah tetap ditolak. Uji 200 kata umum + infleksi: semua valid; SHEEPS / ZZZ / QXZ / WORDSES / RUNNED / SWIMMED / GETTED / MAKED / GOODER / BADDER / BEGINNED semuanya ditolak (0 false accept). Kata 9–10 huruf (BEGINNING, FORGETTING, COMMITTED, MAGICALLY) mustahil di bawah cap 8 huruf game — bukan gap. Perangkap yang ketemu saat polish: (1) LY_COMPARABLE dicek sesudah guard → EARLIER/LOVELIER gagal; (2) `slice(0,-2)` salah → 'earier'; (3) EARLY sendiri hasil turunan dari EAR+LY, jadi butuh pass derivasi kedua; (4) `const VOWELS` bentrok dengan scoring.js saat dibundel jadi satu file → diganti `DICT_VOWELS`.
- **Live score preview (format status-line, per koreksi fadli 20:17):** `WORDS · 5 letters · in the spellbook → +18 pts (×2)` — ditempel di akhir `#word-info` yang sudah ada, update tiap huruf masuk/keluar, angka dihitung pakai input persis yang sama dengan CAST (tray, streak+1, relic) jadi preview == skor CAST. Kata invalid → `· not in the spellbook` merah, preview null. Diuji: 20 kata preview vs CAST identik semua, termasuk Flame x2 dan streak ON FIRE.
- **Header gap:** `#hud` gap 10→16px (mobile 6→10px), `.hud-block` min-width 74→80px + padding — STREAK dan COINS tidak lagi berdempetan (terukur 16px desktop, ≥8px mobile).
- **Juice:** kilau emas `relic-sheen` 1,1 dtk di kartu relic saat draft muncul (terverifikasi `animationName === 'relic-sheen'`); partikel api/emas meledak tiap cast kombo besar (terukur >10 partikel aktif 120 ms setelah cast DARKNESS x5); skor pop animasi tiap cast.
- **Playtest penuh: 64/64 lolos, 0 error** (`tests/playtest.mjs`, Node harness di atas server statis game/ :8905): kamus 200 kata + tolak bentuk salah + efektif ≥10.000; live preview 20 kata; Flame; invalid; juice partikel; header gap desktop+mobile; layout status-line tanpa overlap rak; relic sheen; 0 console/page error; 0 request eksternal; 4 screenshot ≤256 KiB.
- **grade-local:** dicoba lagi — kit menolak dengan jelas: program/v1, scorer + reference data tidak dipublikasikan di kit, house grades dari competition directory. Playtest headless adalah penggantinya; tidak ada klaim grade-local yang dibuat-buat.
- **Preview baru:** `preview-spellcraft.html` 131.116 byte (satu file mandiri), diverifikasi 34/34 oleh verifier bundel + 2/2 cek fitur baru (status-line + preview==CAST). Screenshot baru di `shots-preview/` (desktop-gameplay, mobile-gameplay, desktop-title, mobile-title, desktop-relic) — dicek sendiri oleh agen: desktop bersih, mobile tanpa overflow, format status-line persis seperti contoh fadli.

## Submit — push selesai, bundle/check/submit TERTUNDA (5 Des ~20:45 WIB)

- **Push ke GitHub SELESAI:** 21 file SPELLCRAFT di-push via `github_api.py put-file` (README, main.ts baru, shots.json, BUILD-REPORT.md, tests/playtest.mjs, game/ 13 file, screenshots/ 4 JPG), 12 file WORDCLIMB usang dihapus via API. Repo `bangfadli121-arch/word-game-01-entry` HEAD **`915f768278b64f47a44a59ad9f8e638b958174e7`** (commit terakhir: restore screenshots/3-combo.jpg — file itu sempat terhapus karena namanya sama dengan file lama; sudah di-push ulang dan terverifikasi ada di tree). About repo sudah benar (publik, homepage = URL bounty, topics `makefun`). Dossier lokal teruji dari clone segar: 4 images, text 132.038 byte (< 163.840).
- **TERTUNDA — 2 hal:** (1) clone segar memicu execution-risk check sistem saat sinkronisasi — bundle/check/submit yang memproses clone TIDAK boleh jalan tanpa persetujuan eksplisit fadli setelah diperingatkan; (2) usage row sesi polish (75650497) BELUM ada di muse.db (hanya builder 32221b73 yang punya: 1 baris, model ipnext/avocado-5.17-v2) — row itu baru muncul setelah sesi polish berakhir. File usage sementara (1 baris builder): `~/workspace/makefun/word-game-01/word-game-final-usage.jsonl` — tambahkan baris sesi polish setelah sesi berakhir, lalu jalankan bundle (`--session` file JSONL lengkap kedua sesi) → check 0 failed → submit `--title "SPELLCRAFT: Tactical Word Deck"`.
- Deadline final kompetisi: **7 Des 03:00 WIB**.
