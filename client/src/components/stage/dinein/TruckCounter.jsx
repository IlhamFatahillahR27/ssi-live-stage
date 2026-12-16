import { memo } from 'react';
import { ORDER_MODES, PHASES } from '@shared/events.js';

function resolveCashierPose(frontEntry, sequence) {
  if (sequence?.type === 'big_spender' && sequence.phase === 'cheering') {
    return 'cheer';
  }
  switch (frontEntry?.phase) {
    case PHASES.AT_GATE:
      return 'order';
    case PHASES.PAYING:
      return 'pay';
    case PHASES.HANDOVER:
      return 'handover';
    case PHASES.EXITING:
      return 'greet';
    default:
      return 'idle';
  }
}

function getCounterStatusText(frontEntry, sequence) {
  if (sequence?.type === 'big_spender') {
    return sequence.phase === 'cheering' ? 'TRAKTIR SEMUA!' : 'BIG SPENDER!';
  }
  if (!frontEntry) return 'SIAP MELAYANI';
  if (frontEntry.phase === PHASES.AT_GATE) return 'TERIMA PESANAN';
  if (frontEntry.phase === PHASES.PAYING) {
    return frontEntry.paid ? 'LUNAS DITRAKTIR' : 'PROSES BAYAR...';
  }
  if (frontEntry.phase === PHASES.HANDOVER) return 'SERAH TERIMA';
  if (frontEntry.phase === PHASES.EXITING) return 'TERIMA KASIH!';
  return 'ANTRIAN KASIR';
}

/**
 * Truk Kopi Truck Cafe dengan Kasir berada di dalam jendela layanan (`truck.svg`).
 * Menghadap ke kiri menuju antrean pelanggan di depan jendela kasir.
 */
function TruckCounter({ frontEntry = null, sequence = null, product }) {
  const cashierPose = resolveCashierPose(frontEntry, sequence);
  const statusText = getCounterStatusText(frontEntry, sequence);
  const order = frontEntry?.order || null;
  const isTakeaway = order?.mode === ORDER_MODES.TAKEAWAY;

  return (
    <div
      className="pointer-events-none absolute select-none"
      style={{ left: 552, top: 1254, width: 498, height: 338, zIndex: 28 }}
      data-truck-counter="true"
      data-cashier-pose={cashierPose}
    >
      {/* Badan Truk Kopi (lapisan utama, jendela terbuka di area tengah) */}
      <img
        src="/assets/props/dinapos/truck-cafe/truck.svg"
        alt="Truk Kopi Dinapos"
        className="block h-full w-full"
        decoding="async"
        draggable={false}
      />

      {/* Sprite Kasir Truck Cafe duduk/berdiri rapi di dalam jendela layanan */}
      <div
        className="absolute overflow-hidden rounded-b-lg"
        style={{ left: 162, top: 96, width: 192, height: 96 }}
      >
        <img
          src={`/assets/props/dinapos/staff/cashier-truck-cafe-${cashierPose}.svg`}
          alt="Kasir Truck Cafe Dinapos"
          className="animate-operator-breath mx-auto h-[138px] w-[138px] object-contain object-top"
          style={{ marginTop: -8 }}
          decoding="async"
          draggable={false}
        />
      </div>

      {/* Papan Status Kasir / Layar POS kecil di sudut kiri meja layanan truk */}
      <div
        className="absolute flex items-center gap-2 rounded-xl border-[2.5px] border-[#5C3D2E] bg-[#FFFBF2]/96 px-2.5 py-1 shadow-md"
        style={{ left: 146, top: 194, minWidth: 214 }}
      >
        <span
          className={`h-2.5 w-2.5 shrink-0 rounded-full ${
            frontEntry?.phase === PHASES.PAYING
              ? 'animate-ping bg-[#FF9100]'
              : frontEntry
                ? 'bg-[#0E9347]'
                : 'bg-emerald-400'
          }`}
        />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-[10px] font-black uppercase tracking-wider text-[#096B33]">
            {statusText}
          </div>
          {order ? (
            <div className="flex items-center gap-1 truncate text-[11px] font-extrabold text-[#5C3D2E]">
              <img
                src={`/assets/props/dinapos/menu/${order.asset}.svg`}
                alt=""
                className="h-3.5 w-3.5 shrink-0 object-contain"
                draggable={false}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <span className="truncate">
                #{order.no} {order.name}
              </span>
              {isTakeaway && (
                <span className="rounded bg-[#FF9100] px-1 text-[9px] font-black text-white">
                  BUNGKUS
                </span>
              )}
            </div>
          ) : (
            <div className="truncate text-[10px] font-bold text-[#7A5643]">
              {product?.name || 'Dinapos'} POS Kasir
            </div>
          )}
        </div>
      </div>

      {/* Plakat Logo Dinapos di bodi bawah hijau truk */}
      <div
        className="absolute flex items-center justify-center rounded-xl border-[2.5px] border-[#5C3D2E] bg-[#FFFBF2]/96 px-3 py-1 shadow"
        style={{ left: 204, top: 232, width: 136, height: 36 }}
      >
        <img
          src={product?.logo || '/assets/logos/dinapos.png'}
          alt={product?.name || 'Dinapos'}
          className="h-6 w-auto object-contain"
          draggable={false}
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      </div>
    </div>
  );
}

export default memo(TruckCounter);
