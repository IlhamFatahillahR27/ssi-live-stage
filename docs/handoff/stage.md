# Handoff Track B — Stage

## Selesai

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

1. **Masukkan 8 variasi teks pengumuman per tema ke `shared/products.js` saat Titik Sinkron 3** (lihat daftar usulan di bawah, sesuai `docs/ROADMAP.md` baris 390).
2. **Akumulasi Gift Coin per User dalam 1 Sesi Live — Opsi 1 (Disetujui Pengguna):**
   - Pengguna menginginkan gift kecil yang dikirim bertahap dalam 1 sesi live (mis. gift 1-an coin berkali-kali secara terpisah) tetap diakumulasi per `userId` agar penonton bisa terkejut naik ke barisan VVIP / Big Spender.
   - **Aturan Opsi 1 (Berjenjang per siklus 100 coin):**
     - Server menyimpan total akumulasi coin per `userId` sepanjang 1 sesi live (reset saat sesi live baru / disconnect-connect ulang).
     - Selama akumulasi masih `1–19` coin: tetap memicu efek **Tip** reguler.
     - Begitu akumulasi melewati/mencapai **`vvipMin` (20 coin)** pada siklus ini (dan belum memicu VVIP di siklus ini): langsung naik ke **Jalur VVIP** + **Spotlight** + **Traktir depan** (seperti gift 20–99 coin).
     - Akumulasi terus berlanjut dari `20` menuju `100` (gift kecil berikutnya tetap dihitung sebagai Tip sekaligus menambah akumulasi user tersebut).
     - Begitu akumulasi mencapai **`batchMin` (100 coin)**: langsung memicu **Big Spender** (VVIP + **Spotlight** + **Traktir 1 Batch** + konfeti), lalu counter akumulasi user tersebut dikurangi 100 (`total = total % 100`, status VVIP siklus direset) sehingga sisa berlebih tetap dihitung untuk siklus berikutnya.
     - Jika sekali kirim langsung `≥ 100` coin: langsung Big Spender dan sisa berlebih tetap dihitung (`(prev + coins) % 100`).
     - Untuk Stage (Track B), `stage:effect` `spotlight` / `tip` tidak wajib mengubah skema kontrak (`data.coins` cukup mengirim nilai yang relevan — mis. total akumulasi yang tercapai saat memicu VVIP/Big Spender agar kartu Spotlight menampilkan angka ≥20 / ≥100 dengan benar!).
3. **Aturan Baru `chat_walker` di Server — Cooldown Per-User 1 Menit & Tetap Kirim Saat Ada Kendaraan (Disetujui Pengguna):**
   - Di `server/engine.js` (`_handleFreeChat`), ubah dua perilaku berikut:
     1. **Lepas syarat `if (!idle)`:** komentar non-`1–3` yang lolos `chatFilter.js` tetap dikirim sebagai `stage:effect` `chat_walker` **meskipun ada kendaraan di jalur** (`data.speak` boleh dikirim `false` ketika `!idle`). Stage sudah membedakan tampilannya: saat ada kendaraan tampil berjalan santai di trotoar depan gedung (tanpa highlight & tanpa TTS), sedangkan saat tidak ada kendaraan sama sekali tampil **HIGHLIGHT** besar di foreground.
     2. **Ubah cooldown global `8 detik` menjadi cooldown per-user `60 detik` (1 menit):**
        - Satu `userId` maksimal **1 chat random per 1 menit** (`perUserCooldownMs: 60000` — usulan tambah/ubah di `PARIS.rules.chatWalker`).
        - **Jangan tahan user lain:** jika user A baru saja chat, lalu user B, C, D menyusul dalam 1 menit yang sama, semuanya tetap dikirim ke Stage tanpa menunggu cooldown global! Stage sudah menangani tampilan serentak untuk user B, C, D di trotoar tanpa menimpa highlight A.
4. *(Lanjutan diskusi fitur opsional setelah sinkron, jika disetujui)*:
   - Fitur pejalan kaki dari komentar non-`1–3` saat sepi (`chat_walker`), filter judol/promosi di `/control`, dan tombol toggle TTS di panel kontrol (detail di bagian Usulan perubahan kontrak).

## Usulan perubahan kontrak

### 1. Teks Pengumuman 8 Variasi per Tema (`shared/products.js` → `PARIS.themes.*.announcements`)

Sesuai `docs/ROADMAP.md` Tahap 3B ("Teks pengumuman minimal 8 variasi per tema"), berikut usulan teks untuk dimasukkan Track A ke `shared/products.js` di `main` saat Titik Sinkron 3:

- **Tema `ruko`:**
  1. `'Mampir parkir di ruko kami, yuk! Ketik satu untuk motor, dua untuk mobil, tiga untuk bus.'`
  2. `'Gerbang keluar lagi lengang. Siapa mau lewat duluan?'`
  3. `'Habis belanja di ruko? Ketik angka kendaraanmu, langsung kami antar ke gerbang.'`
  4. `'Sistem parkir PARIS siap melayani 24 jam! Ketik 1, 2, atau 3 di komentar sekarang.'`
  5. `'Tap-tap layar untuk isi Palang Kilat! Penuh 500 like, semua palang melaju super cepat.'`
  6. `'Mau bebas antre lewat Jalur VVIP? Kirim gift minimal 20 koin dan langsung jadi prioritas!'`
  7. `'Bayar parkir makin praktis dengan QRIS dan E-Money di gerbang otomatis PARIS.'`
  8. `'Ruko ramai, parkir tetap rapi dan tertib bersama PARIS dari Solusi Sistem Informasi.'`
- **Tema `kampus`:**
  1. `'Kuliah sudah selesai! Ketik satu untuk motor, dua untuk mobil, tiga untuk bus.'`
  2. `'Parkiran kampus siap melayani. Siapa yang mau pulang duluan?'`
  3. `'Jangan lupa pulang, ya. Ketik angka kendaraanmu sekarang.'`
  4. `'Habis nongkrong di kantin atau perpustakaan? Yuk keluar bareng, ketik 1, 2, atau 3!'`
  5. `'Ayo teman-teman mahasiswa, tap like bareng supaya Palang Kilat kampus aktif!'`
  6. `'Lagi buru-buru kejar jadwal berikutnya? Pakai Jalur VVIP dengan gift 20 koin biar bebas antre!'`
  7. `'Keluar parkiran kampus makin cepat tanpa antre panjang, cukup scan QRIS atau tap E-Money.'`
  8. `'Parkiran kampus modern, rapi, dan anti macet dengan sistem parkir PARIS.'`
- **Tema `rumah-sakit`:**
  1. `'Selamat datang. Ketik satu untuk motor, dua untuk mobil, tiga untuk bus.'`
  2. `'Semoga lekas sembuh. Gerbang keluar siap melayani dengan tenang.'`
  3. `'Silakan ketik angka kendaraan Anda untuk keluar parkir.'`
  4. `'Mohon menjaga ketenangan area rumah sakit dan tidak membunyikan klakson.'`
  5. `'Terima kasih telah berkunjung. Ketik angka kendaraan Anda, palang siap dibuka dengan nyaman.'`
  6. `'Pembayaran non-tunai QRIS dan E-Money tersedia untuk mempercepat akses keluar rumah sakit.'`
  7. `'Bantu aktifkan Palang Kilat dengan tap like agar arus keluar parkir semakin lancar.'`
  8. `'Semoga Anda dan keluarga selalu diberi kesehatan. Hati-hati di perjalanan pulang.'`

### 2. Usulan Kontrak Lanjutan (dari diskusi sebelumnya, menunggu persetujuan & implementasi Track A bila dijadwalkan)

1. **`shared/events.js` — `EFFECTS.CHAT_WALKER` (`'chat_walker'`):** `{ type: 'chat_walker', user: { username, avatarUrl }, data: { text, speak } }` untuk pejalan kaki saat sepi (maks 45 karakter).
2. **`shared/events.js` — `OVERRIDE_ACTIONS` & `ALERT_CODES`:** `SET_TTS`, `SET_CHAT_TTS`, `BLOCK_USER`, dan `ALERT_CODES.SUSPICIOUS_CHAT` untuk moderasi judol/promosi & kontrol TTS di `/control`.
3. **`state:update`:** field `ttsEnabled` dan `chatTtsEnabled`.
4. **`shared/products.js` (`PARIS.rules`):** config `chatWalker: { maxLength: 45, cooldownMs: 8000, displayMs: 6000, maxBackgroundWalkers: 3 }`.
