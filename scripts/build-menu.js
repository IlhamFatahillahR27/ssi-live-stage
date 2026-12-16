// Menghasilkan shared/products/dinapos-menu.json dari docs/dinapos/menu.md.
// menu.md adalah satu-satunya tempat mengedit menu. Jalankan setelah menu diubah:
//   node scripts/build-menu.js

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SOURCE = fileURLToPath(new URL('../docs/dinapos/menu.md', import.meta.url));
const TARGET = fileURLToPath(new URL('../shared/products/dinapos-menu.json', import.meta.url));

/** Judul bagian di menu.md -> id tema. */
const SECTIONS = { 'Truck Cafe': 'truck-cafe', Restoran: 'restoran', Minimarket: 'minimarket' };
const NAME_LIMIT = 18;

/**
 * Baca tabel menu tiap tema.
 * @returns {{ menus: object, warnings: string[] }}
 * @throws jika tabel rusak: nomor tidak urut, kolom wajib kosong, atau tema tidak ada
 */
export function parseMenu(markdown) {
  const menus = {};
  const warnings = [];
  let theme = null;

  for (const line of markdown.split(/\r?\n/)) {
    const heading = line.match(/^##\s+(.+?)\s*$/);
    if (heading) {
      theme = SECTIONS[heading[1]] ?? null;
      if (theme) menus[theme] = [];
      continue;
    }
    if (!theme || !line.startsWith('|')) continue;

    const cells = line.split('|').slice(1, -1).map((cell) => cell.trim());
    if (!/^\d+$/.test(cells[0])) continue; // baris judul dan pemisah

    const [no, name, category, price, asset, tts] = cells;
    const item = {
      no: Number(no),
      name,
      category,
      price: Number(price.replace(/\./g, '')),
      asset,
      tts: tts || name,
    };
    const where = `${theme} nomor ${no}`;
    if (item.no !== menus[theme].length + 1) throw new Error(`${where}: nomor harus urut mulai dari 1.`);
    if (!name || !category || !asset) throw new Error(`${where}: Nama, Kategori, dan Aset wajib diisi.`);
    if (!Number.isInteger(item.price)) throw new Error(`${where}: harga "${price}" bukan angka.`);
    if (name.length > NAME_LIMIT) warnings.push(`${where}: "${name}" lebih dari ${NAME_LIMIT} karakter.`);
    menus[theme].push(item);
  }

  for (const [title, id] of Object.entries(SECTIONS)) {
    if (!menus[id]?.length) throw new Error(`Tabel menu "${title}" tidak ditemukan.`);
  }
  return { menus, warnings };
}

/** Satu menu per baris supaya perubahan mudah dibaca di diff. */
export function formatMenu(menus) {
  const themes = Object.entries(menus).map(
    ([id, items]) => `  ${JSON.stringify(id)}: [\n${items.map((item) => `    ${JSON.stringify(item)}`).join(',\n')}\n  ]`,
  );
  return `{\n${themes.join(',\n')}\n}\n`;
}

export const readMenu = () => parseMenu(readFileSync(SOURCE, 'utf8'));

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { menus, warnings } = readMenu();
  writeFileSync(TARGET, formatMenu(menus));
  for (const warning of warnings) console.warn(`Peringatan: ${warning}`);
  console.log(`Ditulis ${TARGET}: ${Object.entries(menus).map(([id, items]) => `${id} ${items.length}`).join(', ')}.`);
}
