import { memo } from 'react';
import ChibiCustomer from './ChibiCustomer.jsx';

/**
 * Area Tunggu Kursi di dekat truk (maksimal 4 titik berdiri).
 * Menampilkan penanda lantai `queue-marker.svg` dan pelanggan yang sudah bayar menunggu kursi kosong.
 */
function WaitingArea({ waitingArea, world, treatedEntryIds, sequence = null }) {
  const spots = world.anchors.waitingArea || [];
  const visible = (waitingArea?.visible || []).slice(0, spots.length || 4);
  const overflow = waitingArea?.waiting || 0;
  const isCheering = sequence?.type === 'big_spender' && sequence.phase === 'cheering';

  if (spots.length === 0) return null;

  const firstSpot = spots[0];

  return (
    <div className="pointer-events-none absolute inset-0" data-waiting-area="true">
      {/* Label papan kecil Area Tunggu di sepanjang pembatas batu */}
      <div
        className="absolute z-[22] flex items-center gap-1.5 rounded-full border-2 border-[#5C3D2E] bg-[#FFFBF2]/95 px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#096B33] shadow-sm"
        style={{ left: firstSpot.x - 42, top: firstSpot.y - 152 }}
      >
        <span>🪑</span>
        <span>Area Tunggu ({visible.length}/{spots.length})</span>
        {overflow > 0 && (
          <span className="rounded-full bg-[#FF9100] px-1.5 text-[10px] text-white">
            +{overflow}
          </span>
        )}
      </div>

      {/* Penanda lantai 4 slot area tunggu */}
      {spots.map((spot, idx) => (
        <img
          key={`wait-marker-${idx}`}
          src="/assets/props/dinapos/common/queue-marker.svg"
          alt=""
          className="absolute opacity-85"
          style={{
            left: spot.x - 36,
            top: spot.y - 16,
            width: 72,
            height: 30,
            zIndex: 18,
          }}
          decoding="async"
          draggable={false}
        />
      ))}

      {/* Pelanggan yang sedang menunggu kursi */}
      {visible.map((entry, idx) => {
        const spot = spots[idx];
        if (!spot) return null;
        return (
          <div
            key={entry.id}
            className="absolute transition-transform duration-300"
            style={{
              left: 0,
              top: 0,
              transform: `translate3d(${spot.x}px, ${spot.y}px, 0) translate(-50%, -100%)`,
              zIndex: 25 + idx,
            }}
          >
            <ChibiCustomer
              entry={entry}
              pose={isCheering ? 'cheer' : 'idle'}
              width={82}
              flip={false}
              showOrderPill
              showPaidBadge={false}
              justTreated={Boolean(treatedEntryIds?.has(entry.id))}
            />
          </div>
        );
      })}
    </div>
  );
}

export default memo(WaitingArea);
