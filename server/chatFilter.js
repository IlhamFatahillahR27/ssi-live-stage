// Menyaring komentar bebas (bukan 1/2/3) sebelum jadi pejalan kaki di stage atau dibacakan TTS.
// Dua keputusan terpisah:
//   flagged: promosi, judol, link/kontak, atau kata kasar. Tidak pernah tampil, operator diberi tahu.
//   speak:   lolos filter ketat sehingga aman dibacakan TTS (jika operator mengizinkan).

import { isProfane } from './usernameFilter.js';

const EMOJI = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu;
const CONTROL = /[\p{Cc}\p{Cf}]/gu;

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i' };
const collapse = (text) => text.replace(/(.)\1+/g, '$1');
const deleet = (text) => text.toLowerCase().replace(/[0134578@$!]/g, (char) => LEET[char]);
// "g 4 c 0 r" menjadi "gacor": leetspeak diganti, spasi dan simbol dibuang, huruf berulang dirapatkan.
const squash = (text) => collapse(deleet(text).replace(/[^a-z]/g, ''));
const tokens = (text) => deleet(text).split(/[^a-z]+/).filter(Boolean).map(collapse);

// Dicocokkan di mana saja pada teks yang sudah dirapatkan.
const JUDOL = ['gacor', 'maxwin', 'togel', 'sbobet', 'jackpot', 'scatter', 'casino', 'deposit', 'parlay', 'bocoran', 'judi', 'rungkad'];
const PROMO = [
  'cekbio', 'cekprofil', 'linkbio', 'dibio', 'followback', 'folback', 'promo', 'jualan',
  'openorder', 'readystock', 'pinjol', 'telegram', 'whatsapp', 'subscribe',
];
// Kata pendek rawan salah blokir ("bandar" di "bandara"), hanya dicocokkan sebagai kata utuh.
const WHOLE_WORD = ['rtp', 'jp', 'wd', 'depo', 'bandar', 'bet', 'sfs', 'faf', 'wts'];

const JUDOL_WORDS = JUDOL.map(collapse);
const PROMO_WORDS = PROMO.map(collapse);
const WHOLE_WORDS = new Set(WHOLE_WORD.map(collapse));

const URL_PATTERN =
  /https?:\/\/|www\.|\b(?:wa\.me|t\.me|bit\.ly|linktr\.ee)\b|\b[a-z0-9-]+\.(?:com|id|net|org|me|link|xyz|co|io|vip|bet|win|top|site|online|app|cc|biz|info)\b/i;
const MENTION = /(?:^|[\s,.:;!?])@[\w.]{2,}/;
const PHONE = /(?:\+?\d[\s.-]?){9,}/;
// "slot parkir" wajar di game parkir. Yang dihitung judol hanya "slot88", "777 slot", dan sejenisnya.
const SLOT_NUMBER = /slot[\s_-]?\d{2,}|\d{2,}[\s_-]?slot/i;

const SPEAKABLE = /^[\p{L}\p{N}\s.,!?'"-]+$/u;

/**
 * @param {unknown} raw komentar mentah
 * @param {number} maxLength batas karakter teks tampil
 * @returns {{ verdict: 'empty'|'flagged'|'ok', text: string, preview: string, speak: boolean, reasons: string[] }}
 *   `text` sudah dipotong ke maxLength. `preview` (maksimal 100 karakter) untuk panel kontrol.
 */
export function analyzeChat(raw, maxLength) {
  const cleaned = String(raw ?? '')
    .replace(EMOJI, '')
    .replace(CONTROL, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return { verdict: 'empty', text: '', preview: '', speak: false, reasons: [] };

  const preview = Array.from(cleaned).slice(0, 100).join('');
  const reasons = flagReasons(cleaned);
  if (reasons.length > 0) return { verdict: 'flagged', text: '', preview, speak: false, reasons };

  const text = Array.from(cleaned).slice(0, maxLength).join('').trim();
  return { verdict: 'ok', text, preview, speak: isSpeakable(text), reasons };
}

function flagReasons(text) {
  const reasons = [];
  const squashed = squash(text);
  const words = tokens(text);

  if (JUDOL_WORDS.some((word) => squashed.includes(word)) || SLOT_NUMBER.test(text) || words.some((word) => WHOLE_WORDS.has(word))) {
    reasons.push('judol');
  }
  if (PROMO_WORDS.some((word) => squashed.includes(word))) reasons.push('promosi');
  if (URL_PATTERN.test(text) || MENTION.test(text)) reasons.push('link');
  if (PHONE.test(text)) reasons.push('kontak');
  if (isProfane(text)) reasons.push('kasar');
  return reasons;
}

/** Ekstra ketat untuk TTS: hanya huruf/angka/tanda baca dasar, tanpa spam huruf atau angka. */
function isSpeakable(text) {
  if (!SPEAKABLE.test(text) || /(.)\1{3,}/u.test(text)) return false;
  const digits = text.match(/\p{N}/gu)?.length ?? 0;
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  return letters >= 2 && digits <= 4;
}
