import { useCallback, useEffect, useRef, useState } from 'react';
import { EFFECTS, GATE_MODES, PHASES, THEMES } from '@shared/events.js';
import { PARIS } from '@shared/products.js';
import {
  audioManager,
  getManlessPaymentMethod,
} from '../../utils/audioManager.js';

const SPOTLIGHT_GAP_MS = 240;
const TIP_DURATION_MS = 3400;
const TREAT_BANNER_MS = 4200;
const TREATED_HIGHLIGHT_MS = 3600;
const FOLLOW_DURATION_MS = 4200;
const SHARE_DURATION_MS = 3200;
const ANNOUNCEMENT_BANNER_MS = 6200;
const VVIP_TTS_DELAY_MS = 380;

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
  const [followToasts, setFollowToasts] = useState([]);
  const [shareToasts, setShareToasts] = useState([]);
  const [announcementBanner, setAnnouncementBanner] = useState(null);
  const [treatBanner, setTreatBanner] = useState(null);
  const [treatedEntryIds, setTreatedEntryIds] = useState(() => new Set());
  const [confettiSignal, setConfettiSignal] = useState(0);

  const spotlightQueueRef = useRef([]);
  const activeSpotlightRef = useRef(null);
  const spotlightTimerRef = useRef(null);
  const spotlightGapTimerRef = useRef(null);
  const treatBannerTimerRef = useRef(null);
  const announcementTimerRef = useRef(null);
  const tipTimerRef = useRef(null);
  const followTimerRef = useRef(null);
  const shareTimerRef = useRef(null);
  const treatedTimersRef = useRef(new Map());
  const delayedTtsTimersRef = useRef(new Set());
  const idCounterRef = useRef(1);
  const lastGiftSfxAtRef = useRef(0);
  const lastTipTtsAtRef = useRef(0);
  const lastShareTtsAtRef = useRef(0);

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

  // Sinkronisasi tema aktif (profil audio tenang untuk tema Rumah Sakit).
  useEffect(() => {
    if (!enabled) return;
    audioManager.setTheme(stageState?.setup?.theme || THEMES.RUKO);
  }, [enabled, stageState?.setup?.theme]);

  // Sinkronisasi loop audio Fever Mode (`inFeverMode`) dengan state.fever.active.
  useEffect(() => {
    if (!enabled) return;
    audioManager.setFeverActive(Boolean(stageState?.fever?.active));
  }, [enabled, stageState?.fever?.active]);

  // Bersihkan seluruh timer dan audio saat unmount / panel berubah.
  useEffect(() => {
    if (!enabled) return undefined;
    return () => {
      if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);
      if (spotlightGapTimerRef.current) clearTimeout(spotlightGapTimerRef.current);
      if (treatBannerTimerRef.current) clearTimeout(treatBannerTimerRef.current);
      if (announcementTimerRef.current) clearTimeout(announcementTimerRef.current);
      if (tipTimerRef.current) clearTimeout(tipTimerRef.current);
      if (followTimerRef.current) clearTimeout(followTimerRef.current);
      if (shareTimerRef.current) clearTimeout(shareTimerRef.current);
      treatedTimersRef.current.forEach((timer) => clearTimeout(timer));
      treatedTimersRef.current.clear();
      delayedTtsTimersRef.current.forEach((timer) => clearTimeout(timer));
      delayedTtsTimersRef.current.clear();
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
    const baseTiming = PARIS.rules.serviceMs[gateMode] || PARIS.rules.serviceMs.manless;
    const feverMult = stageState.fever?.active
      ? PARIS.rules.fever.serviceMultiplier || 0.4
      : 1;
    const serviceTiming = {
      at_gate: Math.round(baseTiming.at_gate * feverMult),
      paying: Math.round(baseTiming.paying * feverMult),
      exiting: Math.round(baseTiming.exiting * feverMult),
    };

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
        maxDurationMs: Math.max(320, Math.min(serviceTiming.paying - 80, 1400)),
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
      const exitWindow = Math.max(360, serviceTiming.exiting - 60);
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
        maxDurationMs: Math.min(680, Math.max(340, serviceTiming.exiting)),
      });
    }

    // --- Transisi Jalur VVIP ---
    const vvipEnteredExiting =
      vvipFront &&
      vvipFront.phase === PHASES.EXITING &&
      (prev.vvipFrontId !== vvipFront.id || prev.vvipFrontPhase !== PHASES.EXITING);

    if (vvipEnteredExiting) {
      const exitWindow = Math.max(360, serviceTiming.exiting - 60);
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
        maxDurationMs: Math.min(680, Math.max(340, serviceTiming.exiting)),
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
    const username = effect.user?.username || 'Penonton';
    const avatarUrl = effect.user?.avatarUrl || '';
    const coins = Number(effect.data?.coins) || 1;
    const now = Date.now();
    const pulseKey = idCounterRef.current++;

    if (tipTimerRef.current) clearTimeout(tipTimerRef.current);

    setTipToasts((prev) => {
      const current = prev[0];
      if (current && current.username === username) {
        return [
          {
            ...current,
            avatarUrl: avatarUrl || current.avatarUrl,
            coins: current.coins + coins,
            count: (current.count || 1) + 1,
            pulseKey,
            updatedAt: now,
          },
        ];
      }
      return [
        {
          id: `tip-${pulseKey}`,
          username,
          avatarUrl,
          coins,
          count: 1,
          pulseKey,
          updatedAt: now,
        },
      ];
    });

    tipTimerRef.current = setTimeout(() => {
      tipTimerRef.current = null;
      setTipToasts([]);
    }, TIP_DURATION_MS);
  }, []);

  const triggerFollowToast = useCallback((effect) => {
    const id = `follow-${idCounterRef.current++}`;
    const toast = {
      id,
      username: effect.user?.username || 'Member Baru',
      avatarUrl: effect.user?.avatarUrl || '',
      updatedAt: Date.now(),
    };

    if (followTimerRef.current) clearTimeout(followTimerRef.current);
    setFollowToasts([toast]);

    followTimerRef.current = setTimeout(() => {
      followTimerRef.current = null;
      setFollowToasts([]);
    }, FOLLOW_DURATION_MS);
  }, []);

  const triggerShareToast = useCallback((effect) => {
    const username = effect.user?.username || 'Penonton';
    const avatarUrl = effect.user?.avatarUrl || '';
    const now = Date.now();
    const seq = idCounterRef.current++;

    if (shareTimerRef.current) clearTimeout(shareTimerRef.current);

    setShareToasts((prev) => {
      const current = prev[0];
      if (current && current.username === username) {
        return [
          {
            ...current,
            avatarUrl: avatarUrl || current.avatarUrl,
            count: (current.count || 1) + 1,
            updatedAt: now,
          },
        ];
      }
      return [
        {
          id: `share-${seq}`,
          username,
          avatarUrl,
          count: 1,
          updatedAt: now,
        },
      ];
    });

    shareTimerRef.current = setTimeout(() => {
      shareTimerRef.current = null;
      setShareToasts([]);
    }, SHARE_DURATION_MS);
  }, []);

  const triggerAnnouncementBanner = useCallback((effect) => {
    const text = String(effect.data?.text || '').trim();
    if (!text) return;

    const banner = {
      id: `announce-${idCounterRef.current++}`,
      text,
    };

    setAnnouncementBanner(banner);
    if (announcementTimerRef.current) clearTimeout(announcementTimerRef.current);
    const durationMs = Math.min(9500, Math.max(ANNOUNCEMENT_BANNER_MS, text.length * 85));
    announcementTimerRef.current = setTimeout(() => {
      setAnnouncementBanner(null);
    }, durationMs);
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
          const now = Date.now();
          if (now - lastTipTtsAtRef.current >= 2200) {
            audioManager.speakEffect(effect);
            lastTipTtsAtRef.current = now;
          }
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
          // Beri jeda singkat agar intro fanfare lewat dulu sebelum TTS VVIP berbicara dengan ducking.
          const ttsTimer = setTimeout(() => {
            delayedTtsTimersRef.current.delete(ttsTimer);
            audioManager.speakEffect(effect);
          }, VVIP_TTS_DELAY_MS);
          delayedTtsTimersRef.current.add(ttsTimer);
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
          triggerFollowToast(effect);
          break;
        }

        case EFFECTS.SHARE: {
          audioManager.playSfx('share', { channel: 'social' });
          const now = Date.now();
          if (now - lastShareTtsAtRef.current >= 2200) {
            audioManager.speakEffect(effect);
            lastShareTtsAtRef.current = now;
          }
          triggerShareToast(effect);
          break;
        }

        case EFFECTS.FEVER_START: {
          audioManager.playSfx('feverStart', { channel: 'fever-stinger' });
          audioManager.setFeverActive(true);
          audioManager.speakEffect(effect);
          break;
        }

        case EFFECTS.FEVER_END: {
          audioManager.stopChannel('fever-stinger', 200);
          audioManager.setFeverActive(false);
          audioManager.speakEffect(effect);
          break;
        }

        case EFFECTS.ANNOUNCEMENT: {
          audioManager.speakEffect(effect);
          triggerAnnouncementBanner(effect);
          break;
        }

        default:
          break;
      }
    },
    [
      enabled,
      enqueueSpotlight,
      fireConfetti,
      triggerAnnouncementBanner,
      triggerFollowToast,
      triggerShareToast,
      triggerTipToast,
      triggerTreatBanner,
    ],
  );

  return {
    activeSpotlight,
    spotlightPendingCount,
    tipToasts,
    followToasts,
    shareToasts,
    announcementBanner,
    treatBanner,
    treatedEntryIds,
    confettiSignal,
    handleStageEffect,
  };
}
