# Handoff Track B — Stage

## Selesai

### Tahap 2 bagian B — Animasi, Spotlight, Audio (Tema Ruko)

Selesai dan berhenti di **Titik Sinkron 2**.

- **Audio & TTS (`client/src/utils/audioManager.js`):**
  - **Howler SFX Player:** memuat seluruh 15 file SFX dari `PARIS.sfx` (`shared/products.js`) secara aman (`onloaderror`/`onplayerror` melewatkan file yang hilang tanpa crash). Mendukung `playPaySfx(gateMode, preferredMethod)` yang sinkron dengan metode bayar Manless (`qrisSuccess` vs `emoneyTap`) maupun `operatorPay`, serta `playVehicleExitSfx(vehicle)` (`motor`/`mobil`/`bus`).
  - **Web Speech API TTS Queue (Jalur A — Chrome window capture):** memakai `PARIS.tts.lang` (`id-ID`) dengan pemilih suara Bahasa Indonesia otomatis, satu suara berjalan pada satu waktu (+ watchdog anti-macet Chrome).
  - **Prioritas & pembatasan antrean TTS:** Prioritas 1 = VVIP (`spotlight`, `batch_treat`, `treat`), Prioritas 2 = Follow & event penting (`follow`, `tip`, `fever_start`, `fever_end`), Prioritas 3 = Komentar & umum (`join`, `share`, `announcement`). Antrean dibatasi maksimal 6 item; ucapan reguler yang basi (>7,5 dtk) dibuang dan komentar baru di-drop saat antrean sedang ramai (`>= 3`).
  - **Sinkronisasi Mute:** mengikuti `state.muted` dari `state:update` (`Howler.mute` + `speechSynthesis.cancel()` + mengosongkan antrean TTS + menampilkan badge halus `SUARA SIARAN MUTE` di Panel Game).
  - Audio hanya aktif di Panel Game (`/stage` atau `/stage?panel=game`), nonaktif di Panel Header (`/stage?panel=header`) agar tidak ada suara ganda.
- **Orkestrator State & Effect (`client/src/components/stage/useStageDirector.js`):**
  - Mendeteksi transisi `state:update` (`at_gate`, `paying`, `exiting`, palang buka/tutup) pada jalur Reguler & VVIP untuk memutar SFX yang tepat tanpa bunyi mendadak saat refresh/initial load.
  - Memproses seluruh `stage:effect` ke SFX, TTS, antrean Spotlight, toast Tip, banner & highlight Traktir/Batch Traktir, dan trigger Konfeti.
- **Animasi Siklus Kendaraan, Palang, Operator & Manless:**
  - `RegularQueueLane.jsx` & `VvipOverlay.jsx`: animasi Framer Motion (`AnimatePresence`) untuk siklus penuh antre (masuk dari kiri) → maju → berhenti (efek rem) → bayar → melesat keluar tepi kanan layar (tidak hilang mendadak saat dihapus dari `visible`).
  - `SideBarrierGate.jsx`: animasi GSAP pada `<g id="barrier-arm">` (`back.out` saat naik, `bounce.out` lembut saat turun) + sinkronisasi bayangan aspal & LED.
  - `GateStation.jsx`:
    - **Mode Operator:** transisi pose petugas dengan spring & animasi per phase (`operator-greet`, `operator-paying`, `operator-approve`), layar POS meja bereaksi, badge proses/lunas, dan struk keluar dari mesin kasir.
    - **Mode Manless:** animasi scan **QRIS** (HP memindai + sinar laser hijau) dan tap **E-Money** (kartu meluncur menempel pad NFC + riak NFC) yang deterministik & sinkron dengan SFX per kendaraan, tombol merah cetak struk tertekan, dan kertas struk meluncur keluar dari slot printer.
  - `VehicleSprite.jsx`: efek *brake settle* saat `at_gate`, koin melayang saat `paying`, garis kecepatan (*speed lines*) saat `exiting`, serta aura + stempel pop `LUNAS / DITRAKTIR` untuk kendaraan yang baru ditraktir (`justTreated`).
- **Spotlight, Tip, Traktir & Konfeti:**
  - `SpotlightOverlay.jsx`: kartu VVIP/Big Spender melayang di area atas (tanpa meredupkan layar), bergeser rapi agar tidak menutupi VVIP PiP maupun gelembung loket, hitung mundur otomatis `PARIS.rules.spotlightMs` (±5 detik), dengan antrean otomatis + indikator `+N antre` bila beberapa gift masuk bersamaan.
  - `EffectOverlay.jsx`: animasi kartu Tip (1–19 coin) dengan koin emas beterbangan, banner selebrasi `treat` & `batch_treat`, serta konfeti multi-burst (`canvas-confetti`) yang terikat ke `<canvas>` internal `1920×1080` untuk gift 100+ coin / `batch_treat`.
- **Mock Server & Panel Uji (`client/src/mocks/mockStageServer.js`, `MockControlsBar.jsx`):**
  - Ditambahkan tombol simulasi langsung di `/stage?mock=1`: **Siklus Reguler**, **Siklus VVIP**, **Antre 3 Spotlight**, **Big Spender 100+**, **Traktir Depan**, **Uji Prioritas TTS**, serta toggle **Mute/Audio**.

**Cara menguji:**
1. Jalankan `npm --prefix client run build` (terverifikasi hijau) atau `npm run dev`.
2. Buka `/stage?mock=1`, klik tombol **🔊 Klik sekali untuk aktifkan suara siaran** di pojok kanan bawah.
3. Buka **Mock Panel** di pojok kanan bawah:
   - Uji **▶ Siklus Reguler** di mode **Manless** (lihat scan QRIS / tap E-Money + struk + SFX + palang GSAP naik/turun + kendaraan melesat keluar) lalu pindah ke mode **Operator** dan ulangi.
   - Uji **★ Siklus VVIP** untuk siklus jalur VVIP di kedua mode gate.
   - Uji **Antre 3 Spotlight** untuk memastikan 3 kartu Spotlight tampil bergantian ±5 detik tanpa meredupkan layar.
   - Uji **🎉 Big Spender 100+** dan **✨ Traktir Depan** untuk konfeti, SFX sorakan, banner traktir, dan stempel pop `LUNAS / DITRAKTIR` di kendaraan.
   - Uji **🎙 Uji Prioritas TTS** dan tombol **🔇 Muted / 🔊 Audio** untuk antrean TTS berprioritas & sinkronisasi mute.
4. Untuk uji integrasi dengan server Track A: buka `/stage` (klik unlock audio) dan `/control` di tab lain, lalu tekan tombol simulasi komentar, gift, big spender, dan ganti mode gate.

### Tahap 1 bagian B — Aset & Layout PARIS (Selesai sebelumnya)

- Arsitektur 2 panel terpisah (`/stage` Panel Game 16:9 + `/stage?panel=header` Panel Header), background Ruko 16:9, 13 sprite kendaraan, 5 sprite pose petugas, prop PARIS, dan mock server.

## Butuh dari track lain

- Tidak ada. Seluruh fitur Tahap 2B sudah sesuai kontrak `state:update`, `stage:effect`, `PARIS.sfx`, `PARIS.tts`, dan `PARIS.rules` di `shared/`. (Catatan pengingat untuk Tahap 3A: tombol toggle `control:override` `set_mute` di panel kontrol akan otomatis mengaktifkan/mematikan mute di `/stage` melalui field `state.muted` yang sudah tersambung.)

## Usulan perubahan kontrak

- Tidak ada.
