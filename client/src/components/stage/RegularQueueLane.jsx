import { memo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PHASES, PRODUCT_IDS, VEHICLES } from '@shared/events.js';
import { getProduct } from '@shared/products.js';
import VehicleSprite from './VehicleSprite.jsx';

// Skala kendaraan paling depan (slot 0) besar & fokus pada kanvas 1080×1280,
// tetap menyisakan ruang penuh agar wajah petugas operator & layar kiosk di kanan-bawah sangat jelas.
const FRONT_SCALE_BY_VEHICLE = {
  [VEHICLES.MOTOR]: 3.3,
  [VEHICLES.MOBIL]: 2.95,
  [VEHICLES.BUS]: 2.62,
  [VEHICLES.VVIP]: 2.5,
};

// Slot 0 = kendaraan paling depan (100% solid di depan loket & palang).
// Slot 1..5 = antrean di belakangnya, berbaris perspektif dari atas ke bawah & semakin transparan.
const QUEUE_SLOTS = [
  { x: 355, scale: 3.0, top: 1216, opacity: 1, labelOffsetY: 0 },
  { x: 268, scale: 1.52, top: 896, opacity: 0.68, labelOffsetY: 4 },
  { x: 242, scale: 1.24, top: 766, opacity: 0.52, labelOffsetY: 3 },
  { x: 222, scale: 1.02, top: 658, opacity: 0.38, labelOffsetY: 2 },
  { x: 208, scale: 0.86, top: 572, opacity: 0.27, labelOffsetY: 2 },
  { x: 196, scale: 0.72, top: 502, opacity: 0.19, labelOffsetY: 2 },
];

function getFrontSlotX(phase) {
  if (phase === PHASES.EXITING) return 930;
  if (phase === PHASES.AT_GATE || phase === PHASES.PAYING) return 415;
  return QUEUE_SLOTS[0].x;
}

/**
 * Jalur antrean kendaraan reguler pada kanvas 1080×1280 (2/3 layar TikTok).
 * Kendaraan paling depan tampil solid & jelas di depan loket, sedangkan kendaraan antrean
 * di belakangnya meluncur turun dari atas ke bawah dengan efek perspektif dan transparansi bertahap.
 */
function RegularQueueLane({
  product = getProduct(PRODUCT_IDS.PARIS),
  regularLane,
  treatedEntryIds,
  isFever = false,
}) {
  const maxVisible = product?.rules?.maxVisible?.regular || 6;
  const visible = (regularLane?.visible || []).slice(0, maxVisible);
  const waiting = regularLane?.waiting || 0;
  const frontEntry = visible[0] || null;
  const isFrontExiting = frontEntry?.phase === PHASES.EXITING;
  const speedFactor = isFever ? 0.55 : 1;

  return (
    <section className="pointer-events-none absolute inset-0 z-[35]">
      {/* Garis berhenti (Stop Line) di aspal depan sebelum barrier gate */}
      <div
        className={`absolute rounded-full transition-colors duration-300 ${
          isFrontExiting
            ? 'bg-[#10B981] shadow-[0_0_20px_rgba(16,185,129,0.75)]'
            : 'bg-white/90 shadow-[0_0_14px_rgba(255,255,255,0.4)]'
        }`}
        style={{ left: 774, top: 1052, width: 10, height: 158 }}
      />

      {/* Kendaraan Antrean Reguler: Turun dari Atas ke Bawah -> Keluar ke Kanan */}
      <AnimatePresence initial={false}>
        {visible.map((entry, idx) => {
          const isFront = idx === 0;
          const slot = QUEUE_SLOTS[idx] || QUEUE_SLOTS[QUEUE_SLOTS.length - 1];
          const centerX = isFront ? getFrontSlotX(entry.phase) : slot.x;
          const scale = isFront
            ? FRONT_SCALE_BY_VEHICLE[entry.vehicle] || slot.scale
            : slot.scale;
          const targetOpacity = isFront ? 1 : slot.opacity;
          const isExiting = entry.phase === PHASES.EXITING;
          const justTreated = Boolean(treatedEntryIds?.has(entry.id));

          return (
            <motion.div
              key={entry.id}
              className="absolute left-0 top-0 will-change-transform"
              initial={{
                x: isFront ? 250 : 190,
                y: isFront ? 760 : 436,
                opacity: 0,
              }}
              animate={{
                x: centerX,
                y: slot.top,
                opacity: targetOpacity,
              }}
              exit={{
                x: isFront || isExiting ? 1380 : centerX - 120,
                y: isFront || isExiting ? slot.top : slot.top - 40,
                opacity: 0,
                transition: {
                  duration: (isFront || isExiting ? 0.52 : 0.28) * speedFactor,
                  ease: isFront || isExiting ? [0.45, 0, 0.9, 0.55] : 'easeOut',
                },
              }}
              transition={{
                x: {
                  duration: (isExiting ? 0.72 : isFront ? 0.6 : 0.52) * speedFactor,
                  ease: isExiting ? [0.42, 0, 0.85, 0.5] : [0.22, 1, 0.36, 1],
                },
                y: {
                  duration: 0.58 * speedFactor,
                  ease: [0.22, 1, 0.36, 1],
                },
                opacity: { duration: 0.38 * speedFactor },
              }}
              style={{
                zIndex: isFront ? 38 : 32 - idx,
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

      {/* Indikator "+N menunggu" di ujung atas jalur antrean */}
      <AnimatePresence>
        {waiting > 0 && (
          <motion.div
            key="regular-waiting"
            initial={{ opacity: 0, y: -12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.92 }}
            transition={{ duration: 0.25 }}
            className="absolute z-40 flex items-center gap-2.5 rounded-full border-[3px] border-[#FAF50A] bg-[#141A22]/94 px-5 py-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.65)]"
            style={{ left: 22, top: 432 }}
          >
            <span className="h-3 w-3 animate-pulse rounded-full bg-[#FAF50A]" />
            <span className="text-[18px] font-black tracking-wide text-white">
              +{waiting} menunggu
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default memo(RegularQueueLane);
