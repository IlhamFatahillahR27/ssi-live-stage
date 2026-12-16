import { memo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ChibiCustomer from './ChibiCustomer.jsx';

/**
 * Area Tunggu Kursi di dekat truk (maksimal 4 titik berdiri).
 * Menampilkan penanda lantai `queue-marker.svg` dan pelanggan yang sudah bayar menunggu kursi kosong,
 * dengan transisi masuk halus dari arah kasir, sorak Big Spender, serta bubble komentar.
 */
function WaitingArea({
  waitingArea,
  world,
  treatedEntryIds,
  sequence = null,
  isBigSpenderCheering = false,
  chatBubbles = {},
}) {
  const spots = world.anchors.waitingArea || [];
  const visible = (waitingArea?.visible || []).slice(0, spots.length || 4);
  const overflow = waitingArea?.waiting || 0;
  const isCheering =
    isBigSpenderCheering || (sequence?.type === 'big_spender' && sequence.phase === 'cheering');
  const queueStart = world.anchors.queueStart || { x: 790, y: 1676 };

  if (spots.length === 0) return null;

  const firstSpot = spots[0];

  return (
    <div className="pointer-events-none absolute inset-0" data-waiting-area="true">
      {/* Label papan kecil Area Tunggu di sepanjang pembatas batu */}
      <div
        className="absolute z-[22] flex items-center gap-1.5 rounded-full border-2 border-[#5C3D2E] bg-[#FFFBF2]/96 px-3 py-0.5 text-[12px] font-black uppercase tracking-wider text-[#096B33] shadow-sm"
        style={{ left: firstSpot.x - 52, top: firstSpot.y - 190 }}
      >
        <span>🪑</span>
        <span>Area Tunggu ({visible.length}/{spots.length})</span>
        {overflow > 0 && (
          <span className="rounded-full bg-[#FF9100] px-1.5 text-[10.5px] text-white">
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
            left: spot.x - 43,
            top: spot.y - 16,
            width: 86,
            height: 32,
            zIndex: 18,
          }}
          decoding="async"
          draggable={false}
        />
      ))}

      {/* Pelanggan yang sedang menunggu kursi (proporsional dengan meja makan yang diperbesar) */}
      <AnimatePresence initial={false}>
        {visible.map((entry, idx) => {
          const spot = spots[idx];
          if (!spot) return null;
          return (
            <motion.div
              key={entry.id}
              initial={{
                x: queueStart.x - 90,
                y: spot.y + 42,
                opacity: 0,
                scale: 0.88,
              }}
              animate={{
                x: spot.x,
                y: spot.y,
                opacity: 1,
                scale: 1,
              }}
              exit={{
                x: spot.x,
                y: spot.y - 84,
                opacity: 0,
                scale: 0.88,
                transition: { duration: 0.32, ease: 'easeIn' },
              }}
              transition={{ type: 'spring', stiffness: 230, damping: 24 }}
              className="absolute left-0 top-0 will-change-transform"
              style={{ zIndex: 25 + idx }}
            >
              <div style={{ transform: 'translate(-50%, -100%)' }}>
                <ChibiCustomer
                  entry={entry}
                  pose={isCheering ? 'cheer' : 'idle'}
                  width={116}
                  flip={false}
                  showOrderPill
                  showPaidBadge={Boolean(treatedEntryIds?.has(entry.id))}
                  justTreated={Boolean(treatedEntryIds?.has(entry.id))}
                  chatBubble={chatBubbles[entry.id] || null}
                />
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

export default memo(WaitingArea);
