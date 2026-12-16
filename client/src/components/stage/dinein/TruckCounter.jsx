import { memo } from 'react';
import { ORDER_MODES, PHASES } from '@shared/events.js';

const ACTIVE_TRANSACTION_PHASES = new Set([
  PHASES.AT_GATE,
  PHASES.PAYING,
  PHASES.HANDOVER,
  PHASES.EXITING,
]);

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

function getCashierDialog(frontEntry, sequence) {
  if (sequence?.type === 'big_spender') {
    if (sequence.phase === 'cheering') {
      return {
        tone: 'celebrate',
        badge: 'BIG SPENDER!',
        text: 'Waaah! Semuanya ditraktir hari ini! Sorak bareng yuk! 🎉',
      };
    }
    return {
      tone: 'celebrate',
      badge: 'TAMU SPESIAL',
      text: 'Wah ada Sultan Big Spender datang menuju kasir nih!',
    };
  }

  if (!frontEntry || !ACTIVE_TRANSACTION_PHASES.has(frontEntry.phase)) {
    return null;
  }

  const name = frontEntry.username || 'Kak';
  const order = frontEntry.order;
  const menuText = order ? `#${order.no} ${order.name}` : 'pesanannya';
  const isTakeaway = order?.mode === ORDER_MODES.TAKEAWAY;

  if (frontEntry.phase === PHASES.AT_GATE) {
    return {
      tone: 'order',
      badge: isTakeaway ? 'TERIMA PESANAN • BUNGKUS' : 'TERIMA PESANAN',
      text: isTakeaway
        ? `Halo ${name}! Siap, ${menuText} dibungkus ya~`
        : `Halo ${name}! Pesan ${menuText} ya, langsung kami siapkan!`,
    };
  }

  if (frontEntry.phase === PHASES.PAYING) {
    if (frontEntry.paid) {
      return {
        tone: 'success',
        badge: 'LUNAS DITRAKTIR',
        text: `Asyik ${name}, ${menuText} sudah ditraktir lunas nih! ✨`,
      };
    }
    return {
      tone: 'pay',
      badge: 'PROSES BAYAR',
      text: `Sebentar ya ${name}, proses bayar ${menuText} dulu~`,
    };
  }

  if (frontEntry.phase === PHASES.HANDOVER) {
    return {
      tone: 'success',
      badge: 'SERAH TERIMA',
      text: `Ini bungkusan ${menuText}-nya ${name}, hati-hati di jalan ya!`,
    };
  }

  if (frontEntry.phase === PHASES.EXITING) {
    return {
      tone: 'success',
      badge: 'TERIMA KASIH',
      text: `Terima kasih ${name}! Selamat menikmati hidangannya~`,
    };
  }

  return null;
}

const BUBBLE_TONE_CLASS = {
  order: 'border-[#0E9347] bg-[#FFFBF2] text-[#1E3A2A]',
  pay: 'border-[#FF9100] bg-[#FFFDF5] text-[#4A2B0A]',
  success: 'border-[#0E9347] bg-[#ECFDF5] text-[#064E3B]',
  celebrate: 'border-[#FF9100] bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] text-[#4A2B0A]',
};

const BADGE_TONE_CLASS = {
  order: 'bg-[#0E9347] text-[#FFFBF2]',
  pay: 'bg-[#FF9100] text-[#FFFBF2]',
  success: 'bg-[#0E9347] text-[#FFFBF2]',
  celebrate: 'bg-[#FF9100] text-[#FFFBF2]',
};

/**
 * Truk Kopi Truck Cafe ukuran besar (kap belakang boleh melampaui tepi kanan frame),
 * dengan kasir besar di dalam jendela layanan.
 * Gelembung ucapan + info pesanan/status transaksi kasir hanya tampil saat ada transaksi aktif
 * sehingga saat lengang seluruh ornamen truk tampil utuh.
 */
function TruckCounter({ frontEntry = null, sequence = null, product }) {
  const cashierPose = resolveCashierPose(frontEntry, sequence);
  const dialog = getCashierDialog(frontEntry, sequence);
  const order = frontEntry?.order || null;
  const isTakeaway = order?.mode === ORDER_MODES.TAKEAWAY;

  return (
    <>
      {/* Badan Truk Kopi Besar (700×474, kap belakang memanjang ke kanan melewati frame 1080) */}
      <div
        className="pointer-events-none absolute select-none"
        style={{ left: 552, top: 1184, width: 700, height: 474, zIndex: 28 }}
        data-truck-counter="true"
        data-cashier-pose={cashierPose}
      >
        <img
          src="/assets/props/dinapos/truck-cafe/truck.svg"
          alt="Truk Kopi Dinapos"
          className="block h-full w-full"
          decoding="async"
          draggable={false}
        />

        {/* Sprite Kasir Truck Cafe besar & ekspresif di dalam jendela layanan */}
        <div
          className="absolute overflow-hidden rounded-b-xl"
          style={{ left: 226, top: 132, width: 274, height: 138 }}
        >
          <img
            src={`/assets/props/dinapos/staff/cashier-truck-cafe-${cashierPose}.svg`}
            alt="Kasir Truck Cafe Dinapos"
            className="animate-operator-breath mx-auto h-[196px] w-[196px] object-contain object-top"
            style={{ marginTop: -12 }}
            decoding="async"
            draggable={false}
          />
        </div>

        {/* Plakat Logo Dinapos di bodi bawah hijau truk (bebas dari pelanggan terdepan) */}
        <div
          className="absolute flex items-center justify-center rounded-2xl border-[3px] border-[#5C3D2E] bg-[#FFFBF2]/96 px-3 py-1.5 shadow"
          style={{ left: 356, top: 326, width: 164, height: 46 }}
        >
          <img
            src={product?.logo || '/assets/logos/dinapos.png'}
            alt={product?.name || 'Dinapos'}
            className="h-8 w-auto object-contain"
            draggable={false}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
      </div>

      {/* Gelembung Ucapan & Status Transaksi Kasir (hanya muncul saat ada transaksi aktif) */}
      {dialog && (
        <div
          className="pointer-events-none absolute select-none"
          style={{ left: 758, top: 1126, width: 308, zIndex: 42 }}
          data-cashier-dialog="true"
        >
          <div
            className={`relative rounded-3xl border-[3.5px] px-4 py-2.5 shadow-[0_14px_28px_rgba(48,26,14,0.34)] ${
              BUBBLE_TONE_CLASS[dialog.tone] || BUBBLE_TONE_CLASS.order
            }`}
          >
            {/* Header status transaksi + info menu pesanan (digabung ke dalam bubble kasir) */}
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                  BADGE_TONE_CLASS[dialog.tone] || BADGE_TONE_CLASS.order
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full bg-white ${
                    frontEntry?.phase === PHASES.PAYING ? 'animate-ping' : ''
                  }`}
                />
                <span>{dialog.badge}</span>
              </span>

              {order && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#5C3D2E]/25 bg-[#F3E5D0]/85 px-2 py-0.5 text-[10.5px] font-extrabold text-[#5C3D2E]">
                  <img
                    src={`/assets/props/dinapos/menu/${order.asset}.svg`}
                    alt=""
                    className="h-3.5 w-3.5 shrink-0 object-contain"
                    draggable={false}
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  <span className="max-w-[96px] truncate">
                    #{order.no} {order.name}
                  </span>
                  {isTakeaway && (
                    <span className="rounded bg-[#FF9100] px-1 text-[8.5px] font-black text-white">
                      BKS
                    </span>
                  )}
                </span>
              )}
            </div>

            <p className="text-[14px] font-extrabold leading-snug">{dialog.text}</p>

            {/* Ekor gelembung menunjuk ke arah kasir di jendela truk */}
            <div
              className={`absolute -bottom-3 left-16 h-5 w-5 rotate-45 border-b-[3.5px] border-r-[3.5px] ${
                dialog.tone === 'pay' || dialog.tone === 'celebrate'
                  ? 'border-[#FF9100] bg-[#FFFDF5]'
                  : dialog.tone === 'success'
                    ? 'border-[#0E9347] bg-[#ECFDF5]'
                    : 'border-[#0E9347] bg-[#FFFBF2]'
              }`}
            />
          </div>
        </div>
      )}
    </>
  );
}

export default memo(TruckCounter);
