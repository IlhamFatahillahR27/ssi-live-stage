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

- Tidak ada. (Seluruh permintaan Tahap 3 — 8 variasi pengumuman per tema, akumulasi gift Opsi 1, `chat_walker` saat ada kendaraan + cooldown per-user 1 menit, serta kontrak ekstensi `chat_walker`/filter/TTS — sudah diterapkan Track A.)

## Usulan perubahan kontrak

- Tidak ada.
