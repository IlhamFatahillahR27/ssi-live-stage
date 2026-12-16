# Handoff Dinapos: Track B (Stage)

## Selesai

### Tahap 2 bagian B — Animasi, Kamera, dan Audio (Truck Cafe)

Selesai dan berhenti di **Titik Sinkron 2**.

#### 1. Animasi Penuh Dine-In, Takeaway, Kasir, Pramusaji, & Salip (`client/src/components/stage/dinein/`)
- **`CashierQueue.jsx`:** animasi pelanggan masuk dari gerbang kiri (`door`), maju halus ke kasir, serah terima & berjalan pergi membawa `bag-takeaway.svg` ke gerbang kiri saat takeaway `exiting`, sorak Big Spender (`cheer`), serta animasi salip (`overtake`) dengan loncatan ringan, garis kecepatan, dan lencana `⚡ SALIP +N!`.
- **`TruckCounter.jsx`:** terjangkar ke `world.anchors.counter`; menambahkan animasi terminal **Tap Kartu NFC / Scan QRIS Dinapos POS** saat `paying` (`!paid`), animasi serah terima `bag-takeaway.svg` di jendela truk saat `handover`, efek koin melayang `🪙 +N TIP!` (cha-ching) di kasir saat menerima `tip`, serta pose kasir ekspresif (`order`, `pay`, `handover`, `greet`, `cheer`).
- **`WaitingArea.jsx`:** transisi masuk halus dari arah kasir ke 4 titik area tunggu dan keluar ke area makan, plus pose `cheer` saat Big Spender.
- **`DiningSeatsArea.jsx` & `truckCafeWorld.js`:**
  - Posisi meja kini dihitung otomatis dari titik tengah tiap pasang kursi (`buildTablesFromWorld`) sehingga perubahan `world.anchors.seats` di kontrak langsung menggeser meja.
  - Pelanggan berjalan dari koridor menuju kursi (`to_seat`), duduk & makan dengan animasi bobbing ringan + uap hangat di atas sajian (`served`), bubar bersama ke arah pintu kiri (`dispersing` / `exiting`), serta countdown detik batch bila `batch.endsAt` terisi.
  - Pramusaji bergerak aktif (`motion.div` transform GPU) mengantar nampan + ikon menu ke kursi yang belum `served` dan berpindah antar meja `dirty` dengan animasi mengelap (`clean`) selama fase `cleaning`.
- **`VvipRoomOverlay.jsx`:** animasi tamu VVIP `to_seat` → `seated` → `exiting`, pose Pelayan VVIP (`idle`/`serve`/`cheer`), dan tetap memperlakukan tamu VVIP dengan `order.mode: 'takeaway'` sebagai dine-in.

#### 2. Kamera Tur Batch & Prioritas Spotlight (`DineInScene.jsx`, `useStageDirector.js`)
- Kamera GPU (`translate3d` + `scale` dengan clamp batas dunia `computeClampedCameraTransform`) melakukan pan & zoom meja demi meja saat menerima `batch_tour`, memakai `effect.data.stopMs` (fallback `world.tour.stopMs`).
- Menampilkan cincin sorotan emas, kartu **label nama & pesanan (avatar + ikon menu + nama)** di meja yang disorot, HUD lower-third `TUR BATCH i/N`, serta membacakan `effect.data.summary` via TTS.
- **Menunggu Spotlight gift:** jika `SpotlightOverlay` sedang aktif atau masih ada antrean spotlight, `batch_tour` ditahan dan otomatis berjalan setelah Spotlight selesai. Jika Big Spender (`sequence` / `batch_treat`) atau `batch_end` datang, tur dibatalkan dan kamera kembali ke `restView`.

#### 3. Urutan Big Spender (`BigSpenderActor.jsx`, `DineInScene.jsx`, `useStageDirector.js`)
- Aktor sementara dibangun dari `effect.user` (`batch_treat`), berjalan di **depan antrean** (`z-index: 50`, menghalangi antrean) menuju kasir selama `walkMs`, menampilkan gelembung dialog **"Semuanya aku traktir hari ini!"** (dibacakan TTS prioritas VVIP), lalu beralih ke sorak (`cheering`) bersama seluruh antrean, area tunggu, kursi, kasir, dan pramusaji disertai konfeti, SFX sorakan `bigSpender`, dan stempel `✨ DITRAKTIR!`.
- Saat `sequence` selesai dan `batch_end` masuk, penghuni kursi bubar bersama dan aktor sementara menghilang mulus saat pengirim tampil di `VvipRoomOverlay`.
- Jika halaman di-refresh di tengah `sequence`, stage tetap pulih menampilkan banner urutan, reaksi kasir, dan pose sorak tanpa aktor sementara.

#### 4. Bubble Komentar Avatar, Highlight Penonton Duduk, & Animasi Menu Berputar
- **`ChibiCustomer.jsx` & `DiningSeatsArea.jsx`:** menampilkan bubble komentar di atas avatar (`chat_bubble`) di antrean, area tunggu, kursi, maupun VVIP.
- **Highlight berkala satu penonton duduk:** komentar dari penonton yang sedang duduk (`seated`) masuk antrean highlight berkala (skala membesar, cincin emas, gelembung besar). **TTS hanya dibacakan untuk penonton yang sedang di-highlight AND `speak: true` AND `ttsEnabled` AND `chatTtsEnabled`.**
- **`MenuCommandBoard.jsx` & `StageHeaderPanel.jsx`:** animasi menggulir vertikal (roll) per slot dengan stagger halus saat menerima `menu_rotate` atau perubahan `menu.visible`, plus indikator `✨ MENU BARU TAMPIL!`.

#### 5. Audio, SFX & TTS Dinapos (`audioManager.js`, `useStageDirector.js`, `client/index.html`)
- Seluruh 13 SFX Dinapos (`orderBell`, `scan`, `payDone`, `bagHandover`, `plateServe`, `chairMove`, `cleanTable`, `batchBell`, `doorBell`, `overtake`, `cameraTour`, `happyHourLoop`, `eating`) dan 3 SFX Minimarket (`scannerBeep`, `storeChime`, `expressTick`) terdaftar dengan volume seimbang, durasi maksimum, cooldown anti-banjir, dan profil lebih lembut untuk tema Restoran.
- Transisi state Dinapos (`at_gate`, `paying`, `handover`, `to_seat → seated`, `served`, `eating`, `dispersing`, `cleaning`) memicu SFX secara presisi tanpa menumpuk.
- `SpotlightOverlay` dipakai ulang untuk gift Dinapos; mute (`state.muted`) dan toggle TTS (`state.ttsEnabled`) mengikuti state server.
- Judul tab `client/index.html` diubah menjadi `"SSI Live Stage"` agar netral lintas produk (sesuai catatan handoff Track A #4).

#### 6. Pemeriksaan Build, Tes, & Verifikasi Headless Chrome
- `npm run build --prefix client`: **lulus** (1.16s, 0 error).
- `npm test --prefix server`: **235/235 tes lolos**.
- Verifikasi headless Chrome (`1080×1280`, 0 console/page error, 60 fps, heap ~9.9 MB):
  - Dinapos Truck Cafe: Tap/Scan terminal, Salip + Tip burst, Bubble komentar + Highlight penonton duduk, Rotasi menu menggulir, Tur Kamera Batch + label meja + kembali ke `restView`, Tur menunggu Spotlight, Urutan Big Spender lengkap (`walking` → dialog → `cheering` → `dispersing` → VVIP), Mute & TTS toggle, Panel Header Dinapos, serta regresi visual PARIS (`/stage?mock=1`).

**Cara menguji (mode mock):**
1. Jalankan `npm run dev` (atau `npm run build --prefix client` + `npm run preview --prefix client`).
2. Buka `/stage?mock=1&product=dinapos&theme=truck-cafe` dan klik tombol **"Klik sekali untuk aktifkan suara siaran"**.
3. Buka **Mock Panel (Dinapos)** di kanan bawah → bagian **Animasi, Kamera & Audio (2B)**:
   - `▶ Siklus Dine-In` (antre → bayar tap/scan → jalan ke kursi → duduk → pramusaji antar → makan → bubar → pramusaji bersihkan meja).
   - `🛍 Siklus Bungkus` (antre → bayar → serah terima kantong → jalan pergi ke gerbang kiri).
   - `🎥 Tur Batch` (pan & zoom meja demi meja + label nama/pesanan + TTS rangkuman; uji juga setelah `★ Siklus VVIP` untuk melihat tur menunggu Spotlight).
   - `⚡ Salip + Tip` (loncatan salip + koin cha-ching kasir + toast tip).
   - `🎉 Big Spender` (aktor sementara jalan di depan antrean → dialog → sorak + konfeti → bubar → masuk Ruang VVIP).
   - `💬 Bubble Duduk` (aktif/nonaktifkan `TTS Chat` untuk memastikan TTS hanya berbunyi pada penonton duduk yang di-highlight).
   - `↻ Putar Menu` (animasi menggulir 5 kartu menu).

---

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

- **Titik Sinkron 2 (Track A):** siap diuji terintegrasi dengan `DineInManager` Tahap 2A (`sequence` Big Spender, `batch_tour`, `batch_end`, `menu_rotate`, `chat_bubble`). Semua payload membaca persis kontrak `docs/dinapos/kontrak.md` bagian 4–7 (termasuk `stopMs` dari `batch_tour`).
- **Catatan koordinat `truck-cafe.world`:** lihat usulan kontrak di bawah untuk menyelaraskan anchor revisi layout Truck Cafe v2 di `shared/products/dinapos.js`.

---

## Usulan perubahan kontrak

### 1. Selaraskan `themes['truck-cafe'].world` di `shared/products/dinapos.js` dengan layout dinamis 2–6 meja & zoom tur dekat

Saat ini `DINAPOS.themes['truck-cafe'].world` masih memakai koordinat draft awal (`queueStart.x: 525`, 2 meja di luar layar `x: 1214..1386`, `tour.zoom: 1.28`). Layout Truck Cafe kini memakai **tata letak & ukuran meja dinamis (`buildDynamicDiningLayout`)** berdasarkan kapasitas batch (`4–12` kursi → `2–6` meja, seluruhnya tampil di tampilan awal `1080×1280` dengan ukuran jauh lebih besar dan area tunggu yang disesuaikan). Berikut koordinat `world` terbaru (dengan 12 anchor kursi untuk 6 meja):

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
      { x: 96, y: 1386 },
      { x: 214, y: 1386 },
      { x: 332, y: 1386 },
      { x: 450, y: 1386 },
    ],
    seats: [
      { x: 76, y: 890, flip: false },
      { x: 284, y: 890, flip: true },
      { x: 436, y: 890, flip: false },
      { x: 644, y: 890, flip: true },
      { x: 796, y: 890, flip: false },
      { x: 1004, y: 890, flip: true },
      { x: 76, y: 1122, flip: false },
      { x: 284, y: 1122, flip: true },
      { x: 436, y: 1122, flip: false },
      { x: 644, y: 1122, flip: true },
      { x: 796, y: 1122, flip: false },
      { x: 1004, y: 1122, flip: true },
    ],
    vvipRoom: [
      { x: 215, y: 276 },
      { x: 425, y: 276 },
    ],
    door: { x: 66, y: 1674 },
  },
  tour: { zoom: 1.92, stopMs: 1200, order: 'left-to-right' },
}
```

Alasan: `TruckCounter.jsx`, `CashierQueue.jsx`, `WaitingArea.jsx`, dan `BigSpenderActor.jsx` kini membaca langsung dari `world.anchors` (termasuk `anchors.counter` dan meja yang dihitung dari pasangan `seats`). Menyelaraskan nilai ini menjadikan `shared/products/dinapos.js` sumber kebenaran tunggal tanpa override fallback.
