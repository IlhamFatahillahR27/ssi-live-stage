# Handoff Dinapos: Track A (Engine)

## Selesai

### Tahap 0 — Fondasi dan kontrak

- **Golden test PARIS** (`server/golden.test.js`, `server/golden/paris-*.json`), direkam terhadap kode sebelum refactor. Tes sebelum refactor: `npm test --prefix server` 150 lolos.
- **Setelah refactor:** 180 tes lolos, tanpa mengubah asersi lama. Nilai `PARIS` dan `DEFAULT_SETUP` identik dengan sebelumnya (dibandingkan sekali dengan `deepStrictEqual`). `npm run build --prefix client` berhasil.
- **Burst test PARIS** (`node scripts/loadtest.js burst`, server lokal): 3.400 event, 0 socket putus, rss 72–89 MB tanpa tren naik (catatan Tahap 4: 70–74 MB).
- **Registry:** `shared/products/` (`paris.js`, `dinapos.js`, `index.js`), `shared/products.js` hanya re-export. `index.js` juga menyediakan `getProduct()`, `getFlow()`, `resolveServiceMs()`.
- **Menu:** edit `docs/dinapos/menu.md`, lalu `node scripts/build-menu.js`. Tes gagal jika JSON tertinggal.
- **Server:** `commandParser.js`, `flowFactory.js`. `control:setup` menerima `product`.
- **Fixture:** `shared/fixtures/dinapos/`.

**Belum ada:** antrean Dinapos. Di server, produk Dinapos sudah bisa dipilih tetapi antreannya kosong (`menu`, `dining`, `sequence` bernilai `null`). `DineInManager` dan `menuRotator` dibuat di Tahap 1.

Cara mencoba: `npm test --prefix server`.

## Butuh dari track lain

**Track B (agy):**

1. Setelah branch digabung, `git merge main` di `track/stage`.
2. PARIS tidak mengirim `setup.product` dan `flow`. Di `useProduct()` dan pemilihan adegan pakai `state.setup.product ?? 'paris'` dan `state.flow ?? 'lane'`.
3. Kembangkan adegan Dinapos dari `shared/fixtures/dinapos/`, bukan dari server, sampai Titik Sinkron 1.
4. `world` di `shared/products/dinapos.js` masih kosong. Usulkan isinya di `stage.md`.
5. Regresi visual `/stage?mock=1` PARIS (6 kombinasi) belum diperiksa. Kode client tidak diubah di Tahap 0.

**Pengguna:**

- Teks TTS di `dinapos.js` adalah draf dan perlu disetujui sebelum Tahap 2. Pengumuman juga draf sementara (final di Tahap 3).
- `menu.md`: "Nasi Goreng Seafood" (Restoran nomor 1) 19 karakter, batasnya 18.

## Usulan perubahan kontrak

- Tidak ada yang menunggu. Penyesuaian Tahap 0 dicatat di `docs/dinapos/kontrak.md` bagian 15.

## Catatan: tes lama yang kadang gagal

`engine.test.js` "control:setup mengubah state untuk semua client" kadang gagal (sekitar 1 dari 40 kali). Tes mengambil `state:update` pertama yang datang, padahal timer antrean dari tes sebelumnya bisa memancarkan state lebih dulu. Sudah terjadi pada kode sebelum refactor (commit `577843d`). Belum diperbaiki.
