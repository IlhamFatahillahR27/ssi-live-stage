# Brief Aset Dinapos

Brief untuk Track B (agy, skill `ssi-asset-generator`) dan daftar yang harus disiapkan pengguna (SFX). Acuan aturan main: [spec.md](spec.md). Acuan data menu: [menu.md](menu.md). Acuan kamera dan anchor: [kontrak.md](kontrak.md) bagian 3.4.

Semua nama file di bawah adalah **nama persis** yang dibaca config. Aplikasi harus tetap jalan jika ada file yang belum tersedia (aset diganti placeholder sederhana, SFX dilewati).

## 1. Ukuran, Kamera, dan Anggaran

| Hal | Nilai |
| --- | --- |
| Kanvas TikTok | 1080×1920 |
| **Panel Game** (`/stage`) | **1080×1280** (`STAGE_WIDTH` × `STAGE_HEIGHT` di `StageCanvas.jsx`), sama dengan PARIS |
| Panel header (`/stage?panel=header`) | Sumber terpisah: logo, label tema, progres like dan Happy Hour |
| Latar dunia (rekomendasi) | **1620×1920** (1,5× lebar dan tinggi Panel Game). Boleh diubah Track B lewat usulan di `stage.md` |
| Pandangan diam | Potongan 1080×1280 dari latar dunia pada skala 1 |
| Zoom tur batch | Skala maksimum 1,3 (potongan ±830×985). Latar harus tetap tajam di skala itu |
| Gaya | 2D flat, outline cokelat lembut `#5C3D2E`, pencahayaan hangat (palet Dinapos di `references/palettes.md`) |
| Safe zone | Area bawah dan kanan tidak berisi hal penting, mengikuti penempatan Panel Game di LIVE Studio seperti PARIS. Track B memastikan angka pastinya dari `ruko.webp` dan dicatat di `stage.md` |

Anggaran performa (target 30 fps atau lebih saat kursi penuh dan tur berjalan):

| Jenis | Batas |
| --- | --- |
| Latar dunia WebP | ≤ 600 KB per tema |
| Latar ruang VVIP WebP | ≤ 150 KB |
| SVG karakter dan staf | ≤ 25 KB per file |
| SVG prop | ≤ 20 KB per file |
| SVG ikon menu | ≤ 4 KB per file |
| Efek berat (blur, filter, bayangan di elemen bergerak) | Tidak dipakai. Transform dan opacity saja |
| Elemen yang digerakkan | Diberi `id` jelas pada elemen SVG-nya, tanpa latar putih |

## 2. Struktur Folder

```text
client/public/assets/
├── backgrounds/dinapos/
│   ├── truck-cafe.webp          latar dunia 1620×1920
│   ├── restoran.webp
│   ├── minimarket.webp
│   ├── vvip-room-truck-cafe.webp   latar PiP ruang VVIP
│   ├── vvip-room-restoran.webp
│   └── vvip-room-minimarket.webp   (kasir express, bukan ruang)
├── chibi/                        dipakai bersama (sudah ada body-01..04-walk)
│   └── body-{01..06}-{pose}.svg
├── props/dinapos/
│   ├── staff/                    kasir, pramusaji, pelayan VVIP
│   ├── truck-cafe/               truk, meja, kursi, dekorasi
│   ├── restoran/
│   ├── minimarket/
│   ├── common/                   kantong, tray, label, bubble, bunting
│   └── menu/                     ikon menu {slug}.svg
├── logos/dinapos.png             sudah ada
└── audio/sfx/dinapos/            SFX Dinapos
```

## 3. Latar Dunia

Satu file per tema. Elemen bergerak (pelanggan, pramusaji, makanan, kantong) bukan bagian dari latar, melainkan SVG terpisah. Latar tidak berisi orang, teks, atau logo.

### 3.1 Truck Cafe (`backgrounds/dinapos/truck-cafe.webp`)

- Suasana: taman kecil atau plaza outdoor sore hari, hangat dan ramah.
- **Bagian depan:** truk kopi tampak samping menghadap ke kiri dengan jendela layanan, jalur antrean di depannya (lantai kosong memanjang).
- **Bagian belakang:** area makan dengan banyak meja dan kursi (tempat untuk 12 kursi), payung atau tenda, lampu hias. Terlihat sebagian pada pandangan diam, penuh saat zoom tur.
- Area tunggu: ruang kosong di dekat truk untuk 4 orang.
- Pintu masuk dan keluar di tepi kiri.
- Warna: hijau `#0E9347`, oranye `#FF9100`, krem `#FFFBF2`, kayu `#F3E5D0`.

### 3.2 Restoran (`backgrounds/dinapos/restoran.webp`)

- Suasana: restoran berkelas, interior hangat dan elegan, lampu gantung, taplak putih.
- Konter pemesanan di depan menggantikan truk, area makan di belakang dengan 12 kursi.
- Tata ruang, antrean, area tunggu, dan pintu sama dengan Truck Cafe supaya `world.anchors` sejajar dan mekanik tidak berubah.
- Warna tetap palet Dinapos dengan aksen emas (`#FFBA52`) dan hijau hutan (`#096B33`).

### 3.3 Minimarket (`backgrounds/dinapos/minimarket.webp`)

- Suasana: interior minimarket terang dan rapi, rak penuh di belakang.
- Dua meja kasir di depan: **kasir reguler** dan **kasir express** (tanda lampu hijau atau papan "EXPRESS"). Jalur antrean di depan keduanya.
- Tanpa area makan, jadi dunia cukup 1620×1920 tetapi isi penting boleh dipadatkan di Panel Game (kamera diam).
- Warna: hijau `#0E9347`, oranye `#FF9100`, putih, mint `#D1FAE5`.

### 3.4 Ruang VVIP (PiP)

- File `vvip-room-{tema}.webp`, ±640×480, dipakai `VvipOverlay` seperti VVIP PARIS.
- Truck Cafe: sudut VIP bersofa, karpet, lampu hangat. Restoran: ruang privat dengan meja bundar dan lampu kristal. Minimarket: tampilan kasir express (lampu hijau, jalur kosong).

## 4. Karakter

### 4.1 Pelanggan chibi (dipakai bersama lintas produk)

Mengikuti spesifikasi skill: `viewBox="0 0 120 140"`, lingkaran kepala kosong di `cx="60" cy="40" r="32"` untuk foto profil, tubuh `y="70"` sampai `y="135"`, warna baju acak dan cerah (bukan warna brand).

| Pose | Dipakai | File | Status |
| --- | --- | --- | --- |
| `walk` | Antre, menuju kursi, pergi, pejalan kaki | `body-01..04-walk.svg` | **Sudah ada** untuk 01–04. Tambah 05 dan 06 |
| `sit` | Duduk di kursi, makan (bobbing lewat animasi) | `body-{01..06}-sit.svg` | Baru, wajib |
| `cheer` | Sorakan Big Spender | `body-{01..06}-cheer.svg` | Baru, wajib |
| `carry` | Membawa kantong takeaway | `body-{01..06}-carry.svg` | Baru, wajib |
| `idle` | Berdiri menunggu di area tunggu | `body-{01..06}-idle.svg` | Baru, disarankan |

Enam varian (`look` 1–6) sesuai kontrak. Total baru: 2 `walk` + 6 `sit` + 6 `cheer` + 6 `carry` = 20 file wajib, ditambah 6 `idle` yang disarankan.

### 4.2 Staf (kepala berwajah, bukan foto profil)

Gaya sama dengan `props/paris/operator/*.svg`: setengah badan atau penuh sesuai posisi, menghadap ke kiri, titik jangkar konsisten antar pose supaya tidak loncat saat pose berganti.

| Peran | Pose | Skin | File |
| --- | --- | --- | --- |
| **Kasir** (truk, konter, kasir reguler) | `idle`, `greet`, `order`, `pay`, `handover`, `cheer` | Truck Cafe (celemek hijau-oranye), Restoran (seragam rapi), Minimarket (rompi toko) | `staff/cashier-{tema}-{pose}.svg` |
| **Kasir express** (Minimarket) | sama | Minimarket, aksen berbeda | `staff/cashier-express-minimarket-{pose}.svg` |
| **Pramusaji** | `idle`, `walk` (membawa nampan), `serve` (meletakkan piring), `clean` (mengelap meja), `cheer` | Truck Cafe, Restoran | `staff/waiter-{tema}-{pose}.svg` |
| **Pelayan VVIP** | `idle`, `serve`, `cheer` | Truck Cafe, Restoran | `staff/waiter-vvip-{tema}-{pose}.svg` |

Total: kasir 6 pose × 3 skin = 18, kasir express 6, pramusaji 5 pose × 2 skin = 10, pelayan VVIP 3 pose × 2 skin = 6. Jumlah ini dapat dipangkas dengan memakai pose yang sama lintas tema dan hanya mengganti skin (disarankan di Tahap 5 dan 6).

## 5. Prop

Elemen yang bergerak diberi `id` yang disebut di kolom terakhir.

### 5.1 Umum (`props/dinapos/common/`)

| File | Fungsi | `id` animasi |
| --- | --- | --- |
| `bag-takeaway.svg` | Kantong takeaway di tangan | `bag` |
| `tray.svg` | Nampan pramusaji | `tray` |
| `plate-food.svg` | Piring dengan makanan di meja (ikon menu ditumpuk di atasnya) | `plate` |
| `cup-drink.svg` | Gelas di meja untuk menu Minuman | `cup` |
| `bubble-chat.svg` | Bubble komentar di avatar (jika tidak memakai CSS) | `bubble` |
| `badge-ditraktir.svg` | Label "DITRAKTIR" (mengikuti gaya `props/paris/label-paid.svg`) | `label` |
| `badge-bot.svg` | Lencana NPC (dari tanda bot PARIS jika bisa dipakai ulang) | `bot` |
| `badge-vvip.svg` | Sudah ada di `props/paris/`. Dipakai ulang | — |
| `bunting-happy-hour.svg` | Bunting Happy Hour | `bunting` |
| `lights-happy-hour.svg` | Rangkaian lampu Happy Hour | `lights` |
| `banner-happy-hour.svg` | Banner "HAPPY HOUR" | `banner` |
| `queue-marker.svg` | Penanda area tunggu di lantai | `marker` |

### 5.2 Truck Cafe (`props/dinapos/truck-cafe/`)

| File | Fungsi | `id` animasi |
| --- | --- | --- |
| `truck.svg` | Truk dengan jendela layanan (tanpa kasir) | `window` |
| `table-{a,b}.svg`, `chair-{a,b}.svg` | Meja dan kursi (dua varian). Kursi menghadap kanan dan kiri (`flip`) | `chair` |
| `umbrella.svg`, `string-lights.svg` | Dekorasi area makan | `lights` |
| `door-marker.svg` | Penanda pintu masuk dan keluar | — |

### 5.3 Restoran (`props/dinapos/restoran/`)

| File | Fungsi | `id` animasi |
| --- | --- | --- |
| `counter.svg` | Konter pemesanan | `counter` |
| `table-{a,b}.svg`, `chair-{a,b}.svg` | Meja bertaplak dan kursi elegan | `chair` |
| `chandelier.svg`, `plant.svg` | Dekorasi | `lights` |

### 5.4 Minimarket (`props/dinapos/minimarket/`)

| File | Fungsi | `id` animasi |
| --- | --- | --- |
| `counter-regular.svg` | Meja kasir reguler dengan mesin scan | `scanner` |
| `counter-express.svg` | Meja kasir express dengan lampu hijau | `scanner`, `lamp` |
| `basket.svg` | Keranjang belanja | `basket` |
| `shelf-{a,b}.svg` | Rak (jika tidak menyatu dengan latar) | — |
| `bag-groceries.svg` | Kantong belanjaan yang dibawa pulang | `bag` |

## 6. Ikon Menu (43 file)

Folder `props/dinapos/menu/`. `viewBox="0 0 128 128"`, latar transparan, outline `#5C3D2E`, satu elemen utama dengan `id="item"`, ≤ 4 KB. Satu file dipakai di tiga tempat: daftar perintah, di tangan atau di meja, dan label meja saat tur. Menu yang sama di banyak tema memakai satu file.

| Tema | Slug |
| --- | --- |
| **Truck Cafe (16)** | `burger`, `ayam-geprek`, `nasi-goreng`, `sate`, `pisang-goreng`, `mie-goreng`, `ice-cream`, `matcha`, `coklat`, `americano`, `latte-art`, `teh`, `stmj`, `wedang-uwuh`, `air-mineral`, `french-fries` |
| **Restoran (18 baru)** | `nasi-goreng-seafood`, `fuyunghai`, `nasi-goreng-bebek`, `capcay`, `okonomiyaki`, `takoyaki`, `bihun-goreng`, `king-crab`, `salmon-sashimi`, `sushi`, `ramen`, `roti-maryam-tisu`, `dimsum`, `jus-apel`, `jus-jeruk`, `jus-mangga`, `teh-melati`, `smoothies` |
| **Restoran memakai ulang dari Truck Cafe (5)** | `mie-goreng`, `matcha`, `americano`, `latte-art`, `air-mineral` |
| **Minimarket (9 baru)** | `mie-instan`, `telur`, `beras`, `minyak-goreng`, `roti-tawar`, `keripik-kentang`, `coklat-batang`, `susu-kotak`, `teh-botol` |
| **Minimarket memakai ulang (1)** | `air-mineral` |

Daftar ini dihasilkan dari kolom Aset di `menu.md`. Jika `menu.md` berubah, daftar ini diperbarui bersama.

## 7. SFX dan Audio (disediakan pengguna)

Format MP3, bebas dipakai komersial (Pixabay atau Mixkit, cek lisensi tiap file), volume diratakan, jeda hening di awal dipotong. Catat sumber di `client/public/assets/audio/README.md` pada tabel "Sumber unduhan", seperti file PARIS.

### 7.1 Dipakai ulang dari global (sudah ada)

| Kunci | File | Dipakai saat |
| --- | --- | --- |
| `giftSmall` | `sfx/global/gift-small.mp3` | Tip kasir (cha-ching) |
| `giftVip` | `sfx/global/gift-vip.mp3` | VVIP 20–99 |
| `bigSpender` | `sfx/global/big-spender.mp3` | Big Spender (sorakan) |
| `follow`, `share` | `sfx/global/follow.mp3`, `share.mp3` | Follow dan share |
| `feverStart` | `sfx/global/fever-start.mp3` | Happy Hour mulai |

### 7.2 Baru untuk Dinapos (`sfx/dinapos/`)

| Kunci | File | Dipakai saat | Kata kunci pencarian | Durasi |
| --- | --- | --- | --- | --- |
| `orderBell` | `order-bell.mp3` | Pesanan diterima kasir | service bell ding | 1 dtk |
| `scan` | `scan.mp3` | Tap atau scan di kasir | card tap, barcode beep | 1 dtk |
| `payDone` | `pay-done.mp3` | Pembayaran selesai | cash register short, payment success | 1 dtk |
| `bagHandover` | `bag-handover.mp3` | Serah terima kantong takeaway | paper bag rustle | 1 dtk |
| `plateServe` | `plate-serve.mp3` | Pramusaji meletakkan piring | plate set down, dish clink | 1 dtk |
| `chairMove` | `chair-move.mp3` | Pelanggan duduk atau berdiri | chair scrape short | 1 dtk |
| `cleanTable` | `clean-table.mp3` | Pramusaji membersihkan meja | wiping table cloth | 1–2 dtk |
| `batchBell` | `batch-bell.mp3` | Batch bubar | restaurant bell, hotel bell | 1–2 dtk |
| `doorBell` | `door-bell.mp3` | Pelanggan masuk, pintu | shop door chime | 1–2 dtk |
| `overtake` | `overtake.mp3` | Pelanggan menyalip antrean | swish whoosh short | 1 dtk |
| `cameraTour` | `camera-tour.mp3` | Kamera bergeser dan zoom saat tur | soft whoosh, camera move | 1–2 dtk |
| `happyHourLoop` | `happy-hour-loop.mp3` | Loop selama Happy Hour (dipotong ulang bila lebih dari 20 dtk) | upbeat happy loop, festive | 10–20 dtk, loop mulus |
| `eating` | `eating.mp3` | Makan di kursi (opsional, volume sangat kecil) | light cutlery eating | 3–5 dtk |

Jika `happy-hour-loop.mp3` belum ada, Happy Hour memakai `sfx/global/in-fever-mode.mp3`.

### 7.3 Minimarket tambahan

| Kunci | File | Dipakai saat | Kata kunci pencarian | Durasi |
| --- | --- | --- | --- | --- |
| `scannerBeep` | `scanner-beep.mp3` | Scan barang | supermarket scanner beep | 1 dtk |
| `storeChime` | `store-chime.mp3` | Pelanggan masuk toko | convenience store door chime | 1–2 dtk |
| `expressTick` | `express-tick.mp3` | Kasir express melayani | quick cash beep | 1 dtk |

### 7.4 Profil suara per tema

| Tema | Catatan |
| --- | --- |
| Truck Cafe | Ceria, semua SFX pada volume normal |
| Restoran | Lebih tenang. Volume `plateServe`, `chairMove`, dan `batchBell` ditekan (profil audio sama seperti tema Rumah Sakit di PARIS tetapi lebih ringan). Dikerjakan Track B di `audioManager.js` |
| Minimarket | Normal, `scannerBeep` dan `storeChime` aktif |

## 8. Branding

| Aset | Lokasi | Status |
| --- | --- | --- |
| Logo Dinapos | `client/public/assets/logos/dinapos.png` | Sudah ada |
| Logo SSI | `client/public/assets/logos/ssi.png` | Sudah ada |
| Link landing page SSI | `landingPageUrl` di `shared/products/dinapos.js` | Menunggu URL dari pengguna |

## 9. Tabel Anchor untuk Diisi Track B

Track B mengisi nilai ini setelah latar Truck Cafe jadi, lalu mengusulkannya di `stage.md` untuk dimasukkan ke `shared/products/dinapos.js` (`world.anchors`). Koordinat dalam piksel latar dunia.

| Anchor | Jumlah | Keterangan |
| --- | --- | --- |
| `counter` | 1 | Posisi kasir di jendela truk |
| `queueStart` dan `queueDirection` | 1 + vektor | Titik awal dan arah baris antrean (6 tampil) |
| `waitingArea` | 4 | Titik berdiri di area tunggu |
| `seats` | 12 | Titik duduk, dengan `flip` untuk arah hadap |
| `vvipRoom` | 2 | Titik tamu VVIP di PiP |
| `door` | 1 | Titik masuk dan keluar |
| `restView` | x, y, skala | Potongan 1080×1280 yang tampil saat diam |
| `tour` | zoom, `stopMs`, urutan | Jalur tur meja demi meja |

## 10. Templat Prompt Dinapos

Melengkapi `references/prompts.md` dari skill. Berbeda dari templat skill (1080×1920), latar Dinapos adalah **dunia 1620×1920**.

**Latar dunia:**

> 2D flat vector game background illustration, side-view perspective, 1620x1920 px, warm and playful style with soft brown outlines (#5C3D2E), cozy lighting. Scene: [TEMA]. Palette strictly using #0E9347, #FF9100, #FFFBF2, #F3E5D0, #FDE047, #D1FAE5. Open empty floor across the lower-middle area for a customer queue, an area with 12 chair positions behind it, and a clear wait area. Simple uncluttered right edge and bottom edge. No text, no watermarks, no characters, no people, crisp clean shapes.

Isi `[TEMA]`:

- Truck Cafe: "an outdoor plaza with a coffee food truck seen from the side with a service window facing left, string lights, umbrellas and many wooden tables and chairs behind the truck".
- Restoran: "an upscale warm restaurant interior with an ordering counter in front and many white-clothed tables and elegant chairs behind it, hanging lights".
- Minimarket: "a bright tidy convenience store interior, shelves full of products in the back, two checkout counters at the front (one marked EXPRESS with a green light)".

**Staf dan chibi:** ikuti pola dan alur konsistensi di `client/public/assets/SPRITE_TAHAP_1B.md` (generate pose kunci dulu, lalu pose lain dengan karakter yang sama, latar solid magenta `#FF00FF`, bersihkan menjadi SVG atau WebP transparan).

**Ikon menu:**

> Single flat vector icon of [MENU], 128x128, soft brown outline (#5C3D2E), warm colors, centered, transparent background, no text, no shadow.

## 11. Urutan Pengerjaan

| Tahap | Aset | Jumlah |
| --- | --- | --- |
| Tahap 0 (mulai paralel) | Latar Truck Cafe, chibi `walk` 05–06, `sit`, `cheer`, `carry`, ikon Truck Cafe (16) | 1 + 20 + 16 |
| Tahap 1 | Truk, meja dan kursi, kasir Truck Cafe, pramusaji, pelayan VVIP, kantong, nampan, piring, label, latar ruang VVIP Truck Cafe, `idle` | ±40 |
| Tahap 2 | SFX Dinapos (7.2), bubble dan badge, `camera-tour` | 13 SFX |
| Tahap 3 | Dekorasi Happy Hour (bunting, lampu, banner) | 3 |
| Tahap 5 (Restoran) | Latar, konter, meja dan kursi, kasir dan pramusaji skin Restoran, ikon baru (18), ruang VVIP, dekorasi | ±50 |
| Tahap 6 (Minimarket) | Latar, kasir reguler dan express, keranjang, kantong belanjaan, ikon baru (9), SFX 7.3 | ±40 |

## 12. Yang Disiapkan Pengguna

- [x] File SFX 7.2 (13 file) sebelum Tahap 2, 7.3 (3 file) sebelum Tahap 6. Semua 16 file sudah ada.
- [ ] Catat sumber dan lisensi SFX di `audio/README.md`.
- [ ] URL landing page SSI.
- [ ] Konfirmasi daftar ikon menu setelah `menu.md` final.
