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

## Butuh dari track lain

- Tidak ada.

## Usulan perubahan kontrak

- Tidak ada.
