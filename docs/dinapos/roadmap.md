# Roadmap Dinapos v2

Acuan: [spec.md](spec.md) (aturan main), [kontrak.md](kontrak.md) (bentuk data), [aset.md](aset.md) (brief aset), [menu.md](menu.md) (isi menu). Dokumen ini berisi **apa yang dikerjakan, urutannya, dan siapa yang mengerjakan**. Aturan kerja bersama tetap [AGENTS.md](../../AGENTS.md), dan pola kerjanya sama dengan [roadmap PARIS](../ROADMAP.md).

## 1. Cakupan dan Rilis

| Rilis | Isi | Tahap |
| --- | --- | --- |
| **v2.0** | Truck Cafe: seluruh mekanik dine-in, takeaway, salip, VVIP, Big Spender, Happy Hour, menu berputar, tur kamera | 0–4 |
| **v2.1** | Restoran: skin dan teks baru di atas mekanik yang sama | 5 |
| **v2.2** | Minimarket: flow kasir dengan kasir express | 6 |

Siaran perdana Dinapos dilakukan di akhir Tahap 4 dengan tema Truck Cafe. Restoran dan Minimarket dirilis berikutnya, masing-masing dengan gladi singkat.

Medieva tidak dikerjakan. Kontrak hanya menyiapkan titik ekstensi (kontrak.md bagian 11).

## 2. Pembagian Track

| | Track A — Engine | Track B — Stage |
| --- | --- | --- |
| AI | Claude | agy |
| Fokus | Server, kontrak, flow dine-in dan kasir, panel kontrol | Adegan 9:16, aset, animasi, kamera, audio |
| Branch | `track/engine` | `track/stage` |
| Folder kerja | `ssi-live-stage/` | `ssi-live-stage-agy/` |
| Port server / client | 3001 / 5173 | 3002 / 5174 |

Folder kerja dan branch sudah ada dari PARIS. Sebelum Tahap 1, kedua branch menjalankan `git merge main` untuk mengambil hasil Tahap 0.

### 2.1 Kepemilikan file tambahan

Melengkapi tabel di `AGENTS.md` (perubahan `AGENTS.md` ada di bagian 7).

| Pemilik | File baru |
| --- | --- |
| Track A | `server/dineInManager.js`, `commandParser.js`, `menuRotator.js`, `flowFactory.js`, `scripts/build-menu.js`, `client/src/components/control/{common,paris,dinapos}/**`, `docs/handoff/dinapos/engine.md` |
| Track B | `client/src/components/stage/{lane-paris,dinein,lane-dinapos}/**`, `client/public/assets/**` (aset Dinapos), `docs/handoff/dinapos/stage.md` |
| Kontrak | `shared/products/**`, `shared/events.js`, `shared/fixtures/dinapos/**`, `docs/dinapos/{spec,kontrak,roadmap,aset,menu}.md` |

`menu.md` diedit pengguna. Perubahan menu diteruskan oleh Claude ke `shared/products/dinapos-menu.json` lewat `scripts/build-menu.js`.

## 3. Alur

```text
Tahap 0  Fondasi dan kontrak              (Claude sendirian; agy boleh mulai aset)
              │
      ┌───────┴────────┐
Tahap 1  A: flow dine-in      B: aset Truck Cafe + adegan      → Sinkron 1
Tahap 2  A: urutan + koneksi  B: animasi, kamera, audio        → Sinkron 2
Tahap 3  A: event + Happy Hour B: visual event                 → Sinkron 3
      └───────┬────────┘
Tahap 4  Stress test dan siaran perdana Truck Cafe             → v2.0
Tahap 5  Restoran                                              → v2.1
Tahap 6  Minimarket                                            → v2.2
```

Track yang selesai lebih dulu menunggu di titik sinkron, tidak melompat ke tahap berikutnya. Prosedur titik sinkron sama dengan PARIS bagian 4.4: kedua AI commit dan memperbarui file handoff, Claude menggabungkan di `main`, pemeriksaan dijalankan, bug diperbaiki oleh pemilik file, lalu kedua branch menjalankan `git merge main`. Tidak ada push atau merge ke `main` tanpa diminta.

## 4. Yang Perlu Disiapkan Pengguna

| Hal | Dibutuhkan sebelum | Status |
| --- | --- | --- |
| Setujui usulan kontrak (`kontrak.md`) dan perubahan `AGENTS.md` | Tahap 0 | Menunggu |
| Isi menu Truck Cafe dan Restoran | Tahap 1 | Terisi |
| Konfirmasi menu Minimarket (usulan awal Claude) | Tahap 6 | Usulan |
| Setujui draf teks TTS Dinapos (dibuat Claude di Tahap 0) | Tahap 2 | Belum |
| URL landing page SSI (`landingPageUrl` masih kosong di PARIS) | Tahap 4 | Belum |
| Logo Dinapos | Tahap 1 | Ada di `client/public/assets/logos/dinapos.png` |
| File SFX Dinapos (daftar di `aset.md`) | Tahap 2 | Ada: 16 file di `client/public/assets/audio/sfx/dinapos/` (13 Dinapos + 3 Minimarket). Sumber dan lisensi belum dicatat di `audio/README.md` |
| Username akun uji dan akun siaran | Sinkron 2 | Belum |
| Teks pengumuman Dinapos (agy menulis draf, 8 per tema) | Tahap 3 | Belum |
| Setup TikTok LIVE Studio dan gladi | Tahap 4 | Dari PARIS, dipakai ulang |

### 4.1 Utang PARIS yang perlu ditutup

Tidak menghalangi Tahap 0, tetapi sebaiknya selesai sebelum Tahap 4 karena Dinapos memakai server dan prosedur yang sama:

- [ ] Soak 4 jam PARIS: hasilnya dicatat di `docs/handoff/engine.md` (pengguna menjalankan).
- [ ] `landingPageUrl` PARIS diisi.
- [ ] Verifikasi akses `/control` dan `/socket.io` hanya lewat SSI Teams, diuji dari luar jaringan SSI.
- [ ] `probe-tiktok` dijalankan dari server SSI.

## 5. Roadmap

Setiap AI hanya mencentang checklist di bagiannya sendiri. Centang baris pengguna hanya oleh pengguna.

### Tahap 0 — Fondasi dan Kontrak (Claude, tidak paralel)

**Mengunci PARIS lebih dulu**
- [x] Rekam golden test PARIS (`server/golden.test.js`, `server/golden/paris-*.json`) terhadap kode saat ini, sebelum refactor apa pun (kontrak.md bagian 12).
- [x] Catat hasil `npm test --prefix server` sebelum refactor (jumlah test yang lolos).

**Kontrak dan registry**
- [x] Pengguna menyetujui `kontrak.md` dan perubahan `AGENTS.md`.
- [x] Pecah `shared/products.js` menjadi `shared/products/` (`paris.js`, `dinapos.js`, `index.js`) dengan `shared/products.js` sebagai re-export. Nilai PARIS tidak berubah.
- [x] `shared/events.js`: `PRODUCT_IDS`, tema baru, `FLOWS`, `ORDER_MODES`, phase baru, effect baru, override baru, nilai `gateMode: null`.
- [x] `scripts/build-menu.js`: `docs/dinapos/menu.md` ke `shared/products/dinapos-menu.json`.
- [x] `shared/products/dinapos.js`: semua angka, tiga tema (menu, komposisi slot, pengumuman sementara dari draf, TTS draf, SFX), `world` kosong untuk diisi Track B.
- [x] `shared/fixtures/dinapos/` (kontrak.md bagian 10).
- [x] Catatan di `docs/ROADMAP.md` bagian 5: "Untuk Dinapos, kontrak diperluas di `docs/dinapos/kontrak.md`."
- [x] `AGENTS.md`: tunjuk roadmap per produk dan tambah kepemilikan file baru.

**Refactor server (PARIS tetap sama)**
- [x] `Engine` tidak lagi mengimpor `PARIS`: `product` dan `flow` dipilih dari `setup`.
- [x] `commandParser.js`, `flowFactory.js` (flow `lane` memakai `QueueManager` yang ada). `DineInManager` belum dibuat.
- [x] `control:setup` menerima `product`, mengosongkan antrean saat produk atau flow berganti, dan menolak tema yang bukan milik produk.
- [x] Seluruh tes lama hijau tanpa mengubah asersi, golden test hijau, burst test PARIS tidak lebih buruk dari Tahap 4.

**Paralel (agy, tanpa menyentuh kode atau kontrak)**
- [x] agy membaca `aset.md` dan mulai membuat aset Truck Cafe (latar dunia, truk, meja, kursi, chibi, ikon menu) di `ssi-live-stage-agy/client/public/assets/`.

**Selesai jika:** PARIS berjalan identik (tes lama, golden test, `/stage?mock=1` enam kombinasi), `PRODUCTS` berisi Dinapos dengan fixture-nya, dan kedua branch sudah `git merge main`.

---

### Tahap 1 — Core Truck Cafe

#### A — Core Engine (Claude)

- [x] `DineInManager`: antrean kasir FIFO, tahapan `queued` ke `at_gate` ke `paying`, takeaway (`handover`), sliding window 6 tampil.
- [x] Area tunggu (maks 4), kursi bergulir, `to_seat`, `seated`, `served`, batch (`filling`, `eating`, `dispersing`, `cleaning`), batas santai, kapasitas dari setting.
- [x] Pramusaji: pengantaran per kursi dan pembersihan meja sebagai waktu di state.
- [x] Ruang VVIP (2 tamu, tinggal 15 detik).
- [x] Gift: tip dan salip (`overtake`), VVIP 20–99, akumulasi berjenjang yang sama dengan PARIS. Big Spender belum.
- [x] `commandParser` dipakai engine: `13`, `13 bungkus`, sinonim, menu permanen, satu entri per user lintas blok.
- [x] `menuRotator`: komposisi slot per kategori, penunjuk per kategori, interval, `rotate_menu`.
- [x] Override baru dan validasi rentang. `state.menu` dan `state.dining` sesuai kontrak.
- [x] Unit test: kursi bergulir, batch bubar (penuh dan batas santai), area tunggu penuh menghentikan kasir, salip (batas pelanggan di kasir), takeaway tanpa kursi, VVIP, `commandParser`, rotasi menu, ganti tema antar Truck Cafe dan Restoran vs ke Minimarket.
- [x] Panel: `ProductPicker`, pembagian `common/`, `paris/`, `dinapos/`, `DinaposPanel` (setup tanpa mode gate, `DiningSettings`, simulasi menu, tampilan antrean kasir, area tunggu, kursi, ruang VVIP), tombol **Ganti produk**.

#### B — Aset dan Adegan (agy)

Aset dibuat dengan skill `ssi-asset-generator` (palet Dinapos hijau `#0E9347`, oranye `#FF9100`). Safe zone TikTok sama dengan PARIS.

- [x] Hook `useProduct()` dan refactor semua import `PARIS` di stage ke produk dari state. PARIS dibungkus sebagai adegan `lane-paris`. Regresi visual PARIS (6 kombinasi) dicatat di `stage.md`.
- [x] Latar dunia Truck Cafe (lebih luas dari frame) dan usulan `world.anchors` (di `stage.md`, lalu Claude memasukkan ke `dinapos.js`).
- [x] Truk dengan kasir, area makan (meja, kursi), area tunggu, ruang VVIP.
- [x] Karakter chibi (varian `look`), pramusaji, kasir, kantong takeaway.
- [x] Ikon menu Truck Cafe (16).
- [x] Mock server membaca fixture Dinapos: `/stage?mock=1&product=dinapos&theme=truck-cafe`.
- [x] Adegan `dinein`: antrean kasir, area tunggu, kursi, makanan di meja saat `served`, ruang VVIP, "+N menunggu", daftar perintah 5 menu dengan nomor asli dan petunjuk `bungkus`.
- [x] Branding permanen: logo Dinapos, link landing page, daftar perintah.
- [x] Panel header (`/stage?panel=header`) untuk Dinapos: label tema, progres like dan Happy Hour, logo.
- [x] Posisi kamera diam menampilkan truk, antrean, dan sebagian area makan.

#### Titik Sinkron 1

- [x] Simulasi di `/control` memunculkan antrean, takeaway, kursi, dan ruang VVIP yang benar di `/stage`.
- [x] Aturan spec bagian 3–5 berlaku untuk dine-in (kecuali Big Spender): menu permanen, kursi bergulir, batch bubar, salip, VVIP.
- [x] State pulih setelah refresh.
- [x] PARIS tidak berubah (tes, golden, visual).

---

### Tahap 2 — Urutan, Koneksi, Animasi, Audio

#### A — Urutan dan Koneksi (Claude)

- [x] Big Spender: `sequence` (`walking`, `cheering`), jeda kasir, pengirim masuk ruang VVIP setelah urutan, `batch_treat` dengan data lengkap, bubar paksa.
- [x] Tur spotlight batch: `batch_tour` tiap interval, minimal sekali sebelum batch penuh bubar, tidak saat `sequence`. Override `tour_now`.
- [x] `batch_end` dengan `reason`, `menu_rotate`, `chat_bubble` (pengirim punya entri), `chat_walker` (tidak punya entri).
- [x] Komentar real TikTok untuk Dinapos lewat `tiktokService` yang sudah ada (angka menu dan `bungkus`). Log event dan `scripts/replay.js` mendukung Dinapos.
- [x] `scripts/loadtest.js` skenario Dinapos (komentar menu, gift beruntun, Big Spender berulang, like massal).
- [x] Draf teks TTS final Dinapos untuk disetujui pengguna.
- [x] Unit test: `sequence` termasuk refresh di tengah urutan, tur, `chat_bubble`, bubar karena Big Spender.

#### B — Animasi, Kamera, Audio (agy, Truck Cafe)

- [x] Animasi: antre, maju, bayar (tap/scan), takeaway serah terima dan pergi, jalan ke kursi, pramusaji mengantar, makan, bubar bersama, pramusaji membersihkan, salip.
- [x] Kamera: tur batch (geser dan zoom di dunia yang lebih luas, label nama dan pesanan, TTS rangkuman), menunggu Spotlight gift.
- [x] Animasi Big Spender: pengirim berjalan di depan antrean ke kasir, dialog, sorak, konfeti, penghuni bubar, pengirim masuk ruang VVIP. Aktor sementara dari `effect.user`.
- [x] `SpotlightOverlay` dipakai ulang untuk gift. Tip kasir (cha-ching).
- [x] Bubble komentar di avatar dan highlight berkala satu penonton duduk (TTS hanya yang di-highlight dan `speak: true`).
- [x] Animasi menggulir pada daftar menu saat `menu_rotate`.
- [x] SFX dan TTS Dinapos sesuai daftar di `aset.md`, dengan antrean dan batas seperti PARIS.
- [x] Mute dan `ttsEnabled` mengikuti state.

#### Titik Sinkron 2

- [x] Satu siklus dine-in penuh (antre, bayar, duduk, disajikan, makan, bubar, meja bersih) dan satu siklus takeaway berjalan dengan suara.
- [x] Big Spender, VVIP, dan tur batch berjalan dari tombol simulasi.
- [ ] Uji live 30 menit dengan akun asli, semua jenis event masuk (pengguna).
- [ ] Koneksi pulih sendiri setelah internet diputus, dan stage pulih di tengah `sequence`.

---

### Tahap 3 — Event Global, Idle, Happy Hour

#### A — Logika Event (Claude)

- [ ] Follow satu kali per user per sesi, sambutan "Member Baru Dinapos".
- [ ] Like dan Happy Hour: semua fase dipercepat (kasir, pramusaji, makan), mulai fase berikutnya, tanpa fever bertumpuk.
- [ ] NPC dine-in dan takeaway acak, hanya jika antrean kasir kosong, ditandai `isNpc`.
- [ ] Pengumuman bergilir saat idle, dari teks tema aktif.
- [ ] Ganti tema Truck Cafe dan Restoran tanpa mengosongkan, ke atau dari Minimarket dengan konfirmasi.
- [ ] Alert: `queue_overload` dari total semua blok. Suara alert tetap hanya di `/control`.
- [ ] Panel: simulasi Follow, Share, Boom Like, Chat bebas, Chat judol. Filter chat tetap.
- [ ] Unit test: follow, Happy Hour, NPC, idle, ganti tema, overload.

#### B — Visual Event (agy)

- [ ] Sambutan follow, notifikasi share.
- [ ] `FeverProgressBar` label Happy Hour, dekorasi (bunting, lampu), banner, dan loop musik/SFX.
- [ ] Tanda `BOT` pada NPC.
- [ ] Pengumuman dibacakan TTS, banner sesuai tema.
- [ ] Draf 8 pengumuman Truck Cafe, 8 Restoran, 8 Minimarket di `stage.md`. Claude memasukkan ke `dinapos.js`.
- [ ] Pejalan kaki komentar bebas untuk pengirim yang belum punya avatar.

#### Titik Sinkron 3

- [ ] Follow, share, Happy Hour, dan NPC berjalan dari tombol simulasi di Truck Cafe.
- [ ] Setiap alert terdengar hanya di panel kontrol.
- [ ] Panel Dinapos lengkap, panel PARIS tidak berubah.

---

### Tahap 4 — Stress Test dan Siaran Perdana Truck Cafe (v2.0)

| Tugas | Pelaksana |
| --- | --- |
| [ ] Script simulasi beban Dinapos: ratusan komentar menu, gift beruntun, Big Spender berulang, like massal | Claude |
| [ ] Soak test minimal 4 jam dengan tema Truck Cafe, pantau memori server | Claude, pengguna menjalankan |
| [ ] Overlay stabil di 30 fps atau lebih saat kursi penuh dan tur kamera berjalan, pantau memori browser | agy |
| [ ] Pemeriksaan `?debug=1` untuk adegan Dinapos | agy |
| [ ] `README.md`: pilih produk, setup Dinapos, penanganan masalah | Claude |
| [ ] Setup TikTok LIVE Studio untuk Dinapos (kanvas 1080×1920, window capture, audio) | Pengguna |
| [ ] Gladi bersih dengan live privat atau akun uji | Pengguna |
| [ ] Siaran perdana Truck Cafe dengan operator memantau panel | Pengguna |

**Selesai jika:** soak test lolos tanpa crash dan gladi bersih tanpa masalah besar. Setelah itu rilis **v2.0**.

---

### Tahap 5 — Restoran (v2.1)

Mekanik tidak berubah. Pekerjaannya skin, teks, dan aset.

- [ ] **A:** config tema Restoran (menu 23, pengumuman, TTS bergaya sopan), uji ganti tema Truck Cafe ke Restoran tanpa mengosongkan, tes untuk perbedaan config, loadtest Restoran.
- [ ] **B:** latar dunia Restoran bernuansa kelas atas, meja dan kursi, pramusaji, ikon menu Restoran (hanya yang belum ada), SFX atau profil suara yang lebih tenang bila perlu, dekorasi Happy Hour versi Restoran.
- [ ] **Titik Sinkron 5:** 2 tema × semua event Dinapos tampil benar, 6 kombinasi PARIS tetap benar, soak 1 jam.
- [ ] **Pengguna:** gladi singkat dan siaran Restoran.

---

### Tahap 6 — Minimarket (v2.2)

Flow `lane` dengan mode gift `overtake` dan kasir express.

- [ ] **A:** `QueueManager` mode `overtake` (salip per coin, tanpa traktir pengantre di depan VVIP), Big Spender di flow `lane` (`sequence` tanpa penghuni duduk, pengirim ke kasir express), `commandParser` Minimarket (kata `bungkus` diabaikan), config tema, panel (tanpa kartu dine-in), tes, loadtest.
- [ ] **B:** latar toko, kasir reguler dan express, keranjang, karakter berbelanja, ikon menu (10), animasi scan dan pergi membawa belanjaan, animasi Big Spender di toko, kamera diam (zoom ringan ke kasir saat Big Spender boleh).
- [ ] **Titik Sinkron 6:** 3 tema Dinapos dan PARIS tampil benar, perpindahan Truck Cafe ke Minimarket mengosongkan antrean dengan konfirmasi.
- [ ] **Pengguna:** konfirmasi menu Minimarket, gladi singkat dan siaran Minimarket.

## 6. Prompt untuk Memulai

Ganti angka tahap sesuai posisi saat ini.

**Tahap 0 (Claude saja):**

> Baca AGENTS.md, docs/ROADMAP.md, docs/dinapos/spec.md, kontrak.md, dan roadmap.md. Kerjakan Tahap 0 Dinapos. Kunci perilaku PARIS dengan golden test lebih dulu. Berhenti setelah kriteria selesai terpenuhi.

**Claude, Tahap 1–3 dan 5–6:**

> Baca AGENTS.md, docs/dinapos/roadmap.md, spec.md, kontrak.md, dan docs/handoff/dinapos/stage.md. Kamu Track A (Engine). Kerjakan Tahap 1 bagian A saja. Berhenti di Titik Sinkron 1.

**agy, Tahap 0–3 dan 5–6:**

> Baca AGENTS.md, docs/dinapos/roadmap.md, spec.md, kontrak.md, aset.md, dan docs/handoff/dinapos/engine.md. Kamu Track B (Stage). Kerjakan Tahap 1 bagian B saja. Berhenti di Titik Sinkron 1.

## 7. Perubahan pada `AGENTS.md` (menunggu persetujuan)

`AGENTS.md` adalah file kontrak, jadi tidak saya ubah sebelum disetujui. Usulannya:

1. Kalimat pembuka: "Baca `docs/ROADMAP.md`" menjadi "Baca `docs/ROADMAP.md` dan roadmap produk yang sedang dikerjakan (mis. `docs/dinapos/roadmap.md`)."
2. Kepemilikan file Track A, tambahkan: `docs/handoff/dinapos/engine.md`, `client/src/components/control/**` (sudah ada), `shared`-nya tetap kontrak.
3. Kepemilikan file Track B, tambahkan: `docs/handoff/dinapos/stage.md`.
4. Kepemilikan file Kontrak, tambahkan: `docs/dinapos/**`, `shared/products/**`.
5. Bagian File Handoff: "Perbarui di akhir setiap tahap" tetap, untuk Dinapos memakai folder `docs/handoff/dinapos/`.

## 8. Risiko

| Risiko | Dampak | Penanganan |
| --- | --- | --- |
| Refactor mengubah perilaku PARIS yang sudah mengudara | Siaran PARIS rusak | Golden test sebelum refactor, tes lama utuh, burst test ulang, regresi visual 6 kombinasi |
| Kamera dan dunia lebih luas membuat FPS turun | Overlay patah di bawah 30 fps | Transform GPU, aset WebP terukur, uji di Tahap 4 dengan kursi penuh dan tur berjalan, `?debug=1` |
| Banyak aset (3 tema, 43 ikon menu unik, banyak karakter) memakan waktu agy | Tahap 1B atau tema berikutnya terlambat | Aset dikerjakan bertahap per tema, ikon menu dipakai bersama antar tema, agy mulai sejak Tahap 0 |
| Antrean kasir dan batch saling menahan (area tunggu penuh, kursi penuh) | Layar macet | Batas santai maksimum, area tunggu maks 4, unit test untuk kondisi penuh, `queue_overload` dan Clear Queue |
| Urutan Big Spender dipicu berulang | Animasi bertumpuk | Gift selama `sequence` aktif diakumulasi tetapi efeknya ditunda sampai `sequence` selesai (diuji di Tahap 2) |
| Dua AI mengubah file yang sama atau berbeda tafsir data | Konflik merge | Kepemilikan file dan kontrak yang sama dengan PARIS, sinkron tiap tahap |
| `tiktok-live-connector` tidak resmi | Event tidak masuk | Risiko yang sama dengan PARIS, penanganan tetap berlaku |
| Lisensi SFX | Klaim hak cipta | SFX berlisensi bebas untuk komersial, catat sumbernya |
