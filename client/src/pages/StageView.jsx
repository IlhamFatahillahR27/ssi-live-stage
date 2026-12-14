import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { io } from 'socket.io-client';
import { CONNECTION, EVENTS, PHASES, ROLES } from '@shared/events.js';
import { DEFAULT_SETUP, PARIS } from '@shared/products.js';
import GateStation from '../components/stage/GateStation.jsx';
import MockControlsBar from '../components/stage/MockControlsBar.jsx';
import RegularQueueLane from '../components/stage/RegularQueueLane.jsx';
import SideBarrierGate from '../components/stage/SideBarrierGate.jsx';
import StageCanvas from '../components/stage/StageCanvas.jsx';
import StageHeaderPanel from '../components/stage/StageHeaderPanel.jsx';
import VvipOverlay from '../components/stage/VvipOverlay.jsx';
import { createMockStageSocket } from '../mocks/mockStageServer.js';

const EMPTY_STAGE_STATE = {
  setup: { ...DEFAULT_SETUP },
  connection: CONNECTION.DISCONNECTED,
  lanes: {
    regular: { visible: [], waiting: 0 },
    vvip: { visible: [], waiting: 0 },
  },
  fever: { active: false, likes: 0, target: PARIS.rules.likeTarget, endsAt: null },
  muted: false,
  npcEnabled: true,
};

export default function StageView() {
  const [searchParams] = useSearchParams();
  const isMockMode = searchParams.get('mock') === '1';
  const mockPreset = searchParams.get('preset') || 'default';
  const panelMode = searchParams.get('panel') === 'header' ? 'header' : 'game';

  const [stageState, setStageState] = useState(EMPTY_STAGE_STATE);
  const [lastEffect, setLastEffect] = useState(null);
  const [bgError, setBgError] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [mockControls, setMockControls] = useState(null);

  useEffect(() => {
    const socket = isMockMode
      ? createMockStageSocket(mockPreset)
      : io({ auth: { role: ROLES.STAGE } });

    setMockControls(socket.isMock ? socket.controls : null);

    const handleStateUpdate = (nextState) => {
      if (nextState) {
        setStageState(nextState);
      }
    };

    const handleStageEffect = (effect) => {
      if (effect) {
        setLastEffect(effect);
      }
    };

    socket.on(EVENTS.STATE_UPDATE, handleStateUpdate);
    socket.on(EVENTS.STAGE_EFFECT, handleStageEffect);

    return () => {
      socket.off(EVENTS.STATE_UPDATE, handleStateUpdate);
      socket.off(EVENTS.STAGE_EFFECT, handleStageEffect);
      socket.disconnect();
      setMockControls(null);
    };
  }, [isMockMode, mockPreset]);

  const activeTheme = stageState?.setup?.theme || DEFAULT_SETUP.theme;
  const themeConfig = PARIS.themes[activeTheme] || PARIS.themes.ruko;
  const backgroundUrl = themeConfig.background;

  useEffect(() => {
    setBgError(false);
  }, [backgroundUrl]);

  function handleUnlockAudio() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          ctx.resume();
        }
      }
    } catch {
      // Abaikan jika browser tidak mendukung AudioContext.
    }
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

  // ==================== PANEL GAME LANDSCAPE 16:9 (/stage atau /stage?panel=game) ====================
  const regularLane = stageState.lanes?.regular || { visible: [], waiting: 0 };
  const vvipLane = stageState.lanes?.vvip || { visible: [], waiting: 0 };
  const frontRegular = regularLane.visible?.[0] || null;
  const isRegularBarrierOpen = frontRegular?.phase === PHASES.EXITING;

  return (
    <>
      <StageCanvas width={1920} height={1080}>
        {/* Background Tema Ruko Landscape 16:9 (digeser sedikit naik agar aspal jalan terasa lebih maju & lebar) */}
        <div className="absolute inset-0 bg-[#1B2128]">
          {!bgError && (
            <img
              src={backgroundUrl}
              alt={`Latar PARIS ${themeConfig.label}`}
              className="h-[104%] w-full object-cover object-top"
              style={{ transform: 'translateY(-44px)' }}
              draggable={false}
              onError={() => setBgError(true)}
            />
          )}
          {/* Lanjutan tepi aspal & trotoar depan agar jalan terasa maju dan menyatu ke bawah layar */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[112px] bg-gradient-to-b from-[#1E242B] via-[#1B2128] to-[#14191F]">
            <div className="mt-[66px] h-[5px] w-full bg-white/75" />
            <div className="h-[41px] w-full border-t-2 border-[#0F141A] bg-[#161C23]" />
          </div>
        </div>

        {/* Overlay PiP Jalur VVIP di Kiri Atas (rasio & tata letak 16:9 identik jalur reguler) */}
        <VvipOverlay
          vvipLane={vvipLane}
          gateMode={stageState.setup?.gateMode}
          backgroundUrl={backgroundUrl}
        />

        {/* Antrean Kendaraan Reguler Ukuran Besar (Area Kiri ~63%) */}
        <RegularQueueLane regularLane={regularLane} />

        {/* Pos Parkir Close-Up (Operator / Manless QRIS-EMoney di Area Tengah-Kanan ~25%) */}
        <GateStation
          gateMode={stageState.setup?.gateMode}
          frontEntry={frontRegular}
        />

        {/* Barrier Gate Tampak Samping Asli (berdiri di tepi depan-kanan jalan, di depan alas pos) */}
        <SideBarrierGate
          variant="regular"
          isOpen={isRegularBarrierOpen}
          className="absolute z-[45]"
          style={{ left: 1516, top: 280, width: 410, height: 795 }}
        />

        {/* Tombol sekali klik untuk membuka izin audio Chrome (window capture TikTok LIVE Studio) */}
        {!audioUnlocked && (
          <button
            type="button"
            onClick={handleUnlockAudio}
            className="absolute bottom-5 right-6 z-50 flex items-center gap-2 rounded-full border-2 border-[#FAF50A]/80 bg-[#141A22]/92 px-5 py-2 text-[16px] font-extrabold text-[#FAF50A] shadow-xl backdrop-blur-sm transition hover:bg-[#232D3A]"
          >
            <span>Klik sekali untuk aktifkan suara siaran</span>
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
    </>
  );
}
