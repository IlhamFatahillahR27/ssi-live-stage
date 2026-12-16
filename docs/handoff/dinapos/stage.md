# Handoff Dinapos: Track B (Stage)

## Selesai

### Tahap 1 bagian B — Aset Truck Cafe dan Adegan Dine-in

Selesai dan berhenti di **Titik Sinkron 1**.

#### 1. Hook `useProduct()` & Refactor PARIS ke `lane-paris`
- **`client/src/components/stage/useProduct.js`:** menyediakan hook `useProduct(state)` serta helper `resolveProduct()`, `resolveThemeId()`, dan `resolveFlow()`. Jika `state.setup.product` / `state.flow` tidak dikirim (state PARIS), fallback otomatis ke `'paris'` dan `'lane'`.
- **`client/src/components/stage/lane-paris/ParisLaneScene.jsx`:** membungkus adegan khusus PARIS (latar ruko/kampus/RS, jalan aspal perspektif, mode depan gedung, `ChatWalkerLayer`, `VvipOverlay`, `RegularQueueLane`, `GateStation`, `SideBarrierGate`).
- Seluruh 12 file Track B yang sebelumnya mengimpor `PARIS` langsung (`StageView.jsx`, `ChatWalkerLayer.jsx`, `FeverProgressBar.jsx`, `GateStation.jsx`, `MockControlsBar.jsx`, `RegularQueueLane.jsx`, `StageHeaderPanel.jsx`, `useStageDirector.js`, `vehicleConfig.js`, `VvipOverlay.jsx`, `mockStageServer.js`, `audioManager.js`) beserta `FeverOverlay.jsx`, `SpotlightOverlay.jsx`, dan `EffectOverlay.jsx` telah direfactor agar membaca produk dari state (`useProduct` / `getProduct`).
- `StageView.jsx` juga memperbarui `stabilizeStageState` untuk melacak slice baru Dinapos (`setup.product`, `flow`, `menu`, `dining`, `sequence`, serta field entri `order`, `look`, `served`).

#### 2. Aset Visual Truck Cafe (Seluruhnya di bawah anggaran performa `aset.md`)
- **Latar dunia & Ruang VVIP (`client/public/assets/backgrounds/dinapos/`):**
  - `truck-cafe.webp`: `1620×1920`, `170.7 KB` (batas ≤ 600 KB) — plaza outdoor sore hari dengan teras kayu makan dan halaman paving bersih tanpa orang/teks/truk.
  - `vvip-room-truck-cafe.webp`: `640×480`, `69.2 KB` (batas ≤ 150 KB) — sudut gazebo VVIP bersofa hijau-oranye, meja kopi bundar, karpet, dan lampu hangat.
- **Karakter chibi lintas produk (`client/public/assets/chibi/`):**
  - Total 30 file (`body-01..06` × `walk`, `idle`, `sit`, `cheer`, `carry`), mempertahankan `body-01..04-walk.svg` yang sudah ada. Ukuran maks `2.18 KB` (batas ≤ 25 KB).
- **Staf Truck Cafe (`client/public/assets/props/dinapos/staff/`):**
  - Kasir 6 pose (`cashier-truck-cafe-{idle,greet,order,pay,handover,cheer}.svg`), Pramusaji 5 pose (`waiter-truck-cafe-{idle,walk,serve,clean,cheer}.svg`), Pelayan VVIP 3 pose (`waiter-vvip-truck-cafe-{idle,serve,cheer}.svg`). Total 14 file, ukuran maks `3.28 KB` (batas ≤ 25 KB).
- **Prop Truck Cafe & Umum (`client/public/assets/props/dinapos/{truck-cafe,common}/`):**
  - `truck.svg` (`id="window"`), `table-{a,b}.svg`, `chair-{a,b}.svg` (`id="chair"`), `umbrella.svg`, `string-lights.svg` (`id="lights"`), `door-marker.svg`.
  - `bag-takeaway.svg`, `tray.svg`, `plate-food.svg`, `cup-drink.svg`, `bubble-chat.svg`, `badge-ditraktir.svg`, `badge-bot.svg`, `queue-marker.svg`.
  - Total 16 file, ukuran maks `5.21 KB` (batas ≤ 20 KB).
- **Ikon Menu Truck Cafe (`client/public/assets/props/dinapos/menu/`):**
  - Seluruh 16 ikon menu Truck Cafe (`burger`, `ayam-geprek`, `nasi-goreng`, `sate`, `pisang-goreng`, `mie-goreng`, `ice-cream`, `matcha`, `coklat`, `americano`, `latte-art`, `teh`, `stmj`, `wedang-uwuh`, `air-mineral`, `french-fries`), `viewBox="0 0 128 128"`, `id="item"`, outline `#5C3D2E`. Ukuran maks `1.18 KB` (batas ≤ 4 KB).

#### 3. Adegan `dinein`, Mock Server, & Panel Header Dinapos
- **`client/src/components/stage/dinein/`:**
  - `DineInScene.jsx`, `truckCafeWorld.js`, `TruckCounter.jsx`, `CashierQueue.jsx`, `WaitingArea.jsx`, `DiningSeatsArea.jsx`, `VvipRoomOverlay.jsx`, `ChibiCustomer.jsx`, `MenuCommandBoard.jsx`.
  - Menampilkan latar dunia `1620×1920` dengan posisi kamera diam (`restView: { x: 0, y: 540, scale: 1 }`) yang memperlihatkan truk kopi + kasir, antrean kasir 6 pelanggan + `"+N menunggu"`, area tunggu 4 titik, sebagian area makan (4 meja / 8 kursi kiri-tengah; kursi 9–12 di sayap kanan untuk kapasitas 12 & tur kamera Tahap 2), makanan/minuman di atas meja saat `served === true`, indikator meja kotor (`dirty`), Ruang VVIP (PiP kiri atas), serta branding permanen (logo Dinapos, link landing page, daftar 5 menu dengan nomor permanen & petunjuk `bungkus`).
- **`client/src/mocks/mockStageServer.js` & `MockControlsBar.jsx`:**
  - Membaca fixture `shared/fixtures/dinapos/*.json` saat membuka `/stage?mock=1&product=dinapos&theme=truck-cafe` (serta pemilih produk/tema/preset di Mock Panel).
- **`client/src/components/stage/StageHeaderPanel.jsx`:**
  - `/stage?panel=header` untuk Dinapos menampilkan logo Dinapos, label tema, badge flow, logo SSI & landing page, 5 menu tampil dengan nomor permanen + petunjuk `bungkus`, badge gift, dan `FeverProgressBar` berlabel **Happy Hour**.

#### 4. Pemeriksaan Build, Tes, & Regresi Visual PARIS (6 Kombinasi)
- `npm run build --prefix client`: **lulus** (`vite build` bersih tanpa error).
- `npm test --prefix server`: **218/218 tes lolos**.
- Verifikasi visual headless Chrome (`1080×1280` untuk Panel Game, `1080×300` untuk Panel Header):
  - **PARIS 6 kombinasi** (`/stage?mock=1` × `ruko`, `kampus`, `rumah-sakit` × `manless`, `operator`): seluruh 6 kombinasi tampil identik dengan PARIS v1 (latar, PiP VVIP, antrean kendaraan, Pos Parkir Operator/Manless, palang, tanda BOT NPC, dan `Palang Kilat`).
  - **Dinapos Truck Cafe**: `/stage?mock=1&product=dinapos&theme=truck-cafe`, preset `dinapos_eating`, dan `/stage?panel=header&mock=1&product=dinapos&theme=truck-cafe` tampil rapi tanpa tabrakan elemen.

#### 5. Catatan Safe Zone (`ruko.webp` vs `truck-cafe.webp`)
- Panel Game `/stage` berukuran `1080×1280` (2/3 atas-tengah kanvas TikTok `1080×1920`, sedangkan Panel Header `/stage?panel=header` terpisah di atas).
- Pada `ruko.webp` (`1920×1080`), area bangunan mengambil `y: 0..468` (top ~36%) dan fokus interaksi utama berada di `x: 20..960, y: 470..1220`, menyisakan tepi atas untuk PiP/Spotlight dan tepi kanan-bawah untuk tombol unlock/safe zone.
- Pada `truck-cafe.webp` (`1620×1920`) dengan `restView: { x: 0, y: 540, scale: 1 }`, area atas `viewportY: 0..165` (~13%) adalah pagar/pepohonan untuk Spotlight & PiP VVIP, area makan di `165..715`, area tunggu & truk + antrean di `740..1045`, dan papan 5 menu permanen di `1115..1268` (menyisakan sisi kanan `x > 1050` tanpa elemen kritis).

**Cara menguji:**
1. `npm run dev` (atau `npm run build --prefix client` + `npm run preview --prefix client`).
2. Buka `/stage?mock=1&product=dinapos&theme=truck-cafe` (Panel Game) dan `/stage?panel=header&mock=1&product=dinapos&theme=truck-cafe` (Panel Header).
3. Buka **Mock Panel** di kanan bawah untuk mencoba preset `Filling`, `Eating (Penuh)`, `Big Spender Seq`, `VVIP 2 + Antre`, `Kosong`, `Putar Menu`, `Ubah Kursi`, `Happy Hour`, dan beralih kembali ke **PARIS** (3 tema × 2 mode gate).

---

## Butuh dari track lain

- Tidak ada blocker di Tahap 1B. (Catatan: pastikan di Titik Sinkron 1 saat integrasi dengan `DineInManager` nyata, `state:update` Dinapos mengirim `setup.product: 'dinapos'` dan `flow: 'dinein'` sesuai `kontrak.md` bagian 4.)

---

## Usulan perubahan kontrak

### 1. Isi `themes['truck-cafe'].world` di `shared/products/dinapos.js`

Saat ini `DINAPOS.themes['truck-cafe'].world` masih `{}` (disiapkan untuk diisi Track B di Tahap 1, `kontrak.md` bagian 3.4 & `aset.md` bagian 9). Berikut nilai koordinat konkret (dalam piksel latar dunia `1620×1920`) yang sudah diuji di `client/src/components/stage/dinein/truckCafeWorld.js`:

```js
world: {
  size: { width: 1620, height: 1920 },
  viewport: { width: 1080, height: 1280 },
  restView: { x: 0, y: 540, scale: 1 },
  anchors: {
    counter: { x: 910, y: 1410 },
    queueStart: { x: 790, y: 1676 },
    queueDirection: { dx: -119, dy: 0 },
    waitingArea: [
      { x: 196, y: 1372 },
      { x: 294, y: 1372 },
      { x: 392, y: 1372 },
      { x: 490, y: 1372 },
    ],
    seats: [
      { x: 184, y: 925, flip: false },
      { x: 356, y: 925, flip: true },
      { x: 689, y: 925, flip: false },
      { x: 861, y: 925, flip: true },
      { x: 184, y: 1135, flip: false },
      { x: 356, y: 1135, flip: true },
      { x: 689, y: 1135, flip: false },
      { x: 861, y: 1135, flip: true },
      { x: 1214, y: 925, flip: false },
      { x: 1386, y: 925, flip: true },
      { x: 1214, y: 1135, flip: false },
      { x: 1386, y: 1135, flip: true },
    ],
    vvipRoom: [
      { x: 215, y: 276 },
      { x: 425, y: 276 },
    ],
    door: { x: 66, y: 1674 },
  },
  tour: { zoom: 1.28, stopMs: 1000, order: 'left-to-right' },
}
```

Alasan: menyatukan sumber kebenaran koordinat dunia & anchor ke config produk sehingga tahap tur kamera (Tahap 2B) dan tema Restoran (Tahap 5) dapat membaca langsung dari `themeConfig.world`.
