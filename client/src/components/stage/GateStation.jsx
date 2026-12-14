import { useState } from 'react';
import { GATE_MODES, PHASES } from '@shared/events.js';
import { PARIS } from '@shared/products.js';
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

function getOperatorDialog(frontEntry) {
  if (!frontEntry) {
    return {
      tone: 'neutral',
      text: 'Halo! Silakan maju ke loket ya~',
    };
  }
  const name = frontEntry.username || 'Kak';
  if (frontEntry.phase === PHASES.AT_GATE) {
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

function getManlessDialog(frontEntry) {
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
      text: 'MEMPROSES TRANSAKSI. MOHON TUNGGU.',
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
 * Pos Parkir Close-Up (Operator & Manless) berdiri dekat di belakang barrier gate depan.
 * Kedua mode memiliki CloudSpeechBubble bergaya awan komik di kanan atas pos:
 * - Operator: bahasa percakapan manusia yang ramah.
 * - Manless: bahasa pengumuman mesin parkir otomatis.
 */
export default function GateStation({ gateMode, frontEntry }) {
  const [parisLogoError, setParisLogoError] = useState(false);

  const isOperator = gateMode === GATE_MODES.OPERATOR;
  const phase = frontEntry?.phase || null;
  const isPaid = Boolean(frontEntry?.paid);
  const isAtGate = phase === PHASES.AT_GATE;
  const isPaying = phase === PHASES.PAYING;
  const isExiting = phase === PHASES.EXITING;
  const isPrintingReceipt = isPaying || isExiting;

  if (isOperator) {
    const spriteSrc = getOperatorSprite(phase);
    const dialog = getOperatorDialog(frontEntry);

    return (
      <div
        className="pointer-events-none absolute z-[26] select-none"
        style={{ left: 1218, top: 124, width: 468, height: 800 }}
        data-gate-station="operator"
      >
        {/* Gelembung awan komik di sisi KANAN ATAS petugas operator */}
        <CloudSpeechBubble
          text={dialog.text}
          tone={dialog.tone}
          className="absolute -right-[218px] -top-[28px] z-50"
        />

        {/* Atap Kanopi Pos Parkir */}
        <div className="relative mx-auto w-[458px]">
          <div className="mx-auto mb-1 flex w-24 items-center justify-center rounded-t-xl border-2 border-[#1E242B] bg-[#1E242B] py-1">
            <span
              className={`h-3.5 w-14 rounded-full transition-colors duration-300 ${
                isExiting
                  ? 'bg-[#10B981] shadow-[0_0_16px_#10B981]'
                  : isPaying
                    ? 'bg-[#FAF50A] shadow-[0_0_16px_#FAF50A]'
                    : 'bg-sky-400 shadow-[0_0_10px_#38BDF8]'
              }`}
            />
          </div>

          <div className="rounded-t-3xl border-[4px] border-[#1E242B] bg-[#1E242B] px-4 py-3 shadow-xl">
            <div className="flex items-center justify-between rounded-xl bg-[#FAF50A] px-4 py-2">
              <span className="text-[20px] font-black tracking-wider text-[#1E242B]">
                POS PARKIR
              </span>
              <span className="rounded-lg bg-[#1E242B] px-3 py-0.5 text-[13px] font-black uppercase tracking-wider text-[#FAF50A]">
                PARIS
              </span>
            </div>
          </div>
        </div>

        {/* Badan Pos Parkir Murni */}
        <div className="relative mx-auto flex h-[682px] w-[430px] flex-col overflow-hidden rounded-b-2xl border-x-[5px] border-b-[5px] border-[#1E242B] bg-[#2B3644] shadow-[0_18px_36px_rgba(0,0,0,0.6)]">
          {/* Jendela Kaca Loket Lebar */}
          <div className="relative flex h-[402px] w-full items-end justify-center overflow-hidden border-b-[12px] border-[#CBD5E1] bg-gradient-to-b from-[#162231] via-[#1E2D3D] to-[#26384B]">
            <div className="absolute top-2.5 h-2 w-60 rounded-full bg-amber-100/80 shadow-[0_0_20px_rgba(254,249,195,0.75)]" />

            {/* Monitor POS meja kecil */}
            <div className="absolute bottom-2.5 right-4 h-20 w-24 rounded-lg border-2 border-slate-600/80 bg-[#0F172A]/90 p-1.5">
              <div className="h-full w-full rounded bg-emerald-500/20 p-1.5">
                <div className="h-1.5 w-10 rounded bg-emerald-400/80" />
                <div className="mt-1.5 h-1.5 w-14 rounded bg-slate-500/70" />
                <div className="mt-1.5 h-1.5 w-8 rounded bg-[#FAF50A]/70" />
              </div>
            </div>

            {/* Sprite Petugas Operator */}
            <img
              src={spriteSrc}
              alt="Petugas Operator PARIS"
              className="animate-operator-breath relative z-10 h-[366px] w-[366px] object-contain object-bottom drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)]"
              draggable={false}
            />

            <div className="pointer-events-none absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-sky-200/10 to-transparent" />
          </div>

          {/* Dinding Bawah Pos Fisik + Plakat Logo PARIS */}
          <div className="relative flex flex-1 flex-col justify-between bg-gradient-to-b from-[#334155] to-[#242F3D] px-5 py-4">
            <div className="flex items-center justify-center rounded-2xl border-[3px] border-[#1E242B] bg-[#182028] px-5 py-4 shadow-inner">
              {!parisLogoError ? (
                <img
                  src={PARIS.logo}
                  alt={PARIS.name}
                  className="h-16 w-auto object-contain drop-shadow-[0_3px_10px_rgba(250,245,10,0.25)]"
                  draggable={false}
                  onError={() => setParisLogoError(true)}
                />
              ) : (
                <span className="text-[36px] font-black tracking-widest text-[#FAF50A]">
                  {PARIS.name}
                </span>
              )}
            </div>

            <div className="h-5 overflow-hidden rounded-md border-2 border-[#1E242B] bg-[repeating-linear-gradient(-45deg,#FAF50A,#FAF50A_16px,#1E242B_16px,#1E242B_32px)]" />
          </div>
        </div>

        {/* Alas Pulau Beton di bawah Pos */}
        <div className="mx-auto -mt-1 h-4 w-[458px] rounded-b-xl border-x-[3px] border-b-[3px] border-[#1E242B] bg-[#475569] shadow-[0_8px_18px_rgba(0,0,0,0.55)]" />
      </div>
    );
  }

  // ==================== MODE MANLESS ====================
  const machineDialog = getManlessDialog(frontEntry);

  return (
    <div
      className="pointer-events-none absolute z-[26] select-none"
      style={{ left: 1226, top: 122, width: 444, height: 804 }}
      data-gate-station="manless"
    >
      {/* Gelembung awan komik pengumuman bahasa mesin di kanan atas kiosk Manless */}
      <CloudSpeechBubble
        text={machineDialog.text}
        tone={machineDialog.tone}
        isMachine
        className="absolute -right-[242px] -top-[58px] z-50"
      />

      {/* Lampu Status LED di Atas Mesin */}
      <div className="mx-auto mb-1 flex h-8 w-52 items-center justify-center rounded-t-2xl border-[3px] border-[#1E242B] bg-[#1E242B]">
        <div
          className={`h-3.5 w-40 rounded-full transition-all duration-300 ${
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
      <div className="flex h-[756px] w-full flex-col rounded-[28px] border-[5px] border-[#1E242B] bg-[#FAF50A] p-3.5 shadow-[0_20px_40px_rgba(0,0,0,0.62)]">
        <div className="flex flex-1 flex-col rounded-[20px] border-[4px] border-[#1E242B] bg-[#0B0F14] p-4">
          {/* Header Mesin + Lensa Kamera */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <div>
              <div className="text-[21px] font-black leading-none tracking-wider text-[#FAF50A]">
                PARIS MANLESS
              </div>
              <div className="mt-1 text-[12px] font-bold tracking-wide text-slate-300">
                QRIS • E-MONEY • AUTO EXIT
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-slate-500 bg-[#141A22]">
              <div className="h-4 w-4 rounded-full border-2 border-sky-400/75 bg-sky-500/35" />
            </div>
          </div>

          {/* 1. KOTAK ORANYE: Layar Pilihan Metode Bayar (QRIS / E-Money) */}
          <div
            className={`relative mt-3 flex h-[288px] w-full flex-col justify-between overflow-hidden rounded-2xl border-[3px] p-3.5 transition-colors duration-300 ${
              isExiting
                ? 'border-[#10B981] bg-gradient-to-b from-[#059669] to-[#047857]'
                : isPaying
                  ? 'border-[#FAF50A] bg-gradient-to-b from-[#1A2433] to-[#111824]'
                  : 'border-[#F59E0B] bg-gradient-to-b from-[#172130] to-[#0F1722]'
            }`}
          >
            {isExiting ? (
              <div className="animate-pip-enter my-auto flex flex-col items-center text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#FAF50A] bg-[#1E242B] text-[46px] font-black text-[#FAF50A] shadow-xl">
                  ✓
                </div>
                <div className="mt-2.5 text-[32px] font-black tracking-wide text-white">
                  LUNAS!
                </div>
                <div className="mt-1 rounded-full bg-[#1E242B]/85 px-4 py-1 text-[14px] font-extrabold text-[#FAF50A]">
                  PALANG TERBUKA • SILAKAN JALAN
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-[#FAF50A] px-2.5 py-0.5 text-[12px] font-black uppercase tracking-wider text-[#1E242B]">
                    {isPaying
                      ? isPaid
                        ? 'DITRAKTIR • LUNAS'
                        : 'MEMPROSES BAYAR...'
                      : 'PILIH METODE BAYAR'}
                  </span>
                  {frontEntry?.username && (
                    <span className="max-w-[130px] truncate text-[12px] font-extrabold text-slate-200">
                      {frontEntry.username}
                    </span>
                  )}
                </div>

                <div className="mt-2.5 grid flex-1 grid-cols-2 gap-2.5">
                  {/* Opsi QRIS */}
                  <div
                    className={`relative flex flex-col items-center justify-center overflow-hidden rounded-xl border-[3px] p-2 text-center transition ${
                      isPaying
                        ? 'border-[#10B981] bg-emerald-950/50 shadow-[0_0_16px_rgba(16,185,129,0.3)]'
                        : 'border-white/20 bg-[#0B1018]'
                    }`}
                  >
                    <div className="relative h-[96px] w-[96px] overflow-hidden rounded-lg bg-white p-1.5 shadow">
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
                      {isPaying && (
                        <div className="animate-scan-beam absolute inset-x-1 top-1 h-1.5 rounded-full bg-[#10B981] shadow-[0_0_12px_#10B981]" />
                      )}
                    </div>
                    <div className="mt-2 text-[17px] font-black tracking-wide text-[#FAF50A]">
                      QRIS
                    </div>
                    <div className="text-[11px] font-bold text-slate-300">
                      Scan Kode QR
                    </div>
                  </div>

                  {/* Opsi E-MONEY */}
                  <div
                    className={`flex flex-col items-center justify-center rounded-xl border-[3px] p-2 text-center transition ${
                      isPaying || isAtGate
                        ? 'border-[#FAF50A] bg-[#1E2633]'
                        : 'border-white/20 bg-[#0B1018]'
                    }`}
                  >
                    <div
                      className={`flex h-[96px] w-[96px] items-center justify-center rounded-xl border-[3px] border-[#10B981] bg-[#06281E] ${
                        isPaying || isAtGate ? 'animate-nfc-pulse' : ''
                      }`}
                    >
                      <svg viewBox="0 0 64 48" className="h-12 w-14" fill="none">
                        <rect x="4" y="10" width="26" height="28" rx="4" stroke="#FAF50A" strokeWidth="3" />
                        <line x1="9" y1="20" x2="25" y2="20" stroke="#FAF50A" strokeWidth="2.5" />
                        <path d="M38 30 A9 9 0 0 1 38 18" stroke="#10B981" strokeWidth="3.2" strokeLinecap="round" />
                        <path d="M45 34 A15 15 0 0 1 45 14" stroke="#10B981" strokeWidth="3.2" strokeLinecap="round" />
                        <path d="M52 38 A21 21 0 0 1 52 10" stroke="#34D399" strokeWidth="3.2" strokeLinecap="round" />
                      </svg>
                    </div>
                    <div className="mt-2 text-[17px] font-black tracking-wide text-[#10B981]">
                      E-MONEY
                    </div>
                    <div className="text-[11px] font-bold text-slate-300">
                      Tap Kartu NFC
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* 2. BARIS TENGAH: Bulat Merah (Tombol Cetak Struk) + Kotak Abu-Abu (Slot Printer) */}
          <div className="mt-4 flex items-center justify-between px-1.5">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-full border-[3.5px] border-slate-300 bg-gradient-to-b from-[#FF5A5A] to-[#DC2626] shadow-[0_5px_12px_rgba(239,68,68,0.45)] transition-transform ${
                  isPrintingReceipt ? 'scale-95 ring-4 ring-red-400/50' : ''
                }`}
              >
                <div className="h-5 w-5 rounded-full border-2 border-white/75 bg-red-400/40" />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-[12px] font-black uppercase tracking-wider text-red-400">
                  CETAK
                </span>
                <span className="text-[11px] font-bold text-slate-400">
                  STRUK
                </span>
              </div>
            </div>

            <div className="relative flex flex-col items-end">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                PRINTER STRUK
              </div>
              <div className="relative flex h-8 w-[168px] items-center justify-center rounded-lg border-2 border-slate-500 bg-[#64748B] px-2.5 shadow-inner">
                <div className="h-2 w-full rounded-full bg-[#0F172A]" />
                {isPrintingReceipt && (
                  <div className="animate-pip-enter absolute top-4 z-20 flex h-12 w-24 flex-col gap-1 rounded-b-md border-2 border-slate-300 bg-white px-2 py-1.5 shadow-lg">
                    <div className="h-1.5 w-12 rounded bg-slate-800" />
                    <div className="h-1.5 w-16 rounded bg-slate-400" />
                    <div className="h-1.5 w-10 rounded bg-emerald-500" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3. KOTAK BIRU: Area Logo PARIS Besar */}
          <div className="mt-8 flex h-[142px] w-full items-center justify-center rounded-2xl border-[3px] border-[#FAF50A]/35 bg-gradient-to-b from-[#16202E] to-[#101823] px-5 shadow-inner">
            {!parisLogoError ? (
              <img
                src={PARIS.logo}
                alt={PARIS.name}
                className="h-20 w-auto object-contain drop-shadow-[0_4px_12px_rgba(250,245,10,0.35)]"
                draggable={false}
                onError={() => setParisLogoError(true)}
              />
            ) : (
              <span className="text-[42px] font-black tracking-widest text-[#FAF50A]">
                {PARIS.name}
              </span>
            )}
          </div>

          {/* Strip Hazard Bawah */}
          <div className="mt-auto pt-4">
            <div className="h-5 overflow-hidden rounded-lg bg-[repeating-linear-gradient(-45deg,#FAF50A,#FAF50A_16px,#1E242B_16px,#1E242B_32px)]" />
          </div>
        </div>
      </div>

      {/* Alas Pulau Beton di bawah Kiosk */}
      <div className="mx-auto -mt-1 h-4 w-[420px] rounded-b-xl border-x-[3px] border-b-[3px] border-[#1E242B] bg-[#475569] shadow-[0_8px_18px_rgba(0,0,0,0.55)]" />
    </div>
  );
}
