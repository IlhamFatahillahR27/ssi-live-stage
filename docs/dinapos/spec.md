# Spec Dinapos v2

Dokumen aturan main produk Dinapos untuk SSI Live Stage. Setara dengan bagian 2 [roadmap PARIS](../ROADMAP.md), tetapi mencakup tiga tema dengan dua model alur. Dokumen ini menggantikan bagian Dinapos di [dokumen requirement lama](<../dokumen_requirement_gathering_ssi_live_stage (1).md>) jika ada perbedaan.

Dokumen pendamping: [menu.md](menu.md) (isi menu, diisi pengguna). Dokumen yang menyusul: `kontrak.md`, `roadmap.md`, `aset.md`.

Semua angka di dokumen ini adalah **default**. Seluruhnya disimpan di config (`shared/products.js`), bukan ditulis di kode.

## 1. Cakupan

| Hal | Keputusan |
| --- | --- |
| Produk | Dinapos |
| Tema | Truck Cafe, Restoran, Minimarket |
| Urutan rilis | Bertahap: Truck Cafe, lalu Restoran, lalu Minimarket |
| Model alur | **Dine-in** (Truck Cafe dan Restoran, skin berbeda) dan **Kasir** (Minimarket) |
| Format layar | Kanvas TikTok 1080×1920. Seperti PARIS, `/stage` merender **Panel Game 1080×1280** (2/3 tinggi) dan `/stage?panel=header` merender panel header (progres like/Happy Hour, label tema) sebagai sumber terpisah. Latar dunia lebih luas dari Panel Game, kamera menggeser dan zoom |
| Aset visual | SVG/WebP dibuat dengan skill `ssi-asset-generator`, palet Dinapos (hijau `#0E9347`, oranye `#FF9100`) |
| Kode | PARIS digeneralisasi bertahap dengan tes regresi. Kontrak generik untuk tiga model alur (jalur, dine-in, klinik), hanya dine-in dan kasir yang dibangun sekarang |
| Di luar cakupan | Medieva, pembayaran sungguhan, harga dan total belanja yang dihitung sistem |

## 2. Model Alur

### 2.1 Dine-in (Truck Cafe dan Restoran)

Pemandangan: truk (atau konter restoran) menghadap samping di bagian depan, kasir terlihat. Pelanggan antre di depannya. Di belakang truk dan antrean ada area makan berisi banyak meja dan kursi. Tamu VVIP masuk ruang VVIP terpisah.

Perbedaan tema hanya visual dan teks:

| | Truck Cafe | Restoran |
| --- | --- | --- |
| Nuansa | Truk kopi, meja outdoor, hangat | Restoran berkelas, interior elegan |
| Menu | Minuman dan camilan | Paket makanan |
| Teks pengumuman dan TTS | Gaya santai | Gaya sopan dan berkelas |

Tahapan pelanggan dine-in:

| # | Tahap | Keterangan |
| --- | --- | --- |
| 1 | Antre di kasir | Antrean reguler, FIFO, tampil maksimal 6 (sisanya "+N menunggu") |
| 2 | Di kasir | Pesanan diterima kasir (`at_counter`) |
| 3 | Bayar | Tap/scan di kasir. Dilewati jika ditraktir |
| 4 | Menunggu kursi | Hanya jika kursi penuh atau belum bersih. Menunggu di dekat truk (area tunggu) |
| 5 | Jalan ke kursi | Menempati kursi kosong |
| 6 | Disajikan | Pramusaji mengantar makanan ke kursi |
| 7 | Makan | Bersantai di kursi, bisa berkomentar |
| 8 | Bubar | Seluruh batch pergi bersama, pramusaji membersihkan meja |

### 2.2 Takeaway (Truck Cafe dan Restoran)

Pelanggan memilih takeaway lewat komentar (bagian 3.1). Tahapannya lebih pendek:

| # | Tahap |
| --- | --- |
| 1 | Antre di kasir (satu antrean yang sama dengan dine-in) |
| 2 | Di kasir |
| 3 | Bayar (dilewati jika ditraktir) |
| 4 | Serah terima: kasir menyerahkan kantong |
| 5 | Pergi sambil menjinjing kantong |

Takeaway tidak memakai kursi, pramusaji, atau batch. Takeaway ikut bersorak saat Big Spender dan tidak ikut tur spotlight batch.

### 2.3 Minimarket

Tanpa kursi dan tanpa batch. Satu kasir reguler dan satu kasir express VVIP. Semua pelanggan membawa belanjaan pulang.

| # | Tahap |
| --- | --- |
| 1 | Antre di kasir reguler dengan keranjang |
| 2 | Di kasir (scan barang) |
| 3 | Bayar (dilewati jika ditraktir) |
| 4 | Pergi membawa belanjaan |

Di Minimarket, "batch" untuk keperluan Big Spender berarti seluruh pelanggan yang tampil di antrean kasir. Kata `bungkus` pada komentar diabaikan (semua sudah dibawa pulang), jadi `2` dan `2 bungkus` sama-sama pesan menu 2.

## 3. Komentar dan Menu

### 3.1 Format komentar

| Komentar | Arti |
| --- | --- |
| `{n}` (misalnya `13`) | Pesan menu bernomor `n`, **dine-in** |
| `{n} {kata}` (misalnya `13 bungkus`) | Pesan menu bernomor `n`, **takeaway** |

- `n` adalah **nomor permanen** menu di [menu.md](menu.md), bukan posisi di layar. Rentangnya 1 sampai jumlah menu tema (Truck Cafe 1–16, Restoran 1–23, Minimarket 1–10). Menu yang belum tampil di layar tetap bisa dipesan lewat nomornya.
- Kata takeaway yang diterima (tidak peka huruf besar-kecil): `bungkus`, `take`, `takeaway`, `tw`. Spasi di antara angka dan kata boleh tidak ada (`13bungkus`).
- Spasi di awal dan akhir ditoleransi.
- Angka di luar rentang menu tema (misalnya `40`) diperlakukan sebagai komentar bebas (bagian 8).
- Daftar perintah di layar (branding permanen) menampilkan 5 menu yang sedang tampil dengan nomor aslinya, petunjuk "menu lain, ketik nomornya", dan petunjuk "tambah `bungkus` untuk takeaway". Di Minimarket petunjuk takeaway tidak ditampilkan.

### 3.2 Satu pesanan aktif per pengguna

Satu pengguna hanya punya satu pesanan aktif, dari komentar sampai pelanggan pergi (bubar atau pergi dari kasir). Komentar angka berikutnya selama itu **diabaikan**, termasuk dari pengguna yang sudah duduk (penonton duduk tidak bisa pesan ulang). Setelah pelanggan pergi, pengguna boleh memesan lagi.

### 3.3 Menu berputar

- Daftar menu lengkap per tema ada di [menu.md](menu.md): Truck Cafe 16, Restoran 23, Minimarket 10 (maksimal 10). Tiap menu punya **nomor permanen** yang tidak berubah saat menu berputar.
- Di layar tampil **5 menu** dengan nomor aslinya (misalnya 3, 5, 8, 10, 13). Yang berputar hanya **menu yang ditampilkan**, bukan nomornya. Penonton boleh mengetik nomor mana pun, termasuk yang belum tampil. Karena nomor permanen, tidak ada risiko salah makna saat pergantian dan tidak perlu penguncian atau masa toleransi.
- **Komposisi per kategori:** 5 slot dibagi menurut kategori (default Truck Cafe dan Restoran: 2 Makanan, 1 Snack, 2 Minuman. Minimarket: 2 Sembako, 1 Snack, 2 Minuman). Tiap kategori punya penunjuk sendiri yang maju sebanyak jumlah slotnya setiap pergantian, lalu kembali ke awal setelah habis. Dengan begitu semua menu bergiliran tampil dan layar selalu bervariasi. Menu di layar diurutkan menurut nomor.
- **Interval** pergantian 3 menit (default, diatur operator). Pergantian boleh terjadi kapan saja, dengan animasi menggulir pada daftar perintah.
- Operator bisa memaksa pergantian dengan tombol **Ganti menu sekarang**.
- Pengguna yang masuk tanpa memilih menu (lewat gift) mendapat menu acak dari 5 menu yang sedang tampil. Mode dine-in (bagian 5.1 dan 5.2).

## 4. Siklus Batch Dine-in

Hanya berlaku untuk dine-in (Truck Cafe dan Restoran).

### 4.1 Konsep

- **Kapasitas kursi** diatur operator. Default 8, rentang 4–12. Perubahan berlaku mulai batch berikutnya.
- **Batch** = kumpulan pelanggan yang sedang menempati kursi. Kursi bergulir: pelanggan yang selesai bayar menempati kursi kosong, tanpa menunggu batch terisi penuh.
- Pelanggan yang sudah bayar tetapi belum kebagian kursi menunggu di **area tunggu** (maksimal 4 tampil, aturan penuh di bagian 4.3).
- Antrean di kasir terus berjalan saat batch sedang makan.

### 4.2 Kapan batch bubar

Batch bubar jika salah satu terpenuhi:

1. **Penuh dan selesai makan.** Semua kursi terisi dan semua penghuni sudah disajikan, lalu waktu makan (default 15 detik, diatur operator) habis.
2. **Batas santai habis.** Antrean di kasir kosong dan kursi belum penuh. Setelah batas santai maksimum (default 60 detik, diatur operator) sejak pelanggan terakhir duduk atau disajikan, batch bubar. Selama batas belum habis penghuni boleh bersantai dan berkomentar.
3. **Big Spender.** Batch langsung bubar (bagian 5.4).
4. **Operator menekan Clear Queue.**

Saat bubar, seluruh penghuni berdiri dan keluar bersama, lalu pramusaji membersihkan meja (default 4 detik). Kursi baru terisi lagi setelah bersih.

### 4.3 Pembatas

- Area tunggu penuh (4 pelanggan): kasir berhenti memanggil pelanggan berikutnya sampai ada yang duduk. Takeaway yang antre di belakang ikut menunggu karena antrean FIFO (asumsi, lihat bagian 11).
- Pelanggan di area tunggu tidak bisa disalip (bagian 5.1).

### 4.4 Pramusaji

Ada satu pramusaji reguler yang mengantar makanan ke tiap penghuni baru (default 1,5 detik per kursi, berurutan) dan membersihkan meja setelah bubar. Pramusaji yang sama muncul di Truck Cafe dan Restoran. Ruang VVIP punya pelayan sendiri.

## 5. Gift

Satu aturan akumulasi dipakai bersama PARIS: coin dari satu pengguna **diakumulasi selama satu sesi live**, berjenjang per siklus 100 coin. Akumulasi mencapai 20 memicu VVIP (sekali per siklus). Mencapai 100 memicu Big Spender, lalu akumulasi menjadi `total % 100` dan status VVIP siklus direset. Combo dihitung dari total coin saat combo selesai (`coin per gift × jumlah`).

### 5.1 Gift 1–19 coin: tip dan salip

- **Tip kasir:** animasi tip dan efek suara cha-ching, disertai ucapan terima kasih.
- **Salip:** pengirim naik **1 posisi per coin dari gift itu** (bukan dari akumulasi) di antrean kasir.
  - Pelanggan yang sedang di kasir (dan tahap sesudahnya) tidak bisa dilewati. Pengirim berhenti tepat di belakangnya.
  - Pelanggan di area tunggu tidak bisa disalip dan tidak ikut dihitung.
  - Tanpa batas maksimum salip per gift (default, bisa diberi batas lewat config `overtakeMaxPerGift`).
  - Salip memakai hitungan per gift. Gift yang membuat akumulasi menembus 20 menjadi VVIP (5.2), bukan salip.
- Pengirim yang **belum antre** otomatis masuk di belakang antrean dengan menu acak (dine-in), lalu langsung menyalip sebanyak coin giftnya.
- Pengirim yang sudah dilayani di kasir atau sudah lebih jauh (bayar, area tunggu, duduk, VVIP) hanya mendapat tip, tanpa salip.

### 5.2 Gift 20–99 coin (VVIP)

- Pengirim dipindah ke **ruang VVIP**: Truck Cafe dan Restoran memakai ruang VVIP khusus, Minimarket memakai kasir express.
- Tampil di Spotlight (kartu melayang di atas, ±5 detik, tidak menutupi layar utama).
- Dilayani langsung tanpa antre. Dianggap lunas. Pelayan VVIP mengantar makanan (dine-in), lalu tamu pergi setelah ±15 detik. Tamu VVIP tidak ikut batch reguler.
- Kapasitas ruang VVIP 2 tamu. Tamu berikutnya "+N menunggu".
- **Tidak ada traktir** untuk pelanggan di depannya (berbeda dari PARIS), karena salip sudah berlaku per coin.
- Pengirim yang sudah di kasir atau sudah lebih jauh dari antrean tidak dipindah dan hanya mendapat Spotlight.
- Pengirim yang pesanannya sudah dipilih tetap membawa pesanan itu. Pengirim tanpa pesanan mendapat menu acak.

### 5.3 Efek Spotlight

Sama dengan PARIS: kartu melayang di area atas, tidak meredupkan layar, hilang otomatis ±5 detik, bergiliran jika beberapa gift datang bersamaan. Isinya avatar, username, dan total akumulasi coin.

### 5.4 Big Spender (akumulasi mencapai 100 coin)

Urutan animasi:

1. Spotlight muncul untuk pengirim.
2. Pengirim berjalan melewati seluruh antrean di **depan antrean** (posisinya menghalangi tampilan antrean) menuju kasir.
3. Di kasir muncul dialog **"Semuanya aku traktir hari ini"**, dibacakan TTS.
4. Seluruh pelanggan di antrean kasir dan area tunggu ditandai **lunas/DITRAKTIR** dan melewati pembayaran.
5. Pelanggan lain bersorak, konfeti, SFX sorakan.
6. Penghuni batch yang sedang duduk diberi label DITRAKTIR dan **langsung bubar** (makanan yang belum disajikan dihapus).
7. Pengirim masuk ke ruang VVIP (atau kasir express di Minimarket) dan dilayani seperti 5.2.

Di Minimarket tidak ada langkah 6 (tidak ada yang duduk). Takeaway ikut bersorak dan dibayari.

Tur spotlight batch dibatalkan jika sedang atau akan berjalan saat Big Spender.

Gift yang datang selama urutan Big Spender berjalan tetap diakumulasi, tetapi efeknya (tip, salip, VVIP, Big Spender berikutnya) ditunda dan diproses berurutan setelah urutan selesai. Dengan begitu animasi tidak bertumpuk.

## 6. Event Global

### 6.1 Follow

Sambutan **Member Baru Dinapos**. Satu kali per pengguna per sesi (sesi baru dimulai saat operator menekan Sambungkan dari kondisi terputus).

### 6.2 Share

Notifikasi terima kasih singkat.

### 6.3 Like dan Happy Hour

- Like mengisi progress bar, target default 500.
- Penuh memicu Fever Mode **Happy Hour** selama 20 detik.
- Selama Happy Hour **semua fase dipercepat** (kasir, pramusaji, makan, dan seterusnya) dengan pengali 0,4. Pengali berlaku mulai fase berikutnya, fase yang sedang berjalan tetap selesai dengan jadwalnya.
- Ditambah dekorasi (bunting/lampu), banner "HAPPY HOUR", dan loop musik/SFX.
- Like selama Happy Hour dibuang, jadi tidak ada fever bertumpuk.

### 6.4 Idle (30 detik tanpa interaksi)

- NPC muncul berkala (tiap 12 detik). NPC hanya masuk jika antrean reguler kosong, sehingga penonton asli selalu didahulukan. NPC memesan menu acak (dine-in atau takeaway acak), ditandai `BOT`.
- Pengumuman suara roleplay bergilir tiap 45 detik, minimal 8 variasi per tema, bergaya mengajak mampir ke kedai/restoran/toko, bukan hard-selling.
- Berhenti saat ada interaksi.

## 7. Spotlight Batch dan Kamera

Hanya berlaku untuk dine-in.

- Latar adalah dunia yang lebih luas dari frame. Frame render maksimal sama dengan Panel Game PARIS (**1080×1280**). Bagian dunia yang lain baru tampak saat kamera bergeser atau zoom.
- Posisi diam: truk, antrean, dan sebagian area makan terlihat. Area makan penuh terlihat saat zoom.
- **Tur spotlight:** kamera zoom ke area makan, bergeser meja demi meja (±1 detik per meja, label nama dan pesanan), lalu zoom out. Hanya sebagian layar yang berubah, bukan seluruh tampilan.
- **TTS:** satu kalimat rangkuman per tur (misalnya "Batch ini ada 8 pelanggan, ada Budi, Sari, dan lainnya").
- **Waktu:** tur berjalan berkala tiap 40 detik (diatur operator) selama ada minimal 3 penghuni. Setidaknya satu tur terjadi sebelum batch bubar karena penuh. Operator bisa memicunya dengan tombol **Spotlight sekarang**.
- **Prioritas:** Spotlight gift (VVIP, Big Spender) lebih utama. Tur menunggu hingga Spotlight gift selesai, dan dibatalkan jika Big Spender.
- Di Minimarket tidak ada tur. Kamera diam (zoom ringan ke kasir saat Big Spender boleh ditambahkan, lihat bagian 11).

## 8. Komentar Bebas

Komentar selain format 3.1 disaring dengan filter yang sama dengan PARIS (judol, promosi, link, kontak, kata kasar). Komentar yang tertahan dikirim ke operator sebagai `suspicious_chat`.

| Pengirim | Tampilan |
| --- | --- |
| Sudah punya avatar di layar (antre, area tunggu, duduk, VVIP) | Bubble komentar di atas avatarnya, tanpa TTS |
| Belum punya avatar | Pejalan kaki lewat di depan truk/restoran/toko dengan bubble komentar, seperti PARIS |

- Maksimal 45 karakter. Jeda per pengguna 60 detik (bisa diatur operator).
- **Highlight berkala:** sesekali satu penonton yang sedang duduk disorot lebih besar bersama komentarnya. Hanya yang di-highlight yang dibacakan TTS, dan hanya jika TTS chat diaktifkan operator (default mati).
- Komentar bebas tidak dihitung sebagai interaksi idle.
- Komentar angka menu dari pengguna yang sudah punya pesanan aktif diabaikan, tidak menjadi bubble.

## 9. Panel Kontrol

### 9.1 Alur panel: pilih produk, lalu panel khusus produk

Panel kontrol punya dua langkah di alamat `/control` yang sama:

1. **Pilih Produk.** Kartu produk (PARIS, Dinapos, dan Medieva yang tampil nonaktif "segera hadir"), tombol **Lanjut**.
2. **Panel produk.** Tiap produk punya panel sendiri dengan isi yang berbeda. Panel PARIS seperti sekarang (setup dengan mode gate, simulasi kendaraan, antrean dua jalur). Panel Dinapos tidak punya mode gate. Isinya setup (username dan tema), kartu pengaturan dine-in, simulasi menu, dan tampilan antrean kasir, area tunggu, kursi, dan ruang VVIP.

Aturan alur:

- Menekan **Lanjut** mengirim `control:setup` dengan `product`. Server mengosongkan antrean dan akumulasi jika produknya berbeda dari yang aktif, lalu memakai tema pertama produk itu. Stage ikut berganti otomatis karena membaca `state.setup.product`.
- Layar pilih produk hanya muncul saat halaman dibuka dalam keadaan **idle** (belum tersambung ke TikTok dan antrean kosong). Jika siaran sedang berjalan atau antrean berisi, panel langsung membuka panel produk yang aktif. Refresh di tengah siaran tidak pernah kembali ke layar pilih produk.
- Tombol **Ganti produk** di header panel kembali ke layar pilih. Jika siaran sedang berjalan, muncul konfirmasi dan operator harus memutus koneksi lebih dulu.
- Kartu yang sama di semua produk (koneksi TikTok, kontrol siaran seperti NPC, mute, TTS, dan jeda chat, komentar mencurigakan, alert, tes suara alert, pintasan stage) tetap satu komponen bersama.

### 9.2 Kontrol Dinapos

Fitur PARIS yang sama tetap ada (Clear Queue, NPC, mute, TTS, chat TTS, jeda chat, komentar mencurigakan, alert). Tambahan untuk Dinapos:

| Kontrol | Default | Rentang | Berlaku |
| --- | --- | --- | --- |
| Tema | Truck Cafe | Truck Cafe, Restoran, Minimarket | Ganti antar Truck Cafe dan Restoran tanpa mengosongkan. Ke atau dari Minimarket mengosongkan antrean (dengan konfirmasi) karena model alurnya beda |
| Kapasitas kursi | 8 | 4–12 | Batch berikutnya |
| Lama makan | 15 dtk | 5–60 dtk | Langsung |
| Batas santai maksimum | 60 dtk | 15–180 dtk | Langsung |
| Interval pergantian menu | 3 mnt | 1–10 mnt | Langsung |
| Tombol **Ganti menu sekarang** | | | Memaksa rotasi |
| Interval spotlight batch | 40 dtk | 15–180 dtk | Langsung |
| Tombol **Spotlight sekarang** | | | Memicu tur jika ≥3 penghuni |

Tombol simulasi Dinapos: Komentar menu acak dari 5 yang tampil, kolom nomor menu bebas untuk menguji menu yang belum tampil, komentar menu dengan `bungkus`, Gift Mawar (1–19), Gift ≥20 (VVIP), Big Spender, Follow, Share, Boom Like, Chat bebas, Chat judol. Tombol salip per kendaraan di PARIS diganti tombol `+N koin` pada tiap pelanggan yang masih antre.

## 10. Tabel Angka Default

| Config | Nilai |
| --- | --- |
| Antrean kasir tampil | 6 (sisanya "+N menunggu") |
| Area tunggu tampil | 4 |
| Ruang VVIP | 2 tamu |
| Kapasitas kursi | 8 (4–12) |
| Lama makan | 15 dtk |
| Batas santai maksimum | 60 dtk |
| Pembersihan meja | 4 dtk |
| Pramusaji per kursi | 1,5 dtk |
| Tamu VVIP tinggal | 15 dtk |
| Di kasir / bayar (reguler) | 1,5 dtk / 1,5 dtk |
| Serah terima takeaway | 1 dtk |
| Menu tampil / jumlah menu | 5 / Truck Cafe 16, Restoran 23, Minimarket maks 10 |
| Komposisi 5 slot menu | 2 Makanan, 1 Snack, 2 Minuman (Minimarket: 2 Sembako, 1 Snack, 2 Minuman) |
| Interval pergantian menu | 3 mnt |
| Interval tur batch / minimal penghuni | 40 dtk / 3 |
| Coin VVIP / Big Spender | 20 / 100 |
| Salip | 1 posisi per coin per gift, `overtakeMaxPerGift`: tanpa batas |
| Like target / Happy Hour / pengali | 500 / 20 dtk / 0,4 |
| Idle / NPC / pengumuman | 30 dtk / 12 dtk / 45 dtk |
| Spotlight gift | 5 dtk |
| Chat bebas | 45 karakter, jeda 60 dtk |
| Peringatan antrean | lebih dari 50 |
| Username | maksimal 15 karakter |

## 11. Asumsi

Ubah jika tidak sesuai.

1. Kasir berhenti memanggil pelanggan berikutnya saat area tunggu penuh, termasuk takeaway di belakangnya (antrean FIFO).
2. Gift 1–19 dari pengirim yang belum antre masuk sebagai dine-in dengan menu acak.
3. Pengirim yang sudah di kasir atau lebih jauh tidak dipindah ke VVIP, hanya mendapat Spotlight.
4. Salip tidak berlaku di area tunggu dan tidak melewati pelanggan yang sedang di kasir.
5. Batas santai dihitung sejak pelanggan terakhir duduk atau disajikan.
6. Tur spotlight muncul setidaknya sekali sebelum batch penuh bubar, selain interval berkala.
7. Makanan yang belum disajikan saat Big Spender dihapus begitu saja.
8. Minimarket tidak memakai kamera tur. Zoom ringan ke kasir saat Big Spender boleh dipertimbangkan oleh Track B.
9. Ganti produk atau ganti dari/ke Minimarket mereset antrean dengan konfirmasi.
10. Pengguna yang sudah pergi boleh memesan lagi pada siklus berikutnya.
11. NPC memesan menu acak dengan mode dine-in atau takeaway acak.
12. Harga menu disimpan di data sebagai referensi, tidak dihitung sistem, tidak ditampilkan di layar, dan tidak disebut TTS.
13. Pergantian menu hanya mengubah tampilan. Pesanan memakai nomor permanen sehingga tidak ada penguncian atau masa toleransi.
14. Komposisi 5 slot per kategori (2/1/2) dipilih Claude. Ubah di config jika mau komposisi lain.
15. Daftar Minimarket di `menu.md` adalah usulan awal Claude (10 menu, kategori Sembako, Snack, Minuman).

## 12. Belum Diputuskan

| Hal | Pemilik | Kapan |
| --- | --- | --- |
| Isi menu final tiap tema | Pengguna | Truck Cafe dan Restoran sudah terisi. Minimarket usulan awal, harga dan aset sudah diisi Claude. Konfirmasi sebelum Tahap 1 |
| Teks pengumuman (minimal 8 per tema) | agy menulis draf, Claude memasukkan | Tahap 3 |
| Nama NPC dan teks TTS final per tema | Claude (draf), pengguna (setuju) | Tahap 0 (kontrak) |
| Daftar SFX dan audio | Pengguna menyediakan, daftar di `aset.md` | Sebelum Tahap 2 |
| URL landing page SSI | Pengguna | Sebelum siaran perdana |
| Logo Dinapos | Sudah ada di `client/public/assets/logos/dinapos.png` | |
| Batas salip per gift | Pengguna | Setelah gladi |
