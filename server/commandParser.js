// Mengubah teks komentar menjadi pesanan. Stage tidak pernah mengurai komentar sendiri.

import { FLOWS, ORDER_MODES } from '../shared/events.js';
import { getFlow } from '../shared/products/index.js';

const MENU_COMMENT = /^(\d{1,3})\s*([a-z]*)$/;

/**
 * @param {string} text komentar mentah
 * @param {object} product definisi produk
 * @param {string} theme tema aktif (menentukan daftar menu)
 * @returns {{ vehicle: string } | { no: number, mode: string } | null} null = komentar bebas
 */
export function parseCommand(text, product, theme) {
  const value = String(text).trim();

  if (product.ordering?.type !== 'menu') {
    const command = product.commands.find((item) => item.key === value);
    return command ? { vehicle: command.vehicle } : null;
  }

  const match = value.toLowerCase().match(MENU_COMMENT);
  if (!match) return null;
  const [, digits, word] = match;
  if (word && !product.ordering.takeawayWords.includes(word)) return null;
  // Nomor permanen: berlaku untuk seluruh menu tema, termasuk yang sedang tidak tampil.
  const no = Number(digits);
  if (!product.themes[theme]?.menu.some((item) => item.no === no)) return null;
  // Flow kasir (Minimarket) tidak punya dine-in: semua pesanan dibawa pulang.
  const takeaway = word !== '' || getFlow(product, theme) === FLOWS.LANE;
  return { no, mode: takeaway ? ORDER_MODES.TAKEAWAY : ORDER_MODES.DINEIN };
}
