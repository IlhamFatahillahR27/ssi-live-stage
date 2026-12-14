# Handoff Track B — Stage

## Selesai

### Tahap 2 bagian B — Animasi, Spotlight, Audio & Penyempurnaan Layout (Tema Ruko)

Selesai dan berhenti di **Titik Sinkron 2**.

- **Audio & TTS (`client/src/utils/audioManager.js`):**
  - **Howler SFX Player:** memuat seluruh 15 file SFX dari `PARIS.sfx` (`shared/products.js`) secara aman (`onloaderror`/`onplayerror` melewatkan file hilang tanpa crash).
  - **Batas durasi otomatis & channel eksklusif (`SFX_MAX_DURATION_MS`, `stopChannel`):** SFX panjang (seperti `gate-open.mp3` 5 dtk, `gate-close.mp3`, `motor.mp3`, `bus.mp3`) dibatasi pas dengan durasi phase/animasi dan di-fade-out halus tepat saat event selesai. Channel eksklusif (`gate-regular`, `gate-vvip`, `vehicle-regular`, `vehicle-vvip`, `pay-regular`, `gift`, `social`, `fever`) mencegah tumpang tindih suara.
  - **Web Speech API TTS Queue (Jalur A — Chrome window capture):** `id-ID`, satu suara pada satu waktu (+ watchdog anti-macet Chrome), prioritas **VVIP > Follow > Komentar**, batas antrean 6 item, ucapan reguler basi (>5,5 dtk) dibuang saat ramai.
  - **Sinkronisasi Mute:** mengikuti `state.muted` dari `state:update` (`Howler.mute` + hentikan SFX & `speechSynthesis.cancel()` + badge `SUARA SIARAN MUTE`). Audio hanya aktif di Panel Game (`/stage`), nonaktif di Panel Header (`/stage?panel=header`).
- **Orkestrator State & Effect (`client/src/components/stage/useStageDirector.js`):**
  - Mendeteksi transisi `state:update` (`paying`, `exiting`, palang buka/tutup) untuk memutar & menghentikan SFX tepat waktu tanpa bunyi mendadak saat refresh.
  - Memproses seluruh `stage:effect` ke SFX, TTS, antrean Spotlight, toast Tip, banner & highlight Traktir/Batch Traktir, dan trigger Konfeti.
- **Layout 2/3 Tinggi TikTok (`1080×1280`) & Animasi Siklus Penuh:**
  - `StageCanvas.jsx` & `StageView.jsx`: kanvas Panel Game **`1080×1280`** (2/3 tinggi layar TikTok `1080×1920`) dengan latar Opsi A (deretan ruko di atas + jalan aspal perspektif turun dari atas-kiri menuju loket lalu mengarah keluar ke kanan).
  - `StageHeaderPanel.jsx`: memakai `justify-start` agar baris heading, daftar ketik `1/2/3`, dan bar `Palang Kilat` selalu merapat rapi ke atas.
  - `RegularQueueLane.jsx` & `VehicleSprite.jsx`: kendaraan paling depan tampil 100% solid & besar di depan loket; antrean belakang (`idx 1..5`) berbaris perspektif dari atas ke bawah dengan transparansi bertahap (`0.68 → 0.19`), lalu meluncur turun ke loket dan melesat keluar kanan layar (`AnimatePresence`).
  - `SideBarrierGate.jsx`: animasi mekanis GSAP pada `<g id="barrier-arm">` (`back.out` saat naik, `bounce.out` lembut saat turun).
  - `GateStation.jsx`: pos Operator (pose petugas besar, monitor POS, struk) & Kiosk Manless (scan QRIS + tap E-Money NFC sinkron dengan SFX, tombol & printer struk) diskalakan jelas di kanan-bawah tanpa tertutup kendaraan.
  - `VvipOverlay.jsx`, `SpotlightOverlay.jsx`, `EffectOverlay.jsx`: posisi disesuaikan ke kanvas `1080×1280` (tanpa badge `BIG SPENDER`, `SPOTLIGHT`, dan `BEBAS ANTRE` atas permintaan user), kanvas konfeti internal `1080×1280`, antrean Spotlight ±5 dtk tanpa meredupkan layar, serta animasi Tip & Traktir.
- **Mock Server & Panel Uji (`client/src/mocks/mockStageServer.js`, `MockControlsBar.jsx`):**
  - Mendukung `/stage?mock=1` & `/stage?panel=header&mock=1` dengan tombol simulasi Siklus Reguler, Siklus VVIP, Antre 3 Spotlight, Big Spender 100+, Traktir Depan, Uji Prioritas TTS, dan Toggle Mute.

**Cara menguji:**
1. `npm --prefix client run build` (terverifikasi lulus) atau `npm run dev`.
2. Buka `/stage?mock=1`, klik **🔊 Klik sekali untuk aktifkan suara siaran**, lalu uji seluruh skenario dari **Mock Panel** di pojok kanan bawah (mode Manless & Operator).
3. Buka `/stage?panel=header&mock=1` untuk verifikasi header rapat tanpa `justify-between`.
4. Untuk integrasi live: buka `/stage` (klik unlock audio) dan `/control` di tab terpisah, lalu tekan tombol simulasi atau sambungkan akun TikTok uji.

## Butuh dari track lain

Untuk persiapan **Tahap 3** (telah didiskusikan & disetujui pengguna):

1. **Fitur Pejalan Kaki dari Komentar Non-`1–3` saat Sepi (Idle):**
   - Server menangkap komentar non-`1–3` dari penonton yang tidak diblokir saat antrean jalur parkir sedang kosong/sepi (atau berkala saat tidak ada antrean `1–3`), menyaringnya, memotong maksimal **45 karakter**, lalu memancarkan `stage:effect` baru (`chat_walker`) dengan flag apakah teksnya aman dibacakan TTS (opsi 2B).
   - Saat antrean `1–3` ramai/aktif, server cukup memprioritaskan antrean `1–3` (tidak perlu mengirim `chat_walker`, atau Stage akan langsung menyembunyikan pejalan kaki ketika `regular.visible.length > 0 || vvip.visible.length > 0`).
2. **Deteksi Promosi / Judol & Moderasi di Panel Kontrol (`/control`):**
   - Filter berlapis di server (normalisasi *leetspeak*/spasi/simbol seperti `g 4 c 0 r` → `gacor`, daftar kata judol/promosi/kasar, serta blokir pola URL, `wa.me`, `@mention`, nomor HP, `cek bio`).
   - Komentar yang terdeteksi otomatis diblokir dari `/stage` & TTS, lalu diteruskan ke `/control` sebagai peringatan/daftar *flagged user* lengkap dengan tombol **1-klik Block di Stage** (local blacklist sesi agar user tidak pernah tampil lagi di overlay/TTS) dan **1-klik Copy Username** (untuk mute/block manual di TikTok LIVE Studio).
3. **Kontrol TTS di Panel Kontrol (`/control`):**
   - Tombol toggle **TTS ON/OFF** (global) dan **TTS Chat Bebas ON/OFF** di panel kontrol, selain toggle `set_mute` yang sudah direncanakan di Tahap 3A.

## Usulan perubahan kontrak

Untuk mendukung hasil diskusi fitur Tahap 3 di atas (menunggu penerapan di `shared/` dan `docs/ROADMAP.md` bagian 5 oleh Track A di `main`):

1. **`shared/events.js` — Tambah `EFFECTS.CHAT_WALKER` (`'chat_walker'`):**
   - Payload `stage:effect`:
     ```json
     {
       "type": "chat_walker",
       "user": { "username": "rina", "avatarUrl": "/api/avatar?u=u6" },
       "data": { "text": "Wah seru banget parkirannya!", "speak": true }
     }
     ```
   - Alasan: dipakai Stage untuk merender 1 karakter chibi pejalan kaki utama yang berjalan sambil melihat HP dengan bubble chat (maks 45 huruf) + pejalan kaki lain di latar belakang (transparan/blur) saat jalur parkir sedang sepi. Field `speak` menandakan teks lolos filter ekstra ketat dan boleh dibacakan TTS bila `chatTtsEnabled` aktif.
2. **`shared/events.js` — Tambah `OVERRIDE_ACTIONS` & `ALERT_CODES`:**
   - `OVERRIDE_ACTIONS.SET_TTS = 'set_tts'` (`value: true | false`) — mematikan/menyalakan seluruh TTS dari panel kontrol tanpa mematikan SFX.
   - `OVERRIDE_ACTIONS.SET_CHAT_TTS = 'set_chat_tts'` (`value: true | false`) — mematikan/menyalakan khusus TTS untuk komentar bebas (`chat_walker`).
   - `OVERRIDE_ACTIONS.BLOCK_USER = 'block_user'` (`value: userId`) — memasukkan `userId` ke blacklist sesi agar tidak lagi tampil di `/stage` maupun dibacakan TTS.
   - `ALERT_CODES.SUSPICIOUS_CHAT = 'suspicious_chat'` (atau event panel kontrol khusus) — mengirim `{ code, message, userId, username, text }` ke `/control` ketika deteksi promosi/judol terpicu agar operator dapat langsung 1-klik Block di Stage atau Copy Username.
3. **`state:update` (ROADMAP 5.2 & `shared/fixtures/state-update.json`):**
   - Tambah field boolean di root state:
     - `"ttsEnabled": true`
     - `"chatTtsEnabled": true` (atau default `false` jika ingin opt-in, mengikuti keputusan operator)
   - Alasan: agar Stage (`audioManager.js`) otomatis menyinkronkan status tombol TTS di `/control` bahkan setelah halaman di-refresh, persis seperti pola `muted` dan `npcEnabled`.
4. **`shared/products.js` (`PARIS.rules`):**
   - Tambah config `chatWalker: { maxLength: 45, cooldownMs: 8000, displayMs: 6000, maxBackgroundWalkers: 3 }` agar seluruh angka tetap terpusat di config (ROADMAP 2.4).
