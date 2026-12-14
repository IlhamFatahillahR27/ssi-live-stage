import { useCallback, useEffect, useRef, useState } from 'react';
import { EFFECTS, GATE_MODES, PHASES } from '@shared/events.js';
import { PARIS } from '@shared/products.js';
import {
  audioManager,
  getManlessPaymentMethod,
} from '../../utils/audioManager.js';

const SPOTLIGHT_GAP_MS = 240;
const TIP_DURATION_MS = 3400;
const TREAT_BANNER_MS = 4200;
const TREATED_HIGHLIGHT_MS = 3600;

/**
 * Mengorkestrasi efek audio (Howler SFX + TTS Queue), antrean Spotlight,
 * toast Tip, highlight Traktir/Batch Traktir, dan trigger Konfeti 100+ coin
 * berdasarkan aliran `state:update` dan `stage:effect`.
 *
 * Hanya aktif pada Panel Game (`enabled = true`), nonaktif pada Panel Header.
 */
export function useStageDirector({ stageState, enabled = true }) {
  const [activeSpotlight, setActiveSpotlight] = useState(null);
  const [spotlightPendingCount, setSpotlightPendingCount] = useState(0);
  const [tipToasts, setTipToasts] = useState([]);
  const [treatBanner, setTreatBanner] = useState(null);
  const [treatedEntryIds, setTreatedEntryIds] = useState(() => new Set());
  const [confettiSignal, setConfettiSignal] = useState(0);

  const spotlightQueueRef = useRef([]);
  const activeSpotlightRef = useRef(null);
  const spotlightTimerRef = useRef(null);
  const spotlightGapTimerRef = useRef(null);
  const treatBannerTimerRef = useRef(null);
  const tipTimersRef = useRef(new Map());
  const treatedTimersRef = useRef(new Map());
  const idCounterRef = useRef(1);
  const lastGiftSfxAtRef = useRef(0);

  // Referensi snapshot sebelumnya untuk mendeteksi transisi phase & palang.
  const prevStateRef = useRef({
    initialized: false,
    regularFrontId: null,
    regularFrontPhase: null,
    regularBarrierOpen: false,
    vvipFrontId: null,
    vvipFrontPhase: null,
    vvipBarrierOpen: false,
  });

  // Sinkronisasi mute dari state:update (roadmap Tahap 2B).
  useEffect(() => {
    if (!enabled) return;
    audioManager.setMuted(Boolean(stageState?.muted));
  }, [enabled, stageState?.muted]);

  // Bersihkan seluruh timer dan audio saat unmount / panel berubah.
  useEffect(() => {
    if (!enabled) return undefined;
    return () => {
      if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);
      if (spotlightGapTimerRef.current) clearTimeout(spotlightGapTimerRef.current);
      if (treatBannerTimerRef.current) clearTimeout(treatBannerTimerRef.current);
      tipTimersRef.current.forEach((timer) => clearTimeout(timer));
      tipTimersRef.current.clear();
      treatedTimersRef.current.forEach((timer) => clearTimeout(timer));
      treatedTimersRef.current.clear();
      audioManager.stopAll();
    };
  }, [enabled]);

  // Deteksi transisi state kendaraan & palang parkir agar suara hanya muncul saat event berlangsung
  // dan langsung berhenti halus begitu phase selesai (tidak menumpuk atau menggantung).
  useEffect(() => {
    if (!enabled || !stageState) return;

    const regularFront = stageState.lanes?.regular?.visible?.[0] || null;
    const vvipFront = stageState.lanes?.vvip?.visible?.[0] || null;
    const regularBarrierOpen = regularFront?.phase === PHASES.EXITING;
    const vvipBarrierOpen = vvipFront?.phase === PHASES.EXITING;
    const gateMode = stageState.setup?.gateMode || GATE_MODES.MANLESS;
    const serviceTiming = PARIS.rules.serviceMs[gateMode] || PARIS.rules.serviceMs.manless;

    const prev = prevStateRef.current;

    // Abaikan snapshot pertama (initial connect / refresh) agar tidak bunyi mendadak.
    if (!prev.initialized) {
      prevStateRef.current = {
        initialized: true,
        regularFrontId: regularFront?.id || null,
        regularFrontPhase: regularFront?.phase || null,
        regularBarrierOpen,
        vvipFrontId: vvipFront?.id || null,
        vvipFrontPhase: vvipFront?.phase || null,
        vvipBarrierOpen,
      };
      return;
    }

    // --- Transisi Jalur Reguler ---
    const regularWasPaying = prev.regularFrontPhase === PHASES.PAYING;
    const regularIsPaying = regularFront?.phase === PHASES.PAYING && !regularFront.paid;
    const regularEnteredPaying =
      regularIsPaying &&
      (prev.regularFrontId !== regularFront.id || prev.regularFrontPhase !== PHASES.PAYING);

    if (regularEnteredPaying) {
      const method = getManlessPaymentMethod(regularFront.id);
      audioManager.playPaySfx(gateMode, method, {
        channel: 'pay-regular',
        maxDurationMs: Math.min(serviceTiming.paying - 100, 1400),
      });
    } else if (regularWasPaying && !regularIsPaying) {
      // Hentikan suara bayar tepat saat fase paying selesai (atau ditraktir).
      audioManager.stopChannel('pay-regular', 110);
    }

    const regularEnteredExiting =
      regularFront &&
      regularFront.phase === PHASES.EXITING &&
      (prev.regularFrontId !== regularFront.id || prev.regularFrontPhase !== PHASES.EXITING);

    if (regularEnteredExiting) {
      // Hanya bunyi saat palang baru terbuka & kendaraan mulai melaju; dibatasi pas durasi exiting.
      const exitWindow = Math.max(550, serviceTiming.exiting - 80);
      if (!prev.regularBarrierOpen) {
        audioManager.playSfx('gateOpen', {
          channel: 'gate-regular',
          maxDurationMs: Math.min(780, exitWindow),
        });
      }
      audioManager.playVehicleExitSfx(regularFront.vehicle, {
        channel: 'vehicle-regular',
        maxDurationMs: Math.min(900, exitWindow),
      });
    } else if (prev.regularBarrierOpen && !regularBarrierOpen) {
      // Kendaraan selesai keluar & palang menutup: hentikan suara kendaraan, putar gateClose singkat.
      audioManager.stopChannel('vehicle-regular', 130);
      audioManager.playSfx('gateClose', {
        channel: 'gate-regular',
        maxDurationMs: 680,
      });
    }

    // --- Transisi Jalur VVIP ---
    const vvipEnteredExiting =
      vvipFront &&
      vvipFront.phase === PHASES.EXITING &&
      (prev.vvipFrontId !== vvipFront.id || prev.vvipFrontPhase !== PHASES.EXITING);

    if (vvipEnteredExiting) {
      const exitWindow = Math.max(550, serviceTiming.exiting - 80);
      if (!prev.vvipBarrierOpen) {
        audioManager.playSfx('gateOpen', {
          channel: 'gate-vvip',
          maxDurationMs: Math.min(780, exitWindow),
        });
      }
      audioManager.playVehicleExitSfx(vvipFront.vehicle, {
        channel: 'vehicle-vvip',
        maxDurationMs: Math.min(900, exitWindow),
      });
    } else if (prev.vvipBarrierOpen && !vvipBarrierOpen) {
      audioManager.stopChannel('vehicle-vvip', 130);
      audioManager.playSfx('gateClose', {
        channel: 'gate-vvip',
        maxDurationMs: 680,
      });
    }

    prevStateRef.current = {
      initialized: true,
      regularFrontId: regularFront?.id || null,
      regularFrontPhase: regularFront?.phase || null,
      regularBarrierOpen,
      vvipFrontId: vvipFront?.id || null,
      vvipFrontPhase: vvipFront?.phase || null,
      vvipBarrierOpen,
    };
  }, [enabled, stageState]);

  const showNextSpotlight = useCallback(() => {
    if (activeSpotlightRef.current) return;
    if (spotlightQueueRef.current.length === 0) {
      setSpotlightPendingCount(0);
      return;
    }

    const next = spotlightQueueRef.current.shift();
    activeSpotlightRef.current = next;
    setActiveSpotlight(next);
    setSpotlightPendingCount(spotlightQueueRef.current.length);

    if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);
    spotlightTimerRef.current = setTimeout(() => {
      activeSpotlightRef.current = null;
      setActiveSpotlight(null);

      if (spotlightQueueRef.current.length > 0) {
        spotlightGapTimerRef.current = setTimeout(() => {
          showNextSpotlight();
        }, SPOTLIGHT_GAP_MS);
      } else {
        setSpotlightPendingCount(0);
      }
    }, next.durationMs);
  }, []);

  const enqueueSpotlight = useCallback(
    (effect) => {
      const coins = Number(effect.data?.coins) || 0;
      const isBigSpender = coins >= PARIS.rules.coins.batchMin;
      const item = {
        id: `spot-${idCounterRef.current++}`,
        username: effect.user?.username || 'Sultan',
        avatarUrl: effect.user?.avatarUrl || '',
        coins,
        isBigSpender,
        durationMs: PARIS.rules.spotlightMs || 5000,
      };

      spotlightQueueRef.current.push(item);
      if (!activeSpotlightRef.current) {
        showNextSpotlight();
      } else {
        setSpotlightPendingCount(spotlightQueueRef.current.length);
      }
    },
    [showNextSpotlight],
  );

  const triggerTipToast = useCallback((effect) => {
    const id = `tip-${idCounterRef.current++}`;
    const toast = {
      id,
      username: effect.user?.username || 'Penonton',
      avatarUrl: effect.user?.avatarUrl || '',
      coins: Number(effect.data?.coins) || 1,
    };

    setTipToasts((prev) => [...prev.slice(-2), toast]);

    const timer = setTimeout(() => {
      setTipToasts((prev) => prev.filter((item) => item.id !== id));
      tipTimersRef.current.delete(id);
    }, TIP_DURATION_MS);
    tipTimersRef.current.set(id, timer);
  }, []);

  const highlightTreatedEntries = useCallback((entryIds) => {
    if (!Array.isArray(entryIds) || entryIds.length === 0) return;

    setTreatedEntryIds((prev) => {
      const next = new Set(prev);
      entryIds.forEach((entryId) => next.add(entryId));
      return next;
    });

    entryIds.forEach((entryId) => {
      const existingTimer = treatedTimersRef.current.get(entryId);
      if (existingTimer) clearTimeout(existingTimer);

      const timer = setTimeout(() => {
        setTreatedEntryIds((prev) => {
          if (!prev.has(entryId)) return prev;
          const next = new Set(prev);
          next.delete(entryId);
          return next;
        });
        treatedTimersRef.current.delete(entryId);
      }, TREATED_HIGHLIGHT_MS);

      treatedTimersRef.current.set(entryId, timer);
    });
  }, []);

  const triggerTreatBanner = useCallback(
    (effect, isBatch) => {
      const entryIds = Array.isArray(effect.data?.entryIds) ? effect.data.entryIds : [];
      highlightTreatedEntries(entryIds);

      const banner = {
        id: `treat-${idCounterRef.current++}`,
        username: effect.user?.username || 'Sultan',
        avatarUrl: effect.user?.avatarUrl || '',
        count: entryIds.length,
        isBatch,
      };

      setTreatBanner(banner);
      if (treatBannerTimerRef.current) clearTimeout(treatBannerTimerRef.current);
      treatBannerTimerRef.current = setTimeout(() => {
        setTreatBanner(null);
      }, TREAT_BANNER_MS);
    },
    [highlightTreatedEntries],
  );

  const fireConfetti = useCallback(() => {
    setConfettiSignal((prev) => prev + 1);
  }, []);

  /**
   * Dipanggil oleh StageView setiap menerima event `stage:effect`.
   */
  const handleStageEffect = useCallback(
    (effect) => {
      if (!enabled || !effect?.type) return;

      switch (effect.type) {
        case EFFECTS.JOIN: {
          audioManager.speakEffect(effect);
          break;
        }

        case EFFECTS.TIP: {
          audioManager.playSfx('giftSmall', { channel: 'gift' });
          audioManager.speakEffect(effect);
          triggerTipToast(effect);
          break;
        }

        case EFFECTS.SPOTLIGHT: {
          const coins = Number(effect.data?.coins) || 0;
          const isBigSpender = coins >= PARIS.rules.coins.batchMin;
          if (isBigSpender) {
            audioManager.playSfx('bigSpender', { channel: 'gift' });
            fireConfetti();
          } else {
            audioManager.playSfx('giftVip', { channel: 'gift' });
          }
          lastGiftSfxAtRef.current = Date.now();
          audioManager.speakEffect(effect);
          enqueueSpotlight(effect);
          break;
        }

        case EFFECTS.TREAT: {
          // Jangan timpa fanfare giftVip/bigSpender yang baru saja diputar oleh spotlight.
          if (Date.now() - lastGiftSfxAtRef.current > 1500) {
            audioManager.playSfx('giftVip', { channel: 'gift', volume: 0.5, maxDurationMs: 1600 });
            lastGiftSfxAtRef.current = Date.now();
          }
          audioManager.speakEffect(effect);
          triggerTreatBanner(effect, false);
          break;
        }

        case EFFECTS.BATCH_TREAT: {
          if (Date.now() - lastGiftSfxAtRef.current > 1500) {
            audioManager.playSfx('bigSpender', { channel: 'gift' });
            lastGiftSfxAtRef.current = Date.now();
          }
          audioManager.speakEffect(effect);
          triggerTreatBanner(effect, true);
          fireConfetti();
          break;
        }

        case EFFECTS.FOLLOW: {
          audioManager.playSfx('follow', { channel: 'social' });
          audioManager.speakEffect(effect);
          break;
        }

        case EFFECTS.SHARE: {
          audioManager.playSfx('share', { channel: 'social' });
          audioManager.speakEffect(effect);
          break;
        }

        case EFFECTS.FEVER_START: {
          audioManager.playSfx('feverStart', { channel: 'fever' });
          audioManager.speakEffect(effect);
          break;
        }

        case EFFECTS.FEVER_END: {
          audioManager.stopChannel('fever', 200);
          audioManager.speakEffect(effect);
          break;
        }

        case EFFECTS.ANNOUNCEMENT: {
          audioManager.speakEffect(effect);
          break;
        }

        default:
          break;
      }
    },
    [enabled, enqueueSpotlight, fireConfetti, triggerTipToast, triggerTreatBanner],
  );

  return {
    activeSpotlight,
    spotlightPendingCount,
    tipToasts,
    treatBanner,
    treatedEntryIds,
    confettiSignal,
    handleStageEffect,
  };
}
