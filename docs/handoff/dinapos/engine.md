# Handoff Dinapos: Track A (Engine)

## Selesai

### Tahap 2 — Urutan, koneksi (bagian A)

Berhenti di **Titik Sinkron 2**.

- **Big Spender:** `sequence` (`walking`, `cheering`) di state, kasir dan meja berhenti, effect `spotlight` lalu `batch_treat`, meja bubar paksa, pengirim masuk ruang VVIP. Gift selama urutan diakumulasi dan efeknya diproses berurutan setelahnya.
- **Tur batch:** `batch_tour` berkala, minimal sekali sebelum batch penuh bubar, override `tour_now`, tombol **Spotlight sekarang** di panel aktif.
- **Effect:** `batch_end` (`full`, `idle`, `big_spender`, `clear`), `menu_rotate`, `chat_bubble`; `chat_walker` hanya untuk yang avatarnya tidak di layar.
- **TikTok, log, replay:** komentar angka menu dan `bungkus` lewat `tiktokService` (diuji dengan service tiruan, belum dengan akun live). Log sesi Dinapos mencatat produk dan tema. `scripts/replay.js` memakai jam tiruan dari cap waktu log.
- **Loadtest:** `node scripts/loadtest.js burst --product dinapos`. Hasil di server lokal: 3.440 event, 0 socket putus, rss 75–88 MB, `batch_treat` 7 kali. PARIS burst ulang: 3.400 event, 0 putus, rss 80–84 MB.
- **Tes:** `npm test --prefix server` 235 lolos, termasuk golden PARIS. Satu asersi Tahap 1 diubah (100 coin dulu sementara VVIP). `npm run build --prefix client` berhasil.
- **Belum dicek di browser:** tombol dan info Big Spender di panel.

Cara mencoba: `npm run dev`, `/control`, pilih Dinapos, pesan beberapa menu, lalu tombol **Big Spender** atau **Spotlight sekarang** (aktif jika 3 penghuni sudah duduk).

**Perilaku yang perlu diketahui:**

- Selama urutan Big Spender, area tunggu tidak mengisi kursi dan batch tidak bubar sendiri. `dining.batch.endsAt` = akhir urutan.
- Happy Hour tidak mempercepat `walkMs` dan `cheerMs` (animasi dan dialog TTS).
- Batch tidak bubar di tengah tur: waktu makan atau batas santai diperpanjang sampai tur selesai.
- Pengirim Big Spender yang sudah di kasir atau lebih jauh tidak dipindah ke VVIP (spec 5.2). Yang sedang duduk ikut bubar.
- Komentar bebas dari pelanggan di luar jendela tampil ("+N menunggu") menjadi `chat_walker`.
- Clear Queue membuang gift yang ditahan; akumulasi coin tetap tercatat.

### Tahap 1 — Core Truck Cafe (bagian A)

- **`server/dineInManager.js`:** antrean kasir, takeaway, area tunggu, kursi bergulir, batch (`filling`, `eating`, `dispersing`, `cleaning`), batas santai, pramusaji, ruang VVIP, tip dan salip, VVIP.
- **`server/menuRotator.js`** (5 menu, penunjuk per kategori) dan **`server/giftLedger.js`** (akumulasi coin, dipakai bersama `QueueManager`).
- **Engine:** `state.menu` dan `state.dining` sesuai kontrak, override dine-in dan menu.
- **Panel:** pilih produk, tombol **Ganti produk**, `components/control/{common,paris,dinapos}/`.
- **Tes:** `npm test --prefix server` 218 lolos, termasuk golden PARIS. Satu asersi di `dinapos.test.js` diubah karena komentar menu sekarang masuk antrean. `npm run build --prefix client` berhasil. Uji acak `DineInManager` (400 seed, di luar repo) tanpa macet.
- **Dicek di browser:** panel Dinapos dan PARIS lewat simulasi. `/stage` PARIS tampil. `/stage` Dinapos belum diuji dengan server asli.

Cara mencoba: `npm run dev`, buka `/control`, pilih Dinapos, pakai kartu Simulasi.

**Perilaku yang perlu diketahui:**

- Kapasitas kursi berlaku batch berikutnya, atau langsung jika meja masih kosong. `dining.settings.capacity` adalah jumlah kursi yang sedang berlaku.
- Lama makan, batas santai, dan interval menu berlaku langsung.
- Saat bubar, kursi tetap `occupied` dengan phase `exiting`, lalu `dirty` (hanya kursi yang terpakai), lalu `free`.
- Takeaway yang `exiting` masih menahan kasir selama 1 detik.
- Interval menu bertahan saat ganti tema. Penunjuk rotasi mulai dari awal.
- Pengaturan dine-in kembali ke default jika antrean diganti (ganti produk, atau ke dan dari Minimarket).

**Belum ada (tahap berikutnya):**

- NPC Dinapos (Tahap 3), antrean Minimarket (Tahap 6).

### Tahap 0 — Fondasi dan kontrak

- **Golden test PARIS** (`server/golden.test.js`, `server/golden/paris-*.json`), direkam terhadap kode sebelum refactor. Tes sebelum refactor: `npm test --prefix server` 150 lolos.
- **Setelah refactor:** 180 tes lolos, tanpa mengubah asersi lama. Nilai `PARIS` dan `DEFAULT_SETUP` identik dengan sebelumnya (dibandingkan sekali dengan `deepStrictEqual`). `npm run build --prefix client` berhasil.
- **Burst test PARIS** (`node scripts/loadtest.js burst`, server lokal): 3.400 event, 0 socket putus, rss 72–89 MB tanpa tren naik (catatan Tahap 4: 70–74 MB).
- **Registry:** `shared/products/` (`paris.js`, `dinapos.js`, `index.js`), `shared/products.js` hanya re-export. `index.js` juga menyediakan `getProduct()`, `getFlow()`, `resolveServiceMs()`.
- **Menu:** edit `docs/dinapos/menu.md`, lalu `node scripts/build-menu.js`. Tes gagal jika JSON tertinggal.
- **Server:** `commandParser.js`, `flowFactory.js`. `control:setup` menerima `product`.
- **Fixture:** `shared/fixtures/dinapos/`.

## Butuh dari track lain

**Track B (agy), untuk Tahap 2B:**

- `batch_treat`: pengirim tidak ada di state sampai urutan selesai, gambar dari `effect.user`. Jika tadinya antre, entrinya hilang dari antrean lalu muncul di `lanes.vvip` dengan `id` yang sama. Teks `data.dialog` perlu dibacakan TTS (belum ada di `audioManager`).
- `batch_tour`: `entryIds` urut kursi, pakai `data.stopMs`, `summary` sudah jadi. Menunggu Spotlight VVIP selesai adalah tugas stage, server tidak menunda.
- `batch_end` reason `clear`: kursi di state sudah kosong saat effect datang.
- `chat_bubble`, `chat_walker`, `menu_rotate` sudah dikirim server.

**Track B (catatan Tahap 1):**

1. Server sekarang mengirim `lanes`, `menu`, dan `dining` asli, jadi adegan `dinein` bisa diuji tanpa fixture. Titik Sinkron 1 menunggu uji gabungan ini.
2. Tamu VVIP bisa membawa `order.mode: 'takeaway'` (dipindah dari antrean, `order` tidak pernah berubah). Di ruang VVIP perlakukan sebagai dine-in.
3. PARIS tidak mengirim `setup.product` dan `flow`. Pakai `state.setup.product ?? 'paris'` dan `state.flow ?? 'lane'`.
4. `client/index.html` berjudul "SSI Live Stage — PARIS", juga tampil di tab panel Dinapos.
5. Usulan `world` sudah masuk ke `shared/products/dinapos.js`. Fallback di `truckCafeWorld.js` boleh dibuang, dengan catatan:
   - Posisi meja (`TRUCK_CAFE_TABLES`), truk, lampu, dan pramusaji masih ditulis di komponen, jadi mengubah `seats` tidak memindahkan meja. Usul: hitung posisi meja dari titik tengah tiap pasang kursi.
   - `anchors.counter` belum dibaca komponen mana pun.
   - Di Tahap 2, pakai `stopMs` dari effect `batch_tour`, bukan `world.tour.stopMs`.
6. Regresi visual `/stage?mock=1` PARIS (6 kombinasi).

**Pengguna:**

- Draf final teks TTS ada di "Usulan perubahan kontrak" di bawah, menunggu persetujuan. Pengumuman juga draf sementara (final di Tahap 3).
- `menu.md`: "Nasi Goreng Seafood" (Restoran nomor 1) 19 karakter, batasnya 18.
- Perubahan Track B saat ini ada di folder kerja yang sama (`ssi-live-stage`), bukan di `ssi-live-stage-agy`. Pisahkan sebelum commit supaya kedua track tidak tercampur.

## Usulan perubahan kontrak

### Teks TTS final Dinapos (menunggu persetujuan pengguna)

Placeholder: `{username}`, `{menu}`, `{count}`, `{names}`. Setelah disetujui, dipindahkan ke `shared/products/dinapos.js`. "Sama" berarti memakai teks Truck Cafe (`tts` produk).

| Kunci | Truck Cafe (santai) | Restoran (sopan) | Minimarket |
| --- | --- | --- | --- |
| `join` | {username} pesan {menu}. | Selamat datang {username}. Pesanan {menu} sedang kami siapkan. | {username} belanja {menu}. |
| `tip` | Makasih {username} buat tipnya! | Terima kasih banyak, {username}, atas kebaikan Anda. | sama |
| `spotlight` | Perhatian! {username} masuk ruang VVIP. | Mohon perhatian. Tamu istimewa kita, {username}, menuju ruang VVIP. | Perhatian! {username} lewat kasir express. |
| `batch_treat` | Wah, {username} traktir semuanya hari ini! | Sungguh murah hati. {username} mentraktir seluruh tamu. | Luar biasa! {username} mentraktir belanjaan semuanya! |
| `batch_tour` | Di meja sekarang ada {count} pelanggan, ada {names}, dan lainnya. | Saat ini kami menjamu {count} tamu, di antaranya {names}. | tidak dipakai |
| `follow` | Selamat datang {username}, member baru Dinapos! | Selamat bergabung, {username}, member baru Dinapos. | sama |
| `share` | Makasih {username} sudah bagikan live kami. | Terima kasih, {username}, sudah membagikan siaran kami. | sama |
| `fever_start` | Happy Hour mulai! Semua dilayani lebih cepat. | Happy Hour telah dimulai. | sama |
| `fever_end` | Happy Hour selesai. Makasih semuanya. | Happy Hour telah usai. Terima kasih atas kunjungan Anda. | sama |

### kontrak.md bagian 15

- Perilaku Big Spender dan tur di "Perilaku yang perlu diketahui" (Tahap 2).
- Log event berisi baris `{ t, type: 'setup', product, theme }` untuk produk selain PARIS.
- `kontrak.md` bagian 15: catat bahwa `snapshot()` tetap mengembalikan `lanes` saja. `dining` berasal dari `DineInManager.diningSnapshot()`.

## Catatan: tes lama yang kadang gagal

`engine.test.js` "control:setup mengubah state untuk semua client" kadang gagal (sekitar 1 dari 40 kali). Tes mengambil `state:update` pertama yang datang, padahal timer antrean dari tes sebelumnya bisa memancarkan state lebih dulu. Sudah terjadi pada kode sebelum refactor (commit `577843d`). Belum diperbaiki.
