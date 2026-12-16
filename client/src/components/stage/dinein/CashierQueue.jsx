import { memo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ORDER_MODES, PHASES } from '@shared/events.js';
import ChibiCustomer from './ChibiCustomer.jsx';

function resolveQueuePose(entry, sequence, isBigSpenderCheering, isOvertaking) {
  if (isBigSpenderCheering || (sequence?.type === 'big_spender' && sequence.phase === 'cheering')) {
    return 'cheer';
  }
  const isTakeaway = entry?.order?.mode === ORDER_MODES.TAKEAWAY;
  if (isTakeaway && (entry.phase === PHASES.HANDOVER || entry.phase === PHASES.EXITING)) {
    return 'carry';
  }
  if (entry.phase === PHASES.EXITING || isOvertaking) {
    return 'walk';
  }
  return 'idle';
}

/**
 * Antrean kasir Truck Cafe (maksimal 6 pelanggan tampil + indikator "+N menunggu")
 * dengan animasi:
 * - Masuk dari gerbang kiri (`door`), maju halus ke kasir
 * - Takeaway serah terima (`handover`) dan berjalan pergi membawa kantong ke gerbang kiri (`exiting`)
 * - Salip (`overtakePulse`): loncatan ringan + garis kecepatan + lencana `⚡ SALIP +N!`
 * - Sorak Big Spender (`cheer`) dan bubble komentar avatar (`chatBubbles`)
 */
function CashierQueue({
  regularLane,
  world,
  maxVisible = 6,
  treatedEntryIds,
  sequence = null,
  isBigSpenderCheering = false,
  overtakePulse = null,
  chatBubbles = {},
}) {
  const visible = (regularLane?.visible || []).slice(0, maxVisible);
  const waiting = regularLane?.waiting || 0;
  const start = world.anchors.queueStart;
  const dir = world.anchors.queueDirection;
  const door = world.anchors.door || { x: 66, y: 1674 };

  return (
    <div className="pointer-events-none absolute inset-0" data-cashier-queue="true">
      {/* Gerbang Masuk / Keluar Besar di tepi kiri plaza */}
      <div
        className="absolute"
        style={{ left: door.x - 74, top: door.y - 286, width: 150, height: 286, zIndex: 31 }}
        data-entrance-gate="true"
      >
        <img
          src="/assets/props/dinapos/truck-cafe/door-marker.svg"
          alt="Gerbang Masuk Truck Cafe"
          className="h-full w-full object-contain object-bottom"
          decoding="async"
          draggable={false}
        />
      </div>

      {/* Pelanggan dalam antrean kasir (index 0 paling depan di depan jendela truk) */}
      <AnimatePresence initial={false}>
        {visible.map((entry, idx) => {
          const isFront = idx === 0;
          const isTakeaway = entry?.order?.mode === ORDER_MODES.TAKEAWAY;
          const isTakeawayExiting = isFront && isTakeaway && entry.phase === PHASES.EXITING;
          const isOvertaking = overtakePulse?.entryId === entry.id;
          const pose = resolveQueuePose(entry, sequence, isBigSpenderCheering, isOvertaking);
          const justTreated = Boolean(treatedEntryIds?.has(entry.id));

          // Jika takeaway sedang pergi (`exiting`), berjalan keluar ke arah gerbang kiri di jalur depan.
          const targetX = isTakeawayExiting ? door.x + 28 : start.x + idx * dir.dx;
          const targetY = isTakeawayExiting
            ? door.y + 38
            : start.y + idx * dir.dy - (isOvertaking ? 20 : 0);

          return (
            <motion.div
              key={entry.id}
              initial={{
                x: door.x + 12,
                y: door.y,
                opacity: 0,
                scale: 0.86,
              }}
              animate={{
                x: targetX,
                y: targetY,
                opacity: isTakeawayExiting ? 0.92 : 1,
                scale: isOvertaking ? 1.07 : 1,
              }}
              exit={{
                x: isTakeaway ? door.x - 16 : targetX - 36,
                y: isTakeaway ? door.y + 38 : targetY - 64,
                opacity: 0,
                scale: 0.85,
                transition: { duration: 0.34, ease: 'easeIn' },
              }}
              transition={
                isTakeawayExiting
                  ? { duration: 0.9, ease: [0.22, 1, 0.36, 1] }
                  : isOvertaking
                    ? { type: 'spring', stiffness: 280, damping: 20 }
                    : { type: 'spring', stiffness: 240, damping: 24 }
              }
              className="absolute left-0 top-0 will-change-transform"
              style={{
                zIndex: isTakeawayExiting ? 44 : isOvertaking ? 43 : 40 - idx,
              }}
            >
              <div style={{ transform: 'translate(-50%, -100%)' }}>
                <ChibiCustomer
                  entry={entry}
                  pose={pose}
                  width={isFront ? 216 : 198}
                  flip={isTakeawayExiting}
                  isMoving={isTakeawayExiting || isOvertaking}
                  showTakeawayBag={
                    isTakeaway &&
                    (entry.phase === PHASES.HANDOVER || entry.phase === PHASES.EXITING)
                  }
                  showOrderPill={!isTakeawayExiting}
                  showPaidBadge
                  justTreated={justTreated}
                  overtakePositions={isOvertaking ? overtakePulse.positions : 0}
                  chatBubble={chatBubbles[entry.id] || null}
                />
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* Indikator "+N menunggu" rapi di atas gerbang kiri */}
      {waiting > 0 && (
        <div
          className="absolute z-[41] flex items-center gap-1.5 rounded-full border-[3px] border-[#5C3D2E] bg-[#0E9347] px-3 py-1 shadow-[0_10px_22px_rgba(0,0,0,0.45)]"
          style={{ left: Math.max(6, (door?.x || 66) - 60), top: (door?.y || start.y) - 320 }}
          data-queue-waiting-badge={waiting}
        >
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#FDE047]" />
          <span className="text-[12.5px] font-black tracking-wide text-[#FFFBF2]">
            +{waiting} antre
          </span>
        </div>
      )}
    </div>
  );
}

export default memo(CashierQueue);
