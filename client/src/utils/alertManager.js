// Suara alert operator. Hanya dipakai di /control, tidak pernah di /stage (audio siaran).
// Memakai file di PARIS.alertSfx. Jika file belum ada atau gagal dimuat, diganti bunyi beep
// supaya alert tetap terdengar.

import { Howl } from 'howler';
import { ALERT_CODES } from '@shared/events.js';
import { PARIS } from '@shared/products.js';

// Pola beep cadangan: [frekuensi Hz, lama detik]. Dibuat berbeda supaya alert bisa dibedakan.
const BEEPS = {
  [ALERT_CODES.DISCONNECT]: [[440, 0.3], [330, 0.3], [220, 0.5]],
  [ALERT_CODES.ERROR]: [[660, 0.15], [0, 0.08], [660, 0.15]],
  [ALERT_CODES.QUEUE_OVERLOAD]: [[880, 0.12], [0, 0.06], [880, 0.12], [0, 0.06], [880, 0.12]],
  [ALERT_CODES.SUSPICIOUS_CHAT]: [[520, 0.1], [0, 0.05], [780, 0.1]],
};
const FALLBACK_BEEP = [[600, 0.3]];
const BEEP_VOLUME = 0.25;

const sounds = new Map(); // code -> { howl, failed }
let audioContext = null;

function beep(code) {
  try {
    audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
    audioContext.resume?.();
    let at = audioContext.currentTime;
    for (const [frequency, seconds] of BEEPS[code] ?? FALLBACK_BEEP) {
      if (frequency > 0) {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.frequency.value = frequency;
        oscillator.type = 'square';
        gain.gain.value = BEEP_VOLUME;
        oscillator.connect(gain).connect(audioContext.destination);
        oscillator.start(at);
        oscillator.stop(at + seconds);
      }
      at += seconds;
    }
  } catch {
    // Browser tanpa Web Audio: alert tetap tampil sebagai teks.
  }
}

function load(code) {
  if (sounds.has(code)) return sounds.get(code);
  const entry = { howl: null, failed: false };
  sounds.set(code, entry);
  const src = PARIS.alertSfx[code];
  if (!src) {
    entry.failed = true;
    return entry;
  }
  entry.howl = new Howl({
    src: [src],
    onloaderror: () => {
      entry.failed = true;
      entry.howl = null;
    },
  });
  return entry;
}

/** Muat semua file alert di awal, supaya file yang hilang diketahui sebelum alert pertama. */
export function preloadAlerts() {
  Object.keys(PARIS.alertSfx).forEach(load);
}

/** Bunyikan alert untuk `code`. Tidak pernah melempar error. */
export function playAlert(code) {
  const entry = load(code);
  if (entry.failed || !entry.howl) {
    beep(code);
    return;
  }
  // Belum selesai dimuat: Howler menunda bunyi sampai siap. Gagal dimuat: beep.
  entry.howl.once('loaderror', () => beep(code));
  entry.howl.play();
}
