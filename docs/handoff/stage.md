# Handoff Track B — Stage

## Selesai

### Tahap 4 bagian B — Stress Test, Optimasi Performa, & Kesiapan Produksi

Selesai dan berhenti di **Titik Sinkron Tahap 4** (branch `SSI-tahap4-stress-test-dan-siaran-perdana`).

#### 1. Batas Antrean, Pembersihan Sumber Daya, & Optimasi Render
- **`client/src/utils/audioManager.js`:**
  - Membatasi SFX aktif bersamaan (`MAX_ACTIVE_SFX = 8`) dengan *channel cooldown* berprioritas (`bigSpender`/`giftVip`/`feverStart` tetap menembus cooldown tip kecil) dan pemotongan langsung (`fadeMs = 0`) saat terjadi banjir pada channel yang sama.
  - Melepas listener Howl (`end`, `stop`, `playerror`) secara eksplisit di `cleanupPlaybackEntry` agar array listener internal Howler tidak bocor saat SFX dipotong lebih awal; menambah batas durasi aman bawaan (`10 dtk`) untuk SFX non-loop.
  - Melacak & membersihkan timer jeda antar kalimat TTS (`ttsNextTimer`), menyembunyikan panggilan berulang `speechSynthesis.getVoices()` lewat cache suara, memperbaiki urutan `unlock()` (`preloadAllSfx()` dulu lalu `Howler.ctx.resume().catch()` + `speechSynthesis.resume()` agar andal di halaman HTTPS), serta menambahkan `resetTransient()`, `dispose()`, dan `getMetrics()`.
- **`client/src/components/stage/useStageDirector.js`:**
  - Membatasi antrean Spotlight (`MAX_SPOTLIGHT_QUEUE = 8`, menggabungkan user yang sama di antrean, memprioritaskan Big Spender, mempercepat durasi saat antrean padat), antrean pejalan kaki (`MAX_SIDEWALK_WALKERS = 4`, cooldown spawn `450ms`), `MAX_HIGHLIGHT_QUEUE = 6`, `MAX_TREATED_ENTRIES = 24`, dan `MAX_DELAYED_TTS_TIMERS = 6`.
  - Membatalkan timer milik item yang tergusur batas kapasitas (`bgWalkersRef`, `sidewalkWalkersRef`, `treatedTimersRef`) sehingga tidak ada timer yatim saat banjir komentar.
  - Cooldown konfeti `1800ms` (mencegah dobel tembak pada `spotlight` + `batch_treat`), *batching* pembaruan state toast kanan lewat `requestAnimationFrame` (`toastSyncRafRef`), dan *debounce* `pulseKey` animasi koin tip (`450ms`).
- **`client/src/pages/StageView.jsx` & Komponen Stage:**
  - *Coalescing* `state:update` pada `requestAnimationFrame` + `stabilizeStageState` (mempertahankan referensi objek slice `setup`, `lanes.regular`, `lanes.vvip`, `fever` yang tidak berubah) dan menghilangkan `setLastEffect` di luar mode `?mock=1`.
  - Memindahkan animasi posisi kendaraan & pejalan kaki dari `left`/`top` ke `transform` GPU (`x`/`y`), memindahkan `canvas-confetti` ke `OffscreenCanvas` Web Worker (`useWorker: true`, buffer `540×640`), mengganti animasi CSS `box-shadow` (`nfcPulse`, `feverPulse`) & progress bar (`width`) menjadi GPU `transform`/`opacity`, menghapus filter `backdrop-blur` & `drop-shadow` mahal pada elemen bergerak, membungkus komponen stage utama dengan `React.memo`, serta menambah cache terbatas (`300` entri, TTL `2 mnt`) untuk URL avatar gagal di `CharacterAvatar.jsx` agar gambar tidak dimuat ulang tiap render.
- **Pemulihan Socket Putus & Tersambung Lagi (`StageView.jsx`, `useStageDirector.js`):**
  - Mendengarkan `connect`, `disconnect`, dan `connect_error` serta melepas seluruh listener & `cancelAnimationFrame` saat unmount.
  - Saat putus, `resetTransient()` menghentikan seluruh audio sesaat, loop fever, antrean TTS/toast/spotlight, konfeti, dan timer tanpa mengosongkan layar stage.
  - Saat tersambung lagi, `forceNextStateCommit` memastikan snapshot `state:update` baru langsung memulihkan visual & status audio (`muted`, `ttsEnabled`, `theme`, `fever.active`) sebagai baseline bersih tanpa effect ganda atau SFX transisi palsu.
- **Overlay Diagnostik Opsional (`/stage?debug=1`, `client/src/components/stage/DebugOverlay.jsx`):**
  - Menampilkan FPS nyata (dan minimum pasca pemanasan), `performance.memory.usedJSHeapSize`, status socket, jumlah effect/timer aktif, antrean Spotlight/Toast/TTS, SFX aktif, total `state:update`/`stage:effect`, dan jumlah reconnect.
- **Kesiapan Subdomain HTTPS & Produksi (`npm start`):**
  - Terverifikasi 0 URL hard-code (`localhost`/`127.0.0.1`/origin eksternal) di seluruh file Track B, socket menggunakan `io({ auth: { role: ROLES.STAGE } })` ke origin yang sama, seluruh path aset root-relatif (`/assets/...`), dan tombol **"Klik sekali untuk aktifkan suara siaran"** berfungsi di build produksi (`client/dist`).

#### 2. Hasil Pengukuran Chrome (Produksi `client/dist`, tanpa `?mock=1`)

Lingkungan uji: Google Chrome (jendela terlihat, Intel UHD Graphics D3D11), URL `http://localhost:3001/stage?debug=1` disajikan langsung oleh server produksi (`npm start` / `client/dist`), audio telah diaktifkan via klik tombol unlock.

| Pengujian | Beban | FPS (avg / median / max) | JS Heap Chrome (awal → puncak → pasca-GC) | DOM Nodes / Event Listeners (awal → akhir) | Error / Putus |
| --- | --- | --- | --- | --- | --- |
| **Burst** (`node scripts/loadtest.js burst`) | 3.400 event (300 komentar, 100 gift, 2.000 like, 1.000 campuran 0ms) | **45,2 fps** avg (max 60 fps; banjir komentar 49–59 fps, like/fever 45–60 fps) | `3,3 MB` → `9,7 MB` → `6,0 MB` (masih menguras sisa 2 spotlight) | `428 → 485` node / `174 → 181` listener | 0 error, 0 aset 404, 0 putus |
| **Soak 30 menit** (`node scripts/loadtest.js soak --minutes 30 --rate 8`) | 11.073 event (`9.173` `state:update`, `6.919` `stage:effect`) selama 30 mnt | **44,3 fps** avg, **48 fps** median, max **60 fps** (pasca-selesai 58 fps) | `3,3 MB` → `18,5 MB` → `7,6 MB` (stabil datar `7,6–16,8 MB` dari menit 1 sampai 29; menit 1: `8,6 MB`, menit 16: `7,9 MB`, menit 28: `7,6 MB`, menit 29: `7,9 MB`) | `428 → 1.049` node (6 kendaraan aktif tersisa) / `174 → 190` listener | 0 error, 0 aset 404, 0 putus (`LULUS`, heap server `-5,2%`) |
| **Socket Putus & Restart Server** | Aktifkan kendaraan + gift 120 + follow + fever → matikan server → nyalakan ulang server | 60 fps sebelum/sesudah | `6,2 MB` → `7,4 MB` | Timer/effect/SFX/TTS turun ke `0/0/0/0` saat putus | 0 error, `reconnects=1`, pulih otomatis, +1 event pasca-pulih menghasilkan tepat `1` effect |

**Cara menguji:**
1. `npm start` (membuild `client/dist` dan menyajikan dari server port `3001`).
2. Buka `http://localhost:3001/stage?debug=1` (tanpa `?mock=1`) di Chrome, klik tombol **🔊 Klik sekali untuk aktifkan suara siaran**.
3. Dari terminal lain, jalankan `node scripts/loadtest.js burst` lalu `node scripts/loadtest.js soak --minutes 30 --rate 8`.
4. Untuk uji pemulihan koneksi: hentikan server (`Ctrl+C`) lalu jalankan lagi `npm start --prefix server` sementara tab `/stage?debug=1` tetap terbuka — layar tetap tampil, audio/timer bersih saat putus, dan state langsung pulih begitu tersambung kembali.

---

### Tahap 3 bagian B — Visual Event dan Tema Lain

Selesai dan berhenti di **Titik Sinkron 3**.

- **Sambutan Follow & Notifikasi Share (`client/src/components/stage/useStageDirector.js`, `EffectOverlay.jsx`):**
  - Event `follow` menampilkan kartu sambutan **Member Baru PARIS** dengan avatar bulat penonton, badge `★ MEMBER BARU PARIS`, animasi masuk spring, SFX `follow`, dan TTS prioritas Follow (±4,2 dtk, stack maks 2).
  - Event `share` menampilkan pil terima kasih singkat dengan avatar & ikon share, SFX `share`, dan TTS (±3,2 dtk).
  - Koordinasi posisi vertikal otomatis dengan `SpotlightOverlay`, `treatBanner`, `announcementBanner`, dan `FeverOverlay` agar tidak bertabrakan dengan PiP VVIP (kiri) maupun Pos Parkir (kanan-bawah).
- **`FeverProgressBar` + Efek Visual & SFX Fever Mode (`FeverProgressBar.jsx`, `FeverOverlay.jsx`, `StageHeaderPanel.jsx`, `audioManager.js`):**
  - Komponen reusable `FeverProgressBar` (varian `header` untuk `/stage?panel=header` dan `compact` untuk `/stage`) menampilkan progres like `likes / target` serta **hitung mundur sisa detik live** dari `fever.endsAt` saat **Palang Kilat** aktif.
  - `FeverOverlay` menampilkan bingkai neon berdenyut, garis kecepatan (*speed lines*) di area jalan, dan banner `⚡ PALANG KILAT • SUPER CEPAT` saat `fever.active === true`.
  - Kecepatan animasi palang (`SideBarrierGate.jsx`), jalur reguler (`RegularQueueLane.jsx`), jalur VVIP (`VvipOverlay.jsx`), serta jendela durasi SFX (`useStageDirector.js`) otomatis dipercepat mengikuti `PARIS.rules.fever.serviceMultiplier` saat Fever aktif.
  - `audioManager.js` kini mendukung SFX looping (`inFeverMode` pada channel `fever-loop` dengan fade-in/fade-out halus) yang tersinkronisasi dengan `state.fever.active` serta `fever_start` / `fever_end`.
- **Tanda Bot pada NPC (`VehicleSprite.jsx`, `CharacterAvatar.jsx`):**
  - Kendaraan/entry dengan `isNpc: true` kini menampilkan lencana ikon robot di sudut avatar, warna ring/pill sky-slate yang mudah dibedakan, dan badge **`BOT`** (ikon robot SVG + teks `BOT`) pada label username.
- **Pembacaan `announcement` lewat TTS + Banner PA (`useStageDirector.js`, `EffectOverlay.jsx`):**
  - Event `announcement` membacakan `data.text` lewat antrean TTS (`audioManager.speakEffect`) sekaligus menampilkan banner pengeras suara PA yang gaya visualnya menyesuaikan tema aktif (`Ruko`, `Kampus`, `Rumah Sakit`).
- **Background Tema Kampus & Tema Rumah Sakit (`client/public/assets/backgrounds/paris/`):**
  - `kampus.webp` (`1920×1080`, ~98 KB): ilustrasi 2D flat vector nuansa kampus mahasiswa (gedung fakultas, gapura kampus, perpustakaan kaca, rak sepeda, bangku taman, pohon rindang), selaras piksel dengan `ruko.webp`.
  - `rumah-sakit.webp` (`1920×1080`, ~85 KB): ilustrasi 2D flat vector rumah sakit modern bernuansa tenang (putih/biru es/teal, ikon palang medis tanpa teks, taman rapi), selaras piksel dengan `ruko.webp`.
  - **Profil Tenang Tema Rumah Sakit:** saat `setup.theme === 'rumah-sakit'`, `audioManager.setTheme('rumah-sakit')` otomatis meredam kerasnya suara kendaraan (`motor`/`mobil`/`bus` ke ~25–28% volume) & SFX heboh (`feverStart`/`inFeverMode`/`bigSpender` ke ~48–55%), menurunkan tempo TTS ke `0.96` (`0.92` untuk VVIP), melembutkan efek visual Fever Mode ke palet teal-sejuk, dan menyesuaikan sapaan petugas di `GateStation.jsx`.
  - **Kejelasan Pelafalan TTS VVIP (`audioManager.js`, `useStageDirector.js`):** normalisasi fonetik otomatis tanpa jeda patah (`VVIP` → `fi fi aypi`, `VIP` → `fi aypi`, `PARIS` → `Paris`, `QRIS` → `kris`, `E-Money` → `i mani`), tempo natural (`rate: 1.0` untuk VVIP, `0.96` di Rumah Sakit), jeda `380ms` setelah intro fanfare `giftVip`/`bigSpender`, serta *audio ducking* sementara pada channel `gift` & `fever-loop` selama TTS VVIP/Follow berbicara.
  - `VvipOverlay.jsx` kini mereset `bgError` saat `backgroundUrl` berganti tema agar latar PiP selalu ikut berubah.
- **Pejalan Kaki Komentar Bebas (`chat_walker`) & Mode Depan Gedung (`ChatWalkerLayer.jsx`, `CartoonHead.jsx`, `client/public/assets/chibi/body-01..04-walk.svg`, `useStageDirector.js`, `audioManager.js`):**
  - 4 aset SVG chibi (`viewBox="0 0 120 140"`, pose jalan memegang HP) + 6 kepala animasi 2D (`CartoonHead.jsx`) untuk warga ambient & pengendara NPC/bot (`isNpc: true`).
  - **Saat jalur parkir kosong (mode Depan Gedung):** kamera fokus penuh ke depan Ruko/Kampus/Rumah Sakit (jalur kendaraan & pos disembunyikan halus), 3 warga ambient berkepala animasi berjalan di trotoar, dan `chat_walker` tampil **HIGHLIGHT** besar di foreground dengan avatar bulat + *bubble chat* (maks 45 huruf, **hanya yang di-highlight yang dibacakan TTS**). Jika ramai chat susulan (B, C, D saat A sedang highlight), B/C/D langsung berjalan di trotoar dengan bubble chat (tanpa TTS) sekaligus masuk antrean highlight **berkelanjutan** (otomatis bergilir naik ke highlight begitu giliran sebelumnya selesai).
  - **Saat jalur parkir terisi (mode Parkiran):** warga ambient & pejalan kaki `chat_walker` tetap berjalan santai di **trotoar depan bangunan** (`z-[24]`, di belakang Pos Parkir & kendaraan) dengan avatar bulat + bubble chat `@username` tanpa highlight dan tanpa TTS.
  - Menyinkronkan `state.ttsEnabled` (mematikan/menyalakan seluruh TTS tanpa mematikan SFX + indikator `TTS NONAKTIF (SFX ON)`) dan `state.chatTtsEnabled`.
- **Mock Server & Panel Uji Tahap 3B (`client/src/mocks/mockStageServer.js`, `MockControlsBar.jsx`):**
  - Menambahkan pemilih 3 tema (`Ruko`, `Kampus`, `RS (Tenang)`) untuk menguji seluruh **6 kombinasi (3 tema × 2 mode gate)**, toggle **TTS: ON/OFF** & **TTS Chat: ON/OFF**, serta tombol uji **★ Follow Baru**, **↗ Share Live**, **❤ +120 Like**, **⚡ Palang Kilat**, **🤖 NPC Depan**, **📢 Pengumuman**, dan **🚶 Chat Bebas (Pejalan Kaki)**.

**Cara menguji:**
1. `npm --prefix client run build` (terverifikasi lulus) atau `npm run dev`.
2. Buka `/stage?mock=1`, klik **🔊 Klik sekali untuk aktifkan suara siaran**, lalu buka **Mock Panel** di pojok kanan bawah:
   - Uji 6 kombinasi: ganti **Tema Latar** (`Ruko`, `Kampus`, `RS (Tenang)`) × **Mode Gate** (`Manless`, `Operator`).
   - Klik **★ Follow Baru**, **↗ Share Live**, **🤖 NPC Depan**, dan **📢 Pengumuman** (cek suara TTS + banner).
   - Klik **❤ +120 Like** berulang sampai 500 (atau **⚡ Palang Kilat**) untuk menguji `FeverProgressBar` + countdown + efek visual + loop SFX `inFeverMode`, lalu klik **▶ Siklus Reguler** saat Fever aktif untuk melihat tempo kilat.
   - Ganti ke **RS (Tenang)** saat audio/siklus berjalan untuk memverifikasi profil suara tenang tanpa suara kendaraan keras berlebihan.
3. Buka `/stage?panel=header&mock=1` untuk verifikasi `FeverProgressBar` penuh & label tema di Panel Header.

## Butuh dari track lain

- Tidak ada. (Seluruh permintaan Tahap 3 — 8 variasi pengumuman per tema, akumulasi gift Opsi 1, `chat_walker` saat ada kendaraan + cooldown per-user 1 menit, serta kontrak ekstensi `chat_walker`/filter/TTS — sudah diterapkan Track A.)

## Usulan perubahan kontrak

- Tidak ada.
