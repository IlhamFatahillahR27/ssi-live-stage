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
        {/* Background Tema Ruko Landscape 16:9 */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#141E30] via-[#1E242B] to-[#11161C]">
          {!bgError && (
            <img
              src={backgroundUrl}
              alt={`Latar PARIS ${themeConfig.label}`}
              className="h-full w-full object-cover"
              draggable={false}
              onError={() => setBgError(true)}
            />
          )}
        </div>

        {/* Overlay PiP Jalur VVIP di Kiri Atas (hanya muncul saat ada antrean/kendaraan VVIP) */}
        <VvipOverlay vvipLane={vvipLane} />

        {/* Antrean Kendaraan Reguler Ukuran Besar (Area Kiri ~63%) */}
        <RegularQueueLane regularLane={regularLane} />

        {/* Pos Parkir Close-Up (Operator / Manless QRIS-EMoney di Area Tengah-Kanan ~25%) */}
        <GateStation
          gateMode={stageState.setup?.gateMode}
          frontEntry={frontRegular}
        />

        {/* Barrier Gate Tampak Samping Asli (diperbesar seukuran kendaraan & pos, overlap di kanan bawah) */}
        <SideBarrierGate
          variant="regular"
          isOpen={isRegularBarrierOpen}
          className="absolute z-[45]"
          style={{ left: 1516, top: 246, width: 410, height: 825 }}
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
