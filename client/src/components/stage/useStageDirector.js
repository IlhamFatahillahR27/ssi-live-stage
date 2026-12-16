import { useCallback, useEffect, useRef, useState } from 'react';
import { EFFECTS, FLOWS, GATE_MODES, PHASES, PRODUCT_IDS, THEMES } from '@shared/events.js';
import { resolveServiceMs } from '@shared/products.js';
import {
  audioManager,
  getManlessPaymentMethod,
} from '../../utils/audioManager.js';
import { resolveFlow, resolveProduct, resolveThemeId } from './useProduct.js';

const SPOTLIGHT_GAP_MS = 240;
const MAX_SPOTLIGHT_QUEUE = 8;
const BUSY_SPOTLIGHT_MS = 2800;
const CONFETTI_COOLDOWN_MS = 1800;
const TIP_DURATION_MS = 3200;
const TREAT_BANNER_MS = 4200;
const TREATED_HIGHLIGHT_MS = 3600;
const MAX_TREATED_ENTRIES = 24;
const FOLLOW_DURATION_MS = 3800;
const SHARE_DURATION_MS = 2600;
const ANNOUNCEMENT_BANNER_MS = 6200;
const VVIP_TTS_DELAY_MS = 380;
const MAX_DELAYED_TTS_TIMERS = 6;
const MAX_SIDEWALK_WALKERS = 4;
const MAX_HIGHLIGHT_QUEUE = 6;
const SIDEWALK_ADD_COOLDOWN_MS = 450;

const MAX_VISIBLE_TOASTS = 3;
const MAX_PENDING_TOASTS = 12;
const BUSY_TOAST_DURATION_MS = {
  tip: 1250,
  follow: 1450,
  share: 1050,
};
const NORMAL_TOAST_DURATION_MS = {
  tip: TIP_DURATION_MS,
  follow: FOLLOW_DURATION_MS,
  share: SHARE_DURATION_MS,
};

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
  const [rightToasts, setRightToasts] = useState([]);
  const [pendingToastCount, setPendingToastCount] = useState(0);
  const [announcementBanner, setAnnouncementBanner] = useState(null);
  const [treatBanner, setTreatBanner] = useState(null);
  const [treatedEntryIds, setTreatedEntryIds] = useState(() => new Set());
  const [confettiSignal, setConfettiSignal] = useState(0);
  const [primaryWalker, setPrimaryWalker] = useState(null);
  const [backgroundWalkers, setBackgroundWalkers] = useState([]);
  const [sidewalkWalkers, setSidewalkWalkers] = useState([]);

  const stageStateRef = useRef(stageState);
  stageStateRef.current = stageState;

  const spotlightQueueRef = useRef([]);
  const activeSpotlightRef = useRef(null);
  const spotlightTimerRef = useRef(null);
  const spotlightGapTimerRef = useRef(null);
  const treatBannerTimerRef = useRef(null);
  const announcementTimerRef = useRef(null);
  const primaryWalkerRef = useRef(null);
  const highlightQueueRef = useRef([]);
  const primaryWalkerTimerRef = useRef(null);
  const bgWalkersRef = useRef([]);
  const sidewalkWalkersRef = useRef([]);
  const bgWalkerTimersRef = useRef(new Map());
  const sidewalkWalkerTimersRef = useRef(new Map());
  const visibleToastsRef = useRef([]);
  const pendingToastsRef = useRef([]);
  const toastTimersRef = useRef(new Map());
  const toastSyncRafRef = useRef(null);
  const treatedTimersRef = useRef(new Map());
  const delayedTtsTimersRef = useRef(new Set());
  const idCounterRef = useRef(1);
  const lastGiftSfxAtRef = useRef(0);
  const lastTipTtsAtRef = useRef(0);
  const lastShareTtsAtRef = useRef(0);
  const lastConfettiAtRef = useRef(0);
  const lastSidewalkAddAtRef = useRef(0);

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

  // Sinkronisasi toggle TTS global (`state.ttsEnabled`) dari panel kontrol.
  useEffect(() => {
    if (!enabled) return;
    audioManager.setTtsEnabled(stageState?.ttsEnabled !== false);
  }, [enabled, stageState?.ttsEnabled]);

  // Sinkronisasi produk & tema aktif (profil audio tenang untuk tema Rumah Sakit / Restoran).
  const activeProduct = resolveProduct(stageState);
  const activeThemeId = resolveThemeId(stageState, activeProduct);

  useEffect(() => {
    if (!enabled) return;
    audioManager.setProduct(activeProduct);
    audioManager.setTheme(activeThemeId);
  }, [enabled, activeProduct, activeThemeId]);

  // Sinkronisasi loop audio Fever Mode (`inFeverMode`) dengan state.fever.active.
  useEffect(() => {
    if (!enabled) return;
    audioManager.setFeverActive(Boolean(stageState?.fever?.active));
  }, [enabled, stageState?.fever?.active]);

  // Saat ada kendaraan masuk jalur: turunkan pejalan kaki highlight (`primaryWalker`) agar tidak
  // menutupi kendaraan, sementara pejalan kaki trotoar (`sidewalkWalkers`) tetap boleh berjalan.
  const hasVehicles =
    (stageState?.lanes?.regular?.visible?.length || 0) > 0 ||
    (stageState?.lanes?.vvip?.visible?.length || 0) > 0;

  useEffect(() => {
    if (!enabled || !hasVehicles) return;
    if (primaryWalkerTimerRef.current) {
      clearTimeout(primaryWalkerTimerRef.current);
      primaryWalkerTimerRef.current = null;
    }
    primaryWalkerRef.current = null;
    highlightQueueRef.current = [];
    bgWalkerTimersRef.current.forEach((timer) => clearTimeout(timer));
    bgWalkerTimersRef.current.clear();
    bgWalkersRef.current = [];
    setPrimaryWalker(null);
    setBackgroundWalkers([]);
  }, [enabled, hasVehicles]);

  const clearAllTimersAndQueues = useCallback(() => {
    if (spotlightTimerRef.current) {
      clearTimeout(spotlightTimerRef.current);
      spotlightTimerRef.current = null;
    }
    if (spotlightGapTimerRef.current) {
      clearTimeout(spotlightGapTimerRef.current);
      spotlightGapTimerRef.current = null;
    }
    if (treatBannerTimerRef.current) {
      clearTimeout(treatBannerTimerRef.current);
      treatBannerTimerRef.current = null;
    }
    if (announcementTimerRef.current) {
      clearTimeout(announcementTimerRef.current);
      announcementTimerRef.current = null;
    }
    if (primaryWalkerTimerRef.current) {
      clearTimeout(primaryWalkerTimerRef.current);
      primaryWalkerTimerRef.current = null;
    }
    if (toastSyncRafRef.current !== null) {
      cancelAnimationFrame(toastSyncRafRef.current);
      toastSyncRafRef.current = null;
    }
    spotlightQueueRef.current = [];
    activeSpotlightRef.current = null;
    primaryWalkerRef.current = null;
    highlightQueueRef.current = [];
    bgWalkerTimersRef.current.forEach((timer) => clearTimeout(timer));
    bgWalkerTimersRef.current.clear();
    bgWalkersRef.current = [];
    sidewalkWalkerTimersRef.current.forEach((timer) => clearTimeout(timer));
    sidewalkWalkerTimersRef.current.clear();
    sidewalkWalkersRef.current = [];
    toastTimersRef.current.forEach((entry) => clearTimeout(entry.timer));
    toastTimersRef.current.clear();
    visibleToastsRef.current = [];
    pendingToastsRef.current = [];
    treatedTimersRef.current.forEach((timer) => clearTimeout(timer));
    treatedTimersRef.current.clear();
    delayedTtsTimersRef.current.forEach((timer) => clearTimeout(timer));
    delayedTtsTimersRef.current.clear();
  }, []);

  /**
   * Dipanggil saat socket terputus atau tersambung kembali agar tidak ada effect ganda,
   * timer menggantung, atau audio tertinggal sebelum snapshot `state:update` baru tiba.
   */
  const resetTransient = useCallback(() => {
    clearAllTimersAndQueues();
    prevStateRef.current = {
      initialized: false,
      regularFrontId: null,
      regularFrontPhase: null,
      regularBarrierOpen: false,
      vvipFrontId: null,
      vvipFrontPhase: null,
      vvipBarrierOpen: false,
    };
    setActiveSpotlight(null);
    setSpotlightPendingCount(0);
    setRightToasts([]);
    setPendingToastCount(0);
    setAnnouncementBanner(null);
    setTreatBanner(null);
    setTreatedEntryIds((prev) => (prev.size === 0 ? prev : new Set()));
    setConfettiSignal(0);
    setPrimaryWalker(null);
    setBackgroundWalkers([]);
    setSidewalkWalkers([]);
    audioManager.resetTransient();
  }, [clearAllTimersAndQueues]);

  // Bersihkan seluruh timer dan audio saat unmount / panel berubah.
  useEffect(() => {
    if (!enabled) return undefined;
    return () => {
      clearAllTimersAndQueues();
      audioManager.stopAll();
    };
  }, [enabled, clearAllTimersAndQueues]);

  // Deteksi transisi state kendaraan & palang parkir agar suara hanya muncul saat event berlangsung
  // dan langsung berhenti halus begitu phase selesai (tidak menumpuk atau menggantung).
  useEffect(() => {
    if (!enabled || !stageState) return;

    const product = resolveProduct(stageState);
    const themeId = resolveThemeId(stageState, product);
    const flow = resolveFlow(stageState, product, themeId);
    const isParisLane = product.id === PRODUCT_IDS.PARIS && flow === FLOWS.LANE;

    const regularFront = stageState.lanes?.regular?.visible?.[0] || null;
    const vvipFront = stageState.lanes?.vvip?.visible?.[0] || null;
    const regularBarrierOpen = isParisLane && regularFront?.phase === PHASES.EXITING;
    const vvipBarrierOpen = isParisLane && vvipFront?.phase === PHASES.EXITING;
    const gateMode = stageState.setup?.gateMode || GATE_MODES.MANLESS;
    const setupForTiming = { ...stageState.setup, gateMode };
    const feverMult = stageState.fever?.active
      ? product.rules?.fever?.serviceMultiplier || 0.4
      : 1;
    const serviceTiming = {
      at_gate: Math.round((resolveServiceMs(product, setupForTiming, 'at_gate') || 1500) * feverMult),
      paying: Math.round((resolveServiceMs(product, setupForTiming, 'paying') || 1500) * feverMult),
      exiting: Math.round((resolveServiceMs(product, setupForTiming, 'exiting') || 1000) * feverMult),
    };

    const prev = prevStateRef.current;

    // Abaikan snapshot pertama (initial connect / refresh / reconnect) agar tidak bunyi mendadak,
    // tetapi tetap sinkronkan ulang status audio (mute, TTS, produk, tema, loop fever) dengan state server.
    if (!prev.initialized) {
      audioManager.setMuted(Boolean(stageState.muted));
      audioManager.setTtsEnabled(stageState.ttsEnabled !== false);
      audioManager.setProduct(product);
      audioManager.setTheme(themeId);
      audioManager.setFeverActive(Boolean(stageState.fever?.active));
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

    // SFX transisi palang & kendaraan hanya untuk adegan PARIS lane.
    if (!isParisLane) {
      prevStateRef.current = {
        initialized: true,
        regularFrontId: regularFront?.id || null,
        regularFrontPhase: regularFront?.phase || null,
        regularBarrierOpen: false,
        vvipFrontId: vvipFront?.id || null,
        vvipFrontPhase: vvipFront?.phase || null,
        vvipBarrierOpen: false,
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
    const isBusy = spotlightQueueRef.current.length >= 2;
    const effectiveDuration = isBusy
      ? Math.min(next.durationMs, BUSY_SPOTLIGHT_MS)
      : next.durationMs;
    const activeItem =
      effectiveDuration === next.durationMs ? next : { ...next, durationMs: effectiveDuration };
    activeSpotlightRef.current = activeItem;
    setActiveSpotlight(activeItem);
    setSpotlightPendingCount(spotlightQueueRef.current.length);

    if (spotlightTimerRef.current) clearTimeout(spotlightTimerRef.current);
    spotlightTimerRef.current = setTimeout(() => {
      spotlightTimerRef.current = null;
      activeSpotlightRef.current = null;
      setActiveSpotlight(null);

      if (spotlightQueueRef.current.length > 0) {
        if (spotlightGapTimerRef.current) clearTimeout(spotlightGapTimerRef.current);
        spotlightGapTimerRef.current = setTimeout(() => {
          spotlightGapTimerRef.current = null;
          showNextSpotlight();
        }, SPOTLIGHT_GAP_MS);
      } else {
        setSpotlightPendingCount(0);
      }
    }, effectiveDuration);
  }, []);

  const enqueueSpotlight = useCallback(
    (effect) => {
      const product = resolveProduct(stageStateRef.current);
      const coins = Number(effect.data?.coins) || 0;
      const isBigSpender = coins >= (product.rules?.coins?.batchMin || 100);
      const username = effect.user?.username || 'Sultan';
      const avatarUrl = effect.user?.avatarUrl || '';

      // Jika user yang sama sudah menunggu di antrean spotlight, perbarui nilainya di tempat.
      const existingIdx = spotlightQueueRef.current.findIndex(
        (queued) => queued.username === username,
      );
      if (existingIdx !== -1) {
        const cur = spotlightQueueRef.current[existingIdx];
        spotlightQueueRef.current[existingIdx] = {
          ...cur,
          avatarUrl: avatarUrl || cur.avatarUrl,
          coins: Math.max(cur.coins, coins),
          isBigSpender: cur.isBigSpender || isBigSpender,
        };
        setSpotlightPendingCount(spotlightQueueRef.current.length);
        return;
      }

      const item = {
        id: `spot-${idCounterRef.current++}`,
        username,
        avatarUrl,
        coins,
        isBigSpender,
        durationMs: product.rules?.spotlightMs || 5000,
      };

      // Batasi antrean spotlight agar tidak membengkak saat banjir gift; prioritaskan Big Spender.
      if (spotlightQueueRef.current.length >= MAX_SPOTLIGHT_QUEUE) {
        const dropIdx = spotlightQueueRef.current.findIndex((queued) => !queued.isBigSpender);
        if (dropIdx !== -1) {
          spotlightQueueRef.current.splice(dropIdx, 1);
        } else if (isBigSpender) {
          spotlightQueueRef.current.shift();
        } else {
          return;
        }
      }

      spotlightQueueRef.current.push(item);
      if (!activeSpotlightRef.current) {
        showNextSpotlight();
      } else {
        setSpotlightPendingCount(spotlightQueueRef.current.length);
      }
    },
    [showNextSpotlight],
  );

  const syncRightToastsState = useCallback(() => {
    if (toastSyncRafRef.current !== null) return;
    toastSyncRafRef.current = requestAnimationFrame(() => {
      toastSyncRafRef.current = null;
      setRightToasts([...visibleToastsRef.current]);
      setPendingToastCount(pendingToastsRef.current.length);
    });
  }, []);

  const dismissRightToastRef = useRef(null);

  const scheduleToastDismiss = useCallback((id, durationMs) => {
    const existing = toastTimersRef.current.get(id);
    if (existing) clearTimeout(existing.timer);

    const expiresAt = Date.now() + durationMs;
    const timer = setTimeout(() => {
      toastTimersRef.current.delete(id);
      dismissRightToastRef.current?.(id);
    }, durationMs);
    toastTimersRef.current.set(id, { timer, expiresAt });
  }, []);

  const promotePendingToasts = useCallback(() => {
    while (
      visibleToastsRef.current.length < MAX_VISIBLE_TOASTS &&
      pendingToastsRef.current.length > 0
    ) {
      const next = pendingToastsRef.current.shift();
      visibleToastsRef.current.push(next);
      const isBusy = pendingToastsRef.current.length > 0;
      const duration = isBusy
        ? BUSY_TOAST_DURATION_MS[next.kind] || 1100
        : NORMAL_TOAST_DURATION_MS[next.kind] || 2800;
      scheduleToastDismiss(next.id, duration);
    }
    syncRightToastsState();
  }, [scheduleToastDismiss, syncRightToastsState]);

  const dismissRightToast = useCallback(
    (id) => {
      const idx = visibleToastsRef.current.findIndex((item) => item.id === id);
      if (idx !== -1) {
        visibleToastsRef.current.splice(idx, 1);
      }
      promotePendingToasts();
    },
    [promotePendingToasts],
  );
  dismissRightToastRef.current = dismissRightToast;

  /**
   * Antrean pintar untuk popup kanan (Tip, Follow, Share):
   * - Maksimal 3 kartu tampil bersamaan (tidak pernah menumpuk melebihi layar / Pos Parkir).
   * - Spam dari user yang sama digabungkan in-place (koin / jumlah ×N bertambah).
   * - User berbeda tidak dibuang, melainkan antre dan segera naik cepat begitu slot atas kosong;
   *   saat antrean mulai terisi, kartu teratas otomatis dipercepat agar semua penonton kebagian tampil.
   */
  const enqueueRightToast = useCallback(
    (kind, payload) => {
      const username = payload.username || 'Penonton';
      const avatarUrl = payload.avatarUrl || '';
      const coins = Number(payload.coins) || 0;
      const pulseKey = idCounterRef.current++;

      // 1. Jika user yang sama sudah tampil (Tip/Share), gabungkan di tempat tanpa bikin kartu baru.
      if (kind === 'tip' || kind === 'share') {
        const visibleIdx = visibleToastsRef.current.findIndex(
          (item) => item.kind === kind && item.username === username,
        );
        if (visibleIdx !== -1) {
          const cur = visibleToastsRef.current[visibleIdx];
          const now = Date.now();
          const shouldPulse = now - (cur.lastPulseAt || 0) >= 450;
          visibleToastsRef.current[visibleIdx] = {
            ...cur,
            avatarUrl: avatarUrl || cur.avatarUrl,
            coins: kind === 'tip' ? cur.coins + coins : cur.coins,
            count: (cur.count || 1) + 1,
            pulseKey: shouldPulse ? pulseKey : cur.pulseKey,
            lastPulseAt: shouldPulse ? now : cur.lastPulseAt,
          };
          const duration =
            pendingToastsRef.current.length > 0
              ? BUSY_TOAST_DURATION_MS[kind]
              : NORMAL_TOAST_DURATION_MS[kind];
          scheduleToastDismiss(cur.id, duration);
          syncRightToastsState();
          return;
        }

        // 2. Jika user yang sama sedang menunggu di antrean, gabungkan juga di antrean.
        const pendingIdx = pendingToastsRef.current.findIndex(
          (item) => item.kind === kind && item.username === username,
        );
        if (pendingIdx !== -1) {
          const cur = pendingToastsRef.current[pendingIdx];
          pendingToastsRef.current[pendingIdx] = {
            ...cur,
            avatarUrl: avatarUrl || cur.avatarUrl,
            coins: kind === 'tip' ? cur.coins + coins : cur.coins,
            count: (cur.count || 1) + 1,
            pulseKey,
          };
          syncRightToastsState();
          return;
        }
      }

      const item = {
        id: `${kind}-${pulseKey}`,
        kind,
        username,
        avatarUrl,
        coins,
        count: 1,
        pulseKey,
        lastPulseAt: Date.now(),
      };

      // 3. Masih ada slot kosong -> tampilkan langsung.
      if (visibleToastsRef.current.length < MAX_VISIBLE_TOASTS) {
        visibleToastsRef.current.push(item);
        scheduleToastDismiss(item.id, NORMAL_TOAST_DURATION_MS[kind] || 2800);
        syncRightToastsState();
        return;
      }

      // 4. Penuh (3 kartu tampil) -> masukkan ke antrean tunggu (tanpa melewatkan user lain).
      if (pendingToastsRef.current.length >= MAX_PENDING_TOASTS) {
        pendingToastsRef.current.shift();
      }
      pendingToastsRef.current.push(item);

      // Percepat kartu paling atas jika sisa waktunya masih panjang agar cepat bergeser naik.
      const oldest = visibleToastsRef.current[0];
      if (oldest) {
        const timerInfo = toastTimersRef.current.get(oldest.id);
        const remaining = timerInfo ? timerInfo.expiresAt - Date.now() : 0;
        if (remaining > 750) {
          scheduleToastDismiss(oldest.id, 650);
        }
      }
      syncRightToastsState();
    },
    [scheduleToastDismiss, syncRightToastsState],
  );

  const triggerTipToast = useCallback(
    (effect) => {
      enqueueRightToast('tip', {
        username: effect.user?.username || 'Penonton',
        avatarUrl: effect.user?.avatarUrl || '',
        coins: Number(effect.data?.coins) || 1,
      });
    },
    [enqueueRightToast],
  );

  const triggerFollowToast = useCallback(
    (effect) => {
      enqueueRightToast('follow', {
        username: effect.user?.username || 'Member Baru',
        avatarUrl: effect.user?.avatarUrl || '',
      });
    },
    [enqueueRightToast],
  );

  const triggerShareToast = useCallback(
    (effect) => {
      enqueueRightToast('share', {
        username: effect.user?.username || 'Penonton',
        avatarUrl: effect.user?.avatarUrl || '',
      });
    },
    [enqueueRightToast],
  );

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

    const evicted = [];
    const incoming = entryIds.slice(0, MAX_TREATED_ENTRIES);

    incoming.forEach((entryId) => {
      const existingTimer = treatedTimersRef.current.get(entryId);
      if (existingTimer) {
        clearTimeout(existingTimer);
        treatedTimersRef.current.delete(entryId);
      } else if (treatedTimersRef.current.size >= MAX_TREATED_ENTRIES) {
        const oldestKey = treatedTimersRef.current.keys().next().value;
        if (oldestKey !== undefined) {
          clearTimeout(treatedTimersRef.current.get(oldestKey));
          treatedTimersRef.current.delete(oldestKey);
          evicted.push(oldestKey);
        }
      }

      const timer = setTimeout(() => {
        treatedTimersRef.current.delete(entryId);
        setTreatedEntryIds((prev) => {
          if (!prev.has(entryId)) return prev;
          const next = new Set(prev);
          next.delete(entryId);
          return next;
        });
      }, TREATED_HIGHLIGHT_MS);

      treatedTimersRef.current.set(entryId, timer);
    });

    setTreatedEntryIds((prev) => {
      const next = new Set(prev);
      evicted.forEach((id) => next.delete(id));
      incoming.forEach((entryId) => next.add(entryId));
      return next;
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
    const now = Date.now();
    if (now - lastConfettiAtRef.current < CONFETTI_COOLDOWN_MS) return;
    lastConfettiAtRef.current = now;
    setConfettiSignal((prev) => prev + 1);
  }, []);

  const removeBackgroundWalker = useCallback((bgId) => {
    if (!bgId) return;
    const timer = bgWalkerTimersRef.current.get(bgId);
    if (timer) {
      clearTimeout(timer);
      bgWalkerTimersRef.current.delete(bgId);
    }
    const next = bgWalkersRef.current.filter((w) => w.id !== bgId);
    if (next.length !== bgWalkersRef.current.length) {
      bgWalkersRef.current = next;
      setBackgroundWalkers(next);
    }
  }, []);

  const addBackgroundWalker = useCallback((walkerInfo, options = {}) => {
    const product = resolveProduct(stageStateRef.current);
    const maxBg = Math.max(3, product.rules?.chatWalker?.maxBackgroundWalkers || 3);
    const bgId = `bgwalk-${idCounterRef.current++}`;
    const isActiveChat = Boolean(options.activeChat && walkerInfo.text);
    const item = {
      id: bgId,
      username: walkerInfo.username || 'Penonton',
      avatarUrl: walkerInfo.avatarUrl || '',
      text: isActiveChat ? walkerInfo.text : '',
      activeChat: isActiveChat,
      direction: idCounterRef.current % 2 === 0 ? 'right' : 'left',
    };

    // Bersihkan timer milik item yang tergusur batas kapasitas agar tidak ada timer yatim.
    const current = bgWalkersRef.current;
    const overflowCount = Math.max(0, current.length - (maxBg - 1));
    for (let i = 0; i < overflowCount; i += 1) {
      const evictedId = current[i].id;
      const evictedTimer = bgWalkerTimersRef.current.get(evictedId);
      if (evictedTimer) {
        clearTimeout(evictedTimer);
        bgWalkerTimersRef.current.delete(evictedId);
      }
    }

    const next = [...current.slice(overflowCount), item];
    bgWalkersRef.current = next;
    setBackgroundWalkers(next);

    const timer = setTimeout(() => {
      bgWalkerTimersRef.current.delete(bgId);
      bgWalkersRef.current = bgWalkersRef.current.filter((w) => w.id !== bgId);
      setBackgroundWalkers(bgWalkersRef.current);
    }, 10500);
    bgWalkerTimersRef.current.set(bgId, timer);
    return bgId;
  }, []);

  const addSidewalkWalker = useCallback((walkerInfo) => {
    const now = Date.now();
    // Saat banjir chat bebas, batasi laju spawn pejalan kaki agar render DOM tetap stabil >= 30 fps.
    if (
      sidewalkWalkersRef.current.length >= MAX_SIDEWALK_WALKERS &&
      now - lastSidewalkAddAtRef.current < SIDEWALK_ADD_COOLDOWN_MS
    ) {
      return;
    }
    lastSidewalkAddAtRef.current = now;

    const swId = `swalk-${idCounterRef.current++}`;
    const item = {
      id: swId,
      username: walkerInfo.username || 'Penonton',
      avatarUrl: walkerInfo.avatarUrl || '',
      text: walkerInfo.text || '',
      direction: idCounterRef.current % 2 === 0 ? 'right' : 'left',
    };

    const current = sidewalkWalkersRef.current;
    const overflowCount = Math.max(0, current.length - (MAX_SIDEWALK_WALKERS - 1));
    for (let i = 0; i < overflowCount; i += 1) {
      const evictedId = current[i].id;
      const evictedTimer = sidewalkWalkerTimersRef.current.get(evictedId);
      if (evictedTimer) {
        clearTimeout(evictedTimer);
        sidewalkWalkerTimersRef.current.delete(evictedId);
      }
    }

    const next = [...current.slice(overflowCount), item];
    sidewalkWalkersRef.current = next;
    setSidewalkWalkers(next);

    const timer = setTimeout(() => {
      sidewalkWalkerTimersRef.current.delete(swId);
      sidewalkWalkersRef.current = sidewalkWalkersRef.current.filter((w) => w.id !== swId);
      setSidewalkWalkers(sidewalkWalkersRef.current);
    }, 11500);
    sidewalkWalkerTimersRef.current.set(swId, timer);
  }, []);

  const showHighlightWalkerRef = useRef(null);

  const showHighlightWalker = useCallback(
    (candidate) => {
      const currentState = stageStateRef.current;
      const busy =
        (currentState?.lanes?.regular?.visible?.length || 0) > 0 ||
        (currentState?.lanes?.vvip?.visible?.length || 0) > 0;
      if (busy || !candidate) {
        primaryWalkerRef.current = null;
        highlightQueueRef.current = [];
        setPrimaryWalker(null);
        return;
      }

      // Jika kandidat ini masih tampil di trotoar, angkat dari trotoar agar tidak kembar.
      if (candidate.bgWalkerId) {
        removeBackgroundWalker(candidate.bgWalkerId);
      }

      const product = resolveProduct(currentState);
      const displayMs = product.rules?.chatWalker?.displayMs || 6000;
      // Hanya walker yang di-HIGHLIGHT yang dibacakan TTS (trotoar tidak pernah dibacakan).
      const canSpeak =
        Boolean(candidate.speakAllowed) &&
        currentState?.ttsEnabled !== false &&
        Boolean(currentState?.chatTtsEnabled);

      if (canSpeak) {
        audioManager.speakEffect({
          type: EFFECTS.CHAT_WALKER,
          user: { username: candidate.username, avatarUrl: candidate.avatarUrl },
          data: { text: candidate.text, speak: true },
        });
      }

      const nextWalker = {
        id: `walk-${idCounterRef.current++}`,
        username: candidate.username,
        avatarUrl: candidate.avatarUrl,
        text: candidate.text,
        spoken: canSpeak,
      };

      primaryWalkerRef.current = nextWalker;
      setPrimaryWalker(nextWalker);

      if (primaryWalkerTimerRef.current) clearTimeout(primaryWalkerTimerRef.current);
      primaryWalkerTimerRef.current = setTimeout(() => {
        primaryWalkerTimerRef.current = null;
        if (primaryWalkerRef.current?.id !== nextWalker.id) return;

        primaryWalkerRef.current = null;
        addBackgroundWalker(nextWalker, { activeChat: false });

        // Berkelanjutan: jika masih kosong dan ada chat lain di antrean highlight, langsung tampilkan berikutnya!
        const nextQueued = highlightQueueRef.current.shift();
        if (nextQueued) {
          showHighlightWalkerRef.current?.(nextQueued);
        } else {
          setPrimaryWalker(null);
        }
      }, displayMs);
    },
    [addBackgroundWalker, removeBackgroundWalker],
  );
  showHighlightWalkerRef.current = showHighlightWalker;

  const triggerChatWalker = useCallback(
    (effect) => {
      const currentState = stageStateRef.current;
      const busy =
        (currentState?.lanes?.regular?.visible?.length || 0) > 0 ||
        (currentState?.lanes?.vvip?.visible?.length || 0) > 0;

      const product = resolveProduct(currentState);
      const maxLen = product.rules?.chatWalker?.maxLength || 45;
      const rawText = String(effect.data?.text || '').trim();
      if (!rawText) return;
      const text = rawText.length > maxLen ? `${rawText.slice(0, maxLen - 1)}…` : rawText;
      const username = effect.user?.username || 'Penonton';
      const avatarUrl = effect.user?.avatarUrl || '';
      const speakAllowed = Boolean(effect.data?.speak);

      // 1. Saat ADA kendaraan di jalur: langsung berjalan di trotoar depan gedung dengan bubble chat
      //    (tanpa highlight & TIDAK dibacakan TTS).
      if (busy) {
        addSidewalkWalker({ username, avatarUrl, text });
        return;
      }

      // 2. Saat jalur KOSONG dan slot highlight sedang dipakai user lain:
      //    langsung tampilkan di trotoar (tanpa TTS), SEKALIGUS masukkan ke antrean highlight berkelanjutan.
      if (primaryWalkerRef.current) {
        const bgWalkerId = addBackgroundWalker({ username, avatarUrl, text }, { activeChat: true });
        if (highlightQueueRef.current.length >= MAX_HIGHLIGHT_QUEUE) {
          highlightQueueRef.current.shift();
        }
        highlightQueueRef.current.push({
          username,
          avatarUrl,
          text,
          speakAllowed,
          bgWalkerId,
        });
        return;
      }

      // 3. Saat jalur KOSONG dan slot highlight tersedia: langsung tampil HIGHLIGHT (+ TTS jika aktif).
      showHighlightWalker({ username, avatarUrl, text, speakAllowed, bgWalkerId: null });
    },
    [addBackgroundWalker, addSidewalkWalker, showHighlightWalker],
  );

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
          const product = resolveProduct(stageStateRef.current);
          const coins = Number(effect.data?.coins) || 0;
          const isBigSpender = coins >= (product.rules?.coins?.batchMin || 100);
          if (isBigSpender) {
            audioManager.playSfx('bigSpender', { channel: 'gift' });
            fireConfetti();
          } else {
            audioManager.playSfx('giftVip', { channel: 'gift' });
          }
          lastGiftSfxAtRef.current = Date.now();
          // Beri jeda singkat agar intro fanfare lewat dulu sebelum TTS VVIP berbicara dengan ducking.
          if (delayedTtsTimersRef.current.size >= MAX_DELAYED_TTS_TIMERS) {
            const oldestTimer = delayedTtsTimersRef.current.values().next().value;
            if (oldestTimer !== undefined) {
              clearTimeout(oldestTimer);
              delayedTtsTimersRef.current.delete(oldestTimer);
            }
          }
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

        case EFFECTS.CHAT_WALKER: {
          triggerChatWalker(effect);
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
      triggerChatWalker,
      triggerFollowToast,
      triggerShareToast,
      triggerTipToast,
      triggerTreatBanner,
    ],
  );

  const getDebugMetrics = useCallback(() => {
    const audio = audioManager.getMetrics();
    const activeEffects =
      (activeSpotlightRef.current ? 1 : 0) +
      visibleToastsRef.current.length +
      bgWalkersRef.current.length +
      sidewalkWalkersRef.current.length +
      (primaryWalkerRef.current ? 1 : 0);
    const activeTimers =
      (spotlightTimerRef.current ? 1 : 0) +
      (spotlightGapTimerRef.current ? 1 : 0) +
      (treatBannerTimerRef.current ? 1 : 0) +
      (announcementTimerRef.current ? 1 : 0) +
      (primaryWalkerTimerRef.current ? 1 : 0) +
      bgWalkerTimersRef.current.size +
      sidewalkWalkerTimersRef.current.size +
      toastTimersRef.current.size +
      treatedTimersRef.current.size +
      delayedTtsTimersRef.current.size;

    return {
      activeEffects,
      activeTimers,
      spotlightQueue: spotlightQueueRef.current.length,
      toastQueue: pendingToastsRef.current.length,
      walkers: bgWalkersRef.current.length + sidewalkWalkersRef.current.length + (primaryWalkerRef.current ? 1 : 0),
      ttsQueue: audio.ttsQueueLength,
      isSpeaking: audio.isSpeaking,
      activeSfx: audio.activeSfxCount,
    };
  }, []);

  return {
    activeSpotlight,
    spotlightPendingCount,
    rightToasts,
    pendingToastCount,
    announcementBanner,
    treatBanner,
    treatedEntryIds,
    confettiSignal,
    primaryWalker,
    backgroundWalkers,
    sidewalkWalkers,
    handleStageEffect,
    resetTransient,
    getDebugMetrics,
  };
}
