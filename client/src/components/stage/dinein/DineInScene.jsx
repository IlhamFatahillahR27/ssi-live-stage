import { memo, useEffect, useState } from 'react';
import CashierQueue from './CashierQueue.jsx';
import DiningSeatsArea from './DiningSeatsArea.jsx';
import MenuCommandBoard from './MenuCommandBoard.jsx';
import TruckCounter from './TruckCounter.jsx';
import { resolveThemeWorld } from './truckCafeWorld.js';
import VvipRoomOverlay from './VvipRoomOverlay.jsx';
import WaitingArea from './WaitingArea.jsx';

const EMPTY_LANE = { visible: [], waiting: 0 };

/**
 * Adegan Dinapos `dinein` (Truck Cafe & Restoran) pada Panel Game 1080×1280.
 * Merender latar dunia lebih luas (1620×1920) dengan kamera diam (`restView`) yang
 * memperlihatkan truk + kasir, antrean kasir, area tunggu, sebagian area makan,
 * Ruang VVIP (PiP), serta papan branding & daftar perintah 5 menu.
 */
function DineInScene({
  stageState,
  product,
  themeId,
  themeConfig,
  flow,
  treatedEntryIds,
  hasActiveSpotlight,
}) {
  const world = resolveThemeWorld(themeConfig);
  const backgroundUrl = themeConfig?.background || '/assets/backgrounds/dinapos/truck-cafe.webp';
  const [bgError, setBgError] = useState(false);

  useEffect(() => {
    setBgError(false);
  }, [backgroundUrl]);

  const regularLane = stageState?.lanes?.regular || EMPTY_LANE;
  const vvipLane = stageState?.lanes?.vvip || EMPTY_LANE;
  const dining = stageState?.dining || null;
  const sequence = stageState?.sequence || null;
  const isFever = Boolean(stageState?.fever?.active);
  const frontRegular = regularLane.visible?.[0] || null;

  // Kamera diam (Tahap 1B): transform GPU siap diperluas ke tur kamera di Tahap 2B.
  const cam = world.restView || { x: 0, y: 540, scale: 1 };

  return (
    <div
      className="absolute inset-0 overflow-hidden bg-[#F3E5D0]"
      data-stage-product={product.id}
      data-stage-theme={themeId}
      data-stage-flow={flow}
    >
      {/* Lapisan Dunia Lebih Luas (1620×1920) di dalam Kamera */}
      <div
        className="absolute left-0 top-0 origin-top-left will-change-transform"
        style={{
          width: world.size.width,
          height: world.size.height,
          transform: `translate3d(${-cam.x}px, ${-cam.y}px, 0) scale(${cam.scale})`,
        }}
        data-world-camera="rest"
      >
        {/* Latar Dunia Truck Cafe */}
        {!bgError ? (
          <img
            src={backgroundUrl}
            alt={`Latar ${product.name} ${themeConfig?.label || ''}`}
            className="pointer-events-none block h-full w-full object-cover"
            draggable={false}
            onError={() => setBgError(true)}
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-b from-[#FDE68A] via-[#F3E5D0] to-[#FFFBF2]" />
        )}

        {/* Lampu hias gantung tambahan di tepi atas pandangan diam */}
        <img
          src="/assets/props/dinapos/truck-cafe/string-lights.svg"
          alt=""
          className="pointer-events-none absolute left-0 top-[548px] z-[8] w-[1080px] opacity-90"
          decoding="async"
          draggable={false}
        />

        {/* Area Makan Outdoor (meja, kursi, pelanggan duduk, sajian makanan, pramusaji) */}
        <DiningSeatsArea
          dining={dining}
          world={world}
          treatedEntryIds={treatedEntryIds}
          sequence={sequence}
        />

        {/* Area Tunggu Kursi (4 titik dekat truk) */}
        <WaitingArea
          waitingArea={dining?.waitingArea}
          world={world}
          treatedEntryIds={treatedEntryIds}
          sequence={sequence}
        />

        {/* Truk Kopi & Kasir Truck Cafe */}
        <TruckCounter
          frontEntry={frontRegular}
          sequence={sequence}
          product={product}
        />

        {/* Antrean Kasir & Pintu Masuk */}
        <CashierQueue
          regularLane={regularLane}
          world={world}
          maxVisible={product?.rules?.maxVisible?.regular || 6}
          treatedEntryIds={treatedEntryIds}
          sequence={sequence}
        />
      </div>

      {/* Overlay Ruang VVIP PiP (muncul hanya saat ada tamu VVIP) */}
      <VvipRoomOverlay
        vvipLane={vvipLane}
        themeConfig={themeConfig}
        world={world}
        maxVisible={product?.rules?.maxVisible?.vvip || 2}
        hasActiveSpotlight={hasActiveSpotlight}
        isFever={isFever}
      />

      {/* Indikator urutan Big Spender (state.sequence) untuk verifikasi fixture 1B */}
      {sequence?.type === 'big_spender' && (
        <div
          className="pointer-events-none absolute left-1/2 top-4 z-[46] -translate-x-1/2 rounded-full border-[3px] border-[#FDE047] bg-gradient-to-r from-[#0E9347] via-[#096B33] to-[#FF9100] px-6 py-2 text-[16px] font-black tracking-wide text-white shadow-[0_14px_30px_rgba(0,0,0,0.55)]"
          data-sequence-active={sequence.phase}
        >
          🎉 BIG SPENDER • {sequence.phase === 'cheering' ? 'SEMUANYA DITRAKTIR!' : 'MENUJU KASIR...'}
        </div>
      )}

      {/* Papan Branding Permanen + Daftar 5 Menu dengan Nomor Permanen & Petunjuk Bungkus */}
      <MenuCommandBoard
        product={product}
        themeConfig={themeConfig}
        menu={stageState?.menu}
        flow={flow}
      />
    </div>
  );
}

export default memo(DineInScene);
