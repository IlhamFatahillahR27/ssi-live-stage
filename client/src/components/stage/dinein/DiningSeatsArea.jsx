import { memo } from 'react';
import { PHASES } from '@shared/events.js';
import ChibiCustomer from './ChibiCustomer.jsx';
import { TRUCK_CAFE_TABLES } from './truckCafeWorld.js';

const BATCH_PHASE_LABEL = {
  filling: 'Mengisi Kursi',
  eating: 'Sedang Makan',
  dispersing: 'Bubar Bersama',
  cleaning: 'Bersihkan Meja',
};

function resolveWaiterPose(seats, batchPhase, sequence) {
  if (sequence?.type === 'big_spender' && sequence.phase === 'cheering') {
    return 'cheer';
  }
  if (batchPhase === 'cleaning' || seats.some((s) => s.state === 'dirty')) {
    return 'clean';
  }
  const hasUnserved = seats.some(
    (s) => s.state === 'occupied' && s.entry && s.entry.phase === PHASES.SEATED && !s.entry.served,
  );
  if (hasUnserved) return 'serve';
  return 'idle';
}

function DishOnTable({ order, side }) {
  if (!order) return null;
  const isDrink = order.category === 'Minuman';
  const leftOffset = side === 'left' ? 30 : 102;

  return (
    <div
      className="pointer-events-none absolute flex flex-col items-center"
      style={{ left: leftOffset, top: -6, width: 46, height: 42, zIndex: 6 }}
      data-served-dish={order.asset}
    >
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
    </div>
  );
}

/**
 * Area makan outdoor Truck Cafe:
 * - Menampilkan meja & kursi sesuai kapasitas aktif (`dining.settings.capacity`, 4–12).
 * - Menampilkan pelanggan duduk (`sit`) atau berjalan ke kursi (`to_seat`).
 * - Menampilkan piring/gelas + ikon menu di atas meja saat `entry.served === true`.
 * - Menampilkan status meja kotor (`dirty`) dan pramusaji Truck Cafe.
 */
function DiningSeatsArea({ dining, world, treatedEntryIds, sequence = null }) {
  const seats = dining?.seats || [];
  const capacity = dining?.settings?.capacity || seats.length || 8;
  const batch = dining?.batch || { number: 1, phase: 'filling', endsAt: null };
  const seatAnchors = world.anchors.seats || [];

  const occupiedCount = seats.filter((s) => s.state === 'occupied' && s.entry).length;
  const waiterPose = resolveWaiterPose(seats, batch.phase, sequence);
  const activeTables = TRUCK_CAFE_TABLES.filter((table) =>
    table.seatIndices.some((idx) => idx < capacity),
  );

  return (
    <div className="pointer-events-none absolute inset-0" data-dining-seats-area="true">
      {/* Lencana info Batch di tepi kanan-atas teras makan (visible di restView) */}
      <div
        className="absolute z-[24] flex items-center gap-2 rounded-full border-2 border-[#5C3D2E] bg-[#FFFBF2]/94 px-3.5 py-1 text-[12px] font-black text-[#3B251B] shadow-md"
        style={{ left: 760, top: 720 }}
        data-batch-phase={batch.phase}
      >
        <span className="rounded-full bg-[#0E9347] px-2 py-0.5 text-[10px] font-black uppercase text-white">
          Batch #{batch.number}
        </span>
        <span>
          {occupiedCount}/{capacity} kursi
        </span>
        <span className="text-[#D96B00]">• {BATCH_PHASE_LABEL[batch.phase] || batch.phase}</span>
      </div>

      {/* Pramusaji reguler Truck Cafe siap melayani teras makan */}
      <div
        className="absolute"
        style={{ left: 492, top: 822, width: 92, height: 118, zIndex: 19 }}
        data-dining-waiter={waiterPose}
      >
        <img
          src={`/assets/props/dinapos/staff/waiter-truck-cafe-${waiterPose}.svg`}
          alt="Pramusaji Truck Cafe"
          className="animate-operator-breath h-full w-full object-contain"
          decoding="async"
          draggable={false}
        />
      </div>

      {/* Meja, Payung, Kursi, Pelanggan Duduk, dan Makanan yang Disajikan */}
      {activeTables.map((table, tableIdx) => {
        const leftIdx = table.seatIndices[0];
        const rightIdx = table.seatIndices[1];
        const leftSeat = leftIdx < capacity ? seats[leftIdx] : null;
        const rightSeat = rightIdx < capacity ? seats[rightIdx] : null;
        const leftAnchor = seatAnchors[leftIdx];
        const rightAnchor = seatAnchors[rightIdx];
        const rowZ = table.y > 1000 ? 15 : 10;

        return (
          <div key={table.id} data-dining-table={table.id}>
            {/* Payung kafe untuk meja baris belakang */}
            {table.umbrella && (
              <img
                src="/assets/props/dinapos/truck-cafe/umbrella.svg"
                alt=""
                className="absolute opacity-95"
                style={{
                  left: table.x - 102,
                  top: table.y - 196,
                  width: 204,
                  height: 186,
                  zIndex: rowZ - 2,
                }}
                decoding="async"
                draggable={false}
              />
            )}

            {/* Kursi Kiri + Pelanggan Kiri */}
            {leftAnchor && leftIdx < capacity && (
              <>
                <img
                  src={`/assets/props/dinapos/truck-cafe/chair-${tableIdx % 2 === 0 ? 'a' : 'b'}.svg`}
                  alt=""
                  className="absolute"
                  style={{
                    left: leftAnchor.x - 36,
                    top: leftAnchor.y - 78,
                    width: 72,
                    height: 88,
                    zIndex: rowZ,
                  }}
                  decoding="async"
                  draggable={false}
                />
                {leftSeat?.entry && (
                  <div
                    className="absolute"
                    style={{
                      left: leftAnchor.x,
                      top: leftAnchor.y + 4,
                      transform: 'translate(-50%, -100%)',
                      zIndex: rowZ + 1,
                    }}
                    data-seat-index={leftIdx}
                    data-seat-served={leftSeat.entry.served ? 'true' : 'false'}
                  >
                    <ChibiCustomer
                      entry={leftSeat.entry}
                      pose={leftSeat.entry.phase === PHASES.TO_SEAT ? 'walk' : 'sit'}
                      width={82}
                      flip={false}
                      showOrderPill={!leftSeat.entry.served}
                      showPaidBadge={false}
                      justTreated={Boolean(treatedEntryIds?.has(leftSeat.entry.id))}
                    />
                  </div>
                )}
              </>
            )}

            {/* Kursi Kanan + Pelanggan Kanan */}
            {rightAnchor && rightIdx < capacity && (
              <>
                <img
                  src={`/assets/props/dinapos/truck-cafe/chair-${tableIdx % 2 === 0 ? 'a' : 'b'}.svg`}
                  alt=""
                  className="absolute"
                  style={{
                    left: rightAnchor.x - 36,
                    top: rightAnchor.y - 78,
                    width: 72,
                    height: 88,
                    transform: 'scaleX(-1)',
                    zIndex: rowZ,
                  }}
                  decoding="async"
                  draggable={false}
                />
                {rightSeat?.entry && (
                  <div
                    className="absolute"
                    style={{
                      left: rightAnchor.x,
                      top: rightAnchor.y + 4,
                      transform: 'translate(-50%, -100%)',
                      zIndex: rowZ + 1,
                    }}
                    data-seat-index={rightIdx}
                    data-seat-served={rightSeat.entry.served ? 'true' : 'false'}
                  >
                    <ChibiCustomer
                      entry={rightSeat.entry}
                      pose={rightSeat.entry.phase === PHASES.TO_SEAT ? 'walk' : 'sit'}
                      width={82}
                      flip
                      showOrderPill={!rightSeat.entry.served}
                      showPaidBadge={false}
                      justTreated={Boolean(treatedEntryIds?.has(rightSeat.entry.id))}
                    />
                  </div>
                )}
              </>
            )}

            {/* Meja Makan di depan kaki pelanggan + Makanan di atas meja saat `served` */}
            <div
              className="absolute"
              style={{
                left: table.x - 88,
                top: table.y - 72,
                width: 176,
                height: 112,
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

              {/* Makanan sisi kiri meja (muncul saat served === true) */}
              {leftSeat?.entry?.served && <DishOnTable order={leftSeat.entry.order} side="left" />}

              {/* Makanan sisi kanan meja (muncul saat served === true) */}
              {rightSeat?.entry?.served && (
                <DishOnTable order={rightSeat.entry.order} side="right" />
              )}

              {/* Penanda meja kotor bila kursi berstatus dirty */}
              {(leftSeat?.state === 'dirty' || rightSeat?.state === 'dirty') && (
                <div
                  className="absolute left-1/2 top-2 -translate-x-1/2 rounded-full border border-[#5C3D2E] bg-[#FDE047]/95 px-2 py-0.5 text-[9px] font-black uppercase text-[#5C3D2E] shadow-sm"
                  data-seat-dirty="true"
                >
                  🧹 Kotor
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default memo(DiningSeatsArea);
