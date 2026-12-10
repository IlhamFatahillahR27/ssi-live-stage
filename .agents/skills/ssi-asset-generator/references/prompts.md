# Templat Prompt & Spesifikasi Aset

## A. Templat Prompt Background 9:16 (Image Gen)
> "2D flat vector game background illustration, side-view perspective, vertical 9:16 aspect ratio (1080x1920), [ART_DIRECTION_PRODUK]. Scene: [DESKRIPSI_TEMA]. Color palette strictly using [HEX_CODES]. Clean empty floor/road track across the middle-lower area for character queue. Keep top 15% simple sky/ceiling and bottom 25% uncluttered for UI overlay. No text, no watermarks, no characters, no people, crisp clean shapes."

## B. Spesifikasi SVG Global Chibi (Tanpa Kepala)
- **Canvas:** `viewBox="0 0 120 140"`
- **Area Kepala (Kosong/Panduan):** Lingkaran di `cx="60" cy="40" r="32"` (dibiarkan kosong/transparan di SVG karena akan diisi `<img>` foto profil TikTok di React).
- **Tubuh:** Posisi `y="70"` sampai `y="135"`, gaya *chibi* imut, bahu membulat, warna pakaian acak dari palet Global.
- **Pose Wajib:** `idle` (berdiri santai), `walk` (kaki sedikit melangkah), `cheer` (kedua tangan terangkat ke atas untuk efek sorakan Big Spender).

## C. Spesifikasi SVG Kendaraan PARIS (Side-View)
- **Canvas:** `viewBox="0 0 220 140"` (menghadap ke kanan menuju gate keluar).
- **Slot Avatar:** Sediakan lingkaran penanda di posisi kepala pengendara motor / jendela pengemudi mobil (`r="24"`).
- **Varian:** `motor` (skuter matic), `mobil` (city car), `vvip` (SUV hitam/emas dengan efek kilau).