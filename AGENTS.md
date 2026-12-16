# Aturan Kerja AI — SSI Live Stage

Proyek ini dikerjakan paralel oleh dua AI. Baca [docs/ROADMAP.md](docs/ROADMAP.md) dan roadmap produk yang sedang dikerjakan (mis. [docs/dinapos/roadmap.md](docs/dinapos/roadmap.md)) sebelum mengerjakan apa pun.

| Track | AI | Branch |
| --- | --- | --- |
| A — Engine | Claude | `track/engine` |
| B — Stage | agy | `track/stage` |

## Kepemilikan File

| Pemilik | File |
| --- | --- |
| Track A | `server/**`, `scripts/**`, `client/src/pages/ControlView.jsx`, `client/src/components/control/**`, `client/src/utils/alertManager.js`, `docs/handoff/engine.md`, `docs/handoff/<produk>/engine.md`, `README.md` |
| Track B | `client/src/pages/StageView.jsx`, `client/src/components/stage/**`, `client/src/utils/audioManager.js`, `client/src/mocks/**`, `client/src/index.css`, `client/index.html`, konfigurasi Tailwind, `client/public/assets/**`, `client/package.json`, `client/package-lock.json`, `docs/handoff/stage.md`, `docs/handoff/<produk>/stage.md` |
| Kontrak | `shared/**` (termasuk `shared/products/**`), `docs/dinapos/**` (`menu.md` diedit pengguna), `client/src/App.jsx`, `client/src/main.jsx`, `client/vite.config.js`, `package.json` (root), `.env.example`, `.gitignore`, `AGENTS.md`, bagian 5 roadmap |

## Aturan

1. Hanya ubah file milik track sendiri. Butuh perubahan di file track lain atau di kontrak: tulis di file handoff sendiri dan beri tahu pengguna.
2. File kontrak hanya diubah pada Tahap 0, atau oleh Claude di `main` setelah pengguna menyetujui usulan.
3. Ikuti bentuk data di bagian 5 roadmap persis. Jangan menambah atau mengganti nama field sendiri.
4. Di `docs/ROADMAP.md`, hanya centang checklist milik track sendiri.
5. Berhenti di titik sinkron. Jangan mulai tahap berikutnya sebelum diminta.
6. Commit kecil di branch sendiri. Jangan push atau merge ke `main` tanpa diminta.

## File Handoff

PARIS memakai `docs/handoff/`, produk lain memakai `docs/handoff/<produk>/` (mis. `docs/handoff/dinapos/`).

Perbarui di akhir setiap tahap dengan tiga bagian:

- **Selesai:** apa yang sudah jalan dan cara mengujinya.
- **Butuh dari track lain:** permintaan atau bug yang ditemukan.
- **Usulan perubahan kontrak:** isi dan alasannya.
