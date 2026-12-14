# Handoff Track B — Stage

## Selesai

Tahap 1 bagian B (Aset & Layout PARIS) selesai dan telah diperbarui ke arsitektur **2 panel terpisah full-viewport** untuk capture TikTok LIVE Studio yang tajam (1:1 tanpa pecah). Berhenti di Titik Sinkron 1.

- **Arsitektur 2 Panel (tanpa ubah kontrak `App.jsx`, berbasis query param):**
  - **Panel Game (`/stage` atau `/stage?panel=game`):** Kanvas landscape **16:9 (`1920×1080`)** memenuhi layar browser, terdiri dari:
    - Area kiri (~63%): background Ruko 16:9 + antrean kendaraan reguler berukuran besar (kendaraan terdepan seukuran tinggi petugas operator, antrean belakang berskala perspektif + gerak mesin halus + badge `"+N menunggu"`).
    - Overlay kiri atas (~38% × 46%): **VVIP Fast Lane PiP (`VvipOverlay.jsx`)** yang hanya muncul saat ada kendaraan atau antrean VVIP (`visible.length > 0 || waiting > 0`), berisi SUV VVIP, petugas hormat, palang VVIP tampak samping, dan `+N menunggu`.
    - Area tengah-kanan (~25%): **Pos Parkir Close-Up (`GateStation.jsx`)** — berdiri dekat di belakang barrier gate; keduanya dilengkapi gelembung awan komik (`CloudSpeechBubble.jsx`) di kanan atas pos:
      - Mode **Operator**: fisik pos parkir murni + sprite petugas besar (*waist-up*, berganti pose sesuai `phase`, `<g id="operator-head">` modular untuk avatar member SSI) + gelembung awan bahasa percakapan ramah.
      - Mode **Manless**: layar pilihan metode bayar (QRIS & E-Money) dinamis di atas, tombol bulat merah cetak struk + slot printer abu-abu (dengan struk keluar) di tengah, logo PARIS besar di bawah, serta gelembung awan bahasa pengumuman mesin otomatis (suara mesin / TTS khusus Manless akan disambungkan di Tahap 2B lewat `audioManager.js`).
    - Area kanan bawah: **Barrier Gate Tampak Samping Asli (`SideBarrierGate.jsx`)** diperbesar seukuran pos/kendaraan (overlap di kanan bawah pos) dengan `<g id="barrier-arm">` yang melintang perspektif saat tutup dan mengayun naik tegak ke langit saat `phase === 'exiting'`.
    - Tombol sekali klik untuk membuka izin audio Chrome (window capture TikTok LIVE Studio), khusus di Panel Game.
  - **Panel Header (`/stage?panel=header`):** Full-viewport responsif (tanpa scrollbar & tanpa audio), menampilkan logo PARIS, logo SSI + landing page (fallback teks), badge tema & mode gate, daftar perintah komentar (`1/2/3`, `Gift 20+ VVIP`, `Gift 100+ Traktir Semua`), dan slot **Fever Progress Bar** (`Palang Kilat`).
- **Aset visual (`client/public/assets/`):**
  - Background 16:9 (`1920×1080`) tema Ruko: `backgrounds/paris/ruko.webp` (62 KB).
  - 13 sprite kendaraan SVG di `vehicles/` (`paris-{motor,mobil,bus}-{red,blue,green,white}.svg` & `paris-vvip-gold.svg`).
  - 5 sprite pose petugas operator di `props/paris/operator/` (`operator-idle.svg`, `operator-greet.svg`, `operator-paying.svg`, `operator-approve.svg`, `operator-vvip.svg`) dengan `<g id="operator-head">` modular.
  - Prop PARIS di `props/paris/`: `barrier-side-regular.svg`, `barrier-side-vvip.svg`, `barrier-regular.svg`, `barrier-vvip.svg`, `gate-regular.svg`, `gate-vvip.svg`, `booth-operator.svg`, `kiosk-manless.svg`, `badge-vvip.svg`, `label-paid.svg`.
  - Panduan generate sprite tambahan: `client/public/assets/SPRITE_TAHAP_1B.md`.
- **Server tiruan (`client/src/mocks/mockStageServer.js`):**
  - Aktif dengan `/stage?mock=1` dan `/stage?panel=header&mock=1` (juga mendukung `?preset=operator|regular_only|exiting|busy|empty`).
  - `MockControlsBar` terlipat di pojok kanan bawah untuk berganti mode `Manless`/`Operator`, toggle kemunculan Overlay VVIP, mengubah `phase` kendaraan depan, dan beralih antara Panel Game & Panel Header.

**Cara menguji:**
1. Jalankan `npm run dev` (atau `npm --prefix client run build` lalu `npm --prefix client run preview`).
2. Buka `/stage?mock=1` untuk Panel Game 16:9 (klik `Mock Panel` di kanan bawah untuk uji Mode Operator/Manless, Overlay VVIP tampil/hilang, dan palang tampak samping naik/turun).
3. Buka `/stage?panel=header&mock=1` untuk Panel Header full-viewport.
4. Untuk integrasi live dengan Track A, buka `/stage` (dan `/stage?panel=header` di jendela terpisah) lalu tekan tombol simulasi di `/control`.

## Butuh dari track lain

- Tidak ada. Kedua panel memakai kontrak `state:update`, `stage:effect`, dan `ROLES.STAGE` dari `shared/events.js` serta `PARIS` dari `shared/products.js` apa adanya.

## Usulan perubahan kontrak

- Tidak ada. (Catatan pengingat sebelum siaran: `PARIS.landingPageUrl` di `shared/products.js` masih kosong; saat ini `StageHeaderPanel` menampilkan teks fallback `Solusi Sistem Informasi • Live Interactive Stage`.)
