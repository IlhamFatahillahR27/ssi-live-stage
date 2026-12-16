// Membersihkan username di server supaya tampilan dan TTS sama-sama bersih.

export const FALLBACK_NAME = 'Penonton';
// Hanya untuk pemanggil tanpa produk. Engine selalu mengirim rules.usernameMaxLength.
const DEFAULT_MAX_LENGTH = 15;

// Emoji, penanda emoji, dan karakter kontrol.
const EMOJI = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu;
const CONTROL = /[\p{Cc}\p{Cf}]/gu;

// Kata rawan salah blokir (mis. "dick" di "Dickson") hanya dicocokkan sebagai kata utuh.
const WHOLE_WORD_ONLY = ['asu', 'cuk', 'tai', 'babi', 'dick', 'slut'];
// Sisanya dicocokkan di mana saja dalam nama ("anjiiing99", "f.u.c.k").
const ANYWHERE = [
  'anjing', 'anjir', 'bangsat', 'bajingan', 'brengsek', 'bangke', 'kampret', 'keparat', 'sialan',
  'tolol', 'goblok', 'kontol', 'memek', 'pepek', 'ngentot', 'jancok', 'jancuk', 'pantek', 'pukimak',
  'lonte', 'jablay', 'bokep', 'colmek', 'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'cunt',
  'pussy', 'nigger', 'nigga', 'whore',
];

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i' };

const collapse = (text) => text.replace(/(.)\1+/g, '$1');
const WHOLE_WORDS = new Set(WHOLE_WORD_ONLY.map(collapse));
const ANYWHERE_WORDS = ANYWHERE.map(collapse);

function deleet(text) {
  return text.toLowerCase().replace(/[0134578@$!]/g, (char) => LEET[char]);
}

// Huruf berulang dirapatkan ("anjiiing" jadi "anjing") dan tanda baca dibuang.
function squash(text) {
  return collapse(deleet(text).replace(/[^a-z]/g, ''));
}

export function isProfane(text) {
  const tokens = deleet(text)
    .split(/[^a-z]+/)
    .filter(Boolean)
    .map(collapse);
  if (tokens.some((token) => WHOLE_WORDS.has(token))) return true;
  const squashed = squash(text);
  return ANYWHERE_WORDS.some((word) => squashed.includes(word));
}

export function sanitizeUsername(raw, maxLength = DEFAULT_MAX_LENGTH) {
  const cleaned = String(raw ?? '')
    .replace(EMOJI, '')
    .replace(CONTROL, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || isProfane(cleaned)) return FALLBACK_NAME;
  return Array.from(cleaned).slice(0, maxLength).join('').trim() || FALLBACK_NAME;
}
