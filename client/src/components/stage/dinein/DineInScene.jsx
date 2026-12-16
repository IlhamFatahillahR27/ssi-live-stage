import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { audioManager } from '../../../utils/audioManager.js';
import BigSpenderActor from './BigSpenderActor.jsx';
import CashierQueue from './CashierQueue.jsx';
import DiningSeatsArea from './DiningSeatsArea.jsx';
import MenuCommandBoard from './MenuCommandBoard.jsx';
import TruckCounter from './TruckCounter.jsx';
import {
  buildDynamicDiningLayout,
  computeClampedCameraTransform,
  resolveThemeWorld,
} from './truckCafeWorld.js';
import VvipRoomOverlay from './VvipRoomOverlay.jsx';
import WaitingArea from './WaitingArea.jsx';

const EMPTY_LANE = { visible: [], waiting: 0 };

/**
 * Adegan Dinapos `dinein` (Truck Cafe & Restoran) pada Panel Game 1080×1280.
 * Merender latar dunia lebih luas (1620×1920) dengan:
 * - Kamera GPU (`restView` saat diam, pan & zoom meja demi meja saat `activeBatchTour`)
 * - Animasi penuh antrean kasir, bayar tap/scan, takeaway serah terima & pergi, salip,
 *   area tunggu, jalan ke kursi, pramusaji mengantar & membersihkan, makan, bubar bersama
 * - Urutan Big Spender (`BigSpenderActor` berjalan di depan antrean, dialog, sorak, masuk VVIP)
 * - Bubble komentar di avatar + highlight berkala satu penonton duduk
 * - Animasi menggulir pada papan 5 menu saat `menu_rotate`
 */
function DineInScene({
  stageState,
  product,
  themeId,
  themeConfig,
  flow,
  treatedEntryIds,
  hasActiveSpotlight,
  overtakePulse = null,
  counterTipBurst = null,
  bigSpenderSeq = null,
  activeBatchTour = null,
  onCompleteBatchTour = null,
  menuRotateSignal = 0,
  chatBubbles = {},
  highlightedSeatedBubble = null,
}) {
  const world = resolveThemeWorld(themeConfig);
  const backgroundUrl = themeConfig?.background || '/assets/backgrounds/dinapos/truck-cafe.webp';
  const [bgError, setBgError] = useState(false);
  const [tourStopIdx, setTourStopIdx] = useState(-1);

  useEffect(() => {
    setBgError(false);
  }, [backgroundUrl]);

  const regularLane = stageState?.lanes?.regular || EMPTY_LANE;
  const vvipLane = stageState?.lanes?.vvip || EMPTY_LANE;
  const dining = stageState?.dining || null;
  const sequence = stageState?.sequence || null;
  const isFever = Boolean(stageState?.fever?.active);
  const frontRegular = regularLane.visible?.[0] || null;
  const isBigSpenderCheering = sequence?.type === 'big_spender' && sequence.phase === 'cheering';

  const seats = dining?.seats || [];
  const capacity = dining?.settings?.capacity || seats.length || 8;
  const diningLayout = useMemo(() => buildDynamicDiningLayout(capacity), [capacity]);
  const activeTables = diningLayout.tables;

  // Susun daftar meja pemberhentian tur dari `activeBatchTour.entryIds` (kiri ke kanan, sesuai spec.md 7).
  const tourStopsRef = useRef([]);
  const tourStops = useMemo(() => {
    if (!activeBatchTour?.id) return [];
    const wantedIds = new Set(activeBatchTour.entryIds || []);
    const stops = [];
    for (let i = 0; i < activeTables.length; i += 1) {
      const table = activeTables[i];
      const guestsAtTable = table.seatIndices
        .map((si) => seats[si]?.entry)
        .filter((entry) => entry && (wantedIds.size === 0 || wantedIds.has(entry.id)));
      if (guestsAtTable.length > 0) {
        stops.push({ table, guests: guestsAtTable });
      }
    }
    // Urutkan kiri-ke-kanan lalu atas-ke-bawah agar gerak kamera mulus melintasi teras makan.
    stops.sort((a, b) => a.table.x - b.table.x || a.table.y - b.table.y);
    return stops;
  }, [activeBatchTour?.id, activeBatchTour?.entryIds, activeTables, seats]);
  tourStopsRef.current = tourStops;

  // Jalankan langkah tur meja demi meja dengan durasi `activeBatchTour.stopMs` dari effect `batch_tour`.
  useEffect(() => {
    if (!activeBatchTour?.id) {
      setTourStopIdx(-1);
      return undefined;
    }

    const stopsCount = tourStopsRef.current.length;
    if (stopsCount === 0) {
      onCompleteBatchTour?.(activeBatchTour.id);
      return undefined;
    }

    const stopMs = Math.max(550, Number(activeBatchTour.stopMs) || world.tour?.stopMs || 1000);
    const stepMs = stopMs + 340; // beri waktu transisi kamera halus sebelum jeda per meja
    const timers = [];

    setTourStopIdx(0);
    for (let i = 1; i < stopsCount; i += 1) {
      timers.push(
        setTimeout(() => {
          setTourStopIdx(i);
          audioManager.playSfx('cameraTour', { channel: 'dinapos-camera', volume: 0.28 });
        }, i * stepMs),
      );
    }

    // Zoom out kembali ke restView setelah meja terakhir selesai ditampilkan.
    timers.push(
      setTimeout(() => {
        setTourStopIdx(-1);
        onCompleteBatchTour?.(activeBatchTour.id);
      }, stopsCount * stepMs),
    );

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [activeBatchTour?.id, activeBatchTour?.stopMs, world.tour?.stopMs, onCompleteBatchTour]);

  const currentTourStop =
    activeBatchTour && tourStopIdx >= 0 && tourStopIdx < tourStops.length
      ? tourStops[tourStopIdx]
      : null;

  // Hitung transform kamera GPU (`restView` saat diam, zoom-in dekat & terfokus saat tur batch).
  const restCam = world.restView || { x: 0, y: 540, scale: 1 };
  const cameraTransform = useMemo(() => {
    if (currentTourStop) {
      const zoom = diningLayout.metrics.tourZoom || world.tour?.zoom || 1.85;
      return computeClampedCameraTransform(
        world,
        currentTourStop.table.x,
        currentTourStop.table.y - 20,
        zoom,
        540,
        620,
      );
    }
    return {
      tx: -restCam.x * (restCam.scale || 1),
      ty: -restCam.y * (restCam.scale || 1),
      scale: restCam.scale || 1,
      focusVx: 540,
      focusVy: 620,
    };
  }, [currentTourStop, diningLayout.metrics.tourZoom, world, restCam.x, restCam.y, restCam.scale]);

  const isTourZoomed = Boolean(currentTourStop);
  const cameraMode = currentTourStop ? `tour:${currentTourStop.table.id}` : 'rest';

  return (
    <div
      className="absolute inset-0 overflow-hidden bg-[#F3E5D0]"
      data-stage-product={product.id}
      data-stage-theme={themeId}
      data-stage-flow={flow}
    >
      {/* Lapisan Dunia Lebih Luas (1620×1920) di dalam Kamera GPU */}
      <div
        className="absolute left-0 top-0 origin-top-left will-change-transform"
        style={{
          width: world.size.width,
          height: world.size.height,
          transform: `translate3d(${cameraTransform.tx}px, ${cameraTransform.ty}px, 0) scale(${cameraTransform.scale})`,
          transition: 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        data-world-camera={cameraMode}
      >
        {/* Latar Dunia Truck Cafe — seamless mirrored wings untuk dunia 3240×1920 tanpa distorsi vertikal */}
        {!bgError ? (
          world.size.width > 1620 ? (
            <>
              <img
                src={backgroundUrl}
                alt=""
                className="pointer-events-none absolute top-0 block h-[1920px] w-[1620px] object-cover"
                style={{ left: -810, transform: 'scaleX(-1)' }}
                draggable={false}
                onError={() => setBgError(true)}
              />
              <img
                src={backgroundUrl}
                alt={`Latar ${product.name} ${themeConfig?.label || ''}`}
                className="pointer-events-none absolute top-0 block h-[1920px] w-[1620px] object-cover"
                style={{ left: 810 }}
                draggable={false}
                onError={() => setBgError(true)}
              />
              <img
                src={backgroundUrl}
                alt=""
                className="pointer-events-none absolute top-0 block h-[1920px] w-[1620px] object-cover"
                style={{ left: 2430, transform: 'scaleX(-1)' }}
                draggable={false}
                onError={() => setBgError(true)}
              />
            </>
          ) : (
            <img
              src={backgroundUrl}
              alt={`Latar ${product.name} ${themeConfig?.label || ''}`}
              className="pointer-events-none block h-full w-full object-cover"
              draggable={false}
              onError={() => setBgError(true)}
            />
          )
        ) : (
          <div className="h-full w-full bg-gradient-to-b from-[#FDE68A] via-[#F3E5D0] to-[#FFFBF2]" />
        )}

        {/* Lampu hias gantung sepanjang teras makan (mencakup sayap kiri & kanan saat tur) */}
        <img
          src="/assets/props/dinapos/truck-cafe/string-lights.svg"
          alt=""
          className="pointer-events-none absolute left-0 top-[548px] z-[8] w-[1620px] opacity-90"
          decoding="async"
          draggable={false}
        />
        {world.size.width > 1620 && (
          <img
            src="/assets/props/dinapos/truck-cafe/string-lights.svg"
            alt=""
            className="pointer-events-none absolute left-[1620px] top-[548px] z-[8] w-[1620px] opacity-90"
            decoding="async"
            draggable={false}
          />
        )}

        {/* Area Makan Outdoor (meja, kursi, pelanggan duduk, sajian makanan, pramusaji, label tur) */}
        <DiningSeatsArea
          dining={dining}
          world={world}
          treatedEntryIds={treatedEntryIds}
          sequence={sequence}
          isBigSpenderCheering={isBigSpenderCheering}
          focusedTableId={currentTourStop?.table?.id || null}
          chatBubbles={chatBubbles}
          highlightedSeatedBubble={highlightedSeatedBubble}
        />

        {/* Area Tunggu, Truk, & Antrean diredupkan halus saat tur zoom-in agar sorotan terfokus ke meja */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-500"
          style={{ opacity: isTourZoomed ? 0.34 : 1 }}
        >
          {/* Area Tunggu Kursi (4 titik dekat truk) */}
          <WaitingArea
            waitingArea={dining?.waitingArea}
            world={world}
            treatedEntryIds={treatedEntryIds}
            sequence={sequence}
            isBigSpenderCheering={isBigSpenderCheering}
            chatBubbles={chatBubbles}
          />

          {/* Truk Kopi & Kasir Truck Cafe (dengan animasi Tap/Scan, Handover, & Tip) */}
          <TruckCounter
            frontEntry={frontRegular}
            sequence={sequence}
            isBigSpenderCheering={isBigSpenderCheering}
            counterTipBurst={counterTipBurst}
            world={world}
            product={product}
          />

          {/* Antrean Kasir & Pintu Masuk (animasi maju, salip, takeaway keluar) */}
          <CashierQueue
            regularLane={regularLane}
            world={world}
            maxVisible={product?.rules?.maxVisible?.regular || 6}
            treatedEntryIds={treatedEntryIds}
            sequence={sequence}
            isBigSpenderCheering={isBigSpenderCheering}
            overtakePulse={overtakePulse}
            chatBubbles={chatBubbles}
          />
        </div>

        {/* Aktor Sementara Big Spender berjalan di DEPAN antrean ke kasir */}
        <BigSpenderActor
          bigSpenderSeq={bigSpenderSeq}
          sequence={sequence}
          world={world}
        />
      </div>

      {/* Vignette fokus lembut berbasis radial-gradient (GPU opacity only, tanpa blur) saat tur kamera */}
      <div
        className="pointer-events-none absolute inset-0 z-[38] transition-opacity duration-500"
        style={{
          opacity: isTourZoomed ? 1 : 0,
          background: `radial-gradient(circle 360px at ${cameraTransform.focusVx}px ${cameraTransform.focusVy}px, rgba(0,0,0,0) 52%, rgba(10,24,15,0.48) 100%)`,
        }}
        data-tour-focus-vignette={isTourZoomed ? 'active' : 'idle'}
      />

      {/* Overlay Ruang VVIP PiP (muncul hanya saat ada tamu VVIP) */}
      <VvipRoomOverlay
        vvipLane={vvipLane}
        themeConfig={themeConfig}
        world={world}
        maxVisible={product?.rules?.maxVisible?.vvip || 2}
        hasActiveSpotlight={hasActiveSpotlight}
        isFever={isFever}
        sequence={sequence}
        chatBubbles={chatBubbles}
      />

      {/* Indikator HUD Tur Kamera Batch (lower-third di atas papan menu, bebas tabrakan PiP VVIP & Happy Hour) */}
      <AnimatePresence>
        {currentTourStop && !hasActiveSpotlight && (
          <motion.div
            key={`tour-hud-${activeBatchTour.id}`}
            initial={{ opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.94 }}
            transition={{ duration: 0.24 }}
            className="pointer-events-none absolute bottom-[136px] left-1/2 z-[46] flex max-w-[760px] -translate-x-1/2 items-center gap-3 rounded-full border-[3px] border-[#FDE047] bg-[#093B1F]/96 px-5 py-2 shadow-[0_14px_30px_rgba(0,0,0,0.58)]"
            data-batch-tour-hud="active"
          >
            <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#FF9100] px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
              <span className="h-2 w-2 animate-ping rounded-full bg-white" />
              TUR BATCH {tourStopIdx + 1}/{tourStops.length}
            </span>
            <span className="truncate text-[13.5px] font-extrabold text-[#FFFBF2]">
              {activeBatchTour.summary || 'Menyorot pelanggan yang sedang menikmati pesanan...'}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Indikator urutan Big Spender (state.sequence) — tetap tampil walau stage di-refresh di tengah urutan */}
      {sequence?.type === 'big_spender' && !hasActiveSpotlight && (
        <div
          className="pointer-events-none absolute left-1/2 z-[46] -translate-x-1/2 rounded-full border-[3px] border-[#FDE047] bg-gradient-to-r from-[#0E9347] via-[#096B33] to-[#FF9100] px-6 py-2 text-[16px] font-black tracking-wide text-white shadow-[0_14px_30px_rgba(0,0,0,0.55)]"
          style={{ top: isFever ? 68 : 18 }}
          data-sequence-active={sequence.phase}
        >
          🎉 BIG SPENDER • {sequence.phase === 'cheering' ? 'SEMUANYA DITRAKTIR!' : 'MENUJU KASIR...'}
        </div>
      )}

      {/* Papan Branding Permanen + Daftar 5 Menu dengan Nomor Permanen & Animasi Menggulir */}
      <MenuCommandBoard
        product={product}
        themeConfig={themeConfig}
        menu={stageState?.menu}
        flow={flow}
        menuRotateSignal={menuRotateSignal}
      />
    </div>
  );
}

export default memo(DineInScene);
