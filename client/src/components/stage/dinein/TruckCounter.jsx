import { memo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ORDER_MODES, PHASES } from '@shared/events.js';
import { getManlessPaymentMethod } from '../../../utils/audioManager.js';

const ACTIVE_TRANSACTION_PHASES = new Set([
  PHASES.AT_GATE,
  PHASES.PAYING,
  PHASES.HANDOVER,
  PHASES.EXITING,
]);

function resolveCashierPose(frontEntry, sequence, isBigSpenderCheering) {
  if (isBigSpenderCheering || (sequence?.type === 'big_spender' && sequence.phase === 'cheering')) {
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

function getCashierDialog(frontEntry, sequence, isBigSpenderCheering) {
  if (sequence?.type === 'big_spender' || isBigSpenderCheering) {
    if (sequence?.phase === 'cheering' || isBigSpenderCheering) {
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
      badge: 'TAP / SCAN BAYAR',
      text: `Silakan tap kartu atau scan QRIS Dinapos ya ${name}~`,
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
 * Truk Kopi Truck Cafe ukuran besar dengan kasir di dalam jendela layanan.
 * Memanfaatkan `world.anchors.counter` untuk posisi acuan serta menampilkan:
 * - Animasi kasir sesuai phase (`idle`, `order`, `pay`, `handover`, `greet`, `cheer`)
 * - Animasi terminal Tap/Scan QRIS & NFC saat `paying`
 * - Animasi serah terima `bag-takeaway.svg` saat `handover`
 * - Efek koin melayang cha-ching saat `counterTipBurst` aktif
 */
function TruckCounter({
  frontEntry = null,
  sequence = null,
  isBigSpenderCheering = false,
  counterTipBurst = null,
  world = null,
  product,
}) {
  const cashierPose = resolveCashierPose(frontEntry, sequence, isBigSpenderCheering);
  const dialog = getCashierDialog(frontEntry, sequence, isBigSpenderCheering);
  const order = frontEntry?.order || null;
  const isTakeaway = order?.mode === ORDER_MODES.TAKEAWAY;

  const counterAnchor = world?.anchors?.counter || { x: 910, y: 1410 };
  const truckLeft = Math.round(counterAnchor.x - 358);
  const truckTop = Math.round(counterAnchor.y - 226);

  const isPayingNow = frontEntry?.phase === PHASES.PAYING && !frontEntry?.paid;
  const isHandoverNow = frontEntry?.phase === PHASES.HANDOVER;
  const payMethod = frontEntry ? getManlessPaymentMethod(frontEntry.id) : 'qris';

  const cashierAnimClass =
    cashierPose === 'cheer'
      ? 'animate-chibi-cheer'
      : cashierPose === 'pay'
        ? 'animate-operator-paying'
        : cashierPose === 'order' || cashierPose === 'greet' || cashierPose === 'handover'
          ? 'animate-operator-greet'
          : 'animate-operator-breath';

  return (
    <>
      {/* Badan Truk Kopi Besar (700×474) anchored ke `world.anchors.counter` */}
      <div
        className="pointer-events-none absolute select-none"
        style={{ left: truckLeft, top: truckTop, width: 700, height: 474, zIndex: 28 }}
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
            className={`${cashierAnimClass} mx-auto h-[196px] w-[196px] object-contain object-top`}
            style={{ marginTop: -12 }}
            decoding="async"
            draggable={false}
          />
        </div>

        {/* Animasi Terminal Bayar (Tap Kartu NFC / Scan QRIS) di meja jendela truk */}
        <AnimatePresence>
          {isPayingNow && (
            <motion.div
              key={`pos-pay-${frontEntry.id}`}
              initial={{ opacity: 0, scale: 0.8, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 6 }}
              transition={{ duration: 0.2 }}
              className="absolute z-30 flex items-center gap-2 rounded-2xl border-[3px] border-[#5C3D2E] bg-[#FFFBF2]/98 px-3 py-2 shadow-[0_10px_22px_rgba(32,18,10,0.42)]"
              style={{ left: 332, top: 204 }}
              data-cashier-pay-anim={payMethod}
            >
              {payMethod === 'qris' ? (
                <div className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-lg border-2 border-[#0E9347] bg-white">
                  {/* Pola QRIS mini */}
                  <div className="grid grid-cols-3 gap-0.5 p-1">
                    <span className="h-2 w-2 bg-[#1E242B]" />
                    <span className="h-2 w-2 bg-[#0E9347]" />
                    <span className="h-2 w-2 bg-[#1E242B]" />
                    <span className="h-2 w-2 bg-[#0E9347]" />
                    <span className="h-2 w-2 bg-[#1E242B]" />
                    <span className="h-2 w-2 bg-transparent" />
                    <span className="h-2 w-2 bg-[#1E242B]" />
                    <span className="h-2 w-2 bg-transparent" />
                    <span className="h-2 w-2 bg-[#1E242B]" />
                  </div>
                  <div className="animate-scan-beam absolute inset-x-0 top-0 h-1 bg-[#FF9100] shadow-[0_0_8px_#FF9100]" />
                </div>
              ) : (
                <div className="animate-nfc-pulse relative flex h-11 w-12 items-center justify-center rounded-lg border-2 border-[#FF9100] bg-gradient-to-br from-[#0E9347] to-[#096B33] text-white shadow-inner">
                  <span className="text-[11px] font-black tracking-tighter">TAP</span>
                  <div className="animate-tap-card absolute -right-2 -top-2 h-6 w-9 rounded border border-[#5C3D2E] bg-[#FDE047] shadow" />
                </div>
              )}
              <div className="leading-tight">
                <div className="text-[10px] font-black uppercase tracking-wider text-[#FF9100]">
                  {payMethod === 'qris' ? 'SCAN QRIS' : 'TAP KARTU'}
                </div>
                <div className="text-[12px] font-black text-[#096B33]">Dinapos POS</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Animasi Serah Terima Kantong Takeaway di jendela truk */}
        <AnimatePresence>
          {isHandoverNow && (
            <motion.div
              key={`handover-bag-${frontEntry.id}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute z-30"
              style={{ left: 296, top: 196, width: 64, height: 72 }}
              data-cashier-handover-anim="true"
            >
              <img
                src="/assets/props/dinapos/common/bag-takeaway.svg"
                alt="Serah Terima Kantong"
                className="animate-bag-handover h-full w-full object-contain drop-shadow-md"
                decoding="async"
                draggable={false}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Efek Koin Cha-ching melayang di kasir saat penonton mengirim Tip */}
        {counterTipBurst && (
          <div
            key={counterTipBurst.id}
            className="animate-tip-coin-float pointer-events-none absolute z-40 flex items-center gap-1.5 rounded-full border-[3px] border-[#5C3D2E] bg-[#FDE047] px-3 py-1 text-[14px] font-black text-[#3B251B] shadow-lg"
            style={{ left: 266, top: 112 }}
            data-counter-tip-burst={counterTipBurst.coins}
          >
            <span>🪙</span>
            <span>+{counterTipBurst.coins} TIP!</span>
          </div>
        )}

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
      <AnimatePresence>
        {dialog && (
          <motion.div
            key={`${dialog.badge}-${frontEntry?.id || sequence?.phase || 'seq'}`}
            initial={{ opacity: 0, y: 8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.94 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none absolute select-none"
            style={{ left: truckLeft + 206, top: truckTop - 58, width: 308, zIndex: 42 }}
            data-cashier-dialog="true"
          >
            <div
              className={`relative rounded-3xl border-[3.5px] px-4 py-2.5 shadow-[0_14px_28px_rgba(48,26,14,0.34)] ${
                BUBBLE_TONE_CLASS[dialog.tone] || BUBBLE_TONE_CLASS.order
              }`}
            >
              {/* Header status transaksi + info menu pesanan */}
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

                {order && !sequence && (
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
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default memo(TruckCounter);
