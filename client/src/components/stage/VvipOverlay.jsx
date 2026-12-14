import { PHASES } from '@shared/events.js';
import { PARIS } from '@shared/products.js';
import SideBarrierGate from './SideBarrierGate.jsx';
import VehicleSprite from './VehicleSprite.jsx';

/**
 * Overlay Picture-in-Picture (PiP) Jalur VVIP di kiri atas Panel Game (kotak cokelat pada sketsa).
 * HANYA muncul ketika ada kendaraan atau antrean di jalur VVIP (`visible.length > 0 || waiting > 0`).
 */
export default function VvipOverlay({ vvipLane }) {
  const visible = (vvipLane?.visible || []).slice(0, PARIS.rules.maxVisible.vvip);
  const waiting = vvipLane?.waiting || 0;

  if (visible.length === 0 && waiting === 0) {
    return null;
  }

  const frontEntry = visible[0];
  const isBarrierOpen = frontEntry?.phase === PHASES.EXITING;

  return (
    <aside
      className="animate-pip-enter pointer-events-none absolute left-7 top-6 z-40 flex flex-col overflow-hidden rounded-3xl border-[4px] border-[#FAF50A] bg-[#0E131A]/95 shadow-[0_22px_54px_rgba(0,0,0,0.75)] backdrop-blur-md"
      style={{ width: 742, height: 486 }}
      data-vvip-overlay="active"
    >
      {/* Bar Atas PiP: LIVE CAM • VVIP FAST LANE */}
      <div className="flex items-center justify-between border-b-2 border-[#F59E0B]/50 bg-gradient-to-r from-[#18181B] via-[#27200A] to-[#18181B] px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="h-3.5 w-3.5 animate-pulse rounded-full bg-[#FAF50A] shadow-[0_0_12px_#FAF50A]" />
          <span className="text-[20px] font-black tracking-wider text-[#FAF50A]">
            LIVE CAM • GATE VVIP
          </span>
        </div>

        <div className="flex items-center gap-2">
          {waiting > 0 && (
            <span className="rounded-full border border-[#FAF50A] bg-[#FAF50A]/15 px-3 py-0.5 text-[14px] font-black text-[#FAF50A]">
              +{waiting} menunggu
            </span>
          )}
          <span className="rounded-full bg-[#FAF50A] px-3 py-0.5 text-[13px] font-black uppercase tracking-wider text-[#18181B]">
            BEBAS ANTRE
          </span>
        </div>
      </div>

      {/* Mini Stage Jalur VVIP */}
      <div className="relative flex-1 overflow-hidden bg-gradient-to-b from-[#131822] via-[#1C212A] to-[#151920]">
        {/* Aksen spotlight emas di langit PiP */}
        <div className="pointer-events-none absolute -top-16 left-1/3 h-48 w-72 rounded-full bg-[#FAF50A]/12 blur-2xl" />

        {/* Latar dinding VVIP modern */}
        <div className="absolute inset-x-0 top-0 h-[178px] border-b-4 border-[#F59E0B]/70 bg-gradient-to-b from-[#161B26] to-[#202632]">
          {/* Papan Gate VVIP di sisi kiri latar PiP agar tidak menabrak jendela petugas */}
          <img
            src="/assets/props/paris/gate-vvip.svg"
            alt="VVIP Fast Lane"
            className="absolute left-5 top-5 h-16 w-auto opacity-95"
            draggable={false}
          />
          {/* Petugas hormat VVIP di jendela mini */}
          <div className="absolute bottom-0 right-[142px] flex h-[126px] w-[124px] items-end justify-center overflow-hidden rounded-t-xl border-x-2 border-t-2 border-[#F59E0B]/70 bg-[#0F172A]/90">
            <img
              src="/assets/props/paris/operator/operator-vvip.svg"
              alt="Petugas VVIP"
              className="animate-operator-breath h-[116px] w-[116px] object-contain object-bottom"
              draggable={false}
            />
          </div>
        </div>

        {/* Jalan Aspal VVIP */}
        <div className="absolute inset-x-0 bottom-0 top-[178px] bg-[#1A2028]">
          {/* Garis tepi emas VVIP */}
          <div className="h-2 w-full bg-gradient-to-r from-[#F59E0B] via-[#FAF50A] to-[#F59E0B]" />
          {/* Marka putus-putus emas redup */}
          <div className="mt-[106px] flex justify-around px-6 opacity-35">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-2 w-16 rounded-full bg-[#FAF50A]" />
            ))}
          </div>
          {/* Garis berhenti VVIP */}
          <div
            className="absolute rounded-full bg-[#FAF50A]/85 shadow-[0_0_12px_rgba(250,245,10,0.6)]"
            style={{ left: 562, top: 24, width: 7, height: 190 }}
          />
        </div>

        {/* Kendaraan VVIP (hingga 2 tampil) */}
        {visible.map((entry, idx) => {
          const isFront = idx === 0;
          const centerX = isFront
            ? entry.phase === PHASES.EXITING
              ? 645
              : 432
            : 158;

          return (
            <div
              key={entry.id}
              className="absolute transition-all duration-500 ease-out"
              style={{
                left: centerX,
                top: 382,
                transform: 'translate(-50%, -100%)',
                zIndex: 25 - idx,
              }}
            >
              <div className={entry.phase !== PHASES.EXITING ? 'animate-engine-idle' : ''}>
                <VehicleSprite entry={entry} scale={isFront ? 1.22 : 1.0} />
              </div>
            </div>
          );
        })}

        {/* Palang VVIP Tampak Samping di Kanan Bawah PiP */}
        <SideBarrierGate
          variant="vvip"
          isOpen={isBarrierOpen}
          className="absolute z-30"
          style={{ left: 572, top: 184, width: 156, height: 240 }}
        />
      </div>
    </aside>
  );
}
