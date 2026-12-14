import { PHASES, VEHICLES } from '@shared/events.js';
import { PARIS } from '@shared/products.js';
import VehicleSprite from './VehicleSprite.jsx';

// Skala kendaraan terdepan (slot 0) dinormalisasi per tipe agar semua jenis kendaraan
// tampil besar penuh (lebar ~700–740px, tinggi ~440–468px) menimpa tepi kiri-bawah pos,
// namun tetap memberi ruang jelas agar wajah petugas operator & layar manless tetap terlihat utuh.
const FRONT_SCALE_BY_VEHICLE = {
  [VEHICLES.MOTOR]: 4.25,
  [VEHICLES.MOBIL]: 3.9,
  [VEHICLES.BUS]: 3.55,
  [VEHICLES.VVIP]: 3.4,
};

const QUEUE_SLOTS = [
  { x: 1130, scale: 4.25, top: 1048, labelOffsetY: 6 },
  { x: 540, scale: 1.92, top: 1020, labelOffsetY: 40 },
  { x: 368, scale: 1.62, top: 1008, labelOffsetY: 6 },
  { x: 238, scale: 1.4, top: 998, labelOffsetY: 36 },
  { x: 138, scale: 1.24, top: 990, labelOffsetY: 6 },
  { x: 56, scale: 1.1, top: 984, labelOffsetY: 30 },
];

function getFrontSlotX(phase) {
  if (phase === PHASES.EXITING) return 1575;
  if (phase === PHASES.AT_GATE || phase === PHASES.PAYING) return 1175;
  return QUEUE_SLOTS[0].x;
}

/**
 * Jalur antrean kendaraan reguler pada kanvas 16:9.
 * Kendaraan paling depan tampil sangat besar tepat di depan pos parkir (menimpa sisi kiri-bawah pos)
 * dan berhenti tepat di depan ujung lengan barrier gate tampak samping.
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

      {/* Marka panah keluar di tengah aspal */}
      <div
        className="absolute flex items-center gap-2 opacity-25"
        style={{ left: 700, top: 888 }}
      >
        <div className="h-3 w-24 rounded-full bg-white" />
        <div className="h-0 w-0 border-y-[14px] border-l-[24px] border-y-transparent border-l-white" />
      </div>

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
                labelShiftX={isFront ? -84 : 0}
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
