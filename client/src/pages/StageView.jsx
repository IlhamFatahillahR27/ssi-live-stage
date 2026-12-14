import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { io } from 'socket.io-client';
import { CONNECTION, EVENTS, ROLES } from '@shared/events.js';
import { DEFAULT_SETUP, PARIS } from '@shared/products.js';
import MockControlsBar from '../components/stage/MockControlsBar.jsx';
import ParkingStageLanes from '../components/stage/ParkingLane.jsx';
import StageBranding from '../components/stage/StageBranding.jsx';
import StageCanvas from '../components/stage/StageCanvas.jsx';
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

  const [stageState, setStageState] = useState(EMPTY_STAGE_STATE);
  const [lastEffect, setLastEffect] = useState(null);
  const [bgError, setBgError] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [mockControls, setMockControls] = useState(null);

  useEffect(() => {
    const socket = isMockMode
      ? createMockStageSocket()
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
  }, [isMockMode]);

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

  return (
    <>
      <StageCanvas>
        {/* Background Tema 1080×1920 */}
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

        {/* Branding Permanen & Daftar Perintah Komentar */}
        <StageBranding setup={stageState.setup} />

        {/* Jalur Parkir VVIP + Reguler, Booth/Kiosk, Palang, Kendaraan, "+N menunggu" */}
        <ParkingStageLanes
          lanes={stageState.lanes}
          gateMode={stageState.setup?.gateMode}
        />

        {/* Tombol sekali klik untuk membuka izin audio Chrome (window capture TikTok LIVE Studio) */}
        {!audioUnlocked && (
          <button
            type="button"
            onClick={handleUnlockAudio}
            className="absolute bottom-8 left-9 z-50 flex items-center gap-2 rounded-full border border-[#FAF50A]/70 bg-[#1E242B]/90 px-4 py-2 text-[14px] font-bold text-[#FAF50A] shadow-lg backdrop-blur-sm transition hover:bg-[#2A333D]"
          >
            <span>Klik sekali untuk mengaktifkan suara siaran</span>
          </button>
        )}
      </StageCanvas>

      {/* Panel uji cepat khusus /stage?mock=1 (di luar kanvas 9:16) */}
      {isMockMode && mockControls && (
        <MockControlsBar
          controls={mockControls}
          state={stageState}
          lastEffect={lastEffect}
        />
      )}
    </>
  );
}
