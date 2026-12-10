---
name: ssi-asset-generator
description: Generate, optimize, and organize 2D visual assets (9:16 backgrounds, global headless chibi SVGs, PARIS vehicles, and animated props) for the ssi-live-stage TikTok Live interactive showcase. Use whenever creating, editing, or exporting visual assets for Dinapos, PARIS, Medieva, or global characters.
---

# SSI Live Stage — Visual Asset Generator

## Pendekatan Hybrid (Wajib Dipatuhi)
1. **Background 9:16 (PNG/WebP):** Ilustrasi 2D Side-View / 2.5D beresolusi `1080x1920` (rasio 9:16), dikompresi ke `.webp` (< 300KB) agar ringan di OBS/TikTok LIVE Studio.
2. **Global Chibi Characters (SVG):** Tubuh karakter *chibi* tanpa kepala (proporsi kepala besar untuk slot foto profil bulat TikTok), warna baju **acak & cerah** (independen dari warna brand), reusable lintas produk.
3. **PARIS Vehicles (SVG):** Kendaraan tampak samping (*side-view*: Motor, Mobil, SUV/VVIP) dengan warna bodi acak + slot lingkaran transparan di posisi pengendara untuk foto profil.
4. **Moving Props & UI Badges (SVG):** Palang parkir, struk kasir, laci kasir, ikon VVIP, dan elemen yang dianimasikan dengan Framer Motion/GSAP.

## Aturan TikTok Live Safe Zone (Khusus Background 9:16)
Setiap background wajib menyisakan ruang aman agar tidak tertutup UI TikTok:
- **Top 15%:** Area kosong/langit/plafon (untuk Logo Produk & *Fever Mode Progress Bar*).
- **Middle 40%–70%:** Area utama panggung (*Stage*: Kedai Dinapos, Gate PARIS, Ruang Klinik Medieva, dan jalur antrean 1–15 karakter).
- **Bottom 25% & Right 15%:** Area latar sederhana tanpa detail penting (tertutup kolom komentar & tombol like TikTok).

## Struktur Output Aset
Simpan seluruh aset hasil generate ke direktori `client/public/assets/`:
- `backgrounds/{product}/{theme}.webp` (contoh: `dinapos/truck-cafe.webp`)
- `chibi/body-{variant}-{pose}.svg` (contoh: `body-01-walk.svg`, `body-01-cheer.svg`)
- `vehicles/paris-{type}-{color}.svg` (contoh: `paris-motor-red.svg`, `paris-vvip-gold.svg`)
- `props/{product}/{prop-name}.svg` (contoh: `paris/barrier-arm.svg`, `dinapos/receipt.svg`)

## Workflow Eksekusi
1. Baca `references/palettes.md` untuk mengunci warna brand & *art direction* produk yang diminta.
2. Baca `references/prompts.md` untuk memakai templat prompt/spesifikasi SVG yang sesuai.
3. Untuk aset SVG: pastikan `viewBox` bersih, tanpa background putih, elemen yang bergerak diberi `id` jelas (misal `id="barrier-arm"` untuk rotasi GSAP/Framer Motion).
4. Untuk aset gambar (Background): generate gambar 9:16, lalu konversi/optimasi ke `.webp` jika tools CLI (`sharp`/`cwebp`) tersedia.