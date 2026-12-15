# Handoff Track A — Engine

## Selesai

Tahap 0 selesai: fondasi, kontrak, dan uji risiko.

- TikTok: `node scripts/probe-tiktok.js minedailydose_`. Akun uji harus sedang live. `chat`, `like`, `gift`, `follow`, dan `share` sudah diterima.
- TTS: `node scripts/probe-tts.js`. TikTok LIVE Studio menolak URL lokal sebagai sumber Link, jadi diuji lewat window capture Chrome (jalur A). Suara bahasa Indonesia terdengar di Chrome dan masuk ke meter audio LIVE Studio.
- Keputusan TTS: jalur A (Web Speech API di Chrome biasa). `/api/tts` tidak dibuat.
- `new TikTokLiveConnection(username, {})`: argumen kedua wajib diisi pada versi 2.5.0, tanpa itu langsung crash.

- `npm run setup` memasang dependency server dan client.
- `npm run dev` menjalankan keduanya: `/stage` dan `/control` di port client.
- `npm start` membuild client lalu menyajikannya dari port server.
- Port dibaca dari `.env` di root proyek (salin dari `.env.example`).
- Kontrak ada di `shared/`: `events.js`, `products.js`, `fixtures/`.

Catatan pemakaian untuk Track B:

- `/stage` tampil di Chrome biasa yang ditangkap lewat window capture, bukan sumber Link. Browser menahan audio sampai halaman diklik sekali, jadi sediakan tombol untuk mengaktifkan suara.
- Impor kontrak dengan alias `@shared`, misalnya `import { PARIS } from '@shared/products.js'` dan `import state from '@shared/fixtures/state-update.json'`.
- Socket cukup `io({ auth: { role: ROLES.STAGE } })`. Vite meneruskan `/socket.io` dan `/api` ke server.
- Server belum mengirim `state:update`. Pakai fixtures untuk `/stage?mock=1`.
- `/api/avatar` belum ada (Tahap 2), jadi `avatarUrl` di fixtures akan gagal dimuat. Ini sekaligus menguji fallback inisial.
- NPC memakai `avatarUrl` kosong.
- Nama file kendaraan mengikuti `PARIS.vehicles.*.colors`: motor, mobil, bus masing-masing `red`, `blue`, `green`, `white`, lalu `paris-vvip-gold.svg`.

## Nama Field TikTok (versi 2.5.0)

| Data | Field |
| --- | --- |
| Username | `user.displayId` (`user.uniqueId` tidak ada) |
| Nama tampilan | `user.nickname` |
| ID user | `user.id` |
| URL avatar | `user.avatarThumb.urlList[0]` |
| Isi komentar | `content` |
| Like | `count` (tambahan), `total` (string) |
| Nama gift | `gift.name` |
| Coin per gift | `gift.diamondCount` |
| Jumlah combo | `repeatCount` |
| Akhir combo | `repeatEnd === 1`, berlaku jika `gift.type === 1` |
| ID pesan | `common.msgId` |

- Satu Rose menghasilkan dua event: `repeatEnd` 0 lalu 1. Hitung hanya yang 1.
- Pesan lama bisa terkirim dua kali saat baru tersambung. Server harus membuang `common.msgId` yang sudah pernah diproses.
- `follow` dan `share` berasal dari `WebcastSocialMessage`, dibedakan lewat `common.displayText.key`.

## Tahap 1 bagian A selesai: Core Engine

Cara menguji:

- `npm test --prefix server`: 68 test (antrean, VVIP, traktir, batch, duplikat, normalizer, filter username, state/effect lewat socket sungguhan).
- `npm run dev`, buka `/control`, klik tombol simulasi. Server memancarkan `state:update` dan `stage:effect` sesuai kontrak. Refresh halaman: state langsung pulih dari server.
- Untuk Track B: sambungkan `/stage` dengan `io({ auth: { role: 'stage' } })`. Server mengirim `state:update` saat tersambung dan setiap ada perubahan, `stage:effect` hanya ke stage.

File Track A: `server/queueManager.js`, `eventNormalizer.js`, `usernameFilter.js`, `engine.js`, `simulation.js`, `sockets.js`, dan `client/src/components/control/`.

Perilaku yang perlu diketahui Track B:

- Urutan kirim: `state:update` dulu, baru `stage:effect`. Saat `join`/`spotlight`/`treat` tiba, kendaraannya sudah ada di state (kecuali sudah keluar).
- Satu jalur melayani satu kendaraan: `queued` -> `at_gate` -> `paying` -> `exiting` -> hilang dari `visible`. `visible[0]` adalah kendaraan yang sedang dilayani. Lama tiap phase ada di `PARIS.rules.serviceMs` dan mengikuti `gateMode`.
- Kendaraan `paid: true` (ditraktir) melewati phase `paying`: `at_gate` langsung `exiting`. Kendaraan yang sedang `paying` lalu ditraktir langsung pindah ke `exiting`.
- Effect `treat`/`batch_treat` hanya memuat `entryIds` yang baru berubah menjadi lunas. Layar kosong atau semua sudah lunas: tidak ada effect traktir.
- Gift 1-19: effect `join` (hanya jika belum antre, kendaraan dipilih acak) lalu `tip`. Tidak ada `join` untuk gift VVIP; pengirim baru langsung di jalur `vvip` dengan `vehicle: "vvip"`, `color: "gold"`.
- Gift >=100: effect `spotlight` lalu `batch_treat` (menggantikan `treat`, bukan keduanya).
- `avatarUrl` selalu `/api/avatar?u={userId}` atau kosong (penonton simulasi dan NPC). `/api/avatar` baru ada di Tahap 2, jadi sementara gagal dimuat dan stage harus memakai fallback inisial.
- Username sudah bersih: tanpa emoji, maksimal 15 karakter, kata kasar diganti `Penonton`.
- `fever`, `muted`, `npcEnabled` masih nilai tetap (`active: false`, `likes: 0`, `muted: false`, `npcEnabled: true`) sampai Tahap 3. `control:simulate` `like`, `control:connect`/`disconnect`, dan `control:override` belum diproses server.

Asumsi aturan yang saya ambil (ROADMAP 2.2 kurang tegas, ubah jika tidak sesuai):

- Gift 20+ dari user yang sudah antre di reguler: user pindah ke jalur VVIP dengan kendaraan pilihannya sendiri, dan semua kendaraan di depannya di jalur reguler ditraktir. Jika user sudah di gate (bukan `queued`), ia tidak dipindah dan hanya mendapat spotlight.
- Gift 100+: batch = semua kendaraan yang tampil di layar (kedua jalur) ditambah semua yang di depan pengirim, tanpa pengirim. Yang masih "+N menunggu" tidak ikut ditraktir.
- Event `follow` dan `share` sudah dikirim sebagai effect, tetapi "satu kali per user per sesi" baru di Tahap 3.

Catatan pengujian panel: tombol `+20` dan `+100` di tiap kendaraan reguler yang masih antre mengirim gift atas nama pengirim itu, untuk menguji traktir lewat panel. Tombol komentar selalu memakai penonton tiruan baru, jadi anti-duplikat hanya teruji lewat unit test.

Catatan git: file Track B (`client/public/assets/backgrounds|props|vehicles`, `client/src/mocks/`) muncul sebagai untracked di folder ini. Tidak saya ubah dan tidak saya commit.

## Tahap 2 bagian A selesai: Koneksi TikTok

Cara menguji:

- `npm test --prefix server`: 92 test (service koneksi dengan koneksi palsu, proxy avatar, log event, integrasi engine dan socket).
- `npm run dev`, buka `/control`, isi username di **Setup** lalu **Simpan setup**, tekan **Sambungkan** di kartu **Koneksi TikTok**. Akun harus sedang live. Komentar `1`/`2`/`3`, gift, follow, share, dan like dari live asli masuk ke engine yang sama dengan tombol simulasi, jadi `/stage` bereaksi sama.
- Status koneksi (`state.connection`) berubah `connecting` -> `connected`. Putus jaringan: `reconnecting`, lalu pulih sendiri.
- Alert tampil sebagai teks di `/control` (kartu merah/kuning di atas). Suaranya di Tahap 3 (`alertManager.js`).
- Log event: `logs/events-{username}-{waktu}.log`, satu baris JSON per event (`{ t, type, userId, username, avatarUrl, value }`), hanya komentar angka menu dan event lain. Folder bisa diganti lewat `EVENT_LOG_DIR`. Putar ulang: `node scripts/replay.js logs/events-....log [--realtime]`.

File baru Track A: `server/tiktokService.js`, `eventLog.js`, `avatarProxy.js`, `scripts/replay.js`, `client/src/components/control/TikTokConnect.jsx`, `AlertList.jsx`.

Perilaku yang perlu diketahui:

- Gift combo dihitung sekali saat `repeatEnd === 1`. Pesan dengan `common.msgId` yang sama dibuang.
- Komentar selain angka menu (toleransi spasi di awal/akhir) dibuang di server dan tidak masuk log.
- Reconnect otomatis dengan jeda 5, 10, 20, 40, 60 detik (lalu tetap 60). Jeda kembali ke 5 detik setelah berhasil tersambung.
- Pesan error dibedakan: akun tidak sedang live, username/room tidak ditemukan, rate limit, lainnya. Akun tidak live atau username salah saat **pertama kali** menyambung tidak dicoba ulang (hasilnya sama sampai operator mengubah sesuatu). Rate limit dan galat jaringan dicoba ulang. Setelah pernah tersambung, semua penyebab dicoba ulang.
- `alert:operator` hanya dikirim ke `/control`, tidak pernah ke stage. Pesan yang sama berturut-turut hanya dikirim sekali. `queue_overload` baru di Tahap 3.
- `GET /api/avatar?u={userId}` sudah ada. Foto diambil dari URL TikTok, di-cache 1 jam (maksimal 500 foto, foto lama tetap dipakai jika pengambilan ulang gagal). Gagal = 404, jadi fallback inisial tetap berlaku. `avatarUrl` di `state:update` tidak berubah (tetap `/api/avatar?u=...`).
- Hasil uji manual: akun yang tidak live memberi pesan "tidak sedang live" tanpa retry; username fiktif memberi pesan "Room ... tidak ditemukan". **Belum diuji dengan akun yang sedang live** pada sesi ini, jadi Titik Sinkron 2 (live 30 menit, putus internet) perlu dijalankan Anda.
- `/api/tts` tidak dibuat (jalur A).

Catatan git: file Track B (`client/src/components/stage/`, `client/src/utils/`, `client/src/index.css`) muncul sebagai perubahan/untracked di folder ini. Tidak saya ubah dan tidak saya commit.

## Tahap 3 bagian A selesai: Logika Event, Idle, Alert

Cara menguji:

- `npm test --prefix server`: 113 test. `engineEvents.test.js` baru (follow, fever, NPC/idle, override, ganti tema/gate, `queue_overload`) dengan jam tiruan, jadi 30 detik idle dan 20 detik fever tidak benar-benar ditunggu.
- `npm run dev`, buka `/control` dan `/stage` di tab terpisah. Kartu **Kontrol Siaran** (bar like/fever, toggle NPC, toggle suara siaran, Clear Queue dengan konfirmasi). Kartu **Tes Suara Alert** membunyikan tiga alert tanpa harus memutus koneksi.
- Fever: tombol **Penuhi Like (500)** di Simulasi memicu `fever_start`. 20 detik kemudian `fever_end`.
- Idle: diam 30 detik, NPC masuk dan `announcement` terkirim. Klik apa pun di Simulasi menghentikannya dan hitungan mulai lagi.

Perilaku yang perlu diketahui Track B:

- **Follow**: satu `follow` per `userId` per sesi. Sesi baru dimulai saat operator menekan **Sambungkan** dari kondisi terputus. Penonton simulasi selalu baru, jadi tombol Follow selalu menghasilkan sambutan.
- **Fever**: `state.fever.likes` naik sampai `target`. Saat penuh: `fever.active: true`, `likes` = `target`, `endsAt` = timestamp ms (`Date.now()` server), lalu `state:update` dulu, baru `stage:effect` `fever_start` `{ endsAt }`. Setelah `PARIS.rules.fever.durationMs`: `fever_end`, `active: false`, `likes: 0`, `endsAt: null`. Like selama fever dibuang, jadi tidak ada fever bertumpuk dan bar tidak perlu menampilkan like baru.
- **Palang Kilat**: lama tiap phase dikali `PARIS.rules.fever.serviceMultiplier` (0.4), berlaku mulai phase berikutnya. Phase yang sedang berjalan tetap selesai dengan jadwal lamanya. Tidak ada field baru di state, stage cukup membaca `fever.active` untuk efek visual.
- **NPC**: muncul setelah `PARIS.rules.idle.afterMs` tanpa interaksi nyata, lalu tiap `npcEveryMs`. Komentar selain angka menu dan NPC sendiri tidak dihitung sebagai interaksi. NPC hanya masuk jika jalur reguler kosong, sehingga penonton asli tidak pernah menunggu NPC. NPC **tidak** mengirim `stage:effect` `join` (supaya TTS tidak ramai); stage mengenalinya lewat `isNpc: true` di state. `userId` `npc-{n}`, `avatarUrl` kosong, nama bergilir dari `PARIS.npcNames`.
- **Announcement**: dikirim saat idle dimulai, lalu tiap `announcementEveryMs`, bergilir dari `PARIS.themes[theme].announcements` sesuai tema yang aktif saat itu. Berhenti saat ada interaksi. Toggle NPC mati tidak menghentikan pengumuman.
- **Override** (`control:override`): `clear_queue`, `set_npc`, `set_mute` memengaruhi semua client lewat `state:update` (`muted`, `npcEnabled`). Hanya control yang boleh mengirim. `set_mute` hanya disimpan di state; membisukan suara adalah tugas stage.
- **Ganti tema / mode gate**: `control:setup` sudah berlaku tanpa restart. Antrean tidak dikosongkan. Mode gate baru dipakai mulai phase berikutnya.
- **Alert**: `queue_overload` dikirim sekali saat total antrean (kedua jalur, termasuk "+N menunggu") melebihi `PARIS.rules.queueOverload` (50). Alert baru bisa bunyi lagi setelah antrean turun ke separuh batas. Suara alert hanya di `/control` lewat `client/src/utils/alertManager.js`: memakai `PARIS.alertSfx`, dan jika file belum ada diganti beep bernada beda per jenis alert.
- Test `tiktokService.test.js` ("jeda mengikuti urutan...") kadang gagal di Windows karena `sleep(80)` melawan timer 2-4 ms. Sudah ada sebelum Tahap 3, lolos jika diulang.

File Track A baru/berubah: `server/engine.js`, `queueManager.js`, `sockets.js`, `engineEvents.test.js`, `client/src/utils/alertManager.js`, `client/src/components/control/BroadcastControls.jsx`, `AlertSoundTest.jsx`, `SimulatorPanel.jsx`, `useControlSocket.js`, `client/src/pages/ControlView.jsx`.

## Kontrak diperluas (usulan agy, disetujui pengguna, di `main`)

Commit `4f91a5b` di `main` (sudah di-merge ke branch ini). Berubah: `shared/events.js`, `shared/products.js`, `shared/fixtures/`, ROADMAP bagian 5.

Implementasi di Track A (`npm test --prefix server`: 137 test; panel di `/control`):

- **`chat_walker`**: komentar selain `1/2/3` menjadi `{ type: 'chat_walker', user, data: { text, speak } }`.
  - Dikirim juga saat ada kendaraan di jalur (`data.speak` selalu `false` saat itu; stage menampilkannya di trotoar tanpa TTS). Dibatasi per user: satu `userId` maksimal satu pejalan kaki per `PARIS.rules.chatWalker.perUserCooldownMs` (60 dtk). User lain tidak ditahan.
  - `text` sudah disaring dan dipotong ke `maxLength` (45). `user.avatarUrl` lewat `/api/avatar` seperti biasa.
  - `speak: true` hanya jika teks lolos filter ketat (huruf/angka/tanda baca dasar, tanpa spam huruf, maksimal 4 angka) **dan** kedua jalur kosong **dan** `ttsEnabled` **dan** `chatTtsEnabled` aktif saat effect dikirim. Stage boleh memeriksa ulang dari state.
  - Komentar bebas tidak dihitung sebagai interaksi idle (NPC tetap muncul) dan tidak ditulis ke log event.
  - `displayMs` dan `maxBackgroundWalkers` dipakai stage; server tidak memakainya.
- **`ttsEnabled` / `chatTtsEnabled`** di `state:update`. Default `ttsEnabled: true`, `chatTtsEnabled: false` (opt-in, karena teks bebas dibacakan ke siaran). Diubah lewat `set_tts` dan `set_chat_tts` (nilai harus boolean).
- **Filter** (`server/chatFilter.js`): leetspeak dan spasi/simbol dinormalkan (`g 4 c 0 r` = `gacor`), daftar judol, promosi, dan kata kasar, plus pola URL, `wa.me`/`t.me`, `@mention`, nomor HP, dan `cek bio`. "slot parkir" lolos; yang ditandai hanya `slot88`, `777 slot`, dan sejenisnya. Komentar yang ditandai tidak pernah tampil atau dibacakan.
- **`alert:operator` `suspicious_chat`**: `{ code, message, userId, username, text }`. `text` maksimal 100 karakter. Satu alert per user per `cooldownMs`. Alert ini tidak punya file `.mp3`, jadi `alertManager` memakai beep.
- **`block_user`** (`value`: `userId`): user dikeluarkan dari antrean (jika ada, yang di belakangnya maju) dan semua event berikutnya darinya diabaikan (komentar, gift, follow, share, chat bebas). Like tetap dihitung ke fever. Blacklist hanya di memori server, hilang saat restart, maksimal 5000 user.
- **Panel kontrol**: toggle TTS dan TTS chat bebas, kartu "Komentar Mencurigakan" (Block di Stage, Copy Username), tombol uji "Chat bebas" dan "Chat judol (uji filter)" di Simulasi.

- **Tindak lanjut permintaan Track B (disetujui pengguna):**
  - **Pengumuman:** 8 teks per tema dari `docs/handoff/stage.md` sudah masuk ke `PARIS.themes.*.announcements` (`shared/products.js`).
  - **Akumulasi gift per user (Opsi 1)**, di `QueueManager.gift`: coin diakumulasi per `userId` selama satu sesi (reset saat `connectTikTok` memulai sesi baru, maksimal 5000 user). Akumulasi 1–19 tetap `tip`. Begitu mencapai `vvipMin` (20) sekali per siklus: VVIP + `spotlight` (+ traktir kendaraan di depannya). Satu gift ≥20 selalu `spotlight`. Mencapai `batchMin` (100): Big Spender (`spotlight` + `batch_treat`), akumulasi jadi `total % 100`, status VVIP siklus direset. `spotlight.data.coins` berisi total akumulasi yang tercapai (bukan coin gift terakhir). `tip.data.coins` tetap coin gift itu saja.
  - **`chat_walker`**: dikirim juga saat ada kendaraan (`speak: false`), dibatasi per user `chatWalker.perUserCooldownMs` (60 dtk). User lain tidak ditahan.
  - **Jeda chat bebas bisa diatur di `/control`** (dropdown "Jeda chat bebas per user": tanpa batas, 15/30 dtk, 1/2/5 menit). Kontrak baru: state `chatCooldownSec` (0–600, default 60 dari `perUserCooldownMs`) dan override `set_chat_cooldown` (`value` = detik bulat). Nilai di luar rentang diabaikan. Komentar menu `1`–`3` tidak terkena jeda ini. Stage tidak perlu berubah.
  - Uji: `node --test server/*.test.js` (tes baru di `queueManager.test.js` dan `engineEvents.test.js`).

## Tahap 4 bagian A: Stress Test (berjalan)

Branch: `SSI-tahap4-stress-test-dan-siaran-perdana` (dari `SSI-1291-event-fever-idle-dan-tema`).

- **`scripts/loadtest.js`**: simulasi beban. Berperan sebagai panel kontrol (mengirim `control:simulate`) dan stage tiruan (menerima `state:update`/`stage:effect`), jadi beban sama dengan siaran sungguhan. Bisa mengarah ke server lokal maupun subdomain online lewat `--url`.
  - `node scripts/loadtest.js burst [--url ...] [--stages N]`: 300 komentar, 100 gift beruntun, 2000 like, 1000 event campuran tanpa jeda. Mencetak jumlah state/effect, selang antar `state:update`, alert, dan perubahan memori server.
  - `node scripts/loadtest.js soak --hours 4 [--rate 5] [--sample 60] [--url ...]`: event acak (like 40%, komentar 40%, follow 10%, share 5%, gift 5%) selama durasi tertentu, cetak memori server tiap sampel, lalu vonis LULUS/TIDAK LULUS (tidak ada socket putus dan heap tidak naik >25% setelah pemanasan). Exit code 1 jika tidak lulus.
- **`GET /api/health`** kini menambah `uptimeSec` dan `memory: { rssMB, heapUsedMB }`. `ok: true` tetap ada.
- Hasil awal di mesin pengembangan (server lokal): burst 3400 event tanpa socket putus, rss stabil 70-74 MB; soak 2 menit heap datar 22 MB.
- Soak 4 jam: lihat bagian "Hasil" di bawah setelah selesai.

## Butuh dari track lain

**Track B (agy), Tahap 4, urutan kerja:**

1. `git switch SSI-tahap4-stress-test-dan-siaran-perdana` (atau `git merge` branch itu ke `track/stage`), supaya `scripts/loadtest.js` dan `/api/health` baru tersedia.
2. **Uji 30 fps dan memori browser dengan beban sungguhan, bukan mock.** Jalankan server (`npm run dev`), buka `/stage` (tanpa `?mock=1`) di Chrome, lalu di terminal lain jalankan `node scripts/loadtest.js burst`. Pantau lewat DevTools Performance dan Memory. Ulangi dengan `soak --minutes 30 --rate 8`. Target: minimal 30 fps di puncak beban, tidak ada kenaikan memori terus-menerus (heap Chrome setelah GC kembali ke kisaran awal).
3. **Overlay debug opsional** (`/stage?debug=1`): fps, `performance.memory.usedJSHeapSize`, jumlah effect aktif, panjang antrean TTS/SFX. Membantu operator saat gladi. Boleh dibuat atau dilewati.
4. **Batas dan pembersihan (kemungkinan sumber lag/kebocoran saat banjir event):**
   - Antrean TTS dan SFX diberi batas. Saat banjir, buang yang tertua atau yang prioritas rendah, jangan menumpuk tanpa batas.
   - Effect visual (`chat_walker`, `join`, `tip`, toast follow/share) punya batas jumlah yang tampil bersamaan dan dibersihkan dari state setelah selesai.
   - Semua `setTimeout`/`setInterval`, `requestAnimationFrame`, listener socket, dan node `Audio`/`AudioContext` dibersihkan saat komponen unmount atau effect selesai.
   - Gambar avatar tidak dimuat ulang tiap render. Tidak ada `console.log` di jalur panas.
5. **Perilaku saat socket putus dan tersambung lagi** (server restart, jaringan putus): stage tetap tampil dan pulih sendiri dari `state:update` yang dikirim saat tersambung. Tidak ada effect ganda atau suara tertinggal.
6. **Siap di subdomain online (HTTPS):** socket cukup `io({ auth: { role } })` ke origin yang sama (jangan hard-code `localhost`), semua path aset relatif, dan tombol "Klik sekali untuk aktifkan suara" tetap berfungsi di halaman HTTPS. Uji lewat `npm start` (bukan Vite) karena produksi disajikan dari `client/dist`.
7. Ringkas hasil dan angka ukur (fps, memori awal/akhir) di `docs/handoff/stage.md` dan centang barisnya di roadmap. Berhenti di titik sinkron Tahap 4.

**Pengguna / lingkungan online (SSI):**

- Server online menjalankan server Node di balik reverse proxy (HTTPS + WebSocket untuk `/socket.io`). TikTok LIVE Studio menangkap `/stage` lewat window capture di PC siaran, jadi beban render tetap di PC siaran.
- Uji `node scripts/probe-tiktok.js <akun>` **dari server SSI**. IP datacenter bisa dibatasi TikTok, dan itu tidak terlihat dari uji di laptop.
- Panel kontrol belum punya login. Lihat usulan di bawah sebelum membuka subdomain ke internet.

## Usulan perubahan kontrak

**Pengamanan `/control` untuk server online (butuh persetujuan pengguna, belum dikerjakan):**

- Masalah: peran socket ditentukan klien sendiri (`auth.role`). Siapa pun yang tahu URL subdomain bisa mengaku `control`, lalu menjalankan Clear Queue, memutus TikTok, atau membaca alert. Server sekarang hanya aman karena default `SERVER_HOST=127.0.0.1`.
- Usulan: variabel `CONTROL_TOKEN` di `.env`. Server menolak socket `role: 'control'` yang `auth.token`-nya tidak cocok. Halaman `/control` meminta token sekali (disimpan di `localStorage`). `stage` tetap tanpa token karena hanya menerima data.
- Dampak kontrak: `.env.example` (variabel baru `CONTROL_TOKEN`, dan `SERVER_HOST=0.0.0.0` di balik proxy) dan bentuk `auth` socket menjadi `{ role, token? }`. Track B tidak terdampak (`stage` tidak memakai token). File lain milik Track A.
- Alternatif tanpa ubah kode: Basic Auth di reverse proxy untuk `/control`, tetapi `/socket.io` dipakai bersama stage sehingga tidak bisa dipisah dengan aman. Token lebih kuat.
