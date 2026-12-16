# Roadmap SSI Live Stage v1 (PARIS)

Dokumen acuan: [Requirement Specification](<dokumen_requirement_gathering_ssi_live_stage (1).md>). Dokumen ini berisi **apa yang harus dikerjakan, urutannya, dan siapa yang mengerjakan**. Roadmap disusun agar dua AI (Claude dan agy) bisa bekerja paralel. Aturan kerja bersama ada di [AGENTS.md](../AGENTS.md).

## 1. Cakupan Versi 1

| Hal | Keputusan |
| --- | --- |
| Produk | PARIS saja |
| Tema | Ruko, Kampus, Rumah Sakit (ketiganya) |
| Mode gate | Petugas Operator dan Manless (QRIS / E-Money) |
| Gift | Bertingkat (lihat bagian 2) |
| Aset visual | SVG dibuat dengan skill `ssi-asset-generator`, bisa diganti kapan saja |
| Logo dan SFX | Disediakan sendiri (lihat bagian 3) |
| Definisi selesai | Siap siaran perdana dengan koneksi TikTok asli |

Dinapos dan Medieva dikerjakan setelah v1. Arsitektur tetap modular supaya penambahannya cukup berupa config, komponen stage, dan aset.

## 2. Aturan Main PARIS

### 2.1 Komentar

| Komentar | Kendaraan |
| --- | --- |
| `1` | Motor |
| `2` | Mobil |
| `3` | Bus / Truk |

### 2.2 Gift

| Nilai | Efek |
| --- | --- |
| 1 – 19 coin | Animasi tip dan ucapan terima kasih. Tetap di jalur reguler tanpa menyalip. Jika belum antre, otomatis masuk antrean reguler. |
| 20 – 99 coin | Masuk **Gate VVIP** tanpa antre, tampil di Spotlight. Jika sedang antre di jalur reguler, semua kendaraan di depannya ditraktir (lunas, palang terbuka). |
| 100+ coin | Efek VVIP ditambah **traktir 1 batch** (semua kendaraan yang sedang tampil di layar), konfeti, dan sorakan. |

Nilai combo dihitung dari total coin saat combo selesai (`coin per gift × jumlah`).

Coin dari satu user diakumulasi selama satu sesi live, berjenjang per siklus 100 coin: akumulasi mencapai 20 memicu VVIP (sekali per siklus), mencapai 100 memicu Big Spender lalu akumulasi menjadi `total % 100`. `spotlight.data.coins` berisi total akumulasi yang tercapai.

### 2.3 Event Global

| Event | Efek |
| --- | --- |
| Follow | Sambutan member baru PARIS. Satu kali per user per sesi. |
| Share | Notifikasi terima kasih singkat. |
| Like | Mengisi progress bar (default target 500). Penuh = Fever Mode **Palang Kilat** 20 detik. |
| Idle 30 detik | NPC muncul berkala, pengumuman suara roleplay. |

### 2.4 Asumsi (ubah jika tidak sesuai)

- Requirement menulis "1–19" dan "> 20" coin. Tepat 20 coin dianggap VVIP.
- Satu user hanya punya satu kendaraan aktif di antrean. Komentar angka berikutnya diabaikan sampai kendaraannya keluar.
- Pengirim VVIP yang belum memilih kendaraan memakai kendaraan khusus VVIP (SUV hitam/emas).
- Batas karakter tampil adalah 15 sesuai requirement, tetapi nilai default PARIS 6 kendaraan karena layar 9:16 sempit. Sisanya ditampilkan sebagai angka "+N menunggu".
- Semua angka (durasi, target like, batas coin) disimpan di config, tidak ditulis langsung di kode.

## 3. Struktur Folder dan Lokasi Aset

Label **[A]** milik Claude, **[B]** milik agy, **[K]** kontrak bersama.

```text
ssi-live-stage/
├── shared/                      [K] dibaca server dan client
│   ├── products.js                  definisi PARIS, tema, menu, angka, teks TTS
│   ├── events.js                    nama event socket
│   └── fixtures/                    contoh data state dan efek
├── server/                      [A]
│   ├── index.js                     Express + Socket.io
│   ├── tiktokService.js             koneksi TikTok + auto-reconnect
│   ├── eventNormalizer.js           samakan format event TikTok dan simulasi
│   └── queueManager.js              antrean, VVIP, traktir, sliding window
├── scripts/                     [A] simulasi beban
├── client/
│   ├── public/assets/           [B]
│   │   ├── logos/                   << LETAKKAN LOGO DI SINI
│   │   ├── audio/
│   │   │   ├── sfx/global/          << SFX follow, share, gift, fever
│   │   │   ├── sfx/paris/           << SFX palang, QRIS, kendaraan
│   │   │   └── alert/               << suara peringatan operator
│   │   ├── backgrounds/paris/       ruko, kampus, rumah-sakit
│   │   ├── vehicles/                paris-{type}-{color}.svg
│   │   ├── chibi/                   body-{variant}-{pose}.svg
│   │   └── props/paris/             palang, booth, kiosk QRIS
│   └── src/
│       ├── App.jsx, main.jsx    [K] routing
│       ├── pages/ControlView.jsx    [A]
│       ├── pages/StageView.jsx      [B]
│       ├── components/control/      [A]
│       ├── components/stage/        [B]
│       ├── utils/alertManager.js    [A]
│       ├── utils/audioManager.js    [B]
│       └── mocks/               [B] server tiruan untuk stage
└── docs/
    ├── ROADMAP.md
    └── handoff/                     engine.md [A], stage.md [B]
```

Daftar nama file yang harus diunduh ada di:

- [client/public/assets/logos/README.md](../client/public/assets/logos/README.md)
- [client/public/assets/audio/README.md](../client/public/assets/audio/README.md)

Cukup taruh file dengan nama persis seperti di daftar. Aplikasi harus tetap jalan jika ada file yang belum tersedia (SFX dilewati, logo diganti teks).

## 4. Cara Kerja Paralel

### 4.1 Pembagian Peran

| | Track A — Engine | Track B — Stage |
| --- | --- | --- |
| AI | Claude | agy |
| Fokus | Server, antrean, TikTok, panel kontrol | Tampilan 9:16, aset, animasi, audio |
| Branch | `track/engine` | `track/stage` |
| Folder kerja | `ssi-live-stage/` | `ssi-live-stage-agy/` |
| Port server / client | 3001 / 5173 | 3002 / 5174 |

Track B diberikan ke agy karena skill `ssi-asset-generator` sudah ada di `.agents/skills/`.

### 4.2 Alur

```text
Tahap 0  Fondasi dan kontrak          (Claude sendirian)
              │
      ┌───────┴────────┐
Tahap 1  A: antrean    B: aset + layout      → Sinkron 1
Tahap 2  A: TikTok     B: animasi + audio    → Sinkron 2
Tahap 3  A: logika     B: visual event       → Sinkron 3
         fever/NPC        + 2 tema lain
      └───────┬────────┘
Tahap 4  Stress test dan siaran perdana
```

Track yang selesai lebih dulu menunggu di titik sinkron, tidak melompat ke tahap berikutnya.

### 4.3 Menyiapkan Dua Folder Kerja

Dijalankan sekali, setelah Tahap 0 di-commit ke `main`:

```bash
git worktree add ../ssi-live-stage-agy -b track/stage
git switch -c track/engine
```

Lalu buka Claude di `ssi-live-stage/` dan agy di `ssi-live-stage-agy/`. Pada masing-masing folder kerja jalankan `npm run setup`, salin `.env.example` menjadi `.env`, dan isi port sesuai tabel 4.1.

Logo dan SFX hasil unduhan sebaiknya ditaruh di `ssi-live-stage-agy/`, lalu di-commit.

### 4.4 Prosedur di Titik Sinkron

1. Kedua AI commit pekerjaannya dan memperbarui file handoff masing-masing.
2. Gabungkan di folder `ssi-live-stage/`:

   ```bash
   git switch main
   git merge track/engine
   git merge track/stage
   ```

3. Jalankan pemeriksaan titik sinkron tersebut. Bug diperbaiki oleh pemilik file, di branch-nya, lalu digabung ulang.
4. Kedua branch mengambil hasil gabungan: `git switch track/engine` lalu `git merge main` di folder Claude, dan `git merge main` di folder agy.

### 4.5 Prompt untuk Memulai

Ganti angka tahap sesuai posisi saat ini.

**Tahap 0 (Claude saja):**

> Baca AGENTS.md dan docs/ROADMAP.md. Kerjakan Tahap 0. Berhenti setelah kriteria selesai terpenuhi.

**Claude, Tahap 1–3:**

> Baca AGENTS.md, docs/ROADMAP.md, dan docs/handoff/stage.md. Kamu Track A (Engine). Kerjakan Tahap 1 bagian A saja. Berhenti di Titik Sinkron 1.

**agy, Tahap 1–3:**

> Baca AGENTS.md, docs/ROADMAP.md, dan docs/handoff/engine.md. Kamu Track B (Stage). Kerjakan Tahap 1 bagian B saja. Berhenti di Titik Sinkron 1.

## 5. Kontrak Antar Track

Untuk Dinapos, kontrak diperluas di [dinapos/kontrak.md](dinapos/kontrak.md).

Kontrak ini membuat kedua track bisa bekerja tanpa saling menunggu. Server adalah **satu-satunya sumber state**. Stage hanya menampilkan dan menganimasikan.

### 5.1 Event Socket

| Event | Arah | Payload |
| --- | --- | --- |
| `state:update` | server → stage, control | Snapshot penuh (5.2). Dikirim saat tersambung dan setiap ada perubahan. |
| `stage:effect` | server → stage | Kejadian sesaat (5.3) |
| `control:setup` | control → server | `{ username, theme, gateMode }` |
| `control:connect` / `control:disconnect` | control → server | kosong |
| `control:simulate` | control → server | `{ kind, value }`, `kind`: `comment`, `gift`, `follow`, `share`, `like` |
| `control:override` | control → server | `{ action, value }`, `action`: `clear_queue`, `set_npc`, `set_mute`, `set_tts`, `set_chat_tts`, `block_user` |
| `alert:operator` | server → control saja | `{ code, message }`, `code`: `disconnect`, `error`, `queue_overload`, `suspicious_chat`. `suspicious_chat` menambah `{ userId, username, text }`. |

Saat tersambung, client menyebutkan perannya: `io({ auth: { role } })` dengan `role` `stage` atau `control`. Bentuk `value` untuk `control:simulate` dan `control:override` dijelaskan di `shared/events.js`.

### 5.2 `state:update`

```json
{
  "setup": { "username": "akun_uji", "theme": "ruko", "gateMode": "manless" },
  "connection": "disconnected",
  "lanes": {
    "regular": {
      "visible": [
        {
          "id": "e1",
          "userId": "u1",
          "username": "budi",
          "avatarUrl": "/api/avatar?u=u1",
          "vehicle": "motor",
          "color": "red",
          "phase": "queued",
          "paid": false,
          "isNpc": false
        }
      ],
      "waiting": 0
    },
    "vvip": { "visible": [], "waiting": 0 }
  },
  "fever": { "active": false, "likes": 0, "target": 500, "endsAt": null },
  "muted": false,
  "npcEnabled": true,
  "ttsEnabled": true,
  "chatTtsEnabled": false,
  "chatCooldownSec": 60
}
```

| Field | Nilai |
| --- | --- |
| `theme` | `ruko`, `kampus`, `rumah-sakit` |
| `gateMode` | `operator`, `manless` |
| `connection` | `disconnected`, `connecting`, `connected`, `reconnecting` |
| `vehicle` | `motor`, `mobil`, `bus`, `vvip` |
| `phase` | `queued`, `at_gate`, `paying`, `exiting` |
| `ttsEnabled` | `true` = TTS menyala. `false` = semua TTS mati, SFX tetap jalan. |
| `chatTtsEnabled` | `true` = teks `chat_walker` dengan `speak: true` boleh dibacakan. Default `false` (opt-in operator). |
| `chatCooldownSec` | Jeda per user antar `chat_walker`, dalam detik (0–600). `0` = tanpa batas. Default dari `rules.chatWalker.perUserCooldownMs` (60). Diubah operator lewat `set_chat_cooldown`. |

`visible` diurutkan dari yang paling dekat gate. Pergantian `phase` dan lamanya diatur server.

### 5.3 `stage:effect`

Bentuk umum: `{ "type": "...", "user": { "username", "avatarUrl" }, "data": {} }`

| `type` | `data` |
| --- | --- |
| `join` | `{ vehicle }` |
| `tip` | `{ coins }` |
| `spotlight` | `{ coins }` |
| `treat` | `{ entryIds }` |
| `batch_treat` | `{ entryIds }` |
| `follow` | `{}` |
| `share` | `{}` |
| `fever_start` / `fever_end` | `{ endsAt }` / `{}` (tanpa `user`) |
| `announcement` | `{ text }` (tanpa `user`) |
| `chat_walker` | `{ text, speak }`. `text` maksimal `rules.chatWalker.maxLength` karakter, sudah disaring. `speak: true` jika lolos filter ketat dan boleh dibacakan TTS (jika `ttsEnabled` dan `chatTtsEnabled`). |

Komentar bebas (bukan `1`/`2`/`3`) menjadi `chat_walker` (juga saat ada kendaraan, `speak` false), dibatasi per user `rules.chatWalker.perUserCooldownMs`. Komentar yang terdeteksi promosi/judol tidak pernah menjadi `chat_walker`; operator menerimanya lewat `alert:operator` `suspicious_chat`. User yang di-`block_user` tidak muncul di stage dan tidak dibacakan (sampai server restart).

### 5.4 HTTP

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/avatar?u={userId}` | Proxy foto profil |
| `GET /api/tts?text={teks}` | Hanya jika Tahap 0 memilih TTS di server |

### 5.5 Mengubah Kontrak

Track yang butuh perubahan menulis usulan di file handoff-nya dan memberi tahu Anda. Setelah disetujui, Claude mengubah `shared/` dan bagian ini di `main`, lalu kedua branch menjalankan `git merge main`.

## 6. Roadmap

Setiap AI hanya mencentang checklist di bagiannya sendiri.

### Tahap 0 — Fondasi dan Kontrak (Claude, tidak paralel)

**Uji risiko** (butuh bantuan Anda: akun yang sedang live dan TikTok LIVE Studio)
- [x] Pasang Node.js LTS dan TikTok LIVE Studio (OBS tidak dipakai).
- [x] **Uji `tiktok-live-connector`:** sambungkan ke akun yang sedang live, cetak event `chat`, `gift`, `follow`, `share`, `like`. Catat nama field asli (username, URL avatar, nilai coin, penanda akhir combo).
- [x] **Uji TTS di TikTok LIVE Studio:** jalankan `node scripts/probe-tts.js`, buka `http://localhost:3999` di Chrome, lalu tangkap window-nya di TikTok LIVE Studio beserta audio desktop. Sumber Link menolak URL lokal.
- [x] Putuskan jalur TTS berdasarkan hasil uji (dipilih: A):
  - A. Web Speech API di Chrome biasa, TikTok LIVE Studio menangkap window Chrome.
  - B. TTS dibuat di server menjadi file audio, diputar di overlay lewat Howler (berjalan di sumber Link, butuh layanan TTS).

**Fondasi**
- [x] Isi `.gitignore` (`node_modules/`, `dist/`, `.env`, `*.log`).
- [x] Inisialisasi `server/` (Express, Socket.io) dan `client/` (React, Vite, Tailwind, React Router), masing-masing dengan `package.json` sendiri. Jangan menimpa `client/public/assets/`.
- [x] Pasang semua dependency kedua track sekarang, supaya `package.json` jarang berubah.
- [x] Route `/stage` dan `/control` berisi halaman kosong.
- [x] Port server dan client dibaca dari `.env`, sertakan `.env.example`.
- [x] Script `npm run dev` dan `npm start` (server menyajikan hasil build).

**Kontrak**
- [x] `shared/products.js`: logo, tema, mode gate, menu komentar, teks TTS, nama SFX, `maxVisible`, durasi layanan, batas coin, target like, durasi fever, jeda idle.
- [x] `shared/events.js`: nama event sesuai bagian 5.
- [x] `shared/fixtures/`: contoh `state:update` dan satu contoh tiap `stage:effect`.
- [x] File handoff kosong: `docs/handoff/engine.md` dan `docs/handoff/stage.md`.
- [x] Commit ke `main`, lalu buat dua folder kerja (4.3).

**Selesai jika:** event asli tampil di terminal, jalur TTS sudah diputuskan, dan `npm run dev` membuka kedua halaman kosong.

---

### Tahap 1

#### A — Core Engine (Claude)

- [x] `queueManager.js`: antrean reguler (FIFO) dan jalur VVIP terpisah.
- [x] Sliding window: kendaraan depan keluar, antrean berikutnya masuk.
- [x] Siklus layanan lewat `phase`: antre → di gate → bayar → keluar.
- [x] Traktir dan traktir batch.
- [x] Anti-duplikat per user.
- [x] Unit test untuk VVIP, traktir, batch, dan duplikat.
- [x] `eventNormalizer.js`: format tunggal `{ type, userId, username, avatarUrl, value }` untuk event asli maupun simulasi.
- [x] Saring username: hapus emoji, potong nama panjang, blokir kata kasar. Dilakukan di server agar tampilan dan TTS sama-sama bersih.
- [x] Kirim `state:update` dan `stage:effect` sesuai kontrak.
- [x] Panel kontrol: form setup (username, tema, mode gate), tombol simulasi (Komentar 1/2/3, Gift Mawar, Gift ≥20, Big Spender, Follow, Share, Boom Like), daftar antrean, status koneksi.

#### B — Aset dan Layout (agy)

Aset dibuat dengan skill `ssi-asset-generator` (palet PARIS: kuning `#FAF50A`, aspal `#1E242B`). Safe zone TikTok: 15% atas untuk logo dan progress bar, 25% bawah dan 15% kanan tidak diisi hal penting.

- [x] Background 1080×1920 tema Ruko.
- [x] Kendaraan: motor, mobil, bus/truk, SUV VVIP, dengan slot lingkaran untuk foto profil dan beberapa varian warna.
- [x] Palang parkir dengan `id="barrier-arm"`, gate reguler, gate VVIP.
- [x] Booth beserta karakter petugas (Operator) dan kiosk QRIS / E-Money (Manless).
- [x] Badge VVIP dan label "LUNAS / DITRAKTIR".
- [x] `mocks/`: server tiruan dari `shared/fixtures/`, aktif dengan `/stage?mock=1`.
- [x] Kanvas 1080×1920 yang menyesuaikan ukuran window.
- [x] Branding permanen: logo PARIS, link landing page SSI, daftar perintah komentar.
- [x] `CharacterAvatar`: foto profil bulat + label username, fallback inisial.
- [x] `VehicleSprite`: kendaraan + avatar di posisi pengendara.
- [x] Tampilkan antrean dari `state:update`, termasuk "+N menunggu".

#### Titik Sinkron 1

- [x] Tombol simulasi di `/control` memunculkan kendaraan yang benar di `/stage`.
- [x] Aturan bagian 2 berlaku (VVIP, traktir, batch).
- [x] State pulih setelah halaman di-refresh.

---

### Tahap 2

#### A — Koneksi TikTok (Claude)

- [x] `tiktokService.js`: connect/disconnect tanpa login berdasarkan username.
- [x] Petakan `chat`, `gift`, `follow`, `share`, `like` ke `eventNormalizer`.
- [x] Gift combo: proses sekali saat combo selesai agar coin tidak terhitung ganda.
- [x] Komentar hanya diterima jika berupa angka menu (toleransi spasi).
- [x] Auto-reconnect dengan jeda bertahap (5, 10, 20, maksimal 60 detik).
- [x] Bedakan pesan error: akun tidak sedang live, username salah, kena rate limit.
- [x] `/api/avatar`: proxy dan cache foto profil (URL TikTok bisa kedaluwarsa).
- [x] `/api/tts` jika jalur B dipilih. (Tidak dibuat: jalur A dipilih di Tahap 0.)
- [x] Simpan log event ke file untuk debugging dan replay.

#### B — Animasi, Spotlight, Audio (agy, tema Ruko)

- [x] Animasi antre, maju, berhenti, bayar, palang naik/turun, keluar.
- [x] Mode Operator: animasi petugas melayani. Mode Manless: animasi tap/scan di kiosk.
- [x] `SpotlightOverlay`: kartu melayang di area atas, tidak meredupkan layar, hilang otomatis ±5 detik.
- [x] Antrean spotlight jika beberapa gift datang bersamaan.
- [x] Animasi tip, traktir, dan konfeti untuk 100+ coin.
- [x] Pemutar SFX (Howler) sesuai daftar file.
- [x] TTS sesuai keputusan Tahap 0, dengan antrean agar suara tidak bertumpuk. Prioritas: VVIP, lalu follow, lalu komentar.
- [x] Batasi antrean TTS, ucapan reguler yang basi dibuang saat ramai.
- [x] Mute mengikuti `muted` dari state.

#### Titik Sinkron 2

- [x] Satu siklus reguler dan satu siklus VVIP berjalan dengan suara, di kedua mode gate.
- [x] Uji live 30 menit dengan akun asli, semua jenis event masuk.
- [x] Koneksi pulih sendiri setelah internet diputus.

---

### Tahap 3

#### A — Logika Event, Idle, Alert (Claude)

- [x] Follow dihitung satu kali per user per sesi.
- [x] Akumulasi like dan Fever Mode **Palang Kilat** (layanan dipercepat). Like selama fever tidak memicu fever bertumpuk.
- [x] NPC muncul jika tidak ada interaksi 30 detik, ditandai `isNpc`. Penonton asli selalu didahulukan.
- [x] Kirim `announcement` bergilir saat idle.
- [x] Ganti tema dan mode gate tanpa restart server.
- [x] Panel kontrol: Clear Queue (dengan konfirmasi), toggle NPC, mute/unmute.
- [x] `alertManager.js`: suara hanya di `/control` saat koneksi putus, error, atau antrean lebih dari 50.
- [x] Komentar bebas saat jalur sepi menjadi `chat_walker`, disaring (judol, promosi, link, kontak, kata kasar). Yang tertahan dikirim ke `/control` sebagai `suspicious_chat`.
- [x] Panel kontrol: toggle TTS dan TTS chat bebas, daftar komentar mencurigakan dengan Block di Stage dan Copy Username.

#### B — Visual Event dan Tema Lain (agy)

- [x] Sambutan follow (member baru) dan notifikasi share.
- [x] `FeverProgressBar` dan efek visual serta SFX Fever Mode.
- [x] Tanda bot pada NPC.
- [x] Bacakan `announcement` lewat TTS.
- [x] Background tema Kampus (nuansa mahasiswa).
- [x] Background tema Rumah Sakit (nuansa tenang, tanpa klakson atau suara keras berlebihan).

Teks pengumuman (minimal 8 variasi per tema) dan config tema ada di `shared/products.js`. agy menulis usulan teksnya di `docs/handoff/stage.md`, Claude memasukkannya saat sinkron.

#### Titik Sinkron 3

- [x] 3 tema × 2 mode (6 kombinasi) tampil benar.
- [x] Follow, share, fever, dan NPC berjalan dari tombol simulasi.
- [x] Setiap alert terdengar di panel kontrol tanpa masuk audio siaran (TikTok LIVE Studio tidak menangkap suara tab panel kontrol).

---

### Tahap 4 — Stress Test dan Siaran Perdana

| Tugas | Pelaksana |
| --- | --- |
| [x] Script simulasi beban: ratusan komentar, gift beruntun, like massal | Claude |
| [ ] Soak test minimal 4 jam, pantau memori server | Claude |
| [x] Overlay stabil di 30 fps atau lebih, pantau memori browser | agy |
| [x] `README.md`: install, menjalankan, setup TikTok LIVE Studio, penanganan masalah | Claude |
| [x] Setup TikTok LIVE Studio: kanvas 1080×1920, sumber Link / window capture, audio | Anda |
| [x] Gladi bersih dengan live privat atau akun uji | Anda |
| [x] Siaran perdana dengan operator memantau panel | Anda |

**Selesai jika:** soak test lolos tanpa crash dan gladi bersih tanpa masalah besar.

## 7. Setelah v1

| Versi | Isi |
| --- | --- |
| v1.1 | Perbaikan dari temuan siaran perdana, penyesuaian tempo dan suara |
| v2 | Dinapos (Truck Cafe, Restoran, Minimarket) |
| v3 | Medieva (Klinik Umum, Gigi, Kecantikan) |

## 8. Risiko

| Risiko | Dampak | Penanganan |
| --- | --- | --- |
| `tiktok-live-connector` tidak resmi, bisa rusak saat TikTok berubah atau kena rate limit | Event tidak masuk | Kunci versi library, alert operator, uji sebelum setiap siaran, NPC tetap jalan |
| Web Speech API tidak bersuara di TikTok LIVE Studio | Siaran tanpa TTS | Diuji di Tahap 0, ada jalur cadangan TTS server |
| Kebijakan TikTok terhadap live tanpa host atau konten otomatis | Jangkauan dibatasi atau live dihentikan | Baca LIVE Community Guidelines terbaru sebelum siaran, awasi siaran perdana, mulai dengan durasi pendek |
| Username atau foto profil tidak pantas | Tampil dan dibacakan di siaran | Filter kata, tombol Clear Queue |
| Lisensi SFX | Klaim hak cipta, audio dibisukan | Pakai SFX berlisensi bebas untuk komersial, catat sumbernya |
| Dua AI mengubah file yang sama atau berbeda tafsir data | Konflik merge, integrasi gagal | Kepemilikan file (bagian 3), kontrak (bagian 5), sinkron tiap tahap |

## 9. Yang Perlu Anda Siapkan

- [ ] Logo PARIS dan logo SSI.
- [ ] File SFX sesuai daftar.
- [ ] URL landing page SSI.
- [ ] Username TikTok untuk uji coba dan siaran.
- [ ] Teks pengumuman khas jika ada (jika tidak, akan dibuatkan draf).
