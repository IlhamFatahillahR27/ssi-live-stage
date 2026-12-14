import { AnimatePresence, motion } from 'framer-motion';
import { PHASES, VEHICLES } from '@shared/events.js';
import { PARIS } from '@shared/products.js';
import VehicleSprite from './VehicleSprite.jsx';

// Skala kendaraan terdepan (slot 0) dibuat tinggi penuh (~535–555px) mengikuti referensi,
// menimpa sisi kiri-bawah pos parkir tanpa menutupi wajah petugas operator maupun layar QRIS.
const FRONT_SCALE_BY_VEHICLE = {
  [VEHICLES.MOTOR]: 5.15,
  [VEHICLES.MOBIL]: 4.65,
  [VEHICLES.BUS]: 4.2,
  [VEHICLES.VVIP]: 4.0,
};

const QUEUE_SLOTS = [
  { x: 1035, scale: 5.0, top: 1054, labelOffsetY: 0 },
  { x: 485, scale: 1.85, top: 1018, labelOffsetY: 6 },
  { x: 332, scale: 1.56, top: 1006, labelOffsetY: 4 },
  { x: 215, scale: 1.36, top: 996, labelOffsetY: 4 },
  { x: 122, scale: 1.2, top: 988, labelOffsetY: 4 },
  { x: 50, scale: 1.06, top: 982, labelOffsetY: 4 },
];

function getFrontSlotX(phase) {
  if (phase === PHASES.EXITING) return 1720;
  if (phase === PHASES.AT_GATE || phase === PHASES.PAYING) return 1072;
  return QUEUE_SLOTS[0].x;
}

/**
 * Jalur antrean kendaraan reguler pada kanvas 16:9.
 * Menggunakan Framer Motion (AnimatePresence) agar siklus antre -> maju -> berhenti ->
 * bayar -> palang naik -> melaju keluar layar kanan berjalan mulus.
 */
export default function RegularQueueLane({
  regularLane,
  treatedEntryIds,
}) {
  const visible = (regularLane?.visible || []).slice(0, PARIS.rules.maxVisible.regular);
  const waiting = regularLane?.waiting || 0;
  const frontEntry = visible[0] || null;
  const isFrontExiting = frontEntry?.phase === PHASES.EXITING;

  return (
    <section className="pointer-events-none absolute inset-0 z-[35]">
      {/* Garis berhenti (Stop Line) murni di atas aspal depan, di bawah alas pos */}
      <div
        className={`absolute rounded-full transition-colors duration-300 ${
          isFrontExiting
            ? 'bg-[#10B981] shadow-[0_0_20px_rgba(16,185,129,0.75)]'
            : 'bg-white/90 shadow-[0_0_14px_rgba(255,255,255,0.4)]'
        }`}
        style={{ left: 1476, top: 932, width: 12, height: 112 }}
      />

      {/* Kendaraan Antrean Reguler dengan animasi masuk, maju, berhenti, & keluar */}
      <AnimatePresence initial={false}>
        {visible.map((entry, idx) => {
          const isFront = idx === 0;
          const slot = QUEUE_SLOTS[idx] || QUEUE_SLOTS[QUEUE_SLOTS.length - 1];
          const centerX = isFront ? getFrontSlotX(entry.phase) : slot.x;
          const scale = isFront
            ? FRONT_SCALE_BY_VEHICLE[entry.vehicle] || slot.scale
            : slot.scale;
          const isExiting = entry.phase === PHASES.EXITING;
          const justTreated = Boolean(treatedEntryIds?.has(entry.id));

          return (
            <motion.div
              key={entry.id}
              className="absolute"
              initial={{
                left: -200,
                top: slot.top,
                opacity: 0,
              }}
              animate={{
                left: centerX,
                top: slot.top,
                opacity: 1,
              }}
              exit={{
                left: isFront || isExiting ? 2360 : centerX - 180,
                opacity: 0,
                transition: {
                  duration: isFront || isExiting ? 0.55 : 0.3,
                  ease: isFront || isExiting ? [0.45, 0, 0.9, 0.55] : 'easeOut',
                },
              }}
              transition={{
                left: {
                  duration: isExiting ? 0.78 : isFront ? 0.62 : 0.55,
                  ease: isExiting ? [0.42, 0, 0.85, 0.5] : [0.22, 1, 0.36, 1],
                },
                top: {
                  duration: 0.45,
                  ease: [0.22, 1, 0.36, 1],
                },
                opacity: { duration: 0.25 },
              }}
              style={{
                zIndex: isFront ? 38 : 30 - idx,
              }}
            >
              <div className="-translate-x-1/2 -translate-y-full">
                <div className={!isExiting ? 'animate-engine-idle' : ''}>
                  <VehicleSprite
                    entry={entry}
                    scale={scale}
                    labelOffsetY={slot.labelOffsetY}
                    justTreated={justTreated}
                  />
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* Indikator "+N menunggu" di tepi kiri depan */}
      <AnimatePresence>
        {waiting > 0 && (
          <motion.div
            key="regular-waiting"
            initial={{ opacity: 0, x: -24, scale: 0.92 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -24, scale: 0.92 }}
            transition={{ duration: 0.25 }}
            className="absolute z-40 flex items-center gap-3 rounded-full border-[3px] border-[#FAF50A] bg-[#141A22]/95 px-6 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.65)]"
            style={{ left: 28, top: 1004 }}
          >
            <span className="h-3.5 w-3.5 animate-pulse rounded-full bg-[#FAF50A]" />
            <span className="text-[21px] font-black tracking-wide text-white">
              +{waiting} menunggu
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
