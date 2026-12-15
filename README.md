# SSI Live Stage

Overlay siaran TikTok LIVE tanpa host: penonton mengetik `1`, `2`, atau `3` di komentar untuk memanggil kendaraan ke gerbang parkir (produk **PARIS**), memberi gift untuk jalur VVIP, dan menekan like untuk mengisi Palang Kilat. Server membaca event TikTok, mengolahnya menjadi state dan effect, lalu halaman stage menampilkannya dan TikTok LIVE Studio menangkap halaman itu.

Rencana kerja dan kontrak data ada di [docs/ROADMAP.md](docs/ROADMAP.md). Aturan kerja dua AI ada di [AGENTS.md](AGENTS.md).

## Isi

- [Prasyarat](#prasyarat)
- [Install](#install)
- [Menjalankan](#menjalankan)
- [Halaman](#halaman)
- [Setup TikTok LIVE Studio](#setup-tiktok-live-studio)
- [Alur siaran](#alur-siaran)
- [Menjalankan di server online](#menjalankan-di-server-online)
- [Pengujian](#pengujian)
- [Penanganan masalah](#penanganan-masalah)

## Prasyarat

- Node.js 22.12 atau lebih baru.
- Google Chrome (halaman stage dirender dan dibunyikan oleh Chrome).
- TikTok LIVE Studio di PC siaran (Windows).
- Akun TikTok yang akan live. Untuk uji coba, pakai akun uji yang sedang live (privat).

## Install

```bash
npm run setup
cp .env.example .env
```

`npm run setup` memasang dependency `server/` dan `client/`. Edit `.env` jika port bentrok:

| Variabel | Default | Fungsi |
| --- | --- | --- |
| `SERVER_PORT` | `3001` | Port server (Express + Socket.IO). |
| `CLIENT_PORT` | `5173` | Port Vite saat `npm run dev`. |
| `SERVER_HOST` | `127.0.0.1` | Alamat yang didengar server. Panel kontrol belum memakai login, jadi biarkan `127.0.0.1` kecuali server berada di balik reverse proxy (lihat [server online](#menjalankan-di-server-online)). |
| `EVENT_LOG_DIR` | `logs/` | Folder log event TikTok untuk debugging dan replay. |

## Menjalankan

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server (auto-restart) dan Vite sekaligus. Untuk pengembangan. Halaman di `http://localhost:5173`. |
| `npm start` | Build client lalu sajikan dari server. Untuk siaran. Halaman di `http://localhost:3001`. |
| `npm test` | Test server. |

Untuk siaran, pakai `npm start`: lebih ringan daripada Vite dan sama dengan yang berjalan di server online.

## Halaman

| Alamat | Dipakai oleh | Isi |
| --- | --- | --- |
| `/stage` | TikTok LIVE Studio | Overlay siaran. Ditangkap lewat window capture. |
| `/stage?panel=header` | TikTok LIVE Studio | Panel header (progres like/Fever, label tema) sebagai sumber terpisah. |
| `/stage?mock=1` | Pengembangan | Stage dengan data tiruan dan panel uji, tanpa server. |
| `/control` | Operator | Panel kontrol: setup, sambung TikTok, simulasi, override, alert. |

Buka `/control` di jendela atau profil Chrome **terpisah** dari `/stage`. Alert operator berbunyi di panel kontrol dan tidak boleh masuk audio siaran.

## Setup TikTok LIVE Studio

1. Di panel `/control`, isi username TikTok yang live, pilih tema dan mode gerbang, lalu klik **Simpan setup**.
2. Buka `/stage` di jendela Chrome sendiri (bukan tab di jendela panel kontrol). Klik tombol **Klik sekali untuk aktifkan suara siaran** satu kali. Browser menahan audio sampai ada klik.
3. Di TikTok LIVE Studio, atur kanvas ke **1080×1920** (potret).
4. Tambahkan sumber **Window capture** yang menangkap jendela Chrome `/stage`. Sumber **Link** menolak URL lokal; untuk server online di subdomain HTTPS, Link boleh dicoba tetapi belum diuji, dan audio TTS/SFX tetap harus ditangkap sebagai audio desktop.
5. Aktifkan **audio desktop** supaya suara Chrome (SFX dan TTS) ikut siaran. Pastikan jendela panel kontrol tidak ikut tertangkap (audionya tidak boleh masuk siaran).
6. Opsional: tambahkan `/stage?panel=header` sebagai sumber kedua untuk panel header.
7. Uji suara sebelum live: `node scripts/probe-tts.js`, buka `http://localhost:3999` di Chrome, tangkap jendelanya, dan pastikan meter audio LIVE Studio bergerak.

Jendela Chrome `/stage` jangan diminimalkan atau ditutup selama siaran. Jendela yang di-minimize bisa berhenti merender.

## Alur siaran

1. Jalankan `npm start`.
2. Buka `/control`, isi setup, buka `/stage` di Chrome terpisah dan aktifkan suara.
3. Mulai live di TikTok LIVE Studio.
4. Di `/control`, klik **Sambungkan** setelah live berjalan. Status menjadi `connected`. Akun harus sedang live, kalau tidak koneksi gagal dan panel menampilkan alert.
5. Pantau panel: alert koneksi, antrean menumpuk, dan komentar mencurigakan. Tombol **Clear Queue** mengosongkan antrean, **Block di Stage** mengeluarkan user.
6. Akhiri siaran: klik **Putuskan** di panel, lalu hentikan live di TikTok LIVE Studio.

Setiap sesi tersambung menulis log event ke `logs/events-<username>-<waktu>.log` untuk debugging.

## Menjalankan di server online

Server Node dan halaman stage bisa dijalankan di server SSI di balik subdomain. LIVE Studio tetap menangkap `/stage` di PC siaran, jadi render dan audio tetap berlangsung di PC siaran.

- Jalankan `npm start` sebagai service (systemd, pm2, atau sejenisnya) dengan `SERVER_HOST=127.0.0.1` dan reverse proxy (nginx/Caddy) yang meneruskan HTTPS ke `SERVER_PORT`.
- Proxy wajib meneruskan **WebSocket** untuk `/socket.io/` (`Upgrade` dan `Connection`) dan tidak memotong koneksi diam (perpanjang `proxy_read_timeout` untuk siaran panjang).
- Socket dan aset memakai origin yang sama, jadi tidak ada URL yang perlu diubah di client.
- **Keamanan:** panel kontrol belum memakai login. Siapa pun yang bisa membuka subdomain bisa memakai `/control`. Jangan buka ke internet sebelum ada pengamanan (usulan token ada di [docs/handoff/engine.md](docs/handoff/engine.md)), atau batasi akses di proxy (VPN, daftar IP, atau Basic Auth di level proxy untuk seluruh situs).
- Uji sambungan TikTok **dari server itu**: `node scripts/probe-tiktok.js <username>` (akun harus sedang live). IP server bisa diperlakukan berbeda oleh TikTok dibanding IP rumah/kantor.

## Pengujian

```bash
npm test                                   # test server
node scripts/probe-tiktok.js <username>    # cek event TikTok asli masuk (akun harus live)
node scripts/probe-tts.js                  # cek TTS terdengar di LIVE Studio
node scripts/replay.js logs/<file>.log     # putar ulang log event ke engine
```

**Simulasi beban** (`scripts/loadtest.js`) mengirim event palsu lewat socket seperti panel kontrol dan memantau memori server lewat `GET /api/health`:

```bash
node scripts/loadtest.js burst                                   # banjir komentar, gift beruntun, like massal
node scripts/loadtest.js soak --hours 4                          # uji ketahanan 4 jam, vonis LULUS/TIDAK LULUS
node scripts/loadtest.js soak --minutes 30 --rate 8 --stages 2   # lebih singkat dan lebih padat
node scripts/loadtest.js burst --url https://<subdomain>         # ke server online
```

Soak dinyatakan lulus jika tidak ada socket yang terputus dan heap server tidak naik lebih dari 25% setelah pemanasan. Jalankan di mesin yang sama dengan yang dipakai siaran, dengan Chrome `/stage` dan TikTok LIVE Studio terbuka, supaya beban nyata terukur.

## Penanganan masalah

| Gejala | Penyebab umum | Tindakan |
| --- | --- | --- |
| Tidak ada suara di siaran | Chrome belum diklik sekali, audio desktop belum aktif di LIVE Studio, atau TTS dimatikan | Klik tombol aktifkan suara di `/stage`, cek meter audio LIVE Studio, cek toggle TTS di panel |
| Tidak ada suara bahasa Indonesia | Voice Indonesia tidak terpasang di Windows | Pasang voice bahasa Indonesia di Pengaturan Windows (Speech) lalu muat ulang `/stage` |
| Sumber Link menolak alamat | Link menolak URL lokal | Pakai window capture Chrome |
| Koneksi TikTok gagal | Akun tidak sedang live, username salah, atau kena batas permintaan | Pastikan live berjalan, cek penulisan username (tanpa spasi, `@` boleh), tunggu beberapa menit lalu sambungkan lagi |
| Status `reconnecting` berulang | Jaringan putus atau TikTok membatasi koneksi | Tunggu pemulihan otomatis. Jika berlanjut, putuskan lalu sambungkan ulang. NPC tetap jalan selama koneksi terputus |
| Event tidak masuk setelah update TikTok | `tiktok-live-connector` tidak resmi dan bisa rusak saat TikTok berubah | Jalankan `node scripts/probe-tiktok.js <username>` sebelum siaran. Versi library dikunci di `server/package.json` |
| Antrean menumpuk | Terlalu banyak penonton antre | Klik **Clear Queue**. Alert muncul saat antrean melewati batas |
| Komentar judol atau promosi muncul di panel | Filter menandainya (tidak tampil di stage) | Klik **Block di Stage** untuk user itu |
| Halaman kosong saat `npm start` | Build client gagal | Jalankan `npm run build` dan baca pesan error |
| `Server gagal jalan di port ...` | Port dipakai program lain | Ubah `SERVER_PORT` di `.env` |
| Stage macet atau tertinggal | Chrome minimize, atau PC kekurangan CPU/GPU | Jaga jendela `/stage` tetap tampil, tutup program berat, cek `fps` dan memori di DevTools |
| Panel kontrol tidak bisa diakses dari komputer lain | `SERVER_HOST` default `127.0.0.1` | Disengaja. Lihat [server online](#menjalankan-di-server-online) |

Server memantau dirinya lewat `GET /api/health` (`ok`, `uptimeSec`, `memory.rssMB`, `memory.heapUsedMB`).
