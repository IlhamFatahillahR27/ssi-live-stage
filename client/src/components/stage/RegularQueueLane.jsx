import { PHASES } from '@shared/events.js';
import { PARIS } from '@shared/products.js';
import VehicleSprite from './VehicleSprite.jsx';

// Posisi X & skala perspektif kendaraan reguler di area kiri (0..1215px pada kanvas 1920×1080).
// Kendaraan terdepan (index 0) dibuat HERO-SIZE tepat di depan Pos Parkir & Barrier Tampak Samping!
const QUEUE_SLOTS = [
  { x: 965, scale: 1.82, labelOffsetY: 6 },
  { x: 642, scale: 1.44, labelOffsetY: 42 },
  { x: 446, scale: 1.28, labelOffsetY: 4 },
  { x: 288, scale: 1.15, labelOffsetY: 38 },
  { x: 154, scale: 1.04, labelOffsetY: 4 },
  { x: 42, scale: 0.94, labelOffsetY: 34 },
];

function getFrontSlotX(phase) {
  if (phase === PHASES.EXITING) return 1540;
  if (phase === PHASES.AT_GATE || phase === PHASES.PAYING) return 1052;
  return QUEUE_SLOTS[0].x;
}

/**
 * Jalur antrean kendaraan reguler berukuran besar di sisi kiri kanvas 16:9 (1920×1080).
 */
export default function RegularQueueLane({ regularLane }) {
  const visible = (regularLane?.visible || []).slice(0, PARIS.rules.maxVisible.regular);
  const waiting = regularLane?.waiting || 0;

  return (
    <section className="pointer-events-none absolute inset-0 z-[35]">
      {/* Garis berhenti (Stop Line) tepat sebelum Pos & Barrier */}
      <div
        className="absolute rounded-full bg-white/90 shadow-[0_0_14px_rgba(255,255,255,0.4)]"
        style={{ left: 1206, top: 676, width: 12, height: 294 }}
      />

      {/* Marka panah keluar di aspal */}
      <div
        className="absolute flex items-center gap-2 opacity-25"
        style={{ left: 780, top: 822 }}
      >
        <div className="h-3 w-24 rounded-full bg-white" />
        <div className="h-0 w-0 border-y-[14px] border-l-[24px] border-y-transparent border-l-white" />
      </div>

      {/* Kendaraan Antrean Reguler */}
      {visible.map((entry, idx) => {
        const isFront = idx === 0;
        const slot = QUEUE_SLOTS[idx] || QUEUE_SLOTS[QUEUE_SLOTS.length - 1];
        const centerX = isFront ? getFrontSlotX(entry.phase) : slot.x;
        const isExiting = entry.phase === PHASES.EXITING;

        return (
          <div
            key={entry.id}
            className="absolute transition-all duration-500 ease-out"
            style={{
              left: centerX,
              top: isFront ? 968 : 956,
              transform: 'translate(-50%, -100%)',
              zIndex: isFront ? 36 : 30 - idx,
            }}
          >
            <div className={!isExiting ? 'animate-engine-idle' : ''}>
              <VehicleSprite
                entry={entry}
                scale={slot.scale}
                labelOffsetY={slot.labelOffsetY}
              />
            </div>
          </div>
        );
      })}

      {/* Indikator "+N menunggu" yang tegas dan jelas terbaca */}
      {waiting > 0 && (
        <div
          className="absolute z-40 flex items-center gap-3 rounded-full border-[3px] border-[#FAF50A] bg-[#141A22]/95 px-6 py-2.5 shadow-[0_10px_28px_rgba(0,0,0,0.65)]"
          style={{ left: 32, top: 984 }}
        >
          <span className="h-3.5 w-3.5 animate-pulse rounded-full bg-[#FAF50A]" />
          <span className="text-[22px] font-black tracking-wide text-white">
            +{waiting} menunggu
          </span>
        </div>
      )}
    </section>
  );
}
