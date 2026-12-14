import { GATE_MODES, LANES, PHASES } from '@shared/events.js';
import { PARIS } from '@shared/products.js';
import BarrierGate from './BarrierGate.jsx';
import VehicleSprite from './VehicleSprite.jsx';

// Posisi X titik tengah kendaraan untuk jalur VVIP (maks 2 tampil) dan Reguler (maks 6 tampil).
// Area kanan > 918px adalah TikTok Right 15% Safe Zone, sehingga antrean & gate berhenti di kiri x=860.
const VVIP_SLOTS_X = [605, 340];
const REGULAR_SLOTS_X = [648, 530, 412, 294, 178, 66];

function getFrontX(laneKey, phase) {
  if (laneKey === LANES.VVIP) {
    if (phase === PHASES.EXITING) return 855;
    if (phase === PHASES.AT_GATE || phase === PHASES.PAYING) return 635;
    return VVIP_SLOTS_X[0];
  }
  if (phase === PHASES.EXITING) return 865;
  if (phase === PHASES.AT_GATE || phase === PHASES.PAYING) return 668;
  return REGULAR_SLOTS_X[0];
}

/**
 * Merender kedua jalur PARIS (VVIP Fast Lane & Gate Reguler),
 * lengkap dengan booth/kiosk sesuai gateMode, palang parkir, kendaraan, dan badge "+N menunggu".
 */
export default function ParkingStageLanes({ lanes, gateMode }) {
  const vvipLane = lanes?.vvip || { visible: [], waiting: 0 };
  const regularLane = lanes?.regular || { visible: [], waiting: 0 };

  const vvipVisible = (vvipLane.visible || []).slice(0, PARIS.rules.maxVisible.vvip);
  const regularVisible = (regularLane.visible || []).slice(0, PARIS.rules.maxVisible.regular);

  const vvipFront = vvipVisible[0];
  const regularFront = regularVisible[0];

  const isVvipBarrierOpen = vvipFront?.phase === PHASES.EXITING;
  const isRegularBarrierOpen = regularFront?.phase === PHASES.EXITING;
  const isOperatorMode = gateMode === GATE_MODES.OPERATOR;

  return (
    <section className="pointer-events-none absolute inset-0 z-20">
      {/* ==================== JALUR VVIP (Asphalt Atas: y ~960..1095) ==================== */}

      {/* Papan Gate VVIP di atas jalur VVIP */}
      <img
        src="/assets/props/paris/gate-vvip.svg"
        alt="VVIP Fast Lane"
        className="absolute drop-shadow-[0_6px_14px_rgba(0,0,0,0.55)]"
        style={{ left: 615, top: 758, width: 265, height: 'auto' }}
        draggable={false}
      />

      {/* Garis berhenti (stop line) VVIP di aspal */}
      <div
        className="absolute rounded-full bg-[#FAF50A]/80 shadow-[0_0_10px_rgba(250,245,10,0.5)]"
        style={{ left: 748, top: 978, width: 8, height: 104 }}
      />

      {/* Kendaraan Jalur VVIP */}
      {vvipVisible.map((entry, idx) => {
        const isFront = idx === 0;
        const centerX = isFront
          ? getFrontX(LANES.VVIP, entry.phase)
          : VVIP_SLOTS_X[idx] ?? 260;

        return (
          <div
            key={entry.id}
            className="absolute transition-all duration-500 ease-out"
            style={{
              left: centerX,
              top: 1084,
              transform: 'translate(-50%, -100%)',
              zIndex: 30 - idx,
            }}
          >
            <VehicleSprite entry={entry} scale={isFront ? 0.96 : 0.88} />
          </div>
        );
      })}

      {/* Palang Parkir VVIP */}
      <BarrierGate
        variant="vvip"
        isOpen={isVvipBarrierOpen}
        className="absolute z-[35]"
        style={{ left: 752, top: 966, width: 152, height: 97 }}
      />

      {/* Indikator "+N menunggu" Jalur VVIP */}
      {vvipLane.waiting > 0 && (
        <div
          className="absolute z-40 flex items-center gap-1.5 rounded-full border-2 border-[#FAF50A] bg-[#18181B]/95 px-3.5 py-1.5 shadow-[0_4px_14px_rgba(0,0,0,0.6)]"
          style={{ left: 26, top: 998 }}
        >
          <span className="h-2.5 w-2.5 rounded-full bg-[#FAF50A]" />
          <span className="text-[14px] font-black tracking-wide text-[#FAF50A]">
            +{vvipLane.waiting} menunggu
          </span>
        </div>
      )}

      {/* ==================== PULAU PEMISAH TENGAH (Divider Island: y ~1095..1190) ==================== */}

      {/* Papan Gate Reguler di pulau tengah */}
      <img
        src="/assets/props/paris/gate-regular.svg"
        alt="Gate Reguler"
        className="absolute z-30 drop-shadow-[0_6px_12px_rgba(0,0,0,0.5)]"
        style={{ left: 416, top: 1100, width: 222, height: 'auto' }}
        draggable={false}
      />

      {/* Booth Operator atau Kiosk Manless (berubah sesuai setup.gateMode) */}
      {isOperatorMode ? (
        <img
          src="/assets/props/paris/booth-operator.svg"
          alt="Booth Petugas Operator PARIS"
          className="absolute z-[32] drop-shadow-[0_8px_14px_rgba(0,0,0,0.55)]"
          style={{ left: 644, top: 1054, width: 142, height: 142 }}
          draggable={false}
        />
      ) : (
        <img
          src="/assets/props/paris/kiosk-manless.svg"
          alt="Kiosk Manless QRIS / E-Money PARIS"
          className="absolute z-[32] drop-shadow-[0_8px_14px_rgba(0,0,0,0.55)]"
          style={{ left: 668, top: 1062, width: 106, height: 136 }}
          draggable={false}
        />
      )}

      {/* ==================== JALUR REGULER (Asphalt Bawah: y ~1190..1515) ==================== */}

      {/* Garis berhenti (stop line) Reguler di aspal */}
      <div
        className="absolute rounded-full bg-white/85 shadow-[0_0_8px_rgba(255,255,255,0.35)]"
        style={{ left: 752, top: 1218, width: 8, height: 170 }}
      />

      {/* Kendaraan Jalur Reguler (diletakkan di atas batas Bottom 25% Safe Zone y=1440) */}
      {regularVisible.map((entry, idx) => {
        const isFront = idx === 0;
        const centerX = isFront
          ? getFrontX(LANES.REGULAR, entry.phase)
          : REGULAR_SLOTS_X[idx] ?? 48;
        const scale = isFront ? 0.96 : 0.8;
        // Stagger tinggi label username agar 6 kendaraan rapat tetap terbaca bersih.
        const labelOffsetY = idx % 2 === 1 ? 30 : 2;

        return (
          <div
            key={entry.id}
            className="absolute transition-all duration-500 ease-out"
            style={{
              left: centerX,
              top: 1384,
              transform: 'translate(-50%, -100%)',
              zIndex: 45 - idx,
            }}
          >
            <VehicleSprite
              entry={entry}
              scale={scale}
              labelOffsetY={labelOffsetY}
            />
          </div>
        );
      })}

      {/* Palang Parkir Reguler */}
      <BarrierGate
        variant="regular"
        isOpen={isRegularBarrierOpen}
        className="absolute z-50"
        style={{ left: 758, top: 1192, width: 152, height: 97 }}
      />

      {/* Indikator "+N menunggu" Jalur Reguler */}
      {regularLane.waiting > 0 && (
        <div
          className="absolute z-50 flex items-center gap-2 rounded-full border-2 border-[#FAF50A] bg-[#1E242B]/95 px-4 py-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.65)]"
          style={{ left: 26, top: 1394 }}
        >
          <span className="h-2.5 w-2.5 rounded-full bg-[#FAF50A]" />
          <span className="text-[15px] font-black tracking-wide text-white">
            +{regularLane.waiting} menunggu
          </span>
        </div>
      )}
    </section>
  );
}
