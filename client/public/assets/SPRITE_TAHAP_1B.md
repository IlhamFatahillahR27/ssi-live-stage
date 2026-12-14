# Panduan Generate Sprite Petugas Operator PARIS (Tahap 1B)

Dokumen ini berisi spesifikasi dan prompt siap pakai untuk men-generate sprite **Petugas Operator PARIS** lewat Gemini Browser agar langsung pas dengan layout baru (panel game landscape 16:9, pos besar di kanan, kendaraan datang dari kiri ke kanan).

---

## 1. Lokasi Simpan & Nama File

Simpan hasil unduhan (PNG/JPG mentah juga tidak apa-apa, nanti bisa dikonversi & dihapus background-nya menjadi `.webp` transparan) ke folder:

`client/public/assets/props/paris/operator/`

| File | Kapan Muncul (`phase` di `state:update`) | Ekspresi & Gerakan | Wajib di 1B? |
| --- | --- | --- | --- |
| `operator-idle.png` | Antrean kosong / kendaraan `queued` | Berdiri santai, senyum ramah, kedua tangan rileks di depan dada/pinggang | **Wajib** |
| `operator-greet.png` | Kendaraan `at_gate` | Senyum menyambut, satu tangan melambai atau mengulurkan tangan menerima karcis ke arah kiri | **Wajib** |
| `operator-paying.png` | Kendaraan `paying` | Fokus ramah, sedang memindai karcis / memegang kartu pembayaran atau mengetik kasir | **Wajib** |
| `operator-approve.png` | Kendaraan `exiting` | Senyum lebar, mengacungkan jempol atau mengayunkan tangan mempersilakan jalan | **Wajib** |
| `operator-vvip.png` | Kamera sedang di **Gate VVIP** | Pose hormat / salut antusias menyambut tamu VVIP | Opsional (sangat disarankan mumpung 1 sesi karakter) |

---

## 2. Spesifikasi Visual (Penting agar Tidak Kaku & Tidak Bergeser)

- **Bentuk framing:** *Waist-up* (pinggang ke atas) seolah berada di balik jendela loket pos parkir. Jangan *full-body* agar wajah dan gestur tangan terlihat **besar dan jelas** di layar HP penonton.
- **Arah hadap:** **Serong kiri (3/4 view facing LEFT)**, karena kendaraan datang dari sebelah kiri menuju pos di sebelah kanan.
- **Rasio & posisi:** Kanvas kotak **1:1** (`1024×1024`), karakter selalu di posisi tengah bawah yang sama di semua pose agar saat pose berganti tidak loncat kiri/kanan.
- **Tanpa pos/booth:** Generate **karakter petugasnya saja** (tanpa jendela, tanpa meja loket, tanpa bangunan, tanpa teks). Bangunan pos akan di-layer terpisah di depan & belakang petugas.
- **Background polos untuk hapus latar:** Minta latar belakang warna solid **biru muda/cyan polos (`#00FFFF`) atau magenta solid (`#FF00FF`)** — hindari latar putih (bentrok dengan mata/karcis putih) dan hindari latar kuning/hijau muda (bentrok dengan rompi kuning PARIS `#FAF50A`).
- **Palet & gaya seragam PARIS:**
  - Gaya: 2D *clean cartoon / modern flat-shaded vector game art*, outline gelap tegas (`#1E242B`), ramah dan ekspresif (bukan 3D realistis).
  - Baju dalam & topi: Dark slate / hitam arang (`#1E242B`).
  - Rompi keselamatan & aksen topi: Kuning cerah PARIS (`#FAF50A`) dengan strip reflektif abu-abu terang (`#E2E8F0`).

---

## 3. Prompt Siap Copy-Paste ke Gemini Browser

> **Tips konsistensi:** Generate **Pose 1 (`operator-idle`)** dulu sampai desain wajah & seragamnya cocok. Setelah cocok, gunakan **chat yang sama** (atau lampirkan gambar Pose 1 sebagai referensi) lalu kirim prompt Pose 2–5 agar wajah, proporsi, dan garis gambar tetap identik.

### Pose 1 — `operator-idle.png` (Kunci Desain Karakter)
```text
2D clean cartoon vector game character sprite of a friendly young Indonesian parking attendant (petugas parkir), waist-up portrait, 3/4 view facing LEFT, standing relaxed with a warm welcoming smile and hands resting casually near waist. Wearing a neat dark charcoal uniform shirt (#1E242B), a bright neon yellow safety vest (#FAF50A) with clean light-gray reflective stripes, and a dark charcoal cap (#1E242B) with a small yellow accent stripe. Clean bold dark outlines (#1E242B), crisp flat-shaded 2D mobile game art style, expressive eyes, vibrant and readable at small screen sizes. Centered in a 1:1 square frame, character only. Isolated on a completely flat solid bright magenta (#FF00FF) background with zero shadows on background. No booth, no desk, no counter, no background objects, no text, no logos, no watermarks.
```

### Pose 2 — `operator-greet.png` (Menyapa / `at_gate`)
```text
Using the exact same character, face, proportions, uniform, head size, camera angle (3/4 facing LEFT), framing (waist-up centered in 1:1), and 2D cartoon game art style as the previous image: change only the pose and expression so the attendant is happily greeting an arriving driver on the left, raising one hand in a friendly welcoming wave while smiling brightly. Keep the exact same flat solid magenta (#FF00FF) background, no booth, no desk, no text, no shadow on background.
```

### Pose 3 — `operator-paying.png` (Melayani Bayar / `paying`)
```text
Using the exact same character, face, proportions, uniform, head size, camera angle (3/4 facing LEFT), framing (waist-up centered in 1:1), and 2D cartoon game art style as the previous image: change only the pose and expression so the attendant is actively processing a parking payment—holding a small white parking ticket in one hand and tapping/holding a compact payment scanner or card in the other hand, looking friendly and focused toward the left. Keep the exact same flat solid magenta (#FF00FF) background, no booth, no desk, no text, no shadow on background.
```

### Pose 4 — `operator-approve.png` (Silakan Jalan / `exiting`)
```text
Using the exact same character, face, proportions, uniform, head size, camera angle (3/4 facing LEFT), framing (waist-up centered in 1:1), and 2D cartoon game art style as the previous image: change only the pose and expression so the attendant has a big cheerful smile and is giving an enthusiastic thumbs-up (or open-palm "please proceed" gesture) to signal the barrier gate is open. Keep the exact same flat solid magenta (#FF00FF) background, no booth, no desk, no text, no shadow on background.
```

### Pose 5 (Opsional) — `operator-vvip.png` (Sambutan Gate VVIP)
```text
Using the exact same character, face, proportions, uniform, head size, camera angle (3/4 facing LEFT), framing (waist-up centered in 1:1), and 2D cartoon game art style as the previous image: change only the pose and expression so the attendant is giving a crisp, proud, smiling VIP welcome salute (hand to cap brim) with a delighted expression for a VVIP guest. Keep the exact same flat solid magenta (#FF00FF) background, no booth, no desk, no text, no shadow on background.
```

---

## 4. Setelah Selesai Generate

Taruh file mentah hasil unduhan di `client/public/assets/props/paris/operator/` lalu beri tahu saya—nanti saya bantu bersihkan background solid-nya menjadi `.webp` transparan, seragamkan titik jangkar (*alignment*) antar pose supaya tidak bergeser, dan pasang langsung ke dalam jendela pos operator.
