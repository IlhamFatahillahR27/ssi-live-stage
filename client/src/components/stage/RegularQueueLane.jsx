import { PHASES, VEHICLES } from '@shared/events.js';
import { PARIS } from '@shared/products.js';
import VehicleSprite from './VehicleSprite.jsx';

// Skala kendaraan terdepan (slot 0) dibuat tinggi penuh (~535–555px) mengikuti referensi kotak biru,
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
  if (phase === PHASES.EXITING) return 1560;
  if (phase === PHASES.AT_GATE || phase === PHASES.PAYING) return 1072;
  return QUEUE_SLOTS[0].x;
}

/**
 * Jalur antrean kendaraan reguler pada kanvas 16:9.
 * Kendaraan paling depan tampil tinggi & besar menimpa tepi kiri-bawah pos parkir
 * sambil menjaga petugas operator & layar manless tetap terlihat utuh.
 */
export default function RegularQueueLane({ regularLane }) {
  const visible = (regularLane?.visible || []).slice(0, PARIS.rules.maxVisible.regular);
  const waiting = regularLane?.waiting || 0;

  return (
    <section className="pointer-events-none absolute inset-0 z-[35]">
      {/* Garis berhenti (Stop Line) murni di atas aspal depan, di bawah alas pos */}
      <div
        className="absolute rounded-full bg-white/90 shadow-[0_0_14px_rgba(255,255,255,0.4)]"
        style={{ left: 1476, top: 932, width: 12, height: 112 }}
      />

      {/* Kendaraan Antrean Reguler */}
      {visible.map((entry, idx) => {
        const isFront = idx === 0;
        const slot = QUEUE_SLOTS[idx] || QUEUE_SLOTS[QUEUE_SLOTS.length - 1];
        const centerX = isFront ? getFrontSlotX(entry.phase) : slot.x;
        const scale = isFront
          ? FRONT_SCALE_BY_VEHICLE[entry.vehicle] || slot.scale
          : slot.scale;
        const isExiting = entry.phase === PHASES.EXITING;

        return (
          <div
            key={entry.id}
            className="absolute transition-all duration-500 ease-out"
            style={{
              left: centerX,
              top: slot.top,
              transform: 'translate(-50%, -100%)',
              zIndex: isFront ? 38 : 30 - idx,
            }}
          >
            <div className={!isExiting ? 'animate-engine-idle' : ''}>
              <VehicleSprite
                entry={entry}
                scale={scale}
                labelOffsetY={slot.labelOffsetY}
              />
            </div>
          </div>
        );
      })}

      {/* Indikator "+N menunggu" di tepi kiri depan */}
      {waiting > 0 && (
        <div
          className="absolute z-40 flex items-center gap-3 rounded-full border-[3px] border-[#FAF50A] bg-[#141A22]/95 px-6 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.65)]"
          style={{ left: 28, top: 1004 }}
        >
          <span className="h-3.5 w-3.5 animate-pulse rounded-full bg-[#FAF50A]" />
          <span className="text-[21px] font-black tracking-wide text-white">
            +{waiting} menunggu
          </span>
        </div>
      )}
    </section>
  );
}
