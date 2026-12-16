# Kontrak Dinapos v2

Dokumen ini adalah **usulan perubahan kontrak** untuk menambah Dinapos tanpa merusak PARIS. Isinya melengkapi bagian 5 [roadmap PARIS](../ROADMAP.md) dan mengacu ke [spec.md](spec.md) untuk aturan main.

**Status: diterapkan di Tahap 0** (lihat [roadmap.md](roadmap.md)). Penyesuaian saat implementasi ada di bagian 15. Perubahan berikutnya mengikuti aturan file kontrak di `AGENTS.md`.

## 1. Prinsip

1. **PARIS tidak boleh berubah perilakunya.** Semua perubahan bersifat menambah. Field lama tetap ada dengan arti yang sama, `state:update` dan `stage:effect` PARIS tetap valid, dan seluruh tes server yang ada (137 test saat Tahap 3) tetap lolos tanpa diubah.
2. **Server tetap satu-satunya sumber state.** Urutan kirim tetap `state:update` dulu, baru `stage:effect`. Waktu urutan animasi panjang (Big Spender) dipegang server, bukan stage.
3. **Satu `flow` per tema.** Alur layanan ditentukan oleh `theme.flow`, bukan oleh produk. Dinapos punya dua flow: `lane` (Minimarket) dan `dinein` (Truck Cafe dan Restoran).
4. **Evolusi tambahan, bukan penggantian.** Flow baru menambah satu blok top-level baru di `state:update` dan tidak mengubah blok yang sudah ada. Medieva nanti memakai flow `clinic` dengan cara yang sama (bagian 11).
5. **Semua angka, teks, dan path aset ada di config produk**, bukan di kode.

## 2. Ringkasan Perubahan

| Area | Perubahan | Sifat |
| --- | --- | --- |
| `shared/products.js` | Dipecah ke `shared/products/` (`paris.js`, `dinapos.js`, `index.js`). `shared/products.js` tetap ada dan hanya me-re-export | Tidak memutus import lama |
| `shared/events.js` | Tema baru, flow, phase baru, effect baru, override baru, kode `product` | Menambah |
| `state:update` | `setup.product`, `flow`, `menu`, `dining`, `sequence`. Entri antrean mendapat `order`, `look`, `served` | Menambah, semua opsional untuk PARIS |
| `stage:effect` | `overtake`, `batch_tour`, `batch_end`, `menu_rotate`, `chat_bubble`. `join` dan `batch_treat` mendapat data tambahan | Menambah |
| `control:setup` | `product` (opsional) | Menambah |
| `control:override` | 7 aksi baru (bagian 6) | Menambah |
| Server | `Engine` tidak lagi terikat ke `PARIS`. Ada `flow` per tema, `commandParser`, `menuRotator`, `DineInManager` | Refactor dengan tes regresi |
| Client | Komponen membaca produk dari `state.setup.product`, bukan import `PARIS` langsung | Refactor kedua track |

## 3. Registry Produk dan Tema

### 3.1 Struktur file

```text
shared/
├── products.js              re-export dari products/index.js (kompatibel)
├── products/
│   ├── index.js             PRODUCTS = { paris, dinapos }, DEFAULT_SETUP, getProduct()
│   ├── paris.js             isi PARIS yang sekarang, tanpa perubahan nilai
│   ├── dinapos.js           definisi Dinapos
│   └── dinapos-menu.json    dihasilkan dari docs/dinapos/menu.md oleh scripts/build-menu.js
├── events.js
└── fixtures/
    ├── state-update.json, stage-effects.json            PARIS, tidak diubah
    └── dinapos/                                         fixture baru (bagian 10)
```

`scripts/build-menu.js` (Track A) membaca `docs/dinapos/menu.md` dan menulis `dinapos-menu.json`. Dengan begitu `menu.md` tetap satu-satunya tempat pengguna mengedit menu, dan JSON hasilnya di-commit.

### 3.2 Konstanta baru di `shared/events.js`

```js
export const PRODUCT_IDS = { PARIS: 'paris', DINAPOS: 'dinapos' };

export const THEMES = {
  RUKO: 'ruko', KAMPUS: 'kampus', RUMAH_SAKIT: 'rumah-sakit',          // PARIS (tetap)
  TRUCK_CAFE: 'truck-cafe', RESTORAN: 'restoran', MINIMARKET: 'minimarket', // Dinapos
};

export const FLOWS = { LANE: 'lane', DINEIN: 'dinein' };  // 'clinic' dicadangkan untuk Medieva

export const ORDER_MODES = { DINEIN: 'dinein', TAKEAWAY: 'takeaway' };

export const PHASES = {
  QUEUED: 'queued',
  AT_GATE: 'at_gate',        // PARIS: di gate. Dinapos: di kasir. Nilai di kabel tidak berubah.
  PAYING: 'paying',
  EXITING: 'exiting',        // PARIS: keluar. Dinapos: pergi atau bubar.
  HANDOVER: 'handover',      // baru: serah terima takeaway
  WAITING_SEAT: 'waiting_seat', // baru: sudah bayar, menunggu kursi (area tunggu)
  TO_SEAT: 'to_seat',        // baru: berjalan ke kursi
  SEATED: 'seated',          // baru: duduk (lihat `served`)
};
```

Nilai `at_gate` dan `exiting` sengaja dipertahankan di kabel supaya stage PARIS tidak berubah. Maknanya per produk dijelaskan di bagian 5.

### 3.3 Skema config produk

Setiap produk di `PRODUCTS` memiliki bentuk berikut. Kunci yang tidak relevan boleh dihilangkan (misalnya `gateModes` di Dinapos).

```js
{
  id, name, tagline, logo, companyLogo, landingPageUrl, palette,
  gateModes,                    // PARIS saja. Dinapos: tidak ada, setup.gateMode = null
  ordering: {
    type: 'vehicle' | 'menu',   // PARIS: vehicle, Dinapos: menu
    takeawayWords: [...],       // menu saja
    menuVisible: 5,             // menu saja
  },
  themes: {
    [themeId]: {
      label, flow, background, announcements: [min 8],
      world: {...},             // Dinapos dine-in, lihat 3.4
      menu: [{ no, name, category, asset, tts }],     // Dinapos
      menuSlots: { Makanan: 2, Snack: 1, Minuman: 2 },
      tts: {...},               // opsional, menimpa tts produk (gaya Restoran lebih sopan)
    },
  },
  rules: {...}, npcNames, tts, sfx, alertSfx,
}
```

`rules` Dinapos menambah (nilai default ada di [spec.md](spec.md) bagian 10):

```js
rules: {
  maxVisible: { regular: 6, waiting: 4, vvip: 2 },
  serviceMs: { at_gate: 1500, paying: 1500, handover: 1000, to_seat: 1500, exiting: 1000, servePerSeat: 1500, clean: 4000 },
  dining: { capacity: 8, capacityRange: [4, 12], eatMs: 15000, idleStayMs: 60000, tourEveryMs: 40000, tourMinSeated: 3 },
  menu: { everyMs: 180000 },
  gift: { mode: 'overtake', overtakePerCoin: 1, overtakeMaxPerGift: null, vvipTreatsAhead: false },
  coins: { vvipMin: 20, batchMin: 100 },
  bigSpender: { walkMs: 5000, cheerMs: 3000 },
  vvip: { stayMs: 15000 },
  fever: { durationMs: 20000, serviceMultiplier: 0.4, label: 'Happy Hour' },
  // idle, spotlightMs, chatWalker, queueOverload, usernameMaxLength, likeTarget: sama dengan PARIS
}
```

`gift.mode` menentukan perilaku: PARIS `'treat'` (perilaku sekarang), Dinapos `'overtake'`. PARIS tidak perlu mengisinya, default `'treat'`.

`serviceMs` PARIS berbentuk `{ [gateMode]: { phase: ms } }`, Dinapos berbentuk `{ phase: ms }`. Server memakai satu fungsi `resolveServiceMs(product, setup, phase)` supaya kedua bentuk dipahami dan tidak ada percabangan di tempat lain.

### 3.4 `world` (hanya tema dine-in)

Latar dunia lebih luas dari frame, jadi stage butuh koordinat. Nilai konkret dibuat Track B saat membuat aset (Tahap 1) lalu diajukan sebagai usulan kontrak, jadi di dokumen ini hanya skemanya:

```js
world: {
  size: { width, height },                 // piksel latar dunia
  viewport: { width: 1080, height: 1280 }, // Panel Game, sama dengan PARIS (STAGE_WIDTH x STAGE_HEIGHT)
  restView: { x, y, scale },               // posisi kamera diam
  anchors: {
    counter: { x, y }, queueStart: { x, y }, queueDirection: { dx, dy },
    waitingArea: [{ x, y }, ...],          // 4 titik
    seats: [{ x, y, flip }, ...],          // 12 titik (kapasitas maksimum)
    vvipRoom: [{ x, y }, ...],             // 2 titik
    door: { x, y },                        // titik masuk dan keluar
  },
  tour: { zoom, stopMs, order: 'left-to-right' },
}
```

Server tidak membaca `world`. Hanya stage.

## 4. `state:update`

Semua field PARIS tetap. Tambahan berikut.

| Field | Nilai | Keterangan |
| --- | --- | --- |
| `setup.product` | `paris`, `dinapos` | Default `paris` |
| `setup.gateMode` | `operator`, `manless`, **`null`** | `null` jika produk tidak punya mode gate (Dinapos) |
| `setup.theme` | Tema milik produk | Server menolak tema yang bukan milik produk |
| `flow` | `lane`, `dinein` | Turunan dari tema. Stage memakainya untuk memilih adegan |
| `menu` | lihat bawah | Hanya produk `ordering.type = 'menu'`, selain itu `null` |
| `dining` | lihat bawah | Hanya `flow = 'dinein'`, selain itu `null` |
| `sequence` | lihat bawah | `null` jika tidak ada urutan khusus |

### 4.1 `menu`

```json
"menu": {
  "visible": [
    { "no": 3, "name": "Nasi Goreng", "category": "Makanan", "asset": "nasi-goreng" }
  ],
  "total": 16,
  "everySec": 180,
  "rotatesAt": 1760000000000
}
```

- `visible` berisi 5 menu yang tampil, diurutkan menurut `no`, dengan nomor permanen.
- `rotatesAt` adalah timestamp ms server (`Date.now()`), `null` jika rotasi dimatikan.
- `everySec` dapat diubah operator (`set_menu_interval`).

### 4.2 `dining` (dine-in)

```json
"dining": {
  "settings": { "capacity": 8, "eatSec": 15, "idleStaySec": 60, "tourEverySec": 40 },
  "seats": [
    { "index": 0, "state": "occupied", "entry": { "...": "entri penuh (bagian 5)" } },
    { "index": 1, "state": "free", "entry": null },
    { "index": 2, "state": "dirty", "entry": null }
  ],
  "waitingArea": { "visible": [], "waiting": 0 },
  "batch": { "number": 12, "phase": "filling", "endsAt": null }
}
```

- `seats` panjangnya sama dengan `settings.capacity`. `state`: `free`, `occupied` (termasuk entri yang sedang `to_seat`), `dirty` (menunggu dibersihkan pramusaji).
- `batch.phase`:

| `phase` | Arti | `endsAt` |
| --- | --- | --- |
| `filling` | Kursi sedang terisi (termasuk bersantai saat antrean sepi) | Batas santai jika antrean kasir kosong dan batch tidak penuh, selain itu `null` |
| `eating` | Penuh dan semua sudah disajikan, waktu makan berjalan | Waktu bubar |
| `dispersing` | Seluruh penghuni berjalan keluar | Perkiraan selesai |
| `cleaning` | Pramusaji membersihkan meja | Perkiraan selesai |

- Operator mengubah `settings` lewat override (bagian 6). `capacity` berlaku mulai batch berikutnya, jadi `seats.length` baru berubah saat batch bergulir.

### 4.3 `sequence`

Urutan animasi panjang yang dipegang server. Stage yang di-refresh di tengah urutan bisa langsung pulih.

```json
"sequence": { "type": "big_spender", "userId": "u7", "phase": "walking", "endsAt": 1760000005000 }
```

`type`: `big_spender`. `phase`: `walking` lalu `cheering`. Selama `sequence` aktif, antrean kasir **tidak memajukan phase** dan tidak ada pelanggan baru dipanggil. Urutan lengkap ada di bagian 7.

### 4.4 `lanes` untuk Dinapos

| Flow | `lanes.regular` | `lanes.vvip` |
| --- | --- | --- |
| `dinein` | Antrean kasir: `queued`, `at_gate`, `paying`, `handover`, dan takeaway yang `exiting` | Ruang VVIP: `to_seat`, `seated`, `exiting` |
| `lane` (Minimarket) | Kasir reguler | Kasir express |

## 5. Entri Antrean

Bentuk PARIS (`id`, `userId`, `username`, `avatarUrl`, `vehicle`, `color`, `phase`, `paid`, `isNpc`) tidak berubah. Entri Dinapos:

```json
{
  "id": "e5", "userId": "u5", "username": "rina", "avatarUrl": "/api/avatar?u=u5",
  "phase": "seated", "paid": true, "isNpc": false,
  "order": { "no": 13, "name": "STMJ", "category": "Minuman", "asset": "stmj", "mode": "dinein" },
  "look": 3,
  "served": true
}
```

| Field | Keterangan |
| --- | --- |
| `order` | Hanya Dinapos. Menggantikan `vehicle` dan `color`. `mode`: `dinein` atau `takeaway`. Nilai ditetapkan server saat komentar diterima (nomor permanen, tidak berubah walau menu berputar) |
| `look` | Bilangan bulat 1–6, tampilan karakter chibi (varian badan dan warna). Ditetapkan server saat masuk, jadi tidak berubah saat refresh |
| `served` | `true` jika makanan sudah diantar pramusaji. Hanya bermakna saat `seated` |
| `vehicle`, `color` | Tidak ada di entri Dinapos. Stage Dinapos tidak boleh membacanya |

`id` entri **stabil** selama pelanggan ada di layar, walaupun berpindah blok (antrean ke area tunggu ke kursi). Stage memakai `id` untuk menganimasikan perpindahan.

### 5.1 Arti phase per flow

| Phase | PARIS | Dinapos dine-in | Minimarket |
| --- | --- | --- | --- |
| `queued` | Antre | Antre di kasir | Antre |
| `at_gate` | Di gate | Di kasir | Di kasir (scan) |
| `paying` | Bayar | Bayar | Bayar |
| `handover` | tidak dipakai | Serah terima kantong (takeaway) | tidak dipakai |
| `waiting_seat` | tidak dipakai | Menunggu kursi di area tunggu | tidak dipakai |
| `to_seat` | tidak dipakai | Berjalan ke kursi. Juga tamu VVIP berjalan ke ruang VVIP | tidak dipakai |
| `seated` | tidak dipakai | Duduk. `served` menunjukkan makanan sudah datang | tidak dipakai |
| `exiting` | Keluar | Pergi (takeaway) atau bubar (dine-in) | Pergi |

Jalur satu pelanggan:

- **Dine-in:** `queued` → `at_gate` → `paying` → (`waiting_seat`) → `to_seat` → `seated` → `exiting`.
- **Takeaway:** `queued` → `at_gate` → `paying` → `handover` → `exiting`.
- **Ditraktir (`paid: true`):** melewati `paying`.
- **Tamu VVIP dine-in:** langsung `to_seat` → `seated` → `exiting`, `paid: true`.
- **Minimarket:** `queued` → `at_gate` → `paying` → `exiting`, sama dengan PARIS.

## 6. Event Socket

### 6.1 Perubahan

| Event | Perubahan |
| --- | --- |
| `control:setup` | Payload menjadi `{ username, product?, theme, gateMode? }`. `product` default produk saat ini. `gateMode` diabaikan jika produk tidak memilikinya |
| `control:simulate` | Tidak berubah bentuknya. `comment` `value` boleh `'13'` atau `'13 bungkus'`. `gift` `value.userId` tetap dipakai untuk menguji salip dan traktir atas nama pelanggan yang sudah antre |
| `alert:operator` | Tidak berubah |

Jika `product` berubah dan `theme` tidak dikirim atau bukan milik produk baru, server memakai tema pertama produk itu dan `gateMode` bawaan produk (`null` jika tidak ada). Alur panel (pilih produk, lalu panel khusus produk) dijelaskan di [spec.md](spec.md) bagian 9.1 dan tidak membutuhkan perubahan kontrak lain.

**Ganti produk atau flow:** `control:setup` yang mengganti `product`, atau mengganti tema ke tema dengan `flow` berbeda (Truck Cafe/Restoran ke/dari Minimarket), membuat server **mengosongkan antrean dan akumulasi gift** sebelum mengirim `state:update` baru. Panel kontrol wajib meminta konfirmasi dulu, tetapi pengamannya ada di server. Ganti antar tema dengan `flow` sama (Truck Cafe dan Restoran) tidak mengosongkan apa pun.

### 6.2 Override baru

Semua nilai detik adalah bilangan bulat. Nilai di luar rentang diabaikan, sama dengan `set_chat_cooldown`.

| `action` | `value` | Rentang default | Keterangan |
| --- | --- | --- | --- |
| `set_batch_capacity` | jumlah kursi | 4–12 | Berlaku batch berikutnya |
| `set_eat_sec` | detik | 5–60 | Lama makan |
| `set_idle_stay_sec` | detik | 15–180 | Batas santai maksimum |
| `set_menu_interval_sec` | detik | 60–600 | Interval rotasi menu |
| `rotate_menu` | tanpa value | | Paksa rotasi sekarang |
| `set_tour_interval_sec` | detik | 15–180 | Interval tur spotlight batch |
| `tour_now` | tanpa value | | Picu tur jika penghuni ≥ `tourMinSeated`. Diabaikan jika tidak memenuhi |

Rentang disimpan di config (`rules.dining.*Range`), bukan di kode. `clear_queue` mengosongkan semua blok (antrean, area tunggu, kursi, ruang VVIP) dan menghentikan `sequence`.

## 7. `stage:effect`

### 7.1 Tabel

| `type` | `data` | Status |
| --- | --- | --- |
| `join` | PARIS: `{ vehicle }`. Dinapos: `{ order }` (bentuk 5) | Diperluas |
| `tip` | `{ coins }` | Tetap |
| `overtake` | `{ entryId, positions }` | **Baru** |
| `spotlight` | `{ coins }` (total akumulasi) | Tetap |
| `treat` | `{ entryIds }` | Tetap. Dinapos tidak memakai (`vvipTreatsAhead: false`) |
| `batch_treat` | PARIS: `{ entryIds }`. Dinapos: `{ entryIds, seatedEntryIds, dialog, walkMs, cheerMs }` | Diperluas |
| `batch_tour` | `{ entryIds, summary, stopMs }` | **Baru** |
| `batch_end` | `{ entryIds, reason }`, `reason`: `full`, `idle`, `big_spender`, `clear` | **Baru** |
| `menu_rotate` | `{ visible }` (sama dengan `menu.visible`) | **Baru** |
| `chat_bubble` | `{ entryId, text, speak }` | **Baru** |
| `chat_walker` | `{ text, speak }` | Tetap. Dinapos hanya untuk pengirim yang belum punya avatar di layar |
| `follow`, `share`, `fever_start`, `fever_end`, `announcement` | sama | Tetap |

### 7.2 Penjelasan

- **`overtake`:** `user` adalah pengirim gift. `positions` jumlah posisi yang benar-benar dilewati (bisa lebih kecil dari coin karena batas di belakang pelanggan yang sedang dilayani). Posisi baru sudah ada di `lanes.regular` pada `state:update` yang dikirim sebelumnya. Stage menganimasikan perpindahan dan memutar SFX. `positions: 0` tidak dikirim.
- **`join` Dinapos:** `user` adalah pelanggan. Dikirim saat pelanggan masuk antrean lewat komentar maupun gift 1–19 yang belum antre. Tidak dikirim untuk NPC (sama dengan PARIS) maupun gift VVIP.
- **`batch_treat` Dinapos:** `entryIds` adalah antrean kasir dan area tunggu yang akan ditandai lunas. `seatedEntryIds` adalah penghuni yang akan bubar (kosong di Minimarket). `dialog` adalah teks "Semuanya aku traktir hari ini". `walkMs` dan `cheerMs` adalah durasi tiap tahap urutan.
- **`batch_tour`:** `entryIds` adalah urutan meja yang disinggahi kamera. `summary` adalah kalimat TTS rangkuman yang sudah jadi. `stopMs` lama singgah per meja. Dikirim server pada saat tur harus dimulai, stage memutar kameranya. Tidak dikirim jika `sequence` aktif atau penghuni kurang dari `tourMinSeated`.
- **`batch_end`:** dikirim saat batch mulai bubar. `entryIds` adalah penghuni yang bubar. State `dining.batch.phase` ikut berubah ke `dispersing`.
- **`menu_rotate`:** memicu animasi daftar perintah. `menu.visible` di state sudah berisi menu baru.
- **`chat_bubble`:** `entryId` adalah entri milik pengirim (di antrean, area tunggu, kursi, atau ruang VVIP). Tidak dikirim jika pengirim tidak punya entri. `speak` `true` hanya jika lolos filter ketat dan `ttsEnabled` dan `chatTtsEnabled` aktif. Stage memilih sendiri entri mana yang di-highlight, dan hanya yang di-highlight dan `speak: true` yang dibacakan.

### 7.3 Urutan kirim Big Spender (Dinapos)

Akumulasi mencapai 100 coin. Server memegang waktunya:

| Waktu | State | Effect |
| --- | --- | --- |
| t0 | `sequence { big_spender, phase: walking, endsAt: t0 + walkMs }`. Antrean kasir berhenti maju | `spotlight`, lalu `batch_treat` |
| t0 + `walkMs` | `sequence.phase = cheering`. Entri di `entryIds` dan `seatedEntryIds` menjadi `paid: true` | tidak ada |
| t0 + `walkMs` + `cheerMs` | Penghuni bubar (`batch_end` reason `big_spender`), `dining.batch.phase = dispersing`. Pengirim masuk ruang VVIP (`lanes.vvip`, `to_seat`). `sequence = null`. Antrean kasir lanjut | `batch_end` |

Pengirim **belum ada di state** sampai t0 + `walkMs` + `cheerMs`. Selama itu stage menggambarnya dari `effect.user` sebagai aktor sementara yang berjalan di depan antrean. Jika stage di-refresh di tengah urutan, `sequence` cukup untuk menampilkan keadaan akhir tanpa aktor.

Gift yang masuk selama `sequence` aktif disimpan dalam antrean server dan diproses berurutan setelah `sequence = null`, sehingga tidak ada dua urutan yang berjalan bersamaan.

Di Minimarket urutan sama, dengan `seatedEntryIds` kosong dan pengirim masuk ke kasir express (`lanes.vvip`) memakai `at_gate`.

### 7.4 Urutan kirim lainnya

- Selalu `state:update` dulu, baru `stage:effect`, seperti PARIS.
- Gift 1–19 yang belum antre: `join`, `overtake` (jika ada posisi yang dilewati), `tip`.
- Gift 20–99: `spotlight`. Pengirim sudah ada di `lanes.vvip` pada state. Tidak ada `join`, tidak ada `treat`.
- Perpindahan antar blok (kasir ke area tunggu ke kursi) cukup lewat state, tanpa effect.
- `served` berubah menjadi `true` lewat state. Stage menganimasikan pramusaji dari perubahan itu.

## 8. Aturan Server yang Dijamin ke Stage

| Hal | Jaminan |
| --- | --- |
| Komentar | Nomor menu diparse server (`commandParser`). Stage tidak pernah mengurai komentar |
| Nomor menu | Dipetakan ke menu permanen pada saat komentar diterima. `order` di entri tidak pernah berubah |
| Komentar dari pengguna dengan entri aktif | Angka menu diabaikan. Komentar bebas menjadi `chat_bubble` |
| Satu entri per `userId` | Dicek di seluruh blok (antrean, area tunggu, kursi, VVIP) |
| `visible` antrean kasir | Maksimal `rules.maxVisible.regular`. Sisanya `waiting` |
| Area tunggu | Maksimal `maxVisible.waiting`. Jika penuh, kasir berhenti memanggil (spec 4.3) |
| Rotasi menu | Hanya mengubah `menu.visible`. Tidak ada entri yang berubah |
| Happy Hour | `fever.active` dan semua durasi dikali `serviceMultiplier` mulai fase berikutnya. Tidak ada field baru |
| NPC | Bukan `join`. Stage mengenalinya lewat `isNpc: true`, `order.mode` acak |
| `queue_overload` | Dihitung dari total entri di semua blok |

## 9. Rencana Refactor PARIS

### 9.1 Server (Track A)

| File | Perubahan |
| --- | --- |
| `server/engine.js` | `this.product` dan `this.flow` diganti saat `setup` berubah. `getState` menyusun blok sesuai flow. Parser komentar lewat `commandParser`. Tidak ada import `PARIS` |
| `server/queueManager.js` | Tetap. Mendapat mode gift `overtake` (dipakai Minimarket) di samping `treat`. Perilaku `treat` tidak berubah |
| `server/dineInManager.js` | **Baru.** Antrean kasir, area tunggu, kursi, batch, pramusaji, tur, ruang VVIP, takeaway, urutan Big Spender |
| `server/commandParser.js` | **Baru.** `parseCommand(text, product, theme)` mengembalikan `{ vehicle }`, `{ no, mode }`, atau `null` |
| `server/menuRotator.js` | **Baru.** Pemilih 5 menu per komposisi kategori dan penunjuk rotasi |
| `server/flowFactory.js` | **Baru.** `createFlow(product, theme, deps)` memilih `QueueManager` atau `DineInManager` |
| `server/usernameFilter.js` | `PARIS.rules.usernameMaxLength` diganti argumen dari engine |
| `server/sockets.js`, `index.js` | Tidak berubah |
| `scripts/build-menu.js` | **Baru.** `menu.md` ke `shared/products/dinapos-menu.json` |
| `scripts/loadtest.js`, `README.md` | Tambah skenario Dinapos dan petunjuk |

Antarmuka yang dipenuhi `QueueManager` dan `DineInManager`:

```js
join(user, order)        // -> effects[]
gift(user, coins)        // -> effects[]
find(userId)             // -> { block, entry } | null
remove(userId)           // -> boolean
clear()
resetGifts()
snapshot()               // -> { lanes, dining? , sequence? }
get size()
applySettings(settings)  // dine-in saja, flow lain mengabaikan
tour()                   // dine-in saja
dispose()
```

### 9.2 Client

| File | Pemilik | Perubahan |
| --- | --- | --- |
| `pages/StageView.jsx`, `components/stage/*`, `utils/audioManager.js`, `mocks/*` | Track B | Ganti `import { PARIS }` dengan produk dari `state.setup.product` (lewat hook `useProduct()` yang dibuat Track B). Pilih adegan dari `state.flow`. Komponen khusus PARIS (gate, kendaraan, palang) dibungkus sebagai adegan `lane-paris`. Adegan baru `dinein` dan `lane-dinapos` |
| `pages/ControlView.jsx`, `components/control/*`, `utils/alertManager.js` | Track A | Dua langkah di `/control` (route tidak berubah, `App.jsx` tidak disentuh): `ProductPicker` lalu panel per produk. `ControlView` hanya memilih panel dari peta `PANELS[state.setup.product]`. Struktur: `components/control/common/` (koneksi TikTok, kontrol siaran, komentar mencurigakan, alert, tes suara, pintasan stage), `components/control/paris/` (`ParisPanel`, setup dengan mode gate, simulasi kendaraan, antrean dua jalur), `components/control/dinapos/` (`DinaposPanel`, setup tanpa mode gate, `DiningSettings`, simulasi menu, antrean kasir, area tunggu, kursi, ruang VVIP). Medieva nanti cukup menambah folder dan satu entri di `PANELS` |
| `App.jsx`, `main.jsx` | Kontrak | Tidak berubah |

Ada 16 file client yang mengimpor `PARIS` langsung (hasil `grep`): 12 milik Track B (`StageView.jsx`, `ChatWalkerLayer`, `FeverProgressBar`, `GateStation`, `MockControlsBar`, `RegularQueueLane`, `StageHeaderPanel`, `useStageDirector`, `vehicleConfig`, `VvipOverlay`, `mockStageServer.js`, `audioManager.js`) dan 4 milik Track A (`QueueList`, `SetupForm`, `SimulatorPanel`, `alertManager.js`). Semuanya harus diganti ke produk dari state.

## 10. Fixtures

Fixture PARIS tidak diubah. Fixture baru di `shared/fixtures/dinapos/` (milik kontrak, dibuat di Tahap 0):

| File | Isi |
| --- | --- |
| `state-dinein.json` | Truck Cafe: antrean kasir 6 dengan campuran dine-in dan takeaway, 3 di area tunggu, 8 kursi dengan campuran `free`, `occupied` (`served` true dan false), `dirty`, 1 tamu VVIP, `menu` 5 item, `batch.phase: filling` |
| `state-dinein-eating.json` | Batch penuh dan sedang `eating` dengan `endsAt` |
| `state-dinein-sequence.json` | `sequence` Big Spender fase `walking` |
| `state-minimarket.json` | Minimarket: kasir reguler 6 dan kasir express 1, `dining: null` |
| `stage-effects.json` | Satu contoh tiap effect baru dan yang diperluas |

Mock server Track B membaca fixture ini untuk `/stage?mock=1&product=dinapos&theme=truck-cafe`.

## 11. Antisipasi Medieva

Medieva belum dibangun. Yang disiapkan hanya titik ekstensi:

- `FLOWS.CLINIC` dicadangkan tetapi tidak dibuat. Pengujian server menolak flow yang belum dikenal.
- Flow baru menambah **satu blok top-level baru** di `state:update` (misalnya `rooms`) dan mengisi `flow`. Blok yang ada tidak boleh diubah.
- `order` adalah objek bebas per produk (`mode`, `no`, dan seterusnya). Medieva dapat mengisinya dengan `{ service, tier: 'bpjs' | 'vvip' }` tanpa mengubah entri lain.
- Jalur prioritas tetap `lanes.vvip` (di klinik: ruang dokter pribadi).
- `gift.mode` dapat ditambah nilai baru (`'fast-track'`) tanpa mengubah dua mode yang ada.

## 12. Tes Regresi PARIS

Dikerjakan **sebelum** refactor dimulai (Tahap 0, langkah pertama), supaya perilaku PARIS terkunci.

1. **Tes lama tetap lolos.** `npm test --prefix server` harus tetap hijau seluruhnya tanpa mengubah asersi tes yang ada. Satu-satunya pengecualian adalah tes yang mengimpor `PARIS` untuk nilai konfigurasi. Tes semacam itu boleh mengganti impor ke `PRODUCTS.paris` tanpa mengubah asersi.
2. **Golden test baru** (`server/golden.test.js`). Satu skenario terskrip dengan jam tiruan dan `random` deterministik, dijalankan terhadap kode **sebelum refactor** dan hasilnya (urutan `state:update` dan `stage:effect`) disimpan ke `server/golden/paris-*.json`. Skenario: siklus reguler di kedua mode gate, VVIP, traktir, batch, akumulasi gift berjenjang, follow, fever penuh sampai selesai, NPC dan pengumuman, `chat_walker`, `block_user`, `clear_queue`, ganti tema dan mode gate. Setelah refactor, urutannya harus sama persis kecuali dua field tambahan (`setup.product`, `flow`), yang disaring oleh helper tes.
3. **Fixture PARIS.** Tes memvalidasi `state-update.json` dan `stage-effects.json` terhadap bentuk yang dikeluarkan engine.
4. **Soak dan burst.** `node scripts/loadtest.js burst` terhadap PARIS dijalankan ulang setelah refactor, dengan angka yang tidak lebih buruk dari catatan Tahap 4 (3.400 event, 0 putus, memori stabil).
5. **Stage PARIS.** Track B menjalankan `/stage?mock=1` untuk 6 kombinasi tema dan mode gate dan membandingkan dengan keadaan sebelum refactor. Ini pemeriksaan visual manual yang dicatat di `stage.md`.

Tes Dinapos ditulis sejalan dengan implementasi: `dineInManager.test.js` (kursi bergulir, batch bubar, batas santai, area tunggu penuh, salip, VVIP, Big Spender dengan `sequence`, takeaway, rotasi menu, `commandParser`, override baru) dan `engine` untuk ganti produk dan flow.

## 13. Dokumen Lain yang Perlu Diubah

Menunggu persetujuan karena merupakan file kontrak:

| File | Perubahan |
| --- | --- |
| `AGENTS.md` | Tambahkan baris di awal: "Baca juga `docs/<produk>/roadmap.md` untuk produk yang sedang dikerjakan." Tambahkan `docs/dinapos/**` ke Kepemilikan File (kontrak) dan `docs/handoff/` per produk |
| `docs/ROADMAP.md` bagian 5 | Tambahkan catatan "Untuk Dinapos, kontrak diperluas di `docs/dinapos/kontrak.md`." Isinya tidak diubah |
| `.gitignore`, `.env.example`, `package.json` | Tidak berubah |

## 14. Hal Terbuka

| Hal | Keputusan oleh |
| --- | --- |
| Koordinat `world.anchors` per tema | Track B setelah aset Tahap 1 selesai, lewat usulan di `stage.md` |
| Teks TTS final per tema (bagian di `dinapos.js`) | Claude (draf di Tahap 0), pengguna menyetujui |
| Nama kunci SFX dan nama file | Daftar di `aset.md`, kunci diselaraskan dengan `dinapos.js` |
| Jumlah varian `look` (default 6), mengikuti jumlah aset chibi yang dibuat | Track B |
| Lokasi hook `useProduct()` di sisi client | Track B |

## 15. Penyesuaian saat Implementasi (Tahap 0)

| Hal | Yang berlaku | Alasan |
| --- | --- | --- |
| `state:update` PARIS | `setup.product`, `flow`, `menu`, `dining`, `sequence` **tidak dikirim**. Tanpa `setup.product` berarti `paris`, tanpa `flow` berarti `lane` | Tes lama membandingkan bentuk state secara persis dan tidak boleh diubah. Field ini opsional untuk PARIS (bagian 2) |
| Dinapos sebelum Tahap 1 | `menu`, `dining`, `sequence` bernilai `null` dan antrean selalu kosong | `DineInManager` dan `menuRotator` belum dibuat. Pakai fixture untuk mengembangkan stage |
| `snapshot()` (bagian 9.1) | `QueueManager.snapshot()` tetap mengembalikan `lanes`. Penggabungan `dining` dan `sequence` ditentukan di Tahap 1 | Tes lama memakai bentuk ini |
| Kunci config tambahan | `rules.dining.{eatSecRange, idleStaySecRange, tourEverySecRange, tourStopMs}`, `rules.menu.everySecRange`, `rules.bigSpender.dialog`, `themes.*.vvipBackground`, `menu[].price` | Rentang, teks, dan path disimpan di config |
| `menu[].tts` | Selalu terisi: jika kosong di `menu.md`, diisi nama menu | Pemakai tidak perlu cadangan |
| `world` Truck Cafe (bagian 3.4) | Diisi dari usulan Track B di `stage.md`. `anchors.vvipRoom` bukan piksel latar dunia, melainkan piksel di dalam gambar PiP `vvipBackground` (640×480) | Ruang VVIP digambar sebagai overlay di luar kamera dunia |
