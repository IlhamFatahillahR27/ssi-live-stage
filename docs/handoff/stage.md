# Handoff Track B — Stage

## Selesai

Tahap 1 bagian B (Aset dan Layout PARIS) selesai. Berhenti di Titik Sinkron 1.

- **Aset visual (`client/public/assets/`):**
  - Background 1080×1920 tema Ruko: `backgrounds/paris/ruko.webp` (43 KB, safe zone TikTok 15% atas, 25% bawah, 15% kanan).
  - 13 sprite kendaraan SVG (`viewBox="0 0 220 140"`, menghadap kanan dengan slot avatar lingkaran): `vehicles/paris-{motor,mobil,bus}-{red,blue,green,white}.svg` dan `vehicles/paris-vvip-gold.svg`.
  - 8 prop SVG PARIS di `props/paris/`: `barrier-regular.svg` dan `barrier-vvip.svg` (masing-masing dengan `id="barrier-arm"`), `gate-regular.svg`, `gate-vvip.svg`, `booth-operator.svg` (dengan karakter petugas), `kiosk-manless.svg` (QRIS / E-Money), `badge-vvip.svg`, dan `label-paid.svg` ("LUNAS • DITRAKTIR").
- **Server tiruan (`client/src/mocks/mockStageServer.js`):**
  - Menggunakan `@shared/fixtures/state-update.json` dan `@shared/fixtures/stage-effects.json`, aktif pada `/stage?mock=1`.
  - Dilengkapi tombol `Mock Panel` (kanan bawah, terlipat default agar tidak menghalangi kanvas) untuk menguji pergantian `gateMode` (`manless`/`operator`), preset fixture, pergantian `phase` kendaraan depan (palang naik/turun), dan pemicu `stage:effect`.
- **Layout dan Komponen Stage (`client/src/pages/StageView.jsx`, `client/src/components/stage/`):**
  - `StageCanvas`: kanvas logis 1080×1920 yang diskalakan otomatis mengikuti ukuran window.
  - `StageBranding`: logo PARIS, logo SSI + landing page (fallback teks jika URL kosong atau gambar gagal dimuat), badge tema & mode gate, serta daftar perintah komentar permanen dari `PARIS.commands`.
  - `CharacterAvatar`: avatar bulat + label username dengan fallback inisial berwarna jika `avatarUrl` kosong atau gagal dimuat.
  - `VehicleSprite`: menggabungkan sprite kendaraan + `CharacterAvatar` tepat pada slot pengendara + badge VVIP / label "LUNAS • DITRAKTIR" / status `paying`.
  - `BarrierGate` & `ParkingLane`: menampilkan jalur VVIP dan Reguler dari `state:update`, booth Operator / kiosk Manless sesuai `setup.gateMode`, palang parkir dengan `id="barrier-arm"` (naik saat `phase === 'exiting'`), dan indikator `"+N menunggu"` saat `waiting > 0`.
  - Tombol sekali klik di kiri bawah untuk membuka izin audio Chrome (window capture TikTok LIVE Studio), menghilang setelah diklik.
  - Tanpa `?mock=1`, `StageView` langsung tersambung ke server via `io({ auth: { role: ROLES.STAGE } })` dan mendengarkan `state:update` serta `stage:effect`.

**Cara menguji:**
1. Jalankan `npm run dev` (atau `npm --prefix client run build` lalu `npm --prefix client run preview`).
2. Buka `/stage?mock=1` untuk verifikasi tampilan 9:16, fallback inisial avatar, antrean 6 kendaraan + "+4 menunggu", jalur VVIP, dan klik `Mock Panel` (kanan bawah) untuk berganti mode `Manless`/`Operator` serta uji palang naik/turun.
3. Setelah sinkron dengan Track A, buka `/stage` dan `/control` untuk menguji tombol simulasi hingga kendaraan tampil real-time di `/stage`.

## Butuh dari track lain

- Tidak ada. `StageView` sudah memakai kontrak `state:update`, `stage:effect`, dan `ROLES.STAGE` dari `shared/events.js` serta `PARIS` dari `shared/products.js` apa adanya.

## Usulan perubahan kontrak

- Tidak ada. (Catatan pengingat untuk nanti sebelum siaran: `PARIS.landingPageUrl` di `shared/products.js` masih kosong; saat ini `StageBranding` menampilkan teks fallback `Solusi Sistem Informasi • Live Showcase` hingga URL diisi.)
