import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { io } from 'socket.io-client';
import { CONNECTION, EVENTS, FLOWS, ROLES, THEMES } from '@shared/events.js';
import { DEFAULT_PRODUCT_ID, DEFAULT_SETUP, getProduct } from '@shared/products.js';
import DebugOverlay from '../components/stage/DebugOverlay.jsx';
import DineInScene from '../components/stage/dinein/DineInScene.jsx';
import EffectOverlay from '../components/stage/EffectOverlay.jsx';
import FeverOverlay from '../components/stage/FeverOverlay.jsx';
import ParisLaneScene from '../components/stage/lane-paris/ParisLaneScene.jsx';
import MockControlsBar from '../components/stage/MockControlsBar.jsx';
import SpotlightOverlay from '../components/stage/SpotlightOverlay.jsx';
import StageCanvas, {
  STAGE_HEIGHT,
  STAGE_WIDTH,
} from '../components/stage/StageCanvas.jsx';
import StageHeaderPanel from '../components/stage/StageHeaderPanel.jsx';
import { useProduct } from '../components/stage/useProduct.js';
import { useStageDirector } from '../components/stage/useStageDirector.js';
import { createMockStageSocket } from '../mocks/mockStageServer.js';
import { audioManager } from '../utils/audioManager.js';

const EMPTY_LANE = { visible: [], waiting: 0 };

const DEFAULT_PRODUCT = getProduct(DEFAULT_PRODUCT_ID);

const EMPTY_STAGE_STATE = {
  setup: { ...DEFAULT_SETUP },
  connection: CONNECTION.DISCONNECTED,
  lanes: {
    regular: EMPTY_LANE,
    vvip: EMPTY_LANE,
  },
  fever: { active: false, likes: 0, target: DEFAULT_PRODUCT.rules.likeTarget, endsAt: null },
  muted: false,
  npcEnabled: true,
  ttsEnabled: true,
  chatTtsEnabled: false,
};

function isSameEntry(x, y) {
  if (x === y) return true;
  if (!x || !y) return false;
  return (
    x.id === y.id &&
    x.phase === y.phase &&
    x.paid === y.paid &&
    x.vehicle === y.vehicle &&
    x.color === y.color &&
    x.username === y.username &&
    x.avatarUrl === y.avatarUrl &&
    x.isNpc === y.isNpc &&
    x.look === y.look &&
    x.served === y.served &&
    x.order?.no === y.order?.no &&
    x.order?.mode === y.order?.mode
  );
}

function isSameLane(a, b) {
  if (a === b) return true;
  if (!a || !b || a.waiting !== b.waiting) return false;
  const av = a.visible || [];
  const bv = b.visible || [];
  if (av.length !== bv.length) return false;
  for (let i = 0; i < av.length; i += 1) {
    if (!isSameEntry(av[i], bv[i])) return false;
  }
  return true;
}

function isSameMenu(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  if (a.total !== b.total || a.everySec !== b.everySec || a.rotatesAt !== b.rotatesAt) {
    return false;
  }
  const av = a.visible || [];
  const bv = b.visible || [];
  if (av.length !== bv.length) return false;
  for (let i = 0; i < av.length; i += 1) {
    if (av[i].no !== bv[i].no || av[i].name !== bv[i].name || av[i].asset !== bv[i].asset) {
      return false;
    }
  }
  return true;
}

function isSameDining(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  if (
    a.settings?.capacity !== b.settings?.capacity ||
    a.settings?.eatSec !== b.settings?.eatSec ||
    a.settings?.idleStaySec !== b.settings?.idleStaySec ||
    a.settings?.tourEverySec !== b.settings?.tourEverySec ||
    a.batch?.number !== b.batch?.number ||
    a.batch?.phase !== b.batch?.phase ||
    a.batch?.endsAt !== b.batch?.endsAt
  ) {
    return false;
  }
  if (!isSameLane(a.waitingArea, b.waitingArea)) return false;
  const as = a.seats || [];
  const bs = b.seats || [];
  if (as.length !== bs.length) return false;
  for (let i = 0; i < as.length; i += 1) {
    if (as[i].index !== bs[i].index || as[i].state !== bs[i].state) return false;
    if (!isSameEntry(as[i].entry, bs[i].entry)) return false;
  }
  return true;
}

function isSameSequence(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.type === b.type &&
    a.userId === b.userId &&
    a.phase === b.phase &&
    a.endsAt === b.endsAt
  );
}

/**
 * Pertahankan referensi objek slice yang tidak berubah (setup, lanes, fever, menu, dining, sequence)
 * agar React.memo menghindari re-render tidak perlu saat banjir event (mis. ribuan like).
 */
function stabilizeStageState(prev, next) {
  if (!prev || !next) return next;

  const sameSetup =
    prev.setup?.product === next.setup?.product &&
    prev.setup?.username === next.setup?.username &&
    prev.setup?.theme === next.setup?.theme &&
    prev.setup?.gateMode === next.setup?.gateMode;

  const sameRegular = isSameLane(prev.lanes?.regular, next.lanes?.regular);
  const sameVvip = isSameLane(prev.lanes?.vvip, next.lanes?.vvip);
  const sameMenu = isSameMenu(prev.menu, next.menu);
  const sameDining = isSameDining(prev.dining, next.dining);
  const sameSequence = isSameSequence(prev.sequence, next.sequence);

  const sameFever =
    prev.fever?.active === next.fever?.active &&
    prev.fever?.likes === next.fever?.likes &&
    prev.fever?.target === next.fever?.target &&
    prev.fever?.endsAt === next.fever?.endsAt;

  const sameTop =
    prev.flow === next.flow &&
    prev.connection === next.connection &&
    prev.muted === next.muted &&
    prev.npcEnabled === next.npcEnabled &&
    prev.ttsEnabled === next.ttsEnabled &&
    prev.chatTtsEnabled === next.chatTtsEnabled &&
    prev.chatCooldownSec === next.chatCooldownSec;

  if (
    sameSetup &&
    sameRegular &&
    sameVvip &&
    sameMenu &&
    sameDining &&
    sameSequence &&
    sameFever &&
    sameTop
  ) {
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
    menu: sameMenu ? prev.menu : next.menu,
    dining: sameDining ? prev.dining : next.dining,
    sequence: sameSequence ? prev.sequence : next.sequence,
    fever: sameFever ? prev.fever : next.fever,
  };
}

export default function StageView() {
  const [searchParams] = useSearchParams();
  const isMockMode = searchParams.get('mock') === '1';
  const isDebugMode = searchParams.get('debug') === '1';
  const mockPreset = searchParams.get('preset') || 'default';
  const mockProduct = searchParams.get('product') || null;
  const mockTheme = searchParams.get('theme') || null;
  const panelMode = searchParams.get('panel') === 'header' ? 'header' : 'game';

  const [stageState, setStageState] = useState(EMPTY_STAGE_STATE);
  const [lastEffect, setLastEffect] = useState(null);
  const [audioUnlocked, setAudioUnlocked] = useState(() => audioManager.isUnlocked());
  const [mockControls, setMockControls] = useState(null);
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
    overtakePulse,
    counterTipBurst,
    bigSpenderSeq,
    activeBatchTour,
    completeBatchTour,
    menuRotateSignal,
    chatBubbles,
    highlightedSeatedBubble,
    handleStageEffect,
    resetTransient,
    getDebugMetrics,
  } = useStageDirector({
    stageState,
    enabled: panelMode === 'game',
  });

  const handleStageEffectRef = useRef(handleStageEffect);
  handleStageEffectRef.current = handleStageEffect;
  const resetTransientRef = useRef(resetTransient);
  resetTransientRef.current = resetTransient;

  useEffect(() => {
    const socket = isMockMode
      ? createMockStageSocket(mockPreset, { product: mockProduct, theme: mockTheme })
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
        cancelPendingState();
        forceNextStateCommit = true;
        resetTransientRef.current();
      }
      hasConnectedBefore = true;
      setSocketStatus('connected');
    };

    const handleDisconnect = () => {
      setSocketStatus('reconnecting');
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
  }, [isMockMode, mockPreset, mockProduct, mockTheme]);

  const getCombinedDebugMetrics = useCallback(() => {
    const directorMetrics = getDebugMetrics();
    return {
      ...directorMetrics,
      stateUpdates: socketStatsRef.current.stateUpdates,
      effectsReceived: socketStatsRef.current.effectsReceived,
      reconnects: socketStatsRef.current.reconnects,
    };
  }, [getDebugMetrics]);

  const { product, themeId, themeConfig, flow, isDinapos } = useProduct(stageState);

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
  const hasActiveSpotlight = Boolean(activeSpotlight);
  const isMuted = Boolean(stageState.muted);
  const isTtsDisabled = stageState.ttsEnabled === false;
  const isFever = Boolean(stageState.fever?.active);
  const isCalmTheme = themeId === THEMES.RUMAH_SAKIT;
  const isDineInFlow = flow === FLOWS.DINEIN;

  return (
    <>
      <StageCanvas width={STAGE_WIDTH} height={STAGE_HEIGHT}>
        {/* Pilih adegan dari state.flow & state.setup.product */}
        {isDineInFlow ? (
          <DineInScene
            stageState={stageState}
            product={product}
            themeId={themeId}
            themeConfig={themeConfig}
            flow={flow}
            treatedEntryIds={treatedEntryIds}
            hasActiveSpotlight={hasActiveSpotlight}
            overtakePulse={overtakePulse}
            counterTipBurst={counterTipBurst}
            bigSpenderSeq={bigSpenderSeq}
            activeBatchTour={activeBatchTour}
            onCompleteBatchTour={completeBatchTour}
            menuRotateSignal={menuRotateSignal}
            chatBubbles={chatBubbles}
            highlightedSeatedBubble={highlightedSeatedBubble}
          />
        ) : (
          <ParisLaneScene
            stageState={stageState}
            product={product}
            themeId={themeId}
            themeConfig={themeConfig}
            treatedEntryIds={treatedEntryIds}
            hasActiveSpotlight={hasActiveSpotlight}
            primaryWalker={primaryWalker}
            backgroundWalkers={backgroundWalkers}
            sidewalkWalkers={sidewalkWalkers}
          />
        )}

        {/* Efek Visual Fever Mode (Palang Kilat / Happy Hour) + FeverProgressBar Compact */}
        <FeverOverlay
          product={product}
          fever={stageState.fever}
          isCalmTheme={isCalmTheme}
          isMuted={isMuted || isTtsDisabled}
          hasActiveSpotlight={hasActiveSpotlight}
          compactPosition={isDinapos ? 'top-right' : 'bottom-left'}
        />

        {/* Kartu Spotlight VVIP Melayang di Area Atas */}
        <SpotlightOverlay
          product={product}
          spotlight={activeSpotlight}
          pendingCount={spotlightPendingCount}
        />

        {/* Efek Tip, Follow, Share, Pengumuman, Banner Traktir/Batch, & Konfeti 100+ Coin */}
        <EffectOverlay
          product={product}
          rightToasts={rightToasts}
          pendingToastCount={pendingToastCount}
          announcementBanner={announcementBanner}
          treatBanner={treatBanner}
          confettiSignal={confettiSignal}
          hasActiveSpotlight={hasActiveSpotlight}
          isFever={isFever}
          theme={themeId}
        />

        {/* Indikator halus saat audio siaran di-mute atau TTS dimatikan dari panel kontrol */}
        {(isMuted || isTtsDisabled) && (
          <div
            className="pointer-events-none absolute left-5 z-[60] flex items-center gap-2 rounded-full border-2 border-red-400/80 bg-[#141A22]/92 px-4 py-1.5 text-[14px] font-black text-red-300 shadow-lg"
            style={{ bottom: isDinapos ? 128 : 16 }}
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
            className={`absolute right-5 z-[65] flex items-center gap-2 rounded-full border-2 px-5 py-2 text-[15px] font-extrabold shadow-xl transition ${
              isDinapos
                ? 'border-[#FF9100]/90 bg-[#093B1F]/96 text-[#FFBA52] hover:bg-[#0E562C]'
                : 'border-[#FAF50A]/85 bg-[#141A22]/96 text-[#FAF50A] hover:bg-[#232D3A]'
            }`}
            style={{ bottom: isDinapos ? 128 : 16 }}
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
