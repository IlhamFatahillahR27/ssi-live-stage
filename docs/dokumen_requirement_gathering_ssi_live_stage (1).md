# Requirement Specification: SSI Live Stage (`ssi-live-stage`)

## 1. Ringkasan Proyek

Aplikasi *web-based interactive overlay* untuk siaran **TikTok Live** yang berfungsi sebagai panggung simulasi produk secara *real-time* dan otomatis (tanpa *host* yang berjaga). Penonton dapat berinteraksi langsung melalui komentar, *gift*, *follow*, *share*, dan *like* untuk mencoba simulasi layanan dari produk-produk kantor (**Dinapos**, **PARIS**, **Medieva**, serta produk lain di masa depan).

### Nama Repository

* `ssi-live-stage`

## 2. Format Siaran & Tampilan

* **Platform Target:** TikTok Live (melalui OBS Studio / TikTok LIVE Studio via *Browser Source*).

* **Rasio Layar:** Vertikal **9:16** (*mobile-first*, disesuaikan untuk layar HP penonton TikTok).

* **Mode Showcase:** **Single-Product Showcase**. Operator memilih 1 produk dan 1 tema sebelum memulai siaran. Tidak ada campuran elemen dari produk lain dalam satu sesi Live.

* **Gaya Visual:** **2D Flat / Chibi (*Side-View*)** agar aset mudah dibuat, ringan dirender, dan foto profil bulat TikTok dapat menyatu alami sebagai kepala karakter.

## 3. Katalog Produk, Tema, & Alur Interaksi

Arsitektur dirancang **modular** berbasis konfigurasi agar mudah menambahkan produk atau tema baru di kemudian hari.

### A. Dinapos (Aplikasi POS / Kasir)

* **Opsi Tema:** Truck Cafe, Restoran, Minimarket.

* **Interaksi Komentar:** Penonton mengetik angka sesuai daftar menu dari tema yang sedang aktif (contoh: menu kopi untuk Truck Cafe, paket makanan untuk Restoran, barang belanjaan untuk Minimarket).

* **Efek Gift:**

  * **1 – 19 Coin (Mawar / Gift Kecil):** Pesanan reguler + animasi "Tip Kasir" (*cha-ching*).

  * **> 20 Coin (VIP):** Banner perlakuan khusus + **Antrean Prioritas** + efek **Traktir** (jika pengirim sudah berada di tengah antrean, antrean di depannya otomatis dianggap lunas/selesai).

  * **100+ Coin / Gift Combo (Big Spender):** Efek **"Traktir 1 Kedai/Batch"** — seluruh karakter yang duduk di restoran (atau 1 *batch* antrean kasir di minimarket) bersorak bersama disertai efek konfeti.

### B. PARIS (Parking Management System)

* **Opsi Tema:** Ruko, Kampus, Rumah Sakit.

* **Fokus Skenario:** **Gate Keluar** dengan opsi mode **Petugas Operator** atau **Manless** (pembayaran langsung QRIS / E-Money).

* **Interaksi Komentar:** Penonton mengetik angka untuk memilih jenis kendaraan yang akan keluar (misal: `1` = Motor, `2` = Mobil, `3` = Bus/Truk).

* **Efek Gift:**

  * **Jalur VVIP:** Pemberi *gift* otomatis diarahkan melewati **Gate VVIP** khusus tanpa antre.

  * **Efek Traktir:** Jika pemberi *gift* sudah berada di tengah antrean reguler, kendaraan di depannya otomatis dianggap lunas/ditraktir dan palang terbuka untuk mereka.

### C. Medieva (Aplikasi Klinik)

* **Opsi Tema:** Klinik Umum, Klinik Gigi, Klinik Kecantikan/Estetika.

* **Interaksi Komentar:** Penonton mengetik angka untuk memilih layanan/poli (misal: `1` = Cek Kesehatan, `2` = Konsultasi Dokter, `3` = Tebus Obat di Apotek). Karakter yang masuk lewat komentar dikategorikan sebagai **Pasien Reguler (BPJS)**.

* **Efek Gift:**

  * **Jalur Fast-Track VVIP:** Masuk langsung ke **Ruang VVIP dengan Dokter Pribadi**.

  * **Efek Traktir:** Jika pemberi *gift* sudah berada di tengah antrean reguler, pasien di depannya otomatis ditraktir/selesai.

## 4. Global Events (Berlaku di Semua Produk)

* **Follow:** Penonton otomatis dianggap sebagai **Member** dari produk yang sedang *showcase* dan muncul sambutan khusus member baru.

* **Share:** Muncul notifikasi/sambutan singkat yang relevan sebagai apresiasi telah membagikan siaran.

* **Boom Like (Progress Bar / Fever Mode):** *Like* diakumulasikan ke dalam *Progress Bar* target (misal kelipatan 500 atau 1.000 *likes*). Saat target tercapai, memicu **Fever Mode** selama 15–30 detik (contoh: *Happy Hour* di Dinapos, *Palang Kilat* di PARIS, *Layanan Ekspres* di Medieva) untuk mencegah *spam* visual.

## 5. Mekanisme Rendering Karakter & Spotlight

* **Karakter Avatar:** Setiap penonton direpresentasikan sebagai karakter tubuh 2D dengan **foto profil TikTok mereka sebagai wajah/kepala** beserta label *username* di atasnya.

* **Rotasi Karakter (*Sliding Window*):** Maksimal **1–15 karakter** dirender aktif secara bersamaan dalam 1 *frame* agar performa tetap ringan. Begitu karakter paling depan selesai dilayani dan keluar layar, slot otomatis diisi oleh antrean berikutnya sehingga semua penonton bergantian tampil.

* **Gift Spotlight (*Non-Blocking Overlay*):**

  * Saat ada *gift* masuk, sistem menampilkan lapisan **Spotlight Overlay** khusus (seperti *floating card* / *Picture-in-Picture* di area atas/samping layar) yang menyorot avatar, *username*, dan aksi VVIP pemberi *gift* saat memasuki antrean/jalur VVIP—meskipun sebelumnya ia belum ada di dalam antrean.

  * **Wajib Tidak Menutupi Tampilan Utama:** Overlay *spotlight* bersifat *non-blocking* (tidak meredupkan penuh atau mengambil alih seluruh layar), sehingga aktivitas utama di *stage* (antrean, kasir, *gate* parkir, atau ruang klinik) tetap terlihat jelas berjalan di layar utama.

## 6. Audio, Idle State, & Branding Permanen

Karena siaran berjalan otomatis tanpa *host* yang berjaga (*hostless*):

* **Audio Live (Aktif Penuh):**

  * **Text-to-Speech (TTS):** Menyebutkan nama penonton, status member, pesanan/layanan, dan aksi VVIP secara otomatis (Bahasa Indonesia).

  * **Sound Effects (SFX):** Efek suara kontekstual (mesin kasir, palang parkir, bel antrean klinik, sorakan *Big Spender*).

* **Idle State (Saat Komentar Sepi):**

  * Memunculkan **NPC/Bot** secara berkala agar layar tetap hidup dan tidak terdeteksi sebagai siaran statis oleh TikTok.

  * Memutar pengumuman suara otomatis bergaya *roleplay* (mengajak mampir ke kedai, parkir, atau klinik—bukan *hard-selling* fitur).

* **Elemen Branding Permanen di Layar:**

  1. Logo Produk (Dinapos / PARIS / Medieva).

  2. Link Landing Page SSI.

  3. Daftar Perintah Komentar (sesuai produk & tema aktif).

## 7. Panel Kontrol Operator (Dashboard Terpisah)

Dibuka di browser terpisah (tidak tampil di layar Live) dengan fitur:

1. **Setup Awal:** Input *username* TikTok, pilih Produk, pilih Tema (dan mode Gate untuk PARIS), serta tombol **Connect / Disconnect**.

2. **Mode Simulasi (*Testing* Tanpa Live):** Tombol *dummy* untuk memicu *event* secara manual (*Simulasi Komentar*, *Gift Mawar*, *Gift > 20 Coin*, *Big Spender*, *Follow*, *Share*, dan *Boom Like*).

3. **Kontrol Darurat (*Live Override*) & Alert Operator:**

   * Tombol *Clear Queue* (reset antrean jika macet), *Toggle* NPC/Bot (ON/OFF), dan *Mute/Unmute* audio Live.

   * **Private Operator Audio Alert:** Suara peringatan khusus yang hanya berbunyi di halaman Panel Kontrol (tidak masuk ke audio siaran Live) apabila koneksi TikTok terputus, *error*, atau antrean mengalami penumpukan ekstrem agar operator bisa segera melakukan mitigasi.

## 8. Tech Stack & Arsitektur (Final)

| Lapisan | Teknologi | Fungsi Utama |
| ----- | ----- | ----- |
| **Backend** | Node.js + Express | Menjalankan server lokal & menyajikan hasil *build* React. |
| **TikTok Connector** | `tiktok-live-connector` | Menangkap *event* `chat`, `gift`, `follow`, `share`, `like` secara *real-time* (mode **Read-Only / tanpa login** agar aman untuk akun). |
| **Real-time Bridge** | Socket.io | Menghubungkan Backend ↔ Overlay Live ↔ Panel Kontrol Operator (dengan *auto-reconnect*). |
| **Frontend** | React (Vite) + Tailwind CSS | Membangun UI Overlay 9:16 dan Dashboard Operator secara modular. |
| **Animasi** | Framer Motion / GSAP + `canvas-confetti` | Animasi karakter 2D, transisi *Spotlight Overlay*, dan efek sorakan. |
| **Audio** | Web Speech API (TTS) + Howler.js (SFX) | Manajemen suara otomatis dan *private alert* operator. |

### Struktur Folder Proyek (Modular)

```text
ssi-live-stage/
├── server/
│   ├── index.js                 # Express + Socket.io server (serve build React di production)
│   ├── tiktokService.js         # Koneksi tiktok-live-connector (Read-Only) & jeda auto-reconnect
│   └── queueManager.js          # Logika antrean reguler, prioritas, traktir, & sliding window (max 15)
├── client/                      # React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── config/
│   │   │   └── products.js      # Definisi Dinapos, PARIS, Medieva + tema & menu
│   │   ├── pages/
│   │   │   ├── StageView.jsx    # Layar utama 9:16 (Browser Source TikTok Live)
│   │   │   └── ControlView.jsx  # Panel Kontrol Operator + Private Audio Alert
│   │   ├── components/
│   │   │   ├── CharacterAvatar.jsx
│   │   │   ├── SpotlightOverlay.jsx
│   │   │   ├── FeverProgressBar.jsx
│   │   │   └── stages/
│   │   │       ├── DinaposStage.jsx
│   │   │       ├── ParisStage.jsx
│   │   │       └── MedievaStage.jsx
│   │   └── utils/
│   │       └── audioManager.js  # TTS & SFX handler
└── REQUIREMENTS.md
```

## 9. Rencana Pengembangan Bertahap (Roadmap)

1. **Fase 1 (Core Engine):** Setup Node.js (Express + Socket.io) + React (Vite), sistem antrean (*sliding window* max 15 + *priority queue*), dan Panel Kontrol dengan Mode Simulasi.

2. **Fase 2 (MVP Produk Pertama):** Implementasi visual 2D + audio (TTS/SFX) + *Spotlight Overlay* (*non-blocking*) untuk 1 produk terlebih dahulu (misal **Dinapos** — tema Truck Cafe) sebagai acuan standar.

3. **Fase 3 (Ekspansi Produk & Tema):** Implementasi **PARIS** (3 tema + mode Operator/Manless) dan **Medieva** (3 tema + jalur BPJS/VVIP).

4. **Fase 4 (Polish & Stress Test):** Uji coba *Boom Like* (*Fever Mode*), *Idle State* (NPC/Bot), *Private Operator Alert*, dan simulasi *load* tinggi sebelum siaran perdana.