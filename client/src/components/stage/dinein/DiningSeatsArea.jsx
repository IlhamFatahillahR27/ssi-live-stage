import { memo, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PHASES } from '@shared/events.js';
import CharacterAvatar from '../CharacterAvatar.jsx';
import ChibiCustomer from './ChibiCustomer.jsx';
import { buildTablesFromWorld } from './truckCafeWorld.js';

const BATCH_PHASE_LABEL = {
  filling: 'Mengisi Kursi',
  eating: 'Sedang Makan',
  dispersing: 'Bubar Bersama',
  cleaning: 'Bersihkan Meja',
};

const WAITER_HOME = { x: 365, y: 928 };

function DishOnTable({ order, side, isEating }) {
  if (!order) return null;
  const isDrink = order.category === 'Minuman';
  const leftOffset = side === 'left' ? 24 : 94;

  return (
    <motion.div
      initial={{ opacity: 0, y: -14, scale: 0.45 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.5, y: -6 }}
      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
      className="pointer-events-none absolute flex flex-col items-center will-change-transform"
      style={{ left: leftOffset, top: -6, width: 46, height: 42, zIndex: 6 }}
      data-served-dish={order.asset}
    >
      {/* Uap hangat / kilau tipis saat dinikmati */}
      {isEating && (
        <div className="pointer-events-none absolute -top-3 flex gap-1.5">
          <span className="animate-steam-rise h-2.5 w-1 rounded-full bg-white/75" />
          <span
            className="animate-steam-rise h-3 w-1 rounded-full bg-[#FDE047]/80"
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
        className="absolute bottom-0 h-5 w-11 object-contain"
        decoding="async"
        draggable={false}
      />
      <img
        src={`/assets/props/dinapos/menu/${order.asset}.svg`}
        alt={order.name}
        className="relative z-10 h-9 w-9 object-contain drop-shadow-[0_2px_2px_rgba(92,61,46,0.35)]"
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
  const walkFromX = Math.max(160, Math.min(820, anchor.x + (anchor.x > 600 ? -120 : 80)));
  const walkFromY = 1288;

  const targetX = isLeaving ? (door?.x || 48) - 24 : anchor.x;
  const targetY = isLeaving ? 1170 + (seatIdx % 2) * 32 : anchor.y + 4;

  return (
    <motion.div
      key={entry.id}
      initial={
        isWalkingToSeat
          ? { x: walkFromX, y: walkFromY, opacity: 0.7, scale: 0.92 }
          : { x: anchor.x, y: anchor.y + 4, opacity: 0, scale: 0.88 }
      }
      animate={{
        x: targetX,
        y: targetY,
        opacity: isLeaving ? 0.25 : 1,
        scale: isHighlighted ? 1.16 : 1,
      }}
      exit={{
        x: (door?.x || 48) - 48,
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
              className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-[216px] -translate-x-1/2"
              data-seated-chat-highlight={entry.id}
            >
              <div className="relative rounded-2xl border-[3px] border-[#FF9100] bg-[#FFFBF2]/98 px-3 py-2 text-center shadow-[0_14px_28px_rgba(32,18,10,0.48)]">
                <div className="mb-0.5 flex items-center justify-center gap-1.5">
                  <span className="rounded-full bg-[#0E9347] px-2 py-0.2 text-[9px] font-black uppercase tracking-wider text-white">
                    💬 {entry.username}
                  </span>
                  {highlightedBubble.spoken && (
                    <span className="rounded-full bg-[#FF9100] px-1.5 py-0.2 text-[9px] font-black text-white">
                      🔊 TTS
                    </span>
                  )}
                </div>
                <p className="text-[12.5px] font-black leading-snug text-[#3B251B]">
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
          width={82}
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
 * Area makan outdoor Truck Cafe:
 * - Meja dihitung otomatis dari titik tengah pasangan kursi (`buildTablesFromWorld`).
 * - Animasi pelanggan jalan ke kursi (`to_seat`), makan (`served`), bubar bersama (`dispersing`),
 *   dan sorak Big Spender (`cheering`).
 * - Pramusaji bergerak aktif mengantar makanan ke kursi yang belum `served` dan membersihkan meja `dirty`.
 * - Menampilkan label nama & pesanan saat kamera tur batch berhenti di meja (`focusedTableId`),
 *   serta highlight berkala satu penonton duduk saat komentar bebas (`highlightedSeatedBubble`).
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
  const seatAnchors = world.anchors.seats || [];
  const door = world.anchors.door || { x: 66, y: 1674 };

  const isTourActive = Boolean(focusedTableId);

  // Tampilkan seluruh 6 meja (12 titik kursi) langsung di tampilan awal; kursi di luar `capacity`
  // tetap tampil rapi sebagai meja siap pakai bila operator menaikkan kapasitas kursi.
  const allTables = useMemo(
    () => buildTablesFromWorld(world, seatAnchors.length || 12),
    [world, seatAnchors.length],
  );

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
    allTables.forEach((t, idx) => {
      const hasDirty = t.seatIndices.some((si) => seats[si]?.state === 'dirty');
      if (hasDirty) indices.push(idx);
    });
    return indices;
  }, [allTables, seats]);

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
      return { pose: 'cheer', x: 528, y: 980, flip: false, carryingOrder: null, cleaningTableId: null };
    }
    if (isCleaning && dirtyTableIndices.length > 0) {
      const targetTable = allTables[dirtyTableIndices[cleanTableCycle % dirtyTableIndices.length]];
      if (targetTable) {
        return {
          pose: 'clean',
          x: targetTable.x,
          y: targetTable.y + 34,
          flip: targetTable.x < 520,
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
          x: anchor.x + (anchor.flip ? -54 : 54),
          y: anchor.y + 24,
          flip: !anchor.flip,
          carryingOrder: entry.order || null,
          cleaningTableId: null,
        };
      }
    }
    return {
      pose: 'idle',
      x: WAITER_HOME.x,
      y: WAITER_HOME.y,
      flip: false,
      carryingOrder: null,
      cleaningTableId: null,
    };
  }, [isCheering, isCleaning, dirtyTableIndices, allTables, cleanTableCycle, seats, seatAnchors]);

  const occupiedCount = seats.filter((s) => s.state === 'occupied' && s.entry).length;
  const remainingSec =
    batch.endsAt && batch.endsAt > nowTick ? Math.ceil((batch.endsAt - nowTick) / 1000) : null;

  return (
    <div className="pointer-events-none absolute inset-0" data-dining-seats-area="true">
      {/* Lencana info Batch di garis pagar atas-tengah teras makan (bebas dari 3 payung & Happy Hour) */}
      <div
        className={`absolute z-[24] flex -translate-x-1/2 items-center gap-2 rounded-full border-2 border-[#5C3D2E] bg-[#FFFBF2]/94 px-3.5 py-1 text-[12px] font-black text-[#3B251B] shadow-md transition-opacity duration-400 ${
          isTourActive ? 'opacity-25' : 'opacity-100'
        }`}
        style={{ left: 540, top: 660 }}
        data-batch-phase={batch.phase}
      >
        <span className="rounded-full bg-[#0E9347] px-2 py-0.5 text-[10px] font-black uppercase text-white">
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
        style={{ width: 86, height: 110, zIndex: 23 }}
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
            <div className="absolute -top-2 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border-2 border-[#5C3D2E] bg-[#FFFBF2]/96 px-2 py-0.5 shadow-md">
              <img
                src="/assets/props/dinapos/common/tray.svg"
                alt=""
                className="h-3.5 w-4 object-contain"
                draggable={false}
              />
              <img
                src={`/assets/props/dinapos/menu/${waiterState.carryingOrder.asset}.svg`}
                alt={waiterState.carryingOrder.name}
                className="h-5 w-5 object-contain"
                draggable={false}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
          )}
        </div>
      </motion.div>

      {/* Seluruh 6 Meja (3 kolom × 2 baris), Payung, Kursi, Pelanggan Duduk, Makanan, & Label Tur Meja */}
      {allTables.map((table, tableIdx) => {
        const leftIdx = table.seatIndices[0];
        const rightIdx = table.seatIndices[1];
        const leftActive = leftIdx !== undefined && leftIdx < capacity;
        const rightActive = rightIdx !== undefined && rightIdx < capacity;
        const isTableInCapacity = leftActive || rightActive;
        const leftSeat = leftActive ? seats[leftIdx] : null;
        const rightSeat = rightActive ? seats[rightIdx] : null;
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
            data-table-active={isTableInCapacity ? 'true' : 'false'}
            data-tour-focused={isTourFocused ? 'true' : 'false'}
            className="transition-opacity duration-500"
            style={{
              opacity: isDimmedByTour ? 0.34 : isTableInCapacity ? 1 : 0.76,
            }}
          >
            {/* Cincin sorotan emas saat kamera tur batch zoom-in ke meja ini */}
            {isTourFocused && (
              <div
                className="animate-tour-ring pointer-events-none absolute rounded-full border-[4px] border-[#FDE047] bg-[#FDE047]/18 shadow-[0_0_32px_rgba(253,224,71,0.68)]"
                style={{
                  left: table.x - 138,
                  top: table.y - 114,
                  width: 276,
                  height: 160,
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
                  left: table.x - 94,
                  top: table.y - 182,
                  width: 188,
                  height: 172,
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
                    left: leftAnchor.x - 33,
                    top: leftAnchor.y - 74,
                    width: 66,
                    height: 82,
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
                      rowZ={rowZ}
                      defaultFlip={Boolean(leftAnchor.flip)}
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
                    left: rightAnchor.x - 33,
                    top: rightAnchor.y - 74,
                    width: 66,
                    height: 82,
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
                      rowZ={rowZ}
                      defaultFlip={rightAnchor.flip !== undefined ? Boolean(rightAnchor.flip) : true}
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
                left: table.x - 82,
                top: table.y - 68,
                width: 164,
                height: 104,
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
                  />
                )}
              </AnimatePresence>

              {/* Penanda meja kotor + efek lap bersih saat pramusaji berada di meja ini */}
              {(leftSeat?.state === 'dirty' || rightSeat?.state === 'dirty') && (
                <div
                  className={`absolute left-1/2 top-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#5C3D2E] px-2 py-0.5 text-[9px] font-black uppercase shadow-sm ${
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
                <motion.div
                  key={`tour-card-${table.id}`}
                  initial={{ opacity: 0, y: 10, scale: 0.86 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                  className="pointer-events-none absolute z-[38] flex items-center gap-2 rounded-2xl border-[2.5px] border-[#FDE047] bg-[#093B1F]/98 px-2.5 py-1.5 shadow-[0_14px_28px_rgba(0,0,0,0.68)]"
                  style={{
                    left: table.x,
                    top: table.y + 42,
                    transform: 'translate(-50%, 0)',
                  }}
                  data-tour-table-label={table.id}
                >
                  {tourGuests.map((guest) => (
                    <div
                      key={`tg-${guest.id}`}
                      className="flex items-center gap-1.5 rounded-xl bg-white/10 px-2 py-1"
                    >
                      <CharacterAvatar
                        username={guest.username}
                        avatarUrl={guest.avatarUrl}
                        size={28}
                        isNpc={Boolean(guest.isNpc)}
                        showLabel={false}
                      />
                      <div className="leading-tight">
                        <div className="max-w-[92px] truncate text-[11px] font-black text-[#FDE047]">
                          {guest.username}
                        </div>
                        {guest.order && (
                          <div className="flex items-center gap-1 text-[10px] font-bold text-[#FFFBF2]">
                            <img
                              src={`/assets/props/dinapos/menu/${guest.order.asset}.svg`}
                              alt=""
                              className="h-3.5 w-3.5 shrink-0 object-contain"
                              draggable={false}
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                            <span className="max-w-[88px] truncate">{guest.order.name}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

export default memo(DiningSeatsArea);
