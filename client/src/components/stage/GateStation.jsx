import { memo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GATE_MODES, PHASES, PRODUCT_IDS, THEMES } from '@shared/events.js';
import { getProduct } from '@shared/products.js';
import { getManlessPaymentMethod } from '../../utils/audioManager.js';
import CloudSpeechBubble from './CloudSpeechBubble.jsx';

function getOperatorSprite(phase) {
  switch (phase) {
    case PHASES.AT_GATE:
      return '/assets/props/paris/operator/operator-greet.svg';
    case PHASES.PAYING:
      return '/assets/props/paris/operator/operator-paying.svg';
    case PHASES.EXITING:
      return '/assets/props/paris/operator/operator-approve.svg';
    default:
      return '/assets/props/paris/operator/operator-idle.svg';
  }
}

function getOperatorMotionClass(phase) {
  switch (phase) {
    case PHASES.AT_GATE:
      return 'animate-operator-greet';
    case PHASES.PAYING:
      return 'animate-operator-paying';
    default:
      return 'animate-operator-breath';
  }
}

function getOperatorDialog(frontEntry, theme) {
  if (!frontEntry) {
    if (theme === THEMES.RUMAH_SAKIT) {
      return {
        tone: 'neutral',
        text: 'Selamat datang. Silakan maju perlahan ke loket ya.',
      };
    }
    if (theme === THEMES.KAMPUS) {
      return {
        tone: 'neutral',
        text: 'Halo mahasiswa! Silakan maju ke loket ya~',
      };
    }
    return {
      tone: 'neutral',
      text: 'Halo! Silakan maju ke loket ya~',
    };
  }
  const name = frontEntry.username || 'Kak';
  if (frontEntry.phase === PHASES.AT_GATE) {
    if (theme === THEMES.RUMAH_SAKIT) {
      return {
        tone: 'yellow',
        text: `Selamat datang ${name}, silakan karcis parkirnya ya.`,
      };
    }
    return {
      tone: 'yellow',
      text: `Halo ${name}! Boleh karcis parkirnya ya 👋`,
    };
  }
  if (frontEntry.phase === PHASES.PAYING) {
    if (frontEntry.paid) {
      return {
        tone: 'green',
        text: `Asyik ${name}, parkirnya sudah ditraktir! ✨`,
      };
    }
    return {
      tone: 'yellow',
      text: `Sebentar ya ${name}, saya proses bayarnya...`,
    };
  }
  if (frontEntry.phase === PHASES.EXITING) {
    if (theme === THEMES.RUMAH_SAKIT) {
      return {
        tone: 'green',
        text: `Sudah lunas ${name}. Semoga sehat selalu & hati-hati.`,
      };
    }
    return {
      tone: 'green',
      text: `Sudah lunas ${name}! Hati-hati di jalan 👍`,
    };
  }
  return {
    tone: 'neutral',
    text: `Siap melayani! Silakan maju ${name}...`,
  };
}

function getManlessDialog(frontEntry, payMethod) {
  if (!frontEntry) {
    return {
      tone: 'neutral',
      text: 'SISTEM SIAGA. SILAKAN MAJU KE GATE.',
    };
  }
  if (frontEntry.phase === PHASES.AT_GATE) {
    return {
      tone: 'yellow',
      text: 'SILAKAN SCAN QRIS ATAU TEMPEL E-MONEY.',
    };
  }
  if (frontEntry.phase === PHASES.PAYING) {
    if (frontEntry.paid) {
      return {
        tone: 'green',
        text: 'TARIF LUNAS DITRAKTIR. MEMBUKA PALANG.',
      };
    }
    return {
      tone: 'yellow',
      text:
        payMethod === 'qris'
          ? 'MEMINDAI KODE QRIS. MOHON TUNGGU...'
          : 'MEMBACA KARTU E-MONEY. MOHON TUNGGU...',
    };
  }
  if (frontEntry.phase === PHASES.EXITING) {
    return {
      tone: 'green',
      text: 'TRANSAKSI BERHASIL. SILAKAN MELAJU.',
    };
  }
  return {
    tone: 'neutral',
    text: 'HARAP ANTRE. MENUNGGU KENDARAAN DEPAN.',
  };
}

/**
 * Pos Parkir Close-Up (Operator & Manless) pada kanvas 1080×1280 (2/3 layar TikTok).
 * Ditempatkan besar & jelas di kanan-bawah, sejajar dengan kendaraan paling depan & palang parkir.
 */
function GateStation({
  product = getProduct(PRODUCT_IDS.PARIS),
  gateMode,
  frontEntry,
  theme = THEMES.RUKO,
}) {
  const [parisLogoError, setParisLogoError] = useState(false);

  const isOperator = gateMode === GATE_MODES.OPERATOR;
  const phase = frontEntry?.phase || null;
  const isPaid = Boolean(frontEntry?.paid);
  const isAtGate = phase === PHASES.AT_GATE;
  const isPaying = phase === PHASES.PAYING;
  const isExiting = phase === PHASES.EXITING;
  const isPrintingReceipt = isPaying || isExiting;
  const payMethod = getManlessPaymentMethod(frontEntry?.id);
  const isActiveQris = isPaying && !isPaid && payMethod === 'qris';
  const isActiveEmoney = isPaying && !isPaid && payMethod === 'emoney';

  if (isOperator) {
    const spriteSrc = getOperatorSprite(phase);
    const motionClass = getOperatorMotionClass(phase);
    const dialog = getOperatorDialog(frontEntry, theme);

    return (
      <div
        className="pointer-events-none absolute z-[26] select-none"
        style={{ left: 548, top: 444, width: 382, height: 676 }}
        data-gate-station="operator"
        data-operator-phase={phase || 'idle'}
      >
        {/* Gelembung awan komik di atas-kanan petugas operator (masuk aman dalam lebar 1080) */}
        <CloudSpeechBubble
          key={`${phase || 'idle'}-${frontEntry?.id || 'none'}-${isPaid}`}
          text={dialog.text}
          tone={dialog.tone}
          className="absolute -right-[112px] -top-[164px] z-50"
          style={{ width: 344, height: 188 }}
        />

        {/* Atap Kanopi Pos Parkir */}
        <div className="relative mx-auto w-[376px]">
          <div className="mx-auto mb-1 flex w-22 items-center justify-center rounded-t-xl border-2 border-[#1E242B] bg-[#1E242B] py-1">
            <span
              className={`h-3 w-12 rounded-full transition-colors duration-300 ${
                isExiting
                  ? 'bg-[#10B981] shadow-[0_0_16px_#10B981]'
                  : isPaying
                    ? 'bg-[#FAF50A] shadow-[0_0_16px_#FAF50A]'
                    : 'bg-sky-400 shadow-[0_0_10px_#38BDF8]'
              }`}
            />
          </div>

          <div className="rounded-t-3xl border-[4px] border-[#1E242B] bg-[#1E242B] px-3.5 py-2.5 shadow-xl">
            <div className="flex items-center justify-between rounded-xl bg-[#FAF50A] px-3.5 py-1.5">
              <span className="text-[18px] font-black tracking-wider text-[#1E242B]">
                POS PARKIR
              </span>
              <span className="rounded-lg bg-[#1E242B] px-2.5 py-0.5 text-[12px] font-black uppercase tracking-wider text-[#FAF50A]">
                PARIS
              </span>
            </div>
          </div>
        </div>

        {/* Badan Pos Parkir Murni */}
        <div className="relative mx-auto flex h-[576px] w-[354px] flex-col overflow-hidden rounded-b-2xl border-x-[5px] border-b-[5px] border-[#1E242B] bg-[#2B3644] shadow-[0_18px_36px_rgba(0,0,0,0.6)]">
          {/* Jendela Kaca Loket Lebar — Petugas sangat jelas & tidak tertutup kendaraan */}
          <div className="relative flex h-[358px] w-full items-end justify-center overflow-hidden border-b-[10px] border-[#CBD5E1] bg-gradient-to-b from-[#162231] via-[#1E2D3D] to-[#26384B]">
            <div className="absolute top-2.5 h-2 w-52 rounded-full bg-amber-100/80 shadow-[0_0_20px_rgba(254,249,195,0.75)]" />

            {/* Efek cahaya status di belakang petugas saat melayani / lunas */}
            <AnimatePresence>
              {(isPaying || isExiting) && (
                <motion.div
                  key={isExiting ? 'op-glow-green' : 'op-glow-yellow'}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className={`pointer-events-none absolute inset-x-8 bottom-4 top-8 rounded-full ${
                    isExiting ? 'bg-emerald-400/18' : 'bg-[#FAF50A]/14'
                  }`}
                />
              )}
            </AnimatePresence>

            {/* Monitor POS meja kecil yang bereaksi saat transaksi */}
            <div className="absolute bottom-2 right-3 z-20 h-20 w-24 rounded-lg border-2 border-slate-500/85 bg-[#0F172A]/95 p-1.5 shadow-lg">
              <div
                className={`flex h-full w-full flex-col justify-between rounded p-1 transition-colors duration-300 ${
                  isExiting
                    ? 'bg-emerald-500/30'
                    : isPaying
                      ? 'bg-[#FAF50A]/25'
                      : 'bg-sky-500/15'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isExiting
                        ? 'bg-emerald-400'
                        : isPaying
                          ? 'animate-ping bg-[#FAF50A]'
                          : 'bg-sky-400'
                    }`}
                  />
                  <span className="text-[8.5px] font-black uppercase text-slate-200">
                    {isExiting ? 'LUNAS' : isPaying ? 'BAYAR' : 'POS'}
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-1.5 w-12 rounded bg-emerald-400/85" />
                  <div className="h-1.5 w-16 rounded bg-slate-400/75" />
                  <div
                    className={`h-1.5 rounded transition-all duration-300 ${
                      isExiting
                        ? 'w-full bg-emerald-400'
                        : isPaying
                          ? 'w-12 bg-[#FAF50A]'
                          : 'w-7 bg-sky-400/70'
                    }`}
                  />
                </div>
              </div>
              {isPrintingReceipt && (
                <div className="animate-receipt-slide absolute -top-6 right-1.5 flex h-7 w-9 flex-col gap-0.5 rounded-t border border-slate-300 bg-white p-1 shadow">
                  <div className="h-1 w-5 rounded bg-slate-800" />
                  <div className="h-1 w-4 rounded bg-emerald-500" />
                </div>
              )}
            </div>

            {/* Ikon aksi transaksi di kiri jendela loket */}
            <AnimatePresence mode="wait">
              {isPaying && !isPaid && (
                <motion.div
                  key="op-ticket-badge"
                  initial={{ opacity: 0, y: 12, scale: 0.7 }}
                  animate={{ opacity: 1, y: [0, -6, 0], scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={{ y: { duration: 0.9, repeat: Infinity } }}
                  className="absolute bottom-5 left-3 z-20 flex items-center gap-1 rounded-xl border-2 border-[#FAF50A] bg-[#141A22]/95 px-2 py-1 text-[11px] font-black text-[#FAF50A] shadow-lg"
                >
                  <span>🧾</span>
                  <span>PROSES</span>
                </motion.div>
              )}
              {isExiting && (
                <motion.div
                  key="op-ok-badge"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                  className="absolute bottom-5 left-3 z-20 flex items-center gap-1 rounded-xl border-2 border-[#10B981] bg-[#064E3B]/95 px-2.5 py-1 text-[12px] font-black text-emerald-200 shadow-lg"
                >
                  <span>✓</span>
                  <span>LUNAS!</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Sprite Petugas Operator Besar */}
            <motion.img
              key={spriteSrc}
              src={spriteSrc}
              alt="Petugas Operator PARIS"
              initial={{ opacity: 0.72, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              className={`${motionClass} relative z-10 h-[334px] w-[334px] object-contain object-bottom`}
              decoding="async"
              draggable={false}
            />

            <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-sky-200/10 to-transparent" />
          </div>

          {/* Dinding Bawah Pos Fisik + Plakat Logo PARIS */}
          <div className="relative flex flex-1 flex-col justify-between bg-gradient-to-b from-[#334155] to-[#242F3D] px-4 py-3.5">
            <div className="flex items-center justify-center rounded-2xl border-[3px] border-[#1E242B] bg-[#182028] px-4 py-3 shadow-inner">
              {!parisLogoError ? (
                <img
                  src={product.logo}
                  alt={product.name}
                  className="h-14 w-auto object-contain drop-shadow-[0_3px_10px_rgba(250,245,10,0.25)]"
                  draggable={false}
                  onError={() => setParisLogoError(true)}
                />
              ) : (
                <span className="text-[32px] font-black tracking-widest text-[#FAF50A]">
                  {product.name}
                </span>
              )}
            </div>

            <div className="h-4 overflow-hidden rounded-md border-2 border-[#1E242B] bg-[repeating-linear-gradient(-45deg,#FAF50A,#FAF50A_14px,#1E242B_14px,#1E242B_28px)]" />
          </div>
        </div>

        {/* Alas Pulau Beton di bawah Pos */}
        <div className="mx-auto -mt-1 h-4 w-[376px] rounded-b-xl border-x-[3px] border-b-[3px] border-[#1E242B] bg-[#475569] shadow-[0_8px_18px_rgba(0,0,0,0.55)]" />
      </div>
    );
  }

  // ==================== MODE MANLESS ====================
  const machineDialog = getManlessDialog(frontEntry, payMethod);

  return (
    <div
      className="pointer-events-none absolute z-[26] select-none"
      style={{ left: 556, top: 446, width: 368, height: 676 }}
      data-gate-station="manless"
      data-manless-method={isPaying ? payMethod : 'idle'}
    >
      {/* Gelembung awan komik pengumuman bahasa mesin di atas-kanan kiosk Manless */}
      <CloudSpeechBubble
        key={`${phase || 'idle'}-${frontEntry?.id || 'none'}-${isPaid}`}
        text={machineDialog.text}
        tone={machineDialog.tone}
        isMachine
        className="absolute -right-[118px] -top-[168px] z-50"
        style={{ width: 344, height: 188 }}
      />

      {/* Lampu Status LED di Atas Mesin */}
      <div className="mx-auto mb-1 flex h-7 w-44 items-center justify-center rounded-t-2xl border-[3px] border-[#1E242B] bg-[#1E242B]">
        <div
          className={`h-3 w-34 rounded-full transition-all duration-300 ${
            isExiting
              ? 'bg-[#10B981] shadow-[0_0_20px_#10B981]'
              : isPaying
                ? 'bg-[#FAF50A] shadow-[0_0_20px_#FAF50A]'
                : isAtGate
                  ? 'bg-sky-400 shadow-[0_0_16px_#38BDF8]'
                  : 'bg-emerald-500/80'
          }`}
        />
      </div>

      {/* Bodi Mesin Manless PARIS */}
      <div className="flex h-[636px] w-full flex-col rounded-[24px] border-[5px] border-[#1E242B] bg-[#FAF50A] p-3 shadow-[0_20px_40px_rgba(0,0,0,0.62)]">
        <div className="flex flex-1 flex-col rounded-[18px] border-[4px] border-[#1E242B] bg-[#0B0F14] p-3.5">
          {/* Header Mesin + Lensa Kamera */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div>
              <div className="text-[18px] font-black leading-none tracking-wider text-[#FAF50A]">
                PARIS MANLESS
              </div>
              <div className="mt-1 text-[11px] font-bold tracking-wide text-slate-300">
                QRIS • E-MONEY • AUTO EXIT
              </div>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-slate-500 bg-[#141A22]">
              <div
                className={`h-3.5 w-3.5 rounded-full border-2 ${
                  isPaying
                    ? 'animate-ping border-emerald-400 bg-emerald-400/50'
                    : 'border-sky-400/75 bg-sky-500/35'
                }`}
              />
            </div>
          </div>

          {/* 1. Layar Pilihan & Animasi Metode Bayar (QRIS / E-Money) */}
          <div
            className={`relative mt-2.5 flex h-[252px] w-full flex-col justify-between overflow-hidden rounded-2xl border-[3px] p-3 transition-colors duration-300 ${
              isExiting
                ? 'border-[#10B981] bg-gradient-to-b from-[#059669] to-[#047857]'
                : isPaying
                  ? 'border-[#FAF50A] bg-gradient-to-b from-[#1A2433] to-[#111824]'
                  : 'border-[#F59E0B] bg-gradient-to-b from-[#172130] to-[#0F1722]'
            }`}
          >
            {isExiting ? (
              <motion.div
                key="manless-paid-screen"
                initial={{ opacity: 0, scale: 0.72 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                className="my-auto flex flex-col items-center text-center"
              >
                <div className="flex h-18 w-18 items-center justify-center rounded-full border-4 border-[#FAF50A] bg-[#1E242B] text-[40px] font-black text-[#FAF50A] shadow-xl">
                  ✓
                </div>
                <div className="mt-2 text-[28px] font-black tracking-wide text-white">
                  LUNAS!
                </div>
                <div className="mt-1 rounded-full bg-[#1E242B]/85 px-3.5 py-0.5 text-[12px] font-extrabold text-[#FAF50A]">
                  PALANG TERBUKA • SILAKAN JALAN
                </div>
              </motion.div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-1">
                  <span className="rounded-lg bg-[#FAF50A] px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#1E242B]">
                    {isPaying
                      ? isPaid
                        ? 'DITRAKTIR • LUNAS'
                        : isActiveQris
                          ? 'SCAN QRIS AKTIF'
                          : 'TAP E-MONEY AKTIF'
                      : 'PILIH METODE BAYAR'}
                  </span>
                  {frontEntry?.username && (
                    <span className="max-w-[110px] truncate text-[11px] font-extrabold text-slate-200">
                      {frontEntry.username}
                    </span>
                  )}
                </div>

                <div className="mt-2 grid flex-1 grid-cols-2 gap-2">
                  {/* Opsi QRIS + Animasi Scan HP & Laser */}
                  <div
                    className={`relative flex flex-col items-center justify-center overflow-hidden rounded-xl border-[3px] p-1.5 text-center transition-all duration-300 ${
                      isActiveQris
                        ? 'scale-[1.03] border-[#10B981] bg-emerald-950/65 shadow-[0_0_20px_rgba(16,185,129,0.5)]'
                        : isActiveEmoney
                          ? 'border-white/10 bg-[#0B1018]/65 opacity-55'
                          : 'border-white/20 bg-[#0B1018]'
                    }`}
                  >
                    <div className="relative h-[82px] w-[82px] overflow-hidden rounded-lg bg-white p-1 shadow">
                      <svg viewBox="0 0 100 100" className="h-full w-full" fill="none">
                        <rect x="6" y="6" width="26" height="26" rx="3" fill="#1E242B" />
                        <rect x="11" y="11" width="16" height="16" rx="1.5" fill="#FFFFFF" />
                        <rect x="15" y="15" width="8" height="8" fill="#1E242B" />
                        <rect x="68" y="6" width="26" height="26" rx="3" fill="#1E242B" />
                        <rect x="73" y="11" width="16" height="16" rx="1.5" fill="#FFFFFF" />
                        <rect x="77" y="15" width="8" height="8" fill="#1E242B" />
                        <rect x="6" y="68" width="26" height="26" rx="3" fill="#1E242B" />
                        <rect x="11" y="73" width="16" height="16" rx="1.5" fill="#FFFFFF" />
                        <rect x="15" y="77" width="8" height="8" fill="#1E242B" />
                        <rect x="40" y="38" width="20" height="20" rx="3" fill="#10B981" />
                        <rect x="40" y="10" width="18" height="10" fill="#1E242B" />
                        <rect x="10" y="42" width="18" height="12" fill="#1E242B" />
                        <rect x="70" y="42" width="22" height="12" fill="#1E242B" />
                        <rect x="42" y="70" width="16" height="20" fill="#1E242B" />
                        <rect x="68" y="68" width="24" height="14" fill="#1E242B" />
                      </svg>
                      {(isActiveQris || isAtGate) && (
                        <div className="animate-scan-beam absolute inset-x-1 top-1 h-1.5 rounded-full bg-[#10B981] shadow-[0_0_14px_#10B981]" />
                      )}
                    </div>

                    {isActiveQris && (
                      <div className="animate-qr-phone pointer-events-none absolute bottom-8 left-2 z-20 flex h-11 w-8 flex-col items-center justify-between rounded-md border-2 border-[#FAF50A] bg-[#1E242B] p-1 shadow-xl">
                        <div className="h-5 w-full rounded-sm border border-emerald-400/80 bg-emerald-500/25" />
                        <div className="h-1 w-3 rounded-full bg-slate-400" />
                      </div>
                    )}

                    <div className="mt-1.5 text-[15px] font-black tracking-wide text-[#FAF50A]">
                      QRIS
                    </div>
                    <div className="text-[10px] font-bold text-slate-300">
                      {isActiveQris ? 'Memindai...' : 'Scan Kode QR'}
                    </div>
                  </div>

                  {/* Opsi E-MONEY + Animasi Tap Kartu NFC */}
                  <div
                    className={`relative flex flex-col items-center justify-center overflow-hidden rounded-xl border-[3px] p-1.5 text-center transition-all duration-300 ${
                      isActiveEmoney
                        ? 'scale-[1.03] border-[#FAF50A] bg-[#1D2B24] shadow-[0_0_20px_rgba(250,245,10,0.45)]'
                        : isActiveQris
                          ? 'border-white/10 bg-[#0B1018]/65 opacity-55'
                          : isAtGate
                            ? 'border-[#FAF50A]/80 bg-[#1E2633]'
                            : 'border-white/20 bg-[#0B1018]'
                    }`}
                  >
                    <div
                      className={`relative flex h-[82px] w-[82px] items-center justify-center rounded-xl border-[3px] border-[#10B981] bg-[#06281E] ${
                        isActiveEmoney || isAtGate ? 'animate-nfc-pulse' : ''
                      }`}
                    >
                      <svg viewBox="0 0 64 48" className="h-10 w-12" fill="none">
                        <rect x="4" y="10" width="26" height="28" rx="4" stroke="#FAF50A" strokeWidth="3" />
                        <line x1="9" y1="20" x2="25" y2="20" stroke="#FAF50A" strokeWidth="2.5" />
                        <path d="M38 30 A9 9 0 0 1 38 18" stroke="#10B981" strokeWidth="3.2" strokeLinecap="round" />
                        <path d="M45 34 A15 15 0 0 1 45 14" stroke="#10B981" strokeWidth="3.2" strokeLinecap="round" />
                        <path d="M52 38 A21 21 0 0 1 52 10" stroke="#34D399" strokeWidth="3.2" strokeLinecap="round" />
                      </svg>

                      {isActiveEmoney && (
                        <div className="animate-tap-card pointer-events-none absolute -bottom-1 -right-2 z-20 flex h-9 w-12 flex-col justify-between rounded-md border-2 border-[#1E242B] bg-gradient-to-br from-[#FAF50A] via-[#F59E0B] to-[#D97706] p-1 shadow-xl">
                          <div className="h-1.5 w-3 rounded-sm bg-amber-100/90" />
                          <div className="text-[6.5px] font-black tracking-wider text-[#1E242B]">
                            E-MONEY
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="mt-1.5 text-[15px] font-black tracking-wide text-[#10B981]">
                      E-MONEY
                    </div>
                    <div className="text-[10px] font-bold text-slate-300">
                      {isActiveEmoney ? 'Menempel Kartu...' : 'Tap Kartu NFC'}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* 2. BARIS TENGAH: Tombol Cetak Struk + Slot Printer */}
          <div className="mt-3.5 flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-slate-300 bg-gradient-to-b from-[#FF5A5A] to-[#DC2626] shadow-[0_5px_12px_rgba(239,68,68,0.45)] transition-transform duration-200 ${
                  isPrintingReceipt ? 'scale-90 ring-4 ring-red-400/60' : ''
                }`}
              >
                <div className="h-4 w-4 rounded-full border-2 border-white/75 bg-red-400/40" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-[11px] font-black uppercase tracking-wider text-red-400">
                  CETAK
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  STRUK
                </span>
              </div>
            </div>

            <div className="relative flex flex-col items-end">
              <div className="mb-1 text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                PRINTER STRUK
              </div>
              <div className="relative flex h-7 w-[144px] items-center justify-center rounded-lg border-2 border-slate-500 bg-[#64748B] px-2 shadow-inner">
                <div className="h-2 w-full rounded-full bg-[#0F172A]" />
                {isPrintingReceipt && (
                  <div
                    key={`receipt-${frontEntry?.id || 'print'}`}
                    className="animate-receipt-slide absolute top-3.5 z-20 flex h-11 w-20 flex-col gap-1 rounded-b-md border-2 border-slate-300 bg-white px-1.5 py-1 shadow-lg"
                  >
                    <div className="h-1.5 w-10 rounded bg-slate-800" />
                    <div className="h-1.5 w-14 rounded bg-slate-400" />
                    <div className="h-1.5 w-8 rounded bg-emerald-500" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3. Area Logo PARIS Besar */}
          <div className="mt-5 flex h-[112px] w-full items-center justify-center rounded-2xl border-[3px] border-[#FAF50A]/35 bg-gradient-to-b from-[#16202E] to-[#101823] px-4 shadow-inner">
            {!parisLogoError ? (
              <img
                src={product.logo}
                alt={product.name}
                className="h-16 w-auto object-contain drop-shadow-[0_4px_12px_rgba(250,245,10,0.35)]"
                draggable={false}
                onError={() => setParisLogoError(true)}
              />
            ) : (
              <span className="text-[36px] font-black tracking-widest text-[#FAF50A]">
                {product.name}
              </span>
            )}
          </div>

          {/* Strip Hazard Bawah */}
          <div className="mt-auto pt-3">
            <div className="h-4 overflow-hidden rounded-lg bg-[repeating-linear-gradient(-45deg,#FAF50A,#FAF50A_14px,#1E242B_14px,#1E242B_28px)]" />
          </div>
        </div>
      </div>

      {/* Alas Pulau Beton di bawah Kiosk */}
      <div className="mx-auto -mt-1 h-4 w-[348px] rounded-b-xl border-x-[3px] border-b-[3px] border-[#1E242B] bg-[#475569] shadow-[0_8px_18px_rgba(0,0,0,0.55)]" />
    </div>
  );
}

export default memo(GateStation);
