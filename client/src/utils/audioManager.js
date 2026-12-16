import { Howl, Howler } from 'howler';
import { EFFECTS, GATE_MODES, PRODUCT_IDS, THEMES, VEHICLES } from '@shared/events.js';
import { DEFAULT_PRODUCT_ID, getProduct } from '@shared/products.js';

export const TTS_PRIORITY = {
  VVIP: 1,
  FOLLOW: 2,
  COMMENT: 3,
};

const MAX_TTS_QUEUE = 6;
const BUSY_DROP_COMMENT_THRESHOLD = 3;
const MAX_ACTIVE_SFX = 8;
const FALLBACK_MAX_SFX_MS = 10000;
const STALE_AGE_MS = {
  [TTS_PRIORITY.VVIP]: 18000,
  [TTS_PRIORITY.FOLLOW]: 10000,
  [TTS_PRIORITY.COMMENT]: 5500,
};

const CHANNEL_COOLDOWN_MS = {
  gift: 180,
  social: 220,
  'pay-regular': 140,
  'gate-regular': 120,
  'gate-vvip': 120,
  'vehicle-regular': 140,
  'vehicle-vvip': 140,
  'fever-stinger': 400,
  // Dinapos channels
  'dinapos-door': 220,
  'dinapos-cashier': 160,
  'dinapos-pay': 160,
  'dinapos-pay-done': 180,
  'dinapos-handover': 180,
  'dinapos-chair': 220,
  'dinapos-serve': 220,
  'dinapos-clean': 350,
  'dinapos-batch-bell': 400,
  'dinapos-overtake': 180,
  'dinapos-camera': 450,
  'dinapos-eating': 2500,
  'dinapos-vvip': 220,
};

const SFX_PRIORITY = {
  bigSpender: 3,
  feverStart: 3,
  batchBell: 3,
  giftVip: 2,
  overtake: 2,
  cameraTour: 2,
  giftSmall: 1,
  follow: 2,
  share: 1,
};

// Volume seimbang agar SFX renyah & tidak menutupi TTS maupun terasa ricuh.
const SFX_VOLUMES = {
  giftSmall: 0.5,
  giftVip: 0.65,
  bigSpender: 0.72,
  follow: 0.5,
  share: 0.42,
  feverStart: 0.68,
  inFeverMode: 0.32,
  gateOpen: 0.42,
  gateClose: 0.38,
  qrisSuccess: 0.52,
  emoneyTap: 0.52,
  operatorPay: 0.48,
  motor: 0.36,
  mobil: 0.38,
  bus: 0.4,
  // Dinapos SFX (docs/dinapos/aset.md bagian 7)
  orderBell: 0.48,
  scan: 0.48,
  payDone: 0.5,
  bagHandover: 0.46,
  plateServe: 0.46,
  chairMove: 0.38,
  cleanTable: 0.42,
  batchBell: 0.56,
  doorBell: 0.42,
  overtake: 0.52,
  cameraTour: 0.42,
  happyHourLoop: 0.3,
  eating: 0.14,
  scannerBeep: 0.46,
  storeChime: 0.44,
  expressTick: 0.5,
};

// Batas durasi maksimal tiap SFX (ms) agar suara berhenti tepat saat animasi/event selesai
// (beberapa file MP3 sumber berdurasi 3–5 detik padahal phase animasi hanya ~1 detik).
const SFX_MAX_DURATION_MS = {
  gateOpen: 820,
  gateClose: 720,
  motor: 920,
  mobil: 920,
  bus: 980,
  qrisSuccess: 1100,
  emoneyTap: 850,
  operatorPay: 1400,
  giftSmall: 1500,
  giftVip: 2200,
  bigSpender: 3200,
  follow: 1500,
  share: 950,
  feverStart: 2400,
  // Dinapos SFX
  orderBell: 1000,
  scan: 1000,
  payDone: 1050,
  bagHandover: 1050,
  plateServe: 1000,
  chairMove: 950,
  cleanTable: 2000,
  batchBell: 1800,
  doorBell: 1300,
  overtake: 1000,
  cameraTour: 1400,
  eating: 3400,
  scannerBeep: 900,
  storeChime: 1300,
  expressTick: 950,
};

const DEFAULT_FADE_OUT_MS = 180;
const FEVER_LOOP_CHANNEL = 'fever-loop';

// Profil audio tenang untuk tema Rumah Sakit (PARIS) dan lebih lembut untuk Restoran (Dinapos).
const HOSPITAL_VOLUME_MULTIPLIER = {
  motor: 0.25,
  mobil: 0.28,
  bus: 0.25,
  feverStart: 0.52,
  inFeverMode: 0.48,
  bigSpender: 0.55,
  giftVip: 0.58,
  default: 0.74,
};

const RESTORAN_VOLUME_MULTIPLIER = {
  plateServe: 0.65,
  chairMove: 0.6,
  batchBell: 0.68,
  happyHourLoop: 0.72,
  default: 0.88,
};

function getThemeVolumeMultiplier(theme, sfxKey) {
  if (theme === THEMES.RUMAH_SAKIT) {
    return HOSPITAL_VOLUME_MULTIPLIER[sfxKey] ?? HOSPITAL_VOLUME_MULTIPLIER.default;
  }
  if (theme === THEMES.RESTORAN) {
    return RESTORAN_VOLUME_MULTIPLIER[sfxKey] ?? RESTORAN_VOLUME_MULTIPLIER.default;
  }
  return 1;
}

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
 * Menormalkan singkatan/istilah agar pelafalan Web Speech API (`id-ID`) terdengar natural,
 * lancar (tanpa jeda koma patah-patah), dan tidak tertelan.
 */
export function normalizeTextForTts(text) {
  return String(text || '')
    // Pakai 'fi' (bukan 'vi' yang dibaca angka Romawi VI = 6 oleh Google TTS id-ID).
    .replace(/\bVVIP\b/gi, 'fi fi aypi')
    .replace(/\bVIP\b/gi, 'fi aypi')
    .replace(/\bQRIS\b/gi, 'kris')
    .replace(/\bE-?Money\b/gi, 'i mani')
    .replace(/\bSTMJ\b/gi, 'es te em je')
    .replace(/\bPARIS\b/g, 'Paris')
    .replace(/\bDinapos\b/gi, 'Dinapos')
    .replace(/\bSSI\b/g, 'es es ii')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Merangkai teks TTS dari template `theme.tts` atau `product.tts` sesuai jenis stage:effect.
 */
export function formatEffectTtsText(
  effect,
  product = getProduct(DEFAULT_PRODUCT_ID),
  themeId = null,
) {
  if (!effect?.type) return '';
  if (effect.type === EFFECTS.ANNOUNCEMENT) {
    return String(effect.data?.text || '').trim();
  }
  if (effect.type === EFFECTS.BATCH_TOUR && effect.data?.summary) {
    return String(effect.data.summary).trim();
  }
  if (effect.type === EFFECTS.CHAT_WALKER || effect.type === EFFECTS.CHAT_BUBBLE) {
    const body = String(effect.data?.text || '').trim();
    if (!body) return '';
    const username = effect.user?.username || 'Penonton';
    return `${username} bilang, ${body}`;
  }

  const themeTts = themeId ? product?.themes?.[themeId]?.tts : null;
  const template = themeTts?.[effect.type] || product?.tts?.[effect.type];
  if (!template) return '';

  const username = effect.user?.username || 'Penonton';
  const vehicleKey = effect.data?.vehicle;
  const vehicleLabel = product?.vehicles?.[vehicleKey]?.label || vehicleKey || 'kendaraan';
  const order = effect.data?.order;
  const menuEntry =
    order?.no && themeId
      ? product?.themes?.[themeId]?.menu?.find((m) => m.no === order.no)
      : null;
  const menuLabel = menuEntry?.tts || order?.name || 'pesanan';

  return template
    .replaceAll('{username}', username)
    .replaceAll('{vehicle}', vehicleLabel)
    .replaceAll('{menu}', menuLabel)
    .replaceAll('{count}', String(effect.data?.count ?? effect.data?.entryIds?.length ?? ''))
    .replaceAll('{names}', String(effect.data?.names || ''))
    .trim();
}

/**
 * Pemetaan jenis stage:effect ke tingkat prioritas TTS:
 * Prioritas 1: VVIP (spotlight, batch_treat, treat)
 * Prioritas 2: Follow & event penting (follow, tip, fever, batch_tour)
 * Prioritas 3: Komentar & reguler (join, share, announcement, chat)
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
    case EFFECTS.BATCH_TOUR:
      return TTS_PRIORITY.FOLLOW;
    default:
      return TTS_PRIORITY.COMMENT;
  }
}

export function createAudioManager() {
  const sounds = new Map();
  const failedKeys = new Set();
  // Melacak suara yang sedang aktif agar bisa dihentikan halus saat event selesai / digantikan.
  const activeChannelEntries = new Map();
  const activePlaybackEntries = new Set();
  const lastChannelPlayAt = new Map();

  let unlocked = false;
  let muted = false;
  let ttsEnabled = true;
  let currentProduct = getProduct(DEFAULT_PRODUCT_ID);
  let currentTheme = THEMES.RUKO;
  let feverLoopDesired = false;
  let ttsQueue = [];
  let isSpeaking = false;
  let activeWatchdog = null;
  let ttsNextTimer = null;
  let cachedVoice = null;
  let voiceListenerAttached = false;

  function resolveIndonesianVoice(forceRefresh = false) {
    if (!forceRefresh && cachedVoice) return cachedVoice;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return null;
    }
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return cachedVoice;

    const targetLang = currentProduct?.tts?.lang || 'id-ID';
    const exact = voices.find((v) => v.lang?.toLowerCase() === targetLang.toLowerCase());
    const prefix = voices.find((v) => v.lang?.toLowerCase().startsWith('id'));
    cachedVoice = exact || prefix || null;
    return cachedVoice;
  }

  const handleVoicesChanged = () => {
    resolveIndonesianVoice(true);
  };

  function ensureVoiceListener() {
    if (voiceListenerAttached || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    voiceListenerAttached = true;
    resolveIndonesianVoice();
    window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);
  }

  function getOrCreateSound(key) {
    const cacheKey = `${currentProduct.id}:${key}`;
    if (failedKeys.has(cacheKey)) return null;
    if (sounds.has(cacheKey)) return sounds.get(cacheKey);

    const src = currentProduct.sfx?.[key];
    if (!src) return null;

    const howl = new Howl({
      src: [src],
      volume: SFX_VOLUMES[key] ?? 0.5,
      preload: true,
      onloaderror: () => {
        // File SFX yang belum tersedia dilewati tanpa error (ROADMAP bagian 3).
        failedKeys.add(cacheKey);
        sounds.delete(cacheKey);
      },
      onplayerror: () => {
        // Abaikan jika browser masih menahan autoplay; akan otomatis terbuka setelah unlock().
      },
    });

    sounds.set(cacheKey, howl);
    return howl;
  }

  function preloadAllSfx() {
    Object.keys(currentProduct.sfx || {}).forEach((key) => {
      getOrCreateSound(key);
    });
  }

  function cleanupPlaybackEntry(entry) {
    if (!entry || entry.stopped) return;
    entry.stopped = true;
    if (entry.durationTimer) {
      clearTimeout(entry.durationTimer);
      entry.durationTimer = null;
    }
    if (entry.fadeTimer) {
      clearTimeout(entry.fadeTimer);
      entry.fadeTimer = null;
    }
    // Lepas listener Howl secara eksplisit agar array _onend/_onstop/_onplayerror tidak membengkak
    // saat SFX dipotong lebih awal lewat stop() di tengah banjir event.
    try {
      if (entry.onEnd) entry.howl.off('end', entry.onEnd, entry.id);
      if (entry.onStop) entry.howl.off('stop', entry.onStop, entry.id);
      if (entry.onPlayError) entry.howl.off('playerror', entry.onPlayError, entry.id);
    } catch {
      // Abaikan jika Howl sudah di-unload
    }
    entry.onEnd = null;
    entry.onStop = null;
    entry.onPlayError = null;
    activePlaybackEntries.delete(entry);
    if (entry.channel && activeChannelEntries.get(entry.channel) === entry) {
      activeChannelEntries.delete(entry.channel);
    }
  }

  function fadeOutAndStopEntry(entry, fadeMs = DEFAULT_FADE_OUT_MS) {
    if (!entry || entry.stopped) return;
    if (entry.durationTimer) {
      clearTimeout(entry.durationTimer);
      entry.durationTimer = null;
    }

    const { howl, id } = entry;
    if (!howl.playing(id)) {
      cleanupPlaybackEntry(entry);
      return;
    }

    const safeFade = Math.max(0, fadeMs);
    if (safeFade === 0) {
      howl.stop(id);
      cleanupPlaybackEntry(entry);
      return;
    }

    const currentVol = typeof howl.volume(id) === 'number' ? howl.volume(id) : entry.volume;
    howl.fade(currentVol, 0, safeFade, id);

    if (entry.fadeTimer) clearTimeout(entry.fadeTimer);
    entry.fadeTimer = setTimeout(() => {
      try {
        howl.stop(id);
      } catch {
        // Abaikan jika sudah berhenti
      }
      cleanupPlaybackEntry(entry);
    }, safeFade + 20);
  }

  function stopChannel(channel, fadeMs = 120) {
    if (!channel) return;
    const current = activeChannelEntries.get(channel);
    if (!current) return;
    activeChannelEntries.delete(channel);
    fadeOutAndStopEntry(current, fadeMs);
  }

  function clearWatchdog() {
    if (activeWatchdog !== null) {
      clearTimeout(activeWatchdog);
      activeWatchdog = null;
    }
  }

  function clearTtsNextTimer() {
    if (ttsNextTimer !== null) {
      clearTimeout(ttsNextTimer);
      ttsNextTimer = null;
    }
  }

  function clearAllTtsTimers() {
    clearWatchdog();
    clearTtsNextTimer();
  }

  function pruneStaleQueue(now = Date.now()) {
    ttsQueue = ttsQueue.filter((item) => {
      const maxAge = STALE_AGE_MS[item.priority] ?? STALE_AGE_MS[TTS_PRIORITY.COMMENT];
      return now - item.createdAt <= maxAge;
    });
  }

  function applyTtsDucking(ducked) {
    const duckFactor = ducked ? 0.38 : 1;
    activePlaybackEntries.forEach((entry) => {
      if (entry.stopped || !entry.howl.playing(entry.id)) return;
      if (entry.channel !== 'gift' && entry.channel !== FEVER_LOOP_CHANNEL) return;
      const baseTarget = Math.max(
        0,
        Math.min(1, entry.baseVolume * getThemeVolumeMultiplier(currentTheme, entry.key)),
      );
      const nextVol = baseTarget * duckFactor;
      const curVol =
        typeof entry.howl.volume(entry.id) === 'number'
          ? entry.howl.volume(entry.id)
          : entry.volume;
      entry.volume = nextVol;
      entry.howl.fade(curVol, nextVol, ducked ? 140 : 280, entry.id);
    });
  }

  function pumpTts() {
    if (muted || !ttsEnabled || !unlocked || isSpeaking) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    pruneStaleQueue();
    if (ttsQueue.length === 0) return;

    const next = ttsQueue.shift();
    const spokenText = normalizeTextForTts(next?.text);
    if (!spokenText) {
      pumpTts();
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.lang = currentProduct?.tts?.lang || 'id-ID';
      if (currentTheme === THEMES.RUMAH_SAKIT) {
        utterance.rate = next.priority === TTS_PRIORITY.VVIP ? 0.96 : 0.98;
        utterance.pitch = 0.99;
        utterance.volume = 0.92;
      } else {
        utterance.rate = next.priority === TTS_PRIORITY.VVIP ? 1.0 : 1.05;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;
      }

      const voice = resolveIndonesianVoice();
      if (voice) {
        utterance.voice = voice;
      }

      isSpeaking = true;
      const shouldDuck = next.priority <= TTS_PRIORITY.FOLLOW;
      if (shouldDuck) {
        applyTtsDucking(true);
      }

      const finish = () => {
        if (!isSpeaking) return;
        clearWatchdog();
        isSpeaking = false;
        if (shouldDuck && ttsQueue.length === 0) {
          applyTtsDucking(false);
        }
        // Jeda singkat 120ms agar kalimat terdengar alami dan tidak saling menabrak.
        clearTtsNextTimer();
        ttsNextTimer = setTimeout(() => {
          ttsNextTimer = null;
          pumpTts();
          if (!isSpeaking) {
            applyTtsDucking(false);
          }
        }, 120);
      };

      utterance.onend = finish;
      utterance.onerror = finish;

      // Safety watchdog: Chrome Web Speech kadang tidak menembakkan onend.
      const maxDurationMs = Math.min(14000, Math.max(5500, spokenText.length * 155));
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
      applyTtsDucking(false);
    }
  }

  function enqueueTts(text, priority = TTS_PRIORITY.COMMENT) {
    const clean = String(text || '').trim();
    if (!clean || muted || !ttsEnabled) return false;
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

  function evictExcessActiveSfx() {
    let nonLoopCount = 0;
    let oldestNonLoop = null;
    for (const entry of activePlaybackEntries) {
      if (entry.stopped || entry.loop) continue;
      nonLoopCount += 1;
      if (!oldestNonLoop) oldestNonLoop = entry;
    }
    if (nonLoopCount >= MAX_ACTIVE_SFX && oldestNonLoop) {
      fadeOutAndStopEntry(oldestNonLoop, 0);
    }
  }

  function playSfxInternal(key, options = {}) {
    if (muted || !unlocked) return null;
    const howl = getOrCreateSound(key);
    if (!howl) return null;

    const isLoop = Boolean(options.loop);
    const channel = options.channel || null;
    const now = Date.now();

    // Pembatasan frekuensi (throttle) saat banjir event agar AudioNode & timer tidak menumpuk.
    if (!isLoop) {
      const bucket = channel || `key:${key}`;
      const cooldownMs = channel ? (CHANNEL_COOLDOWN_MS[channel] ?? 120) : 120;
      const incomingPriority = SFX_PRIORITY[key] ?? 1;
      const prevPlay = lastChannelPlayAt.get(bucket);
      if (
        prevPlay &&
        now - prevPlay.at < cooldownMs &&
        incomingPriority <= prevPlay.priority
      ) {
        return null;
      }
      lastChannelPlayAt.set(bucket, { at: now, priority: incomingPriority });
      if (lastChannelPlayAt.size > 32) {
        const oldestKey = lastChannelPlayAt.keys().next().value;
        if (oldestKey) lastChannelPlayAt.delete(oldestKey);
      }
    }

    if (channel) {
      const current = activeChannelEntries.get(channel);
      // Jika sedang banjir pada channel yang sama, hentikan langsung tanpa fade berlapis.
      const rapidReplace =
        current &&
        (now - current.startedAt < 250 || activePlaybackEntries.size >= MAX_ACTIVE_SFX);
      stopChannel(channel, rapidReplace ? 0 : (options.replaceFadeMs ?? 90));
    }

    if (!isLoop) {
      evictExcessActiveSfx();
    }

    try {
      const baseVol =
        typeof options.volume === 'number'
          ? options.volume
          : (SFX_VOLUMES[key] ?? 0.5);
      const targetVol = Math.max(
        0,
        Math.min(1, baseVol * getThemeVolumeMultiplier(currentTheme, key)),
      );
      const id = howl.play();
      howl.loop(isLoop, id);

      if (typeof options.fadeInMs === 'number' && options.fadeInMs > 0) {
        howl.volume(0, id);
        howl.fade(0, targetVol, options.fadeInMs, id);
      } else {
        howl.volume(targetVol, id);
      }

      if (typeof options.rate === 'number') {
        howl.rate(options.rate, id);
      }

      const entry = {
        key,
        howl,
        id,
        channel,
        baseVolume: baseVol,
        volume: targetVol,
        loop: isLoop,
        startedAt: now,
        durationTimer: null,
        fadeTimer: null,
        onEnd: null,
        onStop: null,
        onPlayError: null,
        stopped: false,
      };

      activePlaybackEntries.add(entry);
      if (channel) {
        activeChannelEntries.set(channel, entry);
      }

      const onFinished = () => {
        cleanupPlaybackEntry(entry);
      };
      entry.onStop = onFinished;
      entry.onPlayError = onFinished;
      howl.once('stop', onFinished, id);
      howl.once('playerror', onFinished, id);

      if (!isLoop) {
        entry.onEnd = onFinished;
        howl.once('end', onFinished, id);
      }

      const maxDurationMs =
        options.maxDurationMs !== undefined
          ? options.maxDurationMs
          : isLoop
            ? null
            : (SFX_MAX_DURATION_MS[key] ?? FALLBACK_MAX_SFX_MS);

      if (typeof maxDurationMs === 'number' && maxDurationMs > 0) {
        const fadeOutMs = Math.min(
          options.fadeOutMs ?? DEFAULT_FADE_OUT_MS,
          Math.max(60, Math.floor(maxDurationMs * 0.45)),
        );
        const fadeStartDelay = Math.max(40, maxDurationMs - fadeOutMs);

        entry.durationTimer = setTimeout(() => {
          fadeOutAndStopEntry(entry, fadeOutMs);
        }, fadeStartDelay);
      }

      return id;
    } catch {
      return null;
    }
  }

  function syncFeverLoopPlayback() {
    const existing = activeChannelEntries.get(FEVER_LOOP_CHANNEL);
    if (!feverLoopDesired || muted || !unlocked) {
      if (existing) {
        stopChannel(FEVER_LOOP_CHANNEL, 380);
      }
      return;
    }
    if (existing && !existing.stopped && existing.howl.playing(existing.id)) {
      return;
    }
    const loopKey =
      currentProduct.id === PRODUCT_IDS.DINAPOS &&
      currentProduct.sfx?.happyHourLoop &&
      !failedKeys.has(`${currentProduct.id}:happyHourLoop`)
        ? 'happyHourLoop'
        : 'inFeverMode';
    playSfxInternal(loopKey, {
      channel: FEVER_LOOP_CHANNEL,
      loop: true,
      fadeInMs: 360,
    });
  }

  return {
    /**
     * Membuka izin audio browser (Chrome window capture) setelah satu klik user.
     */
    unlock() {
      unlocked = true;
      ensureVoiceListener();

      Howler.mute(muted);
      preloadAllSfx();

      // Resume AudioContext setelah preloadAllSfx agar Howler.ctx pasti sudah terbentuk (termasuk di HTTPS).
      try {
        if (Howler.ctx && Howler.ctx.state === 'suspended') {
          Howler.ctx.resume?.()?.catch?.(() => {});
        }
      } catch {
        // Abaikan jika AudioContext belum diinisialisasi
      }

      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.resume?.();
        }
      } catch {
        // Abaikan jika speechSynthesis tidak perlu resume
      }

      if (!muted) {
        syncFeverLoopPlayback();
        pumpTts();
      }
    },

    isUnlocked() {
      return unlocked;
    },

    isMuted() {
      return muted;
    },

    isTtsEnabled() {
      return ttsEnabled;
    },

    /**
     * Sinkronisasi toggle TTS global dari panel kontrol (`state.ttsEnabled`).
     * Saat `false`, hanya TTS yang berhenti; seluruh SFX tetap berjalan normal.
     */
    setTtsEnabled(nextEnabled) {
      const normalized = nextEnabled !== false;
      if (ttsEnabled === normalized) return;
      ttsEnabled = normalized;

      if (!ttsEnabled) {
        ttsQueue = [];
        clearAllTtsTimers();
        isSpeaking = false;
        applyTtsDucking(false);
        try {
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
          }
        } catch {
          // Abaikan
        }
      } else if (unlocked && !muted) {
        pumpTts();
      }
    },

    getTheme() {
      return currentTheme;
    },

    getProduct() {
      return currentProduct;
    },

    /**
     * Sinkronisasi produk aktif (`paris` / `dinapos`) dari state:update.
     */
    setProduct(nextProduct) {
      const resolved =
        typeof nextProduct === 'string'
          ? getProduct(nextProduct)
          : nextProduct?.id
            ? nextProduct
            : getProduct(DEFAULT_PRODUCT_ID);
      if (currentProduct.id === resolved.id) return;
      currentProduct = resolved;
      if (unlocked) {
        preloadAllSfx();
        if (feverLoopDesired) {
          stopChannel(FEVER_LOOP_CHANNEL, 120);
          syncFeverLoopPlayback();
        }
      }
    },

    /**
     * Sinkronisasi tema aktif agar tema Rumah Sakit menerapkan profil audio tenang.
     */
    setTheme(nextTheme) {
      const normalized = nextTheme || THEMES.RUKO;
      if (currentTheme === normalized) return;
      currentTheme = normalized;

      // Sesuaikan volume suara aktif (terutama loop Fever Mode) secara halus saat ganti tema.
      activePlaybackEntries.forEach((entry) => {
        if (entry.stopped || !entry.howl.playing(entry.id)) return;
        const nextVol = Math.max(
          0,
          Math.min(1, entry.baseVolume * getThemeVolumeMultiplier(currentTheme, entry.key)),
        );
        const curVol =
          typeof entry.howl.volume(entry.id) === 'number'
            ? entry.howl.volume(entry.id)
            : entry.volume;
        entry.volume = nextVol;
        entry.howl.fade(curVol, nextVol, 280, entry.id);
      });
    },

    /**
     * Sinkronisasi status loop audio Fever Mode (`inFeverMode`).
     */
    setFeverActive(active) {
      feverLoopDesired = Boolean(active);
      syncFeverLoopPlayback();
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
        clearAllTtsTimers();
        isSpeaking = false;
        Array.from(activePlaybackEntries).forEach((entry) => fadeOutAndStopEntry(entry, 0));
        try {
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
          }
        } catch {
          // Abaikan
        }
      } else if (unlocked) {
        syncFeverLoopPlayback();
        pumpTts();
      }
    },

    /**
     * Memutar SFX berdasarkan kunci pada PARIS.sfx dengan dukungan:
     * - `channel`: suara baru di channel yang sama menggantikan suara lama secara halus (anti tumpang tindih).
     * - `loop`: memutar berulang (mis. `inFeverMode`) hingga dihentikan lewat `stopChannel`.
     * - `maxDurationMs` + `fadeOutMs`: memotong & memudarkan SFX panjang tepat saat event selesai.
     */
    playSfx(key, options = {}) {
      return playSfxInternal(key, options);
    },

    /**
     * Menghentikan suara yang sedang berjalan pada channel tertentu secara halus.
     */
    stopChannel(channel, fadeMs = 140) {
      stopChannel(channel, fadeMs);
    },

    /**
     * Memutar SFX pembayaran sesuai mode gate (Operator / Manless QRIS atau E-Money).
     */
    playPaySfx(gateMode, preferredMethod, options = {}) {
      const mergedOptions = { channel: 'pay-regular', ...options };

      if (gateMode === GATE_MODES.OPERATOR) {
        return this.playSfx('operatorPay', mergedOptions);
      }

      const candidates = currentProduct.gateModes?.[gateMode]?.paySfx || ['qrisSuccess', 'emoneyTap'];
      if (preferredMethod === 'qris' && candidates.includes('qrisSuccess')) {
        return this.playSfx('qrisSuccess', mergedOptions);
      }
      if (preferredMethod === 'emoney' && candidates.includes('emoneyTap')) {
        return this.playSfx('emoneyTap', mergedOptions);
      }
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      return this.playSfx(pick, mergedOptions);
    },

    /**
     * Memutar SFX kendaraan keluar sesuai product.vehicles[vehicle].exitSfx.
     */
    playVehicleExitSfx(vehicle, options = {}) {
      const vehiclesMap = currentProduct.vehicles;
      if (!vehiclesMap) return null;
      const safeVehicle = vehiclesMap[vehicle] ? vehicle : VEHICLES.MOBIL;
      const sfxKey = vehiclesMap[safeVehicle]?.exitSfx || 'mobil';
      return this.playSfx(sfxKey, options);
    },

    /**
     * Memasukkan teks bebas ke antrean TTS berprioritas.
     */
    speak(text, priority = TTS_PRIORITY.COMMENT) {
      return enqueueTts(text, priority);
    },

    /**
     * Memasukkan stage:effect ke antrean TTS berdasarkan template produk & tema aktif.
     */
    speakEffect(effect) {
      const text = formatEffectTtsText(effect, currentProduct, currentTheme);
      if (!text) return false;
      const priority = getEffectTtsPriority(effect.type);
      return enqueueTts(text, priority);
    },

    /**
     * Membersihkan seluruh suara sesaat & antrean TTS tanpa melepas status unlock maupun cache SFX.
     * Dipakai saat socket terputus / tersambung ulang agar tidak ada audio tertinggal atau ganda.
     */
    resetTransient() {
      feverLoopDesired = false;
      ttsQueue = [];
      clearAllTtsTimers();
      isSpeaking = false;
      lastChannelPlayAt.clear();
      Array.from(activePlaybackEntries).forEach((entry) => fadeOutAndStopEntry(entry, 0));
      activeChannelEntries.clear();
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // Abaikan
      }
    },

    /**
     * Menghentikan semua audio & mengosongkan antrean TTS (saat unmount).
     */
    stopAll() {
      this.resetTransient();
      try {
        Howler.stop();
      } catch {
        // Abaikan
      }
    },

    /**
     * Melepas seluruh node Howl & listener voiceschanged jika instance tidak lagi dipakai.
     */
    dispose() {
      this.stopAll();
      sounds.forEach((howl) => {
        try {
          howl.unload();
        } catch {
          // Abaikan
        }
      });
      sounds.clear();
      if (voiceListenerAttached && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoicesChanged);
        voiceListenerAttached = false;
      }
    },

    getQueueLength() {
      pruneStaleQueue();
      return ttsQueue.length;
    },

    getMetrics() {
      pruneStaleQueue();
      return {
        ttsQueueLength: ttsQueue.length,
        isSpeaking,
        activeSfxCount: activePlaybackEntries.size,
        loadedSfxCount: sounds.size,
        unlocked,
        muted,
        ttsEnabled,
      };
    },
  };
}

export const audioManager = createAudioManager();
