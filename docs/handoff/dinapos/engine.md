# Handoff Dinapos: Track A (Engine)

## Selesai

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

- Big Spender: gift 100 coin sementara sama dengan VVIP, `sequence` selalu `null`.
- Tur spotlight: `tour_now` diabaikan, tombol **Spotlight sekarang** di panel mati.
- Effect `batch_end`, `menu_rotate`, `chat_bubble`. `chat_walker` masih dikirim juga untuk pengirim yang sudah punya avatar.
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

**Track B (agy):**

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

- Teks TTS di `dinapos.js` adalah draf dan perlu disetujui sebelum Tahap 2. Pengumuman juga draf sementara (final di Tahap 3).
- `menu.md`: "Nasi Goreng Seafood" (Restoran nomor 1) 19 karakter, batasnya 18.
- Perubahan Track B saat ini ada di folder kerja yang sama (`ssi-live-stage`), bukan di `ssi-live-stage-agy`. Pisahkan sebelum commit supaya kedua track tidak tercampur.

## Usulan perubahan kontrak

- `kontrak.md` bagian 15: catat bahwa `snapshot()` tetap mengembalikan `lanes` saja. `dining` berasal dari `DineInManager.diningSnapshot()`.

## Catatan: tes lama yang kadang gagal

`engine.test.js` "control:setup mengubah state untuk semua client" kadang gagal (sekitar 1 dari 40 kali). Tes mengambil `state:update` pertama yang datang, padahal timer antrean dari tes sebelumnya bisa memancarkan state lebih dulu. Sudah terjadi pada kode sebelum refactor (commit `577843d`). Belum diperbaiki.
