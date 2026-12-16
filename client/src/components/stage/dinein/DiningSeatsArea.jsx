import { memo, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PHASES } from '@shared/events.js';
import CharacterAvatar from '../CharacterAvatar.jsx';
import ChibiCustomer from './ChibiCustomer.jsx';
import { buildDynamicDiningLayout } from './truckCafeWorld.js';

const BATCH_PHASE_LABEL = {
  filling: 'Mengisi Kursi',
  eating: 'Sedang Makan',
  dispersing: 'Bubar Bersama',
  cleaning: 'Bersihkan Meja',
};

function DishOnTable({ order, side, isEating, metrics }) {
  if (!order) return null;
  const isDrink = order.category === 'Minuman';
  const leftOffset = side === 'left' ? metrics.dishLeft : metrics.dishRight;

  return (
    <motion.div
      initial={{ opacity: 0, y: -14, scale: 0.45 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.5, y: -6 }}
      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
      className="pointer-events-none absolute flex flex-col items-center will-change-transform"
      style={{
        left: leftOffset,
        top: -8,
        width: metrics.plateW,
        height: metrics.dishSize + 10,
        zIndex: 6,
      }}
      data-served-dish={order.asset}
    >
      {/* Uap hangat / kilau tipis saat dinikmati */}
      {isEating && (
        <div className="pointer-events-none absolute -top-3.5 flex gap-1.5">
          <span className="animate-steam-rise h-3 w-1 rounded-full bg-white/80" />
          <span
            className="animate-steam-rise h-3.5 w-1 rounded-full bg-[#FDE047]/85"
            style={{ animationDelay: '0.45s' }}
          />
        </div>
      )}
      <img
        src={
          isDrink
            ? '/assets/props/dinapos/common/cup-drink.svg'
            : '/assets/props/dinapos/common/plate-food.svg'
        }
        alt=""
        className="absolute bottom-0 object-contain"
        style={{ width: metrics.plateW, height: metrics.plateH }}
        decoding="async"
        draggable={false}
      />
      <img
        src={`/assets/props/dinapos/menu/${order.asset}.svg`}
        alt={order.name}
        className="relative z-10 object-contain drop-shadow-[0_2px_2px_rgba(92,61,46,0.35)]"
        style={{ width: metrics.dishSize, height: metrics.dishSize }}
        decoding="async"
        draggable={false}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    </motion.div>
  );
}

function SeatGuest({
  seat,
  seatIdx,
  anchor,
  guestWidth,
  rowZ,
  defaultFlip,
  isDispersing,
  isCheering,
  isTreated,
  door,
  chatBubble,
  highlightedBubble,
}) {
  const entry = seat?.entry;
  if (!entry || !anchor) return null;

  const isWalkingToSeat = entry.phase === PHASES.TO_SEAT;
  const isLeaving = isDispersing || entry.phase === PHASES.EXITING;
  const isSeatedServed = entry.phase === PHASES.SEATED && Boolean(entry.served) && !isLeaving;
  const isHighlighted = highlightedBubble?.entryId === entry.id && !isLeaving;

  const pose = isLeaving
    ? 'walk'
    : isCheering
      ? 'cheer'
      : isWalkingToSeat
        ? 'walk'
        : 'sit';

  // Titik awal jalan ke kursi (dari koridor antara area tunggu dan teras makan).
  const walkFromX = Math.max(
    (door?.x || 66) + 80,
    Math.min((door?.x || 66) + 860, anchor.x + (anchor.x > 540 ? -120 : 90)),
  );
  const walkFromY = 1295;

  const targetX = isLeaving ? (door?.x || 66) - 42 : anchor.x;
  const targetY = isLeaving ? 1170 + (seatIdx % 2) * 32 : anchor.y + 8;

  return (
    <motion.div
      key={entry.id}
      initial={
        isWalkingToSeat
          ? { x: walkFromX, y: walkFromY, opacity: 0.7, scale: 0.92 }
          : { x: anchor.x, y: anchor.y + 8, opacity: 0, scale: 0.88 }
      }
      animate={{
        x: targetX,
        y: targetY,
        opacity: isLeaving ? 0.25 : 1,
        scale: isHighlighted ? 1.14 : 1,
      }}
      exit={{
        x: (door?.x || 66) - 56,
        y: 1188,
        opacity: 0,
        scale: 0.85,
        transition: { duration: 0.55, ease: 'easeIn' },
      }}
      transition={
        isLeaving
          ? { duration: 0.95, delay: (seatIdx % 4) * 0.06, ease: [0.22, 1, 0.36, 1] }
          : isWalkingToSeat
            ? { duration: 1.05, ease: [0.22, 1, 0.36, 1] }
            : { type: 'spring', stiffness: 260, damping: 24 }
      }
      className="absolute left-0 top-0 will-change-transform"
      style={{ zIndex: isHighlighted ? 34 : isLeaving ? 26 : rowZ + 1 }}
      data-seat-index={seatIdx}
      data-seat-served={entry.served ? 'true' : 'false'}
      data-seat-highlighted={isHighlighted ? 'true' : 'false'}
    >
      <div className="relative" style={{ transform: 'translate(-50%, -100%)' }}>
        {/* Cincin sorotan berkala untuk penonton duduk yang sedang di-highlight */}
        {isHighlighted && (
          <div className="animate-tour-ring pointer-events-none absolute -inset-3 rounded-3xl border-[3px] border-[#FDE047] bg-[#FDE047]/15 shadow-[0_0_24px_rgba(253,224,71,0.55)]" />
        )}

        {/* Gelembung Komentar Besar untuk Penonton Duduk yang Di-Highlight (+ indikator TTS bila aktif) */}
        <AnimatePresence>
          {isHighlighted && highlightedBubble && (
            <motion.div
              key={highlightedBubble.id}
              initial={{ opacity: 0, y: 12, scale: 0.82 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.88 }}
              transition={{ type: 'spring', stiffness: 400, damping: 22 }}
              className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-[248px] -translate-x-1/2"
              data-seated-chat-highlight={entry.id}
            >
              <div className="relative rounded-2xl border-[3px] border-[#FF9100] bg-[#FFFBF2]/98 px-3.5 py-2.5 text-center shadow-[0_14px_28px_rgba(32,18,10,0.52)]">
                <div className="mb-1 flex items-center justify-center gap-1.5">
                  <span className="rounded-full bg-[#0E9347] px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
                    💬 {entry.username}
                  </span>
                  {highlightedBubble.spoken && (
                    <span className="rounded-full bg-[#FF9100] px-2 py-0.5 text-[10px] font-black text-white">
                      🔊 TTS
                    </span>
                  )}
                </div>
                <p className="text-[14px] font-black leading-snug text-[#2C1A11]">
                  “{highlightedBubble.text}”
                </p>
                <span className="absolute -bottom-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-b-[3px] border-r-[3px] border-[#FF9100] bg-[#FFFBF2]" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <ChibiCustomer
          entry={entry}
          pose={pose}
          width={guestWidth}
          flip={isLeaving ? true : defaultFlip}
          isMoving={isWalkingToSeat || isLeaving}
          isEating={isSeatedServed && !isCheering}
          showOrderPill={!entry.served && !isLeaving}
          showPaidBadge={isTreated}
          justTreated={isTreated}
          chatBubble={chatBubble}
          isHighlighted={isHighlighted}
        />
      </div>
    </motion.div>
  );
}

/**
 * Area makan outdoor Truck Cafe dengan tata letak & proporsi DINAMIS berdasarkan kapasitas batch:
 * - 4 kursi (2 meja), 5–6 kursi (3 meja), 7–8 kursi (4 meja), 9–10 kursi (5 meja), 11–12 kursi (6 meja).
 * - Semua meja batch aktif tampil penuh di dalam layar awal `1080×1280` dengan ukuran proporsional besar.
 * - Pramusaji aktif mengantar pesanan dan membersihkan meja kotor.
 * - Tur kamera zoom-in memperbesar meja sorotan dan meredupkan area sekitar.
 */
function DiningSeatsArea({
  dining,
  world,
  treatedEntryIds,
  sequence = null,
  isBigSpenderCheering = false,
  focusedTableId = null,
  chatBubbles = {},
  highlightedSeatedBubble = null,
}) {
  const [cleanTableCycle, setCleanTableCycle] = useState(0);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const seats = dining?.seats || [];
  const capacity = dining?.settings?.capacity || seats.length || 8;
  const batch = dining?.batch || { number: 1, phase: 'filling', endsAt: null };
  const door = world.anchors.door || { x: 66, y: 1674 };
  const restX = world.restView?.x || 0;
  const isTourActive = Boolean(focusedTableId);

  const layout = useMemo(() => buildDynamicDiningLayout(capacity), [capacity]);
  const { tables, seatAnchors, metrics, waiterHome } = layout;

  const isDispersing = batch.phase === 'dispersing';
  const isCleaning = batch.phase === 'cleaning' || seats.some((s) => s.state === 'dirty');
  const isCheering =
    isBigSpenderCheering || (sequence?.type === 'big_spender' && sequence.phase === 'cheering');

  // Hitung mundur detik batch (saat `eating` atau `idleStay` punya `endsAt`).
  useEffect(() => {
    if (!batch.endsAt) return undefined;
    setNowTick(Date.now());
    const id = setInterval(() => setNowTick(Date.now()), 500);
    return () => clearInterval(id);
  }, [batch.endsAt]);

  // Siklus gerak pramusaji antar meja kotor selama fase `cleaning`.
  const dirtyTableIndices = useMemo(() => {
    const indices = [];
    tables.forEach((t, idx) => {
      const hasDirty = t.seatIndices.some((si) => seats[si]?.state === 'dirty');
      if (hasDirty) indices.push(idx);
    });
    return indices;
  }, [tables, seats]);

  useEffect(() => {
    if (!isCleaning || dirtyTableIndices.length <= 1) {
      setCleanTableCycle(0);
      return undefined;
    }
    const id = setInterval(() => {
      setCleanTableCycle((prev) => (prev + 1) % dirtyTableIndices.length);
    }, 850);
    return () => clearInterval(id);
  }, [isCleaning, dirtyTableIndices.length]);

  // Tentukan pose & koordinat target Pramusaji secara dinamis.
  const waiterState = useMemo(() => {
    if (isCheering) {
      return { pose: 'cheer', x: restX + 540, y: 1020, flip: false, carryingOrder: null, cleaningTableId: null };
    }
    if (isCleaning && dirtyTableIndices.length > 0) {
      const targetTable = tables[dirtyTableIndices[cleanTableCycle % dirtyTableIndices.length]];
      if (targetTable) {
        return {
          pose: 'clean',
          x: targetTable.x,
          y: targetTable.y + 42,
          flip: targetTable.x < restX + 540,
          carryingOrder: null,
          cleaningTableId: targetTable.id,
        };
      }
    }
    const unservedSeatIdx = seats.findIndex(
      (s) => s.state === 'occupied' && s.entry && s.entry.phase === PHASES.SEATED && !s.entry.served,
    );
    if (unservedSeatIdx !== -1) {
      const anchor = seatAnchors[unservedSeatIdx];
      const entry = seats[unservedSeatIdx].entry;
      if (anchor) {
        return {
          pose: 'serve',
          x: anchor.x + (anchor.flip ? -64 : 64),
          y: anchor.y + 26,
          flip: !anchor.flip,
          carryingOrder: entry.order || null,
          cleaningTableId: null,
        };
      }
    }
    return {
      pose: 'idle',
      x: waiterHome.x,
      y: waiterHome.y,
      flip: false,
      carryingOrder: null,
      cleaningTableId: null,
    };
  }, [isCheering, isCleaning, dirtyTableIndices, tables, cleanTableCycle, seats, seatAnchors, restX, waiterHome.x, waiterHome.y]);

  const occupiedCount = seats.filter((s) => s.state === 'occupied' && s.entry).length;
  const remainingSec =
    batch.endsAt && batch.endsAt > nowTick ? Math.ceil((batch.endsAt - nowTick) / 1000) : null;
  const waiterW = Math.round(metrics.guestWidth * 1.42);
  const waiterH = Math.round(waiterW * (180 / 140));

  return (
    <div
      className="pointer-events-none absolute inset-0"
      data-dining-seats-area="true"
      data-dining-capacity={capacity}
      data-dining-table-count={tables.length}
    >
      {/* Lencana info Batch di garis pagar atas-tengah teras makan */}
      <div
        className={`absolute z-[24] flex -translate-x-1/2 items-center gap-2 rounded-full border-2 border-[#5C3D2E] bg-[#FFFBF2]/96 px-4 py-1 text-[13px] font-black text-[#3B251B] shadow-md transition-opacity duration-400 ${
          isTourActive ? 'opacity-25' : 'opacity-100'
        }`}
        style={{ left: restX + 540, top: 618 }}
        data-batch-phase={batch.phase}
      >
        <span className="rounded-full bg-[#0E9347] px-2.5 py-0.5 text-[11px] font-black uppercase text-white">
          Batch #{batch.number}
        </span>
        <span>
          {occupiedCount}/{capacity} kursi
        </span>
        <span className="text-[#D96B00]">
          • {BATCH_PHASE_LABEL[batch.phase] || batch.phase}
          {remainingSec !== null ? ` (${remainingSec}s)` : ''}
        </span>
      </div>

      {/* Pramusaji reguler Truck Cafe — bergerak aktif mengantar pesanan & membersihkan meja */}
      <motion.div
        animate={{ x: waiterState.x, y: waiterState.y }}
        transition={{ type: 'spring', stiffness: 150, damping: 20 }}
        className={`absolute left-0 top-0 transition-opacity duration-400 will-change-transform ${
          isTourActive ? 'opacity-35' : 'opacity-100'
        }`}
        style={{ width: waiterW, height: waiterH, zIndex: 23 }}
        data-dining-waiter={waiterState.pose}
      >
        <div className="relative h-full w-full" style={{ transform: 'translate(-50%, -100%)' }}>
          <img
            src={`/assets/props/dinapos/staff/waiter-truck-cafe-${waiterState.pose}.svg`}
            alt="Pramusaji Truck Cafe"
            className={`${
              waiterState.pose === 'cheer'
                ? 'animate-chibi-cheer'
                : waiterState.pose === 'clean'
                  ? 'animate-waiter-clean'
                  : waiterState.pose === 'serve'
                    ? 'animate-chibi-walk'
                    : 'animate-operator-breath'
            } h-full w-full object-contain`}
            style={{ transform: waiterState.flip ? 'scaleX(-1)' : undefined }}
            decoding="async"
            draggable={false}
          />

          {/* Nampan + ikon menu saat pramusaji mengantar pesanan */}
          {waiterState.pose === 'serve' && waiterState.carryingOrder && (
            <div className="absolute top-1 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border-2 border-[#5C3D2E] bg-[#FFFBF2]/98 px-2.5 py-1 shadow-md">
              <img
                src="/assets/props/dinapos/common/tray.svg"
                alt=""
                className="h-4 w-5 object-contain"
                draggable={false}
              />
              <img
                src={`/assets/props/dinapos/menu/${waiterState.carryingOrder.asset}.svg`}
                alt={waiterState.carryingOrder.name}
                className="h-7 w-7 object-contain"
                draggable={false}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
          )}
        </div>
      </motion.div>

      {/* Meja Dinamis (2–6 meja menyesuaikan kapasitas batch), Payung, Kursi, Pelanggan, & Label Tur */}
      {tables.map((table, tableIdx) => {
        const leftIdx = table.seatIndices[0];
        const rightIdx = table.seatIndices[1];
        const leftSeat = leftIdx !== undefined ? seats[leftIdx] : null;
        const rightSeat = rightIdx !== undefined ? seats[rightIdx] : null;
        const leftAnchor = leftIdx !== undefined ? seatAnchors[leftIdx] : null;
        const rightAnchor = rightIdx !== undefined ? seatAnchors[rightIdx] : null;
        const isTourFocused = focusedTableId === table.id;
        const isDimmedByTour = isTourActive && !isTourFocused;
        const rowZ = isTourFocused ? 34 : table.y > 990 ? 15 : 10;
        const isWaiterCleaningHere = waiterState.cleaningTableId === table.id;

        const tourGuests = isTourFocused
          ? [leftSeat?.entry, rightSeat?.entry].filter((e) => e && e.phase === PHASES.SEATED)
          : [];

        return (
          <div
            key={table.id}
            data-dining-table={table.id}
            data-tour-focused={isTourFocused ? 'true' : 'false'}
            className="transition-opacity duration-500"
            style={{ opacity: isDimmedByTour ? 0.32 : 1 }}
          >
            {/* Cincin sorotan emas saat kamera tur batch zoom-in ke meja ini */}
            {isTourFocused && (
              <div
                className="animate-tour-ring pointer-events-none absolute rounded-full border-[5px] border-[#FDE047] bg-[#FDE047]/16 shadow-[0_0_36px_rgba(253,224,71,0.72)]"
                style={{
                  left: table.x - metrics.tourRingW / 2,
                  top: table.y - Math.round(metrics.tourRingH * 0.68),
                  width: metrics.tourRingW,
                  height: metrics.tourRingH,
                  zIndex: rowZ - 1,
                }}
              />
            )}

            {/* Payung kafe untuk meja baris belakang */}
            {table.umbrella && (
              <img
                src="/assets/props/dinapos/truck-cafe/umbrella.svg"
                alt=""
                className="absolute opacity-95"
                style={{
                  left: table.x - metrics.umbrellaW / 2,
                  top: table.y - Math.round(metrics.umbrellaH * 1.02),
                  width: metrics.umbrellaW,
                  height: metrics.umbrellaH,
                  zIndex: rowZ - 2,
                }}
                decoding="async"
                draggable={false}
              />
            )}

            {/* Kursi Kiri + Pelanggan Kiri */}
            {leftAnchor && (
              <>
                <img
                  src={`/assets/props/dinapos/truck-cafe/chair-${tableIdx % 2 === 0 ? 'a' : 'b'}.svg`}
                  alt=""
                  className="absolute"
                  style={{
                    left: leftAnchor.x - metrics.chairW / 2,
                    top: leftAnchor.y - Math.round(metrics.chairH * 0.9),
                    width: metrics.chairW,
                    height: metrics.chairH,
                    zIndex: rowZ,
                  }}
                  decoding="async"
                  draggable={false}
                />
                <AnimatePresence>
                  {leftSeat?.entry && (
                    <SeatGuest
                      key={leftSeat.entry.id}
                      seat={leftSeat}
                      seatIdx={leftIdx}
                      anchor={leftAnchor}
                      guestWidth={metrics.guestWidth}
                      rowZ={rowZ}
                      defaultFlip={false}
                      isDispersing={isDispersing}
                      isCheering={isCheering}
                      isTreated={Boolean(treatedEntryIds?.has(leftSeat.entry.id))}
                      door={door}
                      chatBubble={chatBubbles[leftSeat.entry.id] || null}
                      highlightedBubble={highlightedSeatedBubble}
                    />
                  )}
                </AnimatePresence>
              </>
            )}

            {/* Kursi Kanan + Pelanggan Kanan */}
            {rightAnchor && (
              <>
                <img
                  src={`/assets/props/dinapos/truck-cafe/chair-${tableIdx % 2 === 0 ? 'a' : 'b'}.svg`}
                  alt=""
                  className="absolute"
                  style={{
                    left: rightAnchor.x - metrics.chairW / 2,
                    top: rightAnchor.y - Math.round(metrics.chairH * 0.9),
                    width: metrics.chairW,
                    height: metrics.chairH,
                    transform: 'scaleX(-1)',
                    zIndex: rowZ,
                  }}
                  decoding="async"
                  draggable={false}
                />
                <AnimatePresence>
                  {rightSeat?.entry && (
                    <SeatGuest
                      key={rightSeat.entry.id}
                      seat={rightSeat}
                      seatIdx={rightIdx}
                      anchor={rightAnchor}
                      guestWidth={metrics.guestWidth}
                      rowZ={rowZ}
                      defaultFlip
                      isDispersing={isDispersing}
                      isCheering={isCheering}
                      isTreated={Boolean(treatedEntryIds?.has(rightSeat.entry.id))}
                      door={door}
                      chatBubble={chatBubbles[rightSeat.entry.id] || null}
                      highlightedBubble={highlightedSeatedBubble}
                    />
                  )}
                </AnimatePresence>
              </>
            )}

            {/* Meja Makan di depan kaki pelanggan + Makanan di atas meja saat `served` */}
            <div
              className="absolute"
              style={{
                left: table.x - metrics.tableW / 2,
                top: table.y - Math.round(metrics.tableH * 0.65),
                width: metrics.tableW,
                height: metrics.tableH,
                zIndex: rowZ + 2,
              }}
            >
              <img
                src={`/assets/props/dinapos/truck-cafe/table-${table.variant}.svg`}
                alt=""
                className="block h-full w-full"
                decoding="async"
                draggable={false}
              />

              {/* Makanan sisi kiri meja (muncul saat served === true dan belum bubar) */}
              <AnimatePresence>
                {leftSeat?.entry?.served && !isDispersing && (
                  <DishOnTable
                    key={`dish-l-${leftSeat.entry.id}`}
                    order={leftSeat.entry.order}
                    side="left"
                    isEating={batch.phase === 'eating' || leftSeat.entry.phase === PHASES.SEATED}
                    metrics={metrics}
                  />
                )}
              </AnimatePresence>

              {/* Makanan sisi kanan meja */}
              <AnimatePresence>
                {rightSeat?.entry?.served && !isDispersing && (
                  <DishOnTable
                    key={`dish-r-${rightSeat.entry.id}`}
                    order={rightSeat.entry.order}
                    side="right"
                    isEating={batch.phase === 'eating' || rightSeat.entry.phase === PHASES.SEATED}
                    metrics={metrics}
                  />
                )}
              </AnimatePresence>

              {/* Penanda meja kotor + efek lap bersih saat pramusaji berada di meja ini */}
              {(leftSeat?.state === 'dirty' || rightSeat?.state === 'dirty') && (
                <div
                  className={`absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#5C3D2E] px-2.5 py-0.5 text-[10px] font-black uppercase shadow-sm ${
                    isWaiterCleaningHere
                      ? 'animate-pulse bg-[#D1FAE5] text-[#096B33]'
                      : 'bg-[#FDE047]/95 text-[#5C3D2E]'
                  }`}
                  data-seat-dirty="true"
                >
                  {isWaiterCleaningHere ? '✨ Membersihkan...' : '🧹 Kotor'}
                </div>
              )}
            </div>

            {/* Kartu Label Nama & Pesanan saat Tur Kamera Batch zoom-in ke meja ini */}
            <AnimatePresence>
              {isTourFocused && tourGuests.length > 0 && (
                <div
                  key={`tour-card-${table.id}`}
                  className="pointer-events-none absolute z-[38]"
                  style={{
                    left: table.x,
                    top: table.y + metrics.tourCardOffsetY,
                    transform: 'translate(-50%, 0)',
                  }}
                >
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.86 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                    className="flex items-center gap-2.5 whitespace-nowrap rounded-2xl border-[3px] border-[#FDE047] bg-[#093B1F]/98 px-3 py-2 shadow-[0_14px_28px_rgba(0,0,0,0.68)]"
                    data-tour-table-label={table.id}
                  >
                    {tourGuests.map((guest) => (
                      <div
                        key={`tg-${guest.id}`}
                        className="flex items-center gap-2 rounded-xl bg-white/12 px-2.5 py-1.5"
                      >
                        <CharacterAvatar
                          username={guest.username}
                          avatarUrl={guest.avatarUrl}
                          size={34}
                          isNpc={Boolean(guest.isNpc)}
                          showLabel={false}
                        />
                        <div className="leading-tight">
                          <div className="max-w-[112px] truncate text-[13px] font-black text-[#FDE047]">
                            {guest.username}
                          </div>
                          {guest.order && (
                            <div className="mt-0.5 flex items-center gap-1 text-[11px] font-extrabold text-[#FFFBF2]">
                              <img
                                src={`/assets/props/dinapos/menu/${guest.order.asset}.svg`}
                                alt=""
                                className="h-4 w-4 shrink-0 object-contain"
                                draggable={false}
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                              <span className="max-w-[100px] truncate">{guest.order.name}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

export default memo(DiningSeatsArea);
