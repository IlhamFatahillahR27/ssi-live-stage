# Handoff Track A — Engine

## Selesai

Tahap 0, fondasi dan kontrak. Uji risiko belum tuntas:

- TikTok: `node scripts/probe-tiktok.js minedailydose_`. Akun uji harus sedang live. Percobaan pertama ditolak karena akun offline.
- TTS: `node scripts/probe-tts.js`, lalu tambahkan `http://localhost:3999` sebagai sumber Link di TikTok LIVE Studio (OBS tidak dipakai).
- `new TikTokLiveConnection(username, {})`: argumen kedua wajib diisi pada versi 2.5.0, tanpa itu langsung crash.

- `npm run setup` memasang dependency server dan client.
- `npm run dev` menjalankan keduanya: `/stage` dan `/control` di port client.
- `npm start` membuild client lalu menyajikannya dari port server.
- Port dibaca dari `.env` di root proyek (salin dari `.env.example`).
- Kontrak ada di `shared/`: `events.js`, `products.js`, `fixtures/`.

Catatan pemakaian untuk Track B:

- Impor kontrak dengan alias `@shared`, misalnya `import { PARIS } from '@shared/products.js'` dan `import state from '@shared/fixtures/state-update.json'`.
- Socket cukup `io({ auth: { role: ROLES.STAGE } })`. Vite meneruskan `/socket.io` dan `/api` ke server.
- Server belum mengirim `state:update`. Pakai fixtures untuk `/stage?mock=1`.
- `/api/avatar` belum ada (Tahap 2), jadi `avatarUrl` di fixtures akan gagal dimuat. Ini sekaligus menguji fallback inisial.
- NPC memakai `avatarUrl` kosong.
- Nama file kendaraan mengikuti `PARIS.vehicles.*.colors`: motor, mobil, bus masing-masing `red`, `blue`, `green`, `white`, lalu `paris-vvip-gold.svg`.

## Butuh dari track lain

- Tidak ada.

## Usulan perubahan kontrak

- Tidak ada.
