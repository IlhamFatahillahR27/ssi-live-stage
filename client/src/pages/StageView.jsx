import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSearchParams } from 'react-router';
import { io } from 'socket.io-client';
import { CONNECTION, EVENTS, PHASES, ROLES, THEMES } from '@shared/events.js';
import { DEFAULT_SETUP, PARIS } from '@shared/products.js';
import ChatWalkerLayer from '../components/stage/ChatWalkerLayer.jsx';
import DebugOverlay from '../components/stage/DebugOverlay.jsx';
import EffectOverlay from '../components/stage/EffectOverlay.jsx';
import FeverOverlay from '../components/stage/FeverOverlay.jsx';
import GateStation from '../components/stage/GateStation.jsx';
import MockControlsBar from '../components/stage/MockControlsBar.jsx';
import RegularQueueLane from '../components/stage/RegularQueueLane.jsx';
import SideBarrierGate from '../components/stage/SideBarrierGate.jsx';
import SpotlightOverlay from '../components/stage/SpotlightOverlay.jsx';
import StageCanvas, {
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from '../components/stage/StageCanvas.jsx';
import StageHeaderPanel from '../components/stage/StageHeaderPanel.jsx';
import { useStageDirector } from '../components/stage/useStageDirector.js';
import VvipOverlay from '../components/stage/VvipOverlay.jsx';
import { createMockStageSocket } from '../mocks/mockStageServer.js';
import { audioManager } from '../utils/audioManager.js';

const EMPTY_LANE = { visible: [], waiting: 0 };

const EMPTY_STAGE_STATE = {
  setup: { ...DEFAULT_SETUP },
  connection: CONNECTION.DISCONNECTED,
  lanes: {
    regular: EMPTY_LANE,
    vvip: EMPTY_LANE,
  },
  fever: { active: false, likes: 0, target: PARIS.rules.likeTarget, endsAt: null },
  muted: false,
  npcEnabled: true,
  ttsEnabled: true,
  chatTtsEnabled: false,
};

function isSameLane(a, b) {
  if (a === b) return true;
  if (!a || !b || a.waiting !== b.waiting) return false;
  const av = a.visible || [];
  const bv = b.visible || [];
  if (av.length !== bv.length) return false;
  for (let i = 0; i < av.length; i += 1) {
    const x = av[i];
    const y = bv[i];
    if (
      x.id !== y.id ||
      x.phase !== y.phase ||
      x.paid !== y.paid ||
      x.vehicle !== y.vehicle ||
      x.color !== y.color ||
      x.username !== y.username ||
      x.avatarUrl !== y.avatarUrl ||
      x.isNpc !== y.isNpc
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Pertahankan referensi objek slice yang tidak berubah (setup, regular, vvip, fever)
 * agar React.memo menghindari re-render tidak perlu saat banjir event (mis. ribuan like).
 */
function stabilizeStageState(prev, next) {
  if (!prev || !next) return next;

  const sameSetup =
    prev.setup?.username === next.setup?.username &&
    prev.setup?.theme === next.setup?.theme &&
    prev.setup?.gateMode === next.setup?.gateMode;

  const sameRegular = isSameLane(prev.lanes?.regular, next.lanes?.regular);
  const sameVvip = isSameLane(prev.lanes?.vvip, next.lanes?.vvip);

  const sameFever =
    prev.fever?.active === next.fever?.active &&
    prev.fever?.likes === next.fever?.likes &&
    prev.fever?.target === next.fever?.target &&
    prev.fever?.endsAt === next.fever?.endsAt;

  const sameTop =
    prev.connection === next.connection &&
    prev.muted === next.muted &&
    prev.npcEnabled === next.npcEnabled &&
    prev.ttsEnabled === next.ttsEnabled &&
    prev.chatTtsEnabled === next.chatTtsEnabled &&
    prev.chatCooldownSec === next.chatCooldownSec;

  if (sameSetup && sameRegular && sameVvip && sameFever && sameTop) {
    return prev;
  }

  return {
    ...next,
    setup: sameSetup ? prev.setup : next.setup,
    lanes:
      sameRegular && sameVvip
        ? prev.lanes
        : {
            regular: sameRegular ? prev.lanes.regular : next.lanes?.regular || EMPTY_LANE,
            vvip: sameVvip ? prev.lanes.vvip : next.lanes?.vvip || EMPTY_LANE,
          },
    fever: sameFever ? prev.fever : next.fever,
  };
}

export default function StageView() {
  const [searchParams] = useSearchParams();
  const isMockMode = searchParams.get('mock') === '1';
  const isDebugMode = searchParams.get('debug') === '1';
  const mockPreset = searchParams.get('preset') || 'default';
  const panelMode = searchParams.get('panel') === 'header' ? 'header' : 'game';

  const [stageState, setStageState] = useState(EMPTY_STAGE_STATE);
  const [lastEffect, setLastEffect] = useState(null);
  const [bgError, setBgError] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(() => audioManager.isUnlocked());
  const [mockControls, setMockControls] = useState(null);
  const [idleSceneReady, setIdleSceneReady] = useState(true);
  const [socketStatus, setSocketStatus] = useState(isMockMode ? 'mock' : 'connecting');

  const socketStatsRef = useRef({
    stateUpdates: 0,
    effectsReceived: 0,
    reconnects: 0,
  });

  const {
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
  } = useStageDirector({
    stageState,
    enabled: panelMode === 'game',
  });

  // Simpan referensi callback terbaru agar koneksi socket tidak di-reset saat render.
  const handleStageEffectRef = useRef(handleStageEffect);
  handleStageEffectRef.current = handleStageEffect;
  const resetTransientRef = useRef(resetTransient);
  resetTransientRef.current = resetTransient;

  useEffect(() => {
    const socket = isMockMode
      ? createMockStageSocket(mockPreset)
      : io({ auth: { role: ROLES.STAGE } });

    setMockControls(socket.isMock ? socket.controls : null);
    setSocketStatus(isMockMode ? 'mock' : 'connecting');

    let pendingState = null;
    let stateRafId = null;
    let hasConnectedBefore = false;
    let forceNextStateCommit = false;

    const flushPendingState = () => {
      stateRafId = null;
      if (!pendingState) return;
      const next = pendingState;
      const forceCommit = forceNextStateCommit;
      pendingState = null;
      forceNextStateCommit = false;
      setStageState((prev) => (forceCommit ? { ...next } : stabilizeStageState(prev, next)));
    };

    const handleStateUpdate = (nextState) => {
      if (!nextState) return;
      socketStatsRef.current.stateUpdates += 1;
      pendingState = nextState;
      // Gabungkan beberapa state:update yang tiba dalam satu frame animasi (~16ms)
      // agar ribuan event beruntun tidak memicu re-render React berulang di satu frame.
      if (stateRafId === null) {
        stateRafId = requestAnimationFrame(flushPendingState);
      }
    };

    const onStageEffect = (effect) => {
      if (!effect) return;
      socketStatsRef.current.effectsReceived += 1;
      if (isMockMode) {
        setLastEffect(effect);
      }
      handleStageEffectRef.current(effect);
    };

    const cancelPendingState = () => {
      if (stateRafId !== null) {
        cancelAnimationFrame(stateRafId);
        stateRafId = null;
      }
      pendingState = null;
    };

    const handleConnect = () => {
      if (hasConnectedBefore) {
        socketStatsRef.current.reconnects += 1;
        // Pulihkan bersih saat tersambung kembali: buang antrean/audio lama sebelum state baru tiba.
        cancelPendingState();
        forceNextStateCommit = true;
        resetTransientRef.current();
      }
      hasConnectedBefore = true;
      setSocketStatus('connected');
    };

    const handleDisconnect = () => {
      setSocketStatus('reconnecting');
      // Hentikan audio & effect sesaat agar tidak tertinggal saat server restart / jaringan putus.
      // Stage tetap tampil (tidak blank) dan pulih otomatis dari state:update begitu tersambung lagi.
      cancelPendingState();
      resetTransientRef.current();
    };

    const handleConnectError = () => {
      setSocketStatus('reconnecting');
    };

    socket.on(EVENTS.STATE_UPDATE, handleStateUpdate);
    socket.on(EVENTS.STAGE_EFFECT, onStageEffect);
    if (!isMockMode) {
      socket.on('connect', handleConnect);
      socket.on('disconnect', handleDisconnect);
      socket.on('connect_error', handleConnectError);
    }

    return () => {
      if (stateRafId !== null) {
        cancelAnimationFrame(stateRafId);
        stateRafId = null;
      }
      pendingState = null;
      socket.off(EVENTS.STATE_UPDATE, handleStateUpdate);
      socket.off(EVENTS.STAGE_EFFECT, onStageEffect);
      if (!isMockMode) {
        socket.off('connect', handleConnect);
        socket.off('disconnect', handleDisconnect);
        socket.off('connect_error', handleConnectError);
      }
      socket.disconnect();
      setMockControls(null);
    };
  }, [isMockMode, mockPreset]);

  const getCombinedDebugMetrics = useCallback(() => {
    const directorMetrics = getDebugMetrics();
    return {
      ...directorMetrics,
      stateUpdates: socketStatsRef.current.stateUpdates,
      effectsReceived: socketStatsRef.current.effectsReceived,
      reconnects: socketStatsRef.current.reconnects,
    };
  }, [getDebugMetrics]);

  const activeTheme = stageState?.setup?.theme || DEFAULT_SETUP.theme;
  const themeConfig = PARIS.themes[activeTheme] || PARIS.themes.ruko;
  const backgroundUrl = themeConfig.background;

  const regularVisibleCount = stageState?.lanes?.regular?.visible?.length || 0;
  const vvipVisibleCount = stageState?.lanes?.vvip?.visible?.length || 0;
  const hasAnyVehicle = regularVisibleCount > 0 || vvipVisibleCount > 0;

  // Transisi kamera ke depan gedung (Ruko/Kampus/RS) setelah jalur kosong ~900ms
  // agar kendaraan terakhir & penutupan palang sempat selesai mulus. Saat ada kendaraan masuk, langsung kembali 0ms.
  useEffect(() => {
    if (hasAnyVehicle) {
      setIdleSceneReady(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setIdleSceneReady(true);
    }, 900);
    return () => clearTimeout(timer);
  }, [hasAnyVehicle]);

  useEffect(() => {
    setBgError(false);
  }, [backgroundUrl]);

  function handleUnlockAudio() {
    audioManager.unlock();
    setAudioUnlocked(true);
  }

  // ==================== PANEL HEADER TERPISAH (/stage?panel=header) ====================
  if (panelMode === 'header') {
    return (
      <>
        <StageHeaderPanel state={stageState} />
        {isMockMode && mockControls && (
          <MockControlsBar
            controls={mockControls}
            state={stageState}
            lastEffect={lastEffect}
            panelMode="header"
          />
        )}
      </>
    );
  }

  // ==================== PANEL GAME 2/3 TINGGI TIKTOK (1080×1280) ====================
  const regularLane = stageState.lanes?.regular || EMPTY_LANE;
  const vvipLane = stageState.lanes?.vvip || EMPTY_LANE;
  const frontRegular = regularLane.visible?.[0] || null;
  const isRegularBarrierOpen = frontRegular?.phase === PHASES.EXITING;
  const hasActiveSpotlight = Boolean(activeSpotlight);
  const isMuted = Boolean(stageState.muted);
  const isTtsDisabled = stageState.ttsEnabled === false;
  const isFever = Boolean(stageState.fever?.active);
  const isCalmTheme = activeTheme === THEMES.RUMAH_SAKIT;
  const isStageIdle = !hasAnyVehicle;
  const showStorefrontScene = isStageIdle && (idleSceneReady || Boolean(primaryWalker));

  const themeBackdropTint =
    activeTheme === THEMES.RUMAH_SAKIT
      ? 'from-teal-950/20 via-transparent to-[#15242B]/85'
      : activeTheme === THEMES.KAMPUS
        ? 'from-sky-950/12 via-transparent to-[#1B222C]/80'
        : 'from-transparent via-[#1B2128]/75 to-[#1E242B]';

  const islandFill =
    activeTheme === THEMES.RUMAH_SAKIT
      ? '#1A2930'
      : activeTheme === THEMES.KAMPUS
        ? '#1F2734'
        : '#1E2631';

  return (
    <>
      <StageCanvas width={STAGE_WIDTH} height={STAGE_HEIGHT}>
        {/* Latar Dinamis: saat ada kendaraan -> fokus Jalur & Pos Parkir; saat kosong -> fokus penuh depan Ruko/Kampus/RS */}
        <div
          className="absolute inset-0 bg-[#181E25]"
          data-stage-theme={activeTheme}
          data-scene-mode={showStorefrontScene ? 'storefront' : 'parking'}
        >
          {/* Lapisan Depan Gedung Penuh (aktif saat tidak ada kendaraan — jalur & pos tersembunyi) */}
          <AnimatePresence>
            {showStorefrontScene && (
              <motion.div
                key={`storefront-${activeTheme}`}
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.03 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 z-[25] overflow-hidden bg-[#181E25]"
                data-storefront-view="active"
              >
                {!bgError && (
                  <img
                    src={backgroundUrl}
                    alt={`Halaman Depan PARIS ${themeConfig.label}`}
                    className="h-full w-full object-cover object-center"
                    draggable={false}
                    onError={() => setBgError(true)}
                  />
                )}
                {/* Vignette lembut di tepi atas & bawah agar teks/UI tetap kontras */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#0B0F14]/55 via-[#0B0F14]/15 to-transparent" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#0B0F14]/75 via-[#0B0F14]/25 to-transparent" />

                {/* Ajakan ringkas di area jalan bawah saat parkiran sedang lengang */}
                <div className="pointer-events-none absolute inset-x-0 bottom-[74px] flex justify-center">
                  <div className="flex items-center gap-3 rounded-full border-2 border-[#FAF50A]/75 bg-[#121820]/94 px-6 py-2 shadow-[0_12px_28px_rgba(0,0,0,0.6)]">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#FAF50A]" />
                    <span className="text-[16px] font-black tracking-wide text-white">
                      Ketik <span className="text-[#FAF50A]">1</span> Motor •{' '}
                      <span className="text-[#FAF50A]">2</span> Mobil •{' '}
                      <span className="text-[#FAF50A]">3</span> Bus untuk masuk gate PARIS
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Lapisan Parkiran & Pos (muncul saat ada kendaraan, tersembunyi halus saat fokus depan gedung) */}
          <motion.div
            animate={{
              opacity: showStorefrontScene ? 0 : 1,
              y: showStorefrontScene ? 28 : 0,
            }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
            style={{ pointerEvents: 'none' }}
          >
            {/* Area Bangunan Tema Atas */}
            <div className="absolute inset-x-0 top-0 h-[560px] overflow-hidden bg-[#1B2128]">
              {!bgError && (
                <img
                  src={backgroundUrl}
                  alt={`Latar PARIS ${themeConfig.label}`}
                  className="h-full w-full object-cover object-top transition-opacity duration-500"
                  draggable={false}
                  onError={() => setBgError(true)}
                />
              )}
              {/* Gradasi halus tepi bawah bangunan menyatu ke area parkiran */}
              <div
                className={`pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b ${themeBackdropTint}`}
              />
            </div>

            {/* Lapisan Jalan Aspal Perspektif: Turun dari Atas-Kiri -> Belok ke Loket & Keluar Kanan */}
            <svg
              viewBox="0 0 1080 1280"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              {/* Lahan pelataran parkiran gelap */}
              <rect x="0" y="458" width="1080" height="822" fill="#181E25" />

              {/* Trotoar batas ruko + kanstin kuning-hitam halus */}
              <rect x="0" y="446" width="1080" height="22" fill="#334155" />
              <rect x="0" y="466" width="1080" height="6" fill="#0F141A" />

              {/* Badan Jalan Aspal Perspektif (jalur antre dari atas-kiri turun lalu melebar ke kanan) */}
              <path
                d="M72 468 L352 468 L540 940 L1080 940 L1080 1228 L0 1228 L0 940 Z"
                fill="#222932"
              />

              {/* Kedalaman bayangan sisi kiri & kanan jalur turun */}
              <path
                d="M72 468 L0 940 L0 1228 L24 1228 L24 940 L94 468 Z"
                fill="#14191F"
                opacity="0.55"
              />

              {/* Garis tepi jalur antrean turun (sisi kiri & sisi kanan pulau pos) */}
              <path
                d="M84 472 L16 942"
                stroke="#FAF50A"
                strokeWidth="4"
                strokeOpacity="0.6"
                strokeDasharray="18 14"
              />
              <path
                d="M342 472 L528 946 L1080 946"
                stroke="#FAF50A"
                strokeWidth="5"
                strokeOpacity="0.72"
              />

              {/* Marka garis tengah putus-putus mengarah turun dari atas ke bawah lalu belok kanan */}
              <path
                d="M214 484 C232 640, 272 820, 326 980 C362 1080, 445 1110, 560 1110 L1045 1110"
                stroke="#FFFFFF"
                strokeWidth="5"
                strokeOpacity="0.28"
                strokeDasharray="24 22"
                strokeLinecap="round"
              />

              {/* Panah arah antre halus di aspal */}
              <path
                d="M206 540 L226 572 L242 536"
                stroke="#FAF50A"
                strokeWidth="5"
                strokeOpacity="0.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M250 740 L272 778 L292 736"
                stroke="#FAF50A"
                strokeWidth="5"
                strokeOpacity="0.38"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M735 1094 L775 1110 L735 1126"
                stroke="#FFFFFF"
                strokeWidth="5"
                strokeOpacity="0.32"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Pulau beton di belakang Pos Parkir (sisi kanan tengah) */}
              <path
                d="M520 946 L1080 946 L1080 468 L352 468 Z"
                fill={islandFill}
                opacity="0.72"
              />

              {/* Garis tepi putih & trotoar paling depan */}
              <rect x="0" y="1224" width="1080" height="6" fill="#FFFFFF" fillOpacity="0.82" />
              <rect x="0" y="1230" width="1080" height="50" fill="#13181F" />
            </svg>
          </motion.div>
        </div>

        {/* Pejalan Kaki: mode Depan Gedung (highlight komentar + warga ambient) vs mode Parkiran (trotoar depan gedung tanpa highlight) */}
        <ChatWalkerLayer
          primaryWalker={primaryWalker}
          backgroundWalkers={backgroundWalkers}
          sidewalkWalkers={sidewalkWalkers}
          sceneMode={showStorefrontScene ? 'storefront' : 'parking'}
        />

        {/* Overlay PiP Jalur VVIP di Kiri Atas (otomatis turun saat Spotlight aktif agar tidak bertabrakan) */}
        <VvipOverlay
          vvipLane={vvipLane}
          gateMode={stageState.setup?.gateMode}
          backgroundUrl={backgroundUrl}
          treatedEntryIds={treatedEntryIds}
          hasActiveSpotlight={hasActiveSpotlight}
          isFever={isFever}
        />

        {/* Grup Gameplay Parkir (Antrean, Pos Parkir, Palang) — tersembunyi saat kamera fokus ke depan gedung */}
        <motion.div
          animate={{
            opacity: showStorefrontScene ? 0 : 1,
            y: showStorefrontScene ? 34 : 0,
          }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-0"
          data-parking-elements={showStorefrontScene ? 'hidden' : 'visible'}
        >
          {/* Antrean Kendaraan Reguler: Paling Depan Solid + Antrean Belakang Turun dari Atas & Transparan */}
          <RegularQueueLane
            regularLane={regularLane}
            treatedEntryIds={treatedEntryIds}
            isFever={isFever}
          />

          {/* Pos Parkir Besar & Jelas (Operator / Manless QRIS-EMoney di Kanan-Bawah) */}
          <GateStation
            gateMode={stageState.setup?.gateMode}
            frontEntry={frontRegular}
            theme={activeTheme}
          />

          {/* Barrier Gate Tampak Samping Asli (GSAP mekanis naik/turun) */}
          <SideBarrierGate
            variant="regular"
            isOpen={isRegularBarrierOpen}
            isFever={isFever}
            className="absolute z-[45]"
            style={{ left: 792, top: 616, width: 288, height: 590 }}
          />
        </motion.div>

        {/* Efek Visual Fever Mode (Palang Kilat) + FeverProgressBar Compact */}
        <FeverOverlay
          fever={stageState.fever}
          isCalmTheme={isCalmTheme}
          isMuted={isMuted || isTtsDisabled}
          hasActiveSpotlight={hasActiveSpotlight}
        />

        {/* Kartu Spotlight VVIP Melayang di Area Atas */}
        <SpotlightOverlay
          spotlight={activeSpotlight}
          pendingCount={spotlightPendingCount}
        />

        {/* Efek Tip, Follow, Share, Pengumuman, Banner Traktir/Batch, & Konfeti 100+ Coin */}
        <EffectOverlay
          rightToasts={rightToasts}
          pendingToastCount={pendingToastCount}
          announcementBanner={announcementBanner}
          treatBanner={treatBanner}
          confettiSignal={confettiSignal}
          hasActiveSpotlight={hasActiveSpotlight}
          isFever={isFever}
          theme={activeTheme}
        />

        {/* Indikator halus saat audio siaran di-mute atau TTS dimatikan dari panel kontrol */}
        {(isMuted || isTtsDisabled) && (
          <div
            className="pointer-events-none absolute bottom-4 left-5 z-[60] flex items-center gap-2 rounded-full border-2 border-red-400/80 bg-[#141A22]/92 px-4 py-1.5 text-[14px] font-black text-red-300 shadow-lg"
            data-audio-muted={isMuted ? 'true' : 'false'}
            data-tts-disabled={isTtsDisabled ? 'true' : 'false'}
          >
            <span>🔇</span>
            <span>{isMuted ? 'SUARA SIARAN MUTE' : 'TTS NONAKTIF (SFX ON)'}</span>
          </div>
        )}

        {/* Tombol sekali klik untuk membuka izin audio Chrome (window capture TikTok LIVE Studio) */}
        {!audioUnlocked && (
          <button
            type="button"
            onClick={handleUnlockAudio}
            className="absolute bottom-4 right-5 z-[65] flex items-center gap-2 rounded-full border-2 border-[#FAF50A]/85 bg-[#141A22]/96 px-5 py-2 text-[15px] font-extrabold text-[#FAF50A] shadow-xl transition hover:bg-[#232D3A]"
          >
            <span>🔊 Klik sekali untuk aktifkan suara siaran</span>
          </button>
        )}
      </StageCanvas>

      {/* Panel uji cepat khusus /stage?mock=1 */}
      {isMockMode && mockControls && (
        <MockControlsBar
          controls={mockControls}
          state={stageState}
          lastEffect={lastEffect}
          panelMode="game"
        />
      )}

      {/* Overlay diagnostik opsional /stage?debug=1 (FPS, heap, antrean TTS/SFX, effect aktif) */}
      {isDebugMode && (
        <DebugOverlay
          socketStatus={socketStatus}
          getMetrics={getCombinedDebugMetrics}
        />
      )}
    </>
  );
}
