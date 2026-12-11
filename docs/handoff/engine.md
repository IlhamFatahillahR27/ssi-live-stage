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

## Butuh dari track lain

- Tidak ada.

## Usulan perubahan kontrak

- Tidak ada.
