import { Howl, Howler } from 'howler';
import { EFFECTS, GATE_MODES, VEHICLES } from '@shared/events.js';
import { PARIS } from '@shared/products.js';

export const TTS_PRIORITY = {
  VVIP: 1,
  FOLLOW: 2,
  COMMENT: 3,
};

const MAX_TTS_QUEUE = 6;
const BUSY_DROP_COMMENT_THRESHOLD = 3;
const STALE_AGE_MS = {
  [TTS_PRIORITY.VVIP]: 20000,
  [TTS_PRIORITY.FOLLOW]: 12000,
  [TTS_PRIORITY.COMMENT]: 7500,
};

// Volume seimbang agar SFX terasa hidup tanpa menenggelamkan suara TTS.
const SFX_VOLUMES = {
  giftSmall: 0.55,
  giftVip: 0.72,
  bigSpender: 0.78,
  follow: 0.55,
  share: 0.45,
  feverStart: 0.75,
  inFeverMode: 0.35,
  gateOpen: 0.52,
  gateClose: 0.44,
  qrisSuccess: 0.62,
  emoneyTap: 0.62,
  operatorPay: 0.55,
  motor: 0.45,
  mobil: 0.48,
  bus: 0.5,
};

/**
 * Memilih metode bayar Manless ('qris' | 'emoney') secara deterministik berdasarkan entry.id
 * agar animasi Kiosk Manless dan SFX (qrisSuccess vs emoneyTap) selalu sinkron.
 */
export function getManlessPaymentMethod(entryId) {
  const str = String(entryId || '');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash % 2 === 0 ? 'qris' : 'emoney';
}

/**
 * Merangkai teks TTS dari template PARIS.tts sesuai jenis stage:effect.
 */
export function formatEffectTtsText(effect) {
  if (!effect?.type) return '';
  if (effect.type === EFFECTS.ANNOUNCEMENT) {
    return String(effect.data?.text || '').trim();
  }

  const template = PARIS.tts[effect.type];
  if (!template) return '';

  const username = effect.user?.username || 'Penonton';
  const vehicleKey = effect.data?.vehicle;
  const vehicleLabel = PARIS.vehicles[vehicleKey]?.label || vehicleKey || 'kendaraan';

  return template
    .replaceAll('{username}', username)
    .replaceAll('{vehicle}', vehicleLabel)
    .trim();
}

/**
 * Pemetaan jenis stage:effect ke tingkat prioritas TTS:
 * Prioritas 1: VVIP (spotlight, batch_treat, treat)
 * Prioritas 2: Follow & event penting (follow, tip, fever)
 * Prioritas 3: Komentar & reguler (join, share, announcement)
 */
export function getEffectTtsPriority(effectType) {
  switch (effectType) {
    case EFFECTS.SPOTLIGHT:
    case EFFECTS.BATCH_TREAT:
    case EFFECTS.TREAT:
      return TTS_PRIORITY.VVIP;
    case EFFECTS.FOLLOW:
    case EFFECTS.TIP:
    case EFFECTS.FEVER_START:
    case EFFECTS.FEVER_END:
      return TTS_PRIORITY.FOLLOW;
    default:
      return TTS_PRIORITY.COMMENT;
  }
}

export function createAudioManager() {
  const sounds = new Map();
  const failedKeys = new Set();

  let unlocked = false;
  let muted = false;
  let ttsQueue = [];
  let isSpeaking = false;
  let activeWatchdog = null;
  let cachedVoice = null;
  let voiceListenerAttached = false;

  function resolveIndonesianVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return null;
    }
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return cachedVoice;

    const exact = voices.find((v) => v.lang?.toLowerCase() === PARIS.tts.lang.toLowerCase());
    const prefix = voices.find((v) => v.lang?.toLowerCase().startsWith('id'));
    cachedVoice = exact || prefix || null;
    return cachedVoice;
  }

  function ensureVoiceListener() {
    if (voiceListenerAttached || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    voiceListenerAttached = true;
    resolveIndonesianVoice();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      resolveIndonesianVoice();
    });
  }

  function getOrCreateSound(key) {
    if (failedKeys.has(key)) return null;
    if (sounds.has(key)) return sounds.get(key);

    const src = PARIS.sfx[key];
    if (!src) return null;

    const howl = new Howl({
      src: [src],
      volume: SFX_VOLUMES[key] ?? 0.55,
      preload: true,
      onloaderror: () => {
        // File SFX yang belum tersedia dilewati tanpa error (ROADMAP bagian 3).
        failedKeys.add(key);
        sounds.delete(key);
      },
      onplayerror: () => {
        // Abaikan jika browser masih menahan autoplay; akan otomatis terbuka setelah unlock().
      },
    });

    sounds.set(key, howl);
    return howl;
  }

  function preloadAllSfx() {
    Object.keys(PARIS.sfx).forEach((key) => {
      getOrCreateSound(key);
    });
  }

  function clearWatchdog() {
    if (activeWatchdog !== null) {
      clearTimeout(activeWatchdog);
      activeWatchdog = null;
    }
  }

  function pruneStaleQueue(now = Date.now()) {
    ttsQueue = ttsQueue.filter((item) => {
      const maxAge = STALE_AGE_MS[item.priority] ?? STALE_AGE_MS[TTS_PRIORITY.COMMENT];
      return now - item.createdAt <= maxAge;
    });
  }

  function pumpTts() {
    if (muted || !unlocked || isSpeaking) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    pruneStaleQueue();
    if (ttsQueue.length === 0) return;

    const next = ttsQueue.shift();
    if (!next?.text) {
      pumpTts();
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(next.text);
      utterance.lang = PARIS.tts.lang;
      utterance.rate = next.priority === TTS_PRIORITY.VVIP ? 1.04 : 1.08;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      const voice = resolveIndonesianVoice();
      if (voice) {
        utterance.voice = voice;
      }

      isSpeaking = true;

      const finish = () => {
        if (!isSpeaking) return;
        clearWatchdog();
        isSpeaking = false;
        // Jeda singkat 120ms agar kalimat terdengar alami dan tidak saling menabrak.
        setTimeout(() => {
          pumpTts();
        }, 120);
      };

      utterance.onend = finish;
      utterance.onerror = finish;

      // Safety watchdog: Chrome Web Speech kadang tidak menembakkan onend.
      const maxDurationMs = Math.min(14000, Math.max(5500, next.text.length * 145));
      clearWatchdog();
      activeWatchdog = setTimeout(() => {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Abaikan error pembatalan
        }
        finish();
      }, maxDurationMs);

      window.speechSynthesis.speak(utterance);
    } catch {
      clearWatchdog();
      isSpeaking = false;
    }
  }

  function enqueueTts(text, priority = TTS_PRIORITY.COMMENT) {
    const clean = String(text || '').trim();
    if (!clean || muted) return false;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;

    const now = Date.now();
    pruneStaleQueue(now);

    // Saat ramai, buang ucapan reguler (komentar) agar tidak menumpuk & basi.
    if (
      priority >= TTS_PRIORITY.COMMENT &&
      ttsQueue.length >= BUSY_DROP_COMMENT_THRESHOLD
    ) {
      return false;
    }

    // Jika antrean penuh, singkirkan item prioritas paling rendah (reguler tertua).
    if (ttsQueue.length >= MAX_TTS_QUEUE) {
      let dropIdx = -1;
      for (let i = ttsQueue.length - 1; i >= 0; i -= 1) {
        if (ttsQueue[i].priority > priority) {
          dropIdx = i;
          break;
        }
      }
      if (dropIdx === -1) {
        // Jika semua item memiliki prioritas sama atau lebih tinggi, buang item reguler atau item baru.
        if (priority >= TTS_PRIORITY.COMMENT) return false;
        ttsQueue.pop();
      } else {
        ttsQueue.splice(dropIdx, 1);
      }
    }

    const item = { text: clean, priority, createdAt: now };

    // Sisipkan berdasarkan prioritas (angka kecil lebih tinggi), FIFO dalam prioritas sama.
    const insertIdx = ttsQueue.findIndex((queued) => queued.priority > priority);
    if (insertIdx === -1) {
      ttsQueue.push(item);
    } else {
      ttsQueue.splice(insertIdx, 0, item);
    }

    if (unlocked && !isSpeaking) {
      pumpTts();
    }
    return true;
  }

  return {
    /**
     * Membuka izin audio browser (Chrome window capture) setelah satu klik user.
     */
    unlock() {
      unlocked = true;
      ensureVoiceListener();

      try {
        if (Howler.ctx && Howler.ctx.state === 'suspended') {
          Howler.ctx.resume();
        }
      } catch {
        // Abaikan jika AudioContext belum diinisialisasi
      }

      Howler.mute(muted);
      preloadAllSfx();

      if (!muted) {
        pumpTts();
      }
    },

    isUnlocked() {
      return unlocked;
    },

    isMuted() {
      return muted;
    },

    /**
     * Sinkronisasi mute dari state:update (`state.muted`).
     */
    setMuted(nextMuted) {
      const normalized = Boolean(nextMuted);
      if (muted === normalized) {
        Howler.mute(normalized);
        return;
      }

      muted = normalized;
      Howler.mute(muted);

      if (muted) {
        ttsQueue = [];
        clearWatchdog();
        isSpeaking = false;
        try {
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
          }
        } catch {
          // Abaikan
        }
      } else if (unlocked) {
        pumpTts();
      }
    },

    /**
     * Memutar SFX berdasarkan kunci pada PARIS.sfx.
     */
    playSfx(key, options = {}) {
      if (muted || !unlocked) return null;
      const howl = getOrCreateSound(key);
      if (!howl) return null;

      try {
        const id = howl.play();
        if (typeof options.volume === 'number') {
          howl.volume(options.volume, id);
        }
        if (typeof options.rate === 'number') {
          howl.rate(options.rate, id);
        }
        return id;
      } catch {
        return null;
      }
    },

    /**
     * Memutar SFX pembayaran sesuai mode gate (Operator / Manless QRIS atau E-Money).
     */
    playPaySfx(gateMode, preferredMethod) {
      if (gateMode === GATE_MODES.OPERATOR) {
        return this.playSfx('operatorPay');
      }

      const candidates = PARIS.gateModes[gateMode]?.paySfx || ['qrisSuccess', 'emoneyTap'];
      if (preferredMethod === 'qris' && candidates.includes('qrisSuccess')) {
        return this.playSfx('qrisSuccess');
      }
      if (preferredMethod === 'emoney' && candidates.includes('emoneyTap')) {
        return this.playSfx('emoneyTap');
      }
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      return this.playSfx(pick);
    },

    /**
     * Memutar SFX kendaraan keluar sesuai PARIS.vehicles[vehicle].exitSfx.
     */
    playVehicleExitSfx(vehicle) {
      const safeVehicle = PARIS.vehicles[vehicle] ? vehicle : VEHICLES.MOBIL;
      const sfxKey = PARIS.vehicles[safeVehicle]?.exitSfx || 'mobil';
      return this.playSfx(sfxKey);
    },

    /**
     * Memasukkan teks bebas ke antrean TTS berprioritas.
     */
    speak(text, priority = TTS_PRIORITY.COMMENT) {
      return enqueueTts(text, priority);
    },

    /**
     * Memasukkan stage:effect ke antrean TTS berdasarkan template PARIS.tts & prioritas.
     */
    speakEffect(effect) {
      const text = formatEffectTtsText(effect);
      if (!text) return false;
      const priority = getEffectTtsPriority(effect.type);
      return enqueueTts(text, priority);
    },

    /**
     * Menghentikan semua audio & mengosongkan antrean TTS (saat unmount).
     */
    stopAll() {
      ttsQueue = [];
      clearWatchdog();
      isSpeaking = false;
      try {
        Howler.stop();
      } catch {
        // Abaikan
      }
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // Abaikan
      }
    },

    getQueueLength() {
      pruneStaleQueue();
      return ttsQueue.length;
    },
  };
}

export const audioManager = createAudioManager();
