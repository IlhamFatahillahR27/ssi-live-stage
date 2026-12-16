import { memo, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PHASES, THEMES } from '@shared/events.js';
import ChatWalkerLayer from '../ChatWalkerLayer.jsx';
import GateStation from '../GateStation.jsx';
import RegularQueueLane from '../RegularQueueLane.jsx';
import SideBarrierGate from '../SideBarrierGate.jsx';
import VvipOverlay from '../VvipOverlay.jsx';

const EMPTY_LANE = { visible: [], waiting: 0 };

/**
 * Adegan PARIS (`flow: 'lane'`, `product: 'paris'`) pada Panel Game 1080×1280.
 * Membungkus seluruh elemen khusus PARIS (latar ruko/kampus/RS, jalan aspal perspektif,
 * pejalan kaki depan gedung, PiP VVIP, antrean kendaraan, Pos Parkir, dan palang).
 * Perilaku & tampilan identik 100% dengan PARIS v1.
 */
function ParisLaneScene({
  stageState,
  product,
  themeId,
  themeConfig,
  treatedEntryIds,
  hasActiveSpotlight,
  primaryWalker,
  backgroundWalkers,
  sidewalkWalkers,
}) {
  const [bgError, setBgError] = useState(false);
  const [idleSceneReady, setIdleSceneReady] = useState(true);

  const backgroundUrl = themeConfig?.background || '';
  const regularLane = stageState?.lanes?.regular || EMPTY_LANE;
  const vvipLane = stageState?.lanes?.vvip || EMPTY_LANE;
  const regularVisibleCount = regularLane.visible?.length || 0;
  const vvipVisibleCount = vvipLane.visible?.length || 0;
  const hasAnyVehicle = regularVisibleCount > 0 || vvipVisibleCount > 0;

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

  const frontRegular = regularLane.visible?.[0] || null;
  const isRegularBarrierOpen = frontRegular?.phase === PHASES.EXITING;
  const isFever = Boolean(stageState?.fever?.active);
  const isStageIdle = !hasAnyVehicle;
  const showStorefrontScene = isStageIdle && (idleSceneReady || Boolean(primaryWalker));

  const themeBackdropTint =
    themeId === THEMES.RUMAH_SAKIT
      ? 'from-teal-950/20 via-transparent to-[#15242B]/85'
      : themeId === THEMES.KAMPUS
        ? 'from-sky-950/12 via-transparent to-[#1B222C]/80'
        : 'from-transparent via-[#1B2128]/75 to-[#1E242B]';

  const islandFill =
    themeId === THEMES.RUMAH_SAKIT
      ? '#1A2930'
      : themeId === THEMES.KAMPUS
        ? '#1F2734'
        : '#1E2631';

  return (
    <>
      {/* Latar Dinamis: saat ada kendaraan -> fokus Jalur & Pos Parkir; saat kosong -> fokus penuh depan Ruko/Kampus/RS */}
      <div
        className="absolute inset-0 bg-[#181E25]"
        data-stage-theme={themeId}
        data-stage-product={product.id}
        data-scene-mode={showStorefrontScene ? 'storefront' : 'parking'}
      >
        {/* Lapisan Depan Gedung Penuh (aktif saat tidak ada kendaraan — jalur & pos tersembunyi) */}
        <AnimatePresence>
          {showStorefrontScene && (
            <motion.div
              key={`storefront-${themeId}`}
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
                  alt={`Halaman Depan ${product.name} ${themeConfig.label}`}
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
                    <span className="text-[#FAF50A]">3</span> Bus untuk masuk gate {product.name}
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
                alt={`Latar ${product.name} ${themeConfig.label}`}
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
            <rect x="0" y="458" width="1080" height="822" fill="#181E25" />
            <rect x="0" y="446" width="1080" height="22" fill="#334155" />
            <rect x="0" y="466" width="1080" height="6" fill="#0F141A" />
            <path
              d="M72 468 L352 468 L540 940 L1080 940 L1080 1228 L0 1228 L0 940 Z"
              fill="#222932"
            />
            <path
              d="M72 468 L0 940 L0 1228 L24 1228 L24 940 L94 468 Z"
              fill="#14191F"
              opacity="0.55"
            />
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
            <path
              d="M214 484 C232 640, 272 820, 326 980 C362 1080, 445 1110, 560 1110 L1045 1110"
              stroke="#FFFFFF"
              strokeWidth="5"
              strokeOpacity="0.28"
              strokeDasharray="24 22"
              strokeLinecap="round"
            />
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
            <path
              d="M520 946 L1080 946 L1080 468 L352 468 Z"
              fill={islandFill}
              opacity="0.72"
            />
            <rect x="0" y="1224" width="1080" height="6" fill="#FFFFFF" fillOpacity="0.82" />
            <rect x="0" y="1230" width="1080" height="50" fill="#13181F" />
          </svg>
        </motion.div>
      </div>

      {/* Pejalan Kaki: mode Depan Gedung vs mode Parkiran */}
      <ChatWalkerLayer
        product={product}
        primaryWalker={primaryWalker}
        backgroundWalkers={backgroundWalkers}
        sidewalkWalkers={sidewalkWalkers}
        sceneMode={showStorefrontScene ? 'storefront' : 'parking'}
      />

      {/* Overlay PiP Jalur VVIP di Kiri Atas */}
      <VvipOverlay
        product={product}
        vvipLane={vvipLane}
        gateMode={stageState?.setup?.gateMode}
        backgroundUrl={backgroundUrl}
        treatedEntryIds={treatedEntryIds}
        hasActiveSpotlight={hasActiveSpotlight}
        isFever={isFever}
      />

      {/* Grup Gameplay Parkir (Antrean, Pos Parkir, Palang) */}
      <motion.div
        animate={{
          opacity: showStorefrontScene ? 0 : 1,
          y: showStorefrontScene ? 34 : 0,
        }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-0"
        data-parking-elements={showStorefrontScene ? 'hidden' : 'visible'}
      >
        <RegularQueueLane
          product={product}
          regularLane={regularLane}
          treatedEntryIds={treatedEntryIds}
          isFever={isFever}
        />

        <GateStation
          product={product}
          gateMode={stageState?.setup?.gateMode}
          frontEntry={frontRegular}
          theme={themeId}
        />

        <SideBarrierGate
          variant="regular"
          isOpen={isRegularBarrierOpen}
          isFever={isFever}
          className="absolute z-[45]"
          style={{ left: 792, top: 616, width: 288, height: 590 }}
        />
      </motion.div>
    </>
  );
}

export default memo(ParisLaneScene);
