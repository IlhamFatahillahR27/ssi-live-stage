import { memo } from 'react';
import { ORDER_MODES, PHASES } from '@shared/events.js';
import ChibiCustomer from './ChibiCustomer.jsx';

function resolveQueuePose(entry, sequence) {
  if (sequence?.type === 'big_spender' && sequence.phase === 'cheering') {
    return 'cheer';
  }
  const isTakeaway = entry?.order?.mode === ORDER_MODES.TAKEAWAY;
  if (isTakeaway && (entry.phase === PHASES.HANDOVER || entry.phase === PHASES.EXITING)) {
    return 'carry';
  }
  if (entry.phase === PHASES.EXITING) {
    return 'walk';
  }
  return 'idle';
}

/**
 * Antrean kasir Truck Cafe (maksimal 6 pelanggan tampil besar + indikator "+N menunggu")
 * dan gerbang masuk besar di tepi kiri plaza.
 * Pelanggan terdepan berdiri tepat di depan jendela truk (di atas layer bodi truk).
 */
function CashierQueue({
  regularLane,
  world,
  maxVisible = 6,
  treatedEntryIds,
  sequence = null,
}) {
  const visible = (regularLane?.visible || []).slice(0, maxVisible);
  const waiting = regularLane?.waiting || 0;
  const start = world.anchors.queueStart;
  const dir = world.anchors.queueDirection;
  const door = world.anchors.door;

  return (
    <div className="pointer-events-none absolute inset-0" data-cashier-queue="true">
      {/* Gerbang Masuk / Keluar Besar di tepi kiri plaza (sesuai kotak oren) */}
      {door && (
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
      )}

      {/* Pelanggan dalam antrean kasir (index 0 paling depan di depan jendela truk) */}
      {visible.map((entry, idx) => {
        const x = start.x + idx * dir.dx;
        const y = start.y + idx * dir.dy;
        const isFront = idx === 0;
        const pose = resolveQueuePose(entry, sequence);
        const justTreated = Boolean(treatedEntryIds?.has(entry.id));

        return (
          <div
            key={entry.id}
            className="absolute transition-transform duration-300"
            style={{
              left: 0,
              top: 0,
              transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`,
              zIndex: 40 - idx,
            }}
          >
            <ChibiCustomer
              entry={entry}
              pose={pose}
              width={isFront ? 216 : 198}
              flip={false}
              showOrderPill
              showPaidBadge
              justTreated={justTreated}
            />
          </div>
        );
      })}

      {/* Indikator "+N menunggu" rapi di atas gerbang kiri agar tidak menutupi nama pelanggan / area tunggu */}
      {waiting > 0 && (
        <div
          className="absolute z-[41] flex items-center gap-1.5 rounded-full border-[3px] border-[#5C3D2E] bg-[#0E9347] px-3 py-1 shadow-[0_10px_22px_rgba(0,0,0,0.45)]"
          style={{ left: 6, top: (door?.y || start.y) - 320 }}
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
