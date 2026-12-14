import { useState } from 'react';
import { GATE_MODES, PHASES } from '@shared/events.js';
import { PARIS } from '@shared/products.js';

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
      text: `Sebentar ya ${name}, saya proses pembayarannya...`,
    };
  }
  if (frontEntry.phase === PHASES.EXITING) {
    return {
      tone: 'green',
      text: `Sudah lunas ${name}! Hati-hati di jalan ya 👍`,
    };
  }
  return {
    tone: 'neutral',
    text: `Siap melayani! Silakan maju ${name}...`,
  };
}

/**
 * Pos Parkir Close-Up (area tengah-kanan Panel Game 16:9).
 * - Mode Operator: tampilan fisik pos parkir murni (tanpa panel teks status/perintah),
 *   dilengkapi gelembung percakapan status transaksi di kanan atas petugas operator.
 * - Mode Manless: mengikuti layout mesin manless PARIS (layar metode bayar QRIS/E-Money di atas,
 *   tombol bulat merah cetak struk + slot printer abu-abu di tengah, dan logo PARIS besar di bawah).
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
        className="pointer-events-none absolute z-30 select-none"
        style={{ left: 1218, top: 82, width: 472, height: 958 }}
        data-gate-station="operator"
      >
        {/* Gelembung percakapan relevan di sisi KANAN ATAS petugas operator */}
        {dialog && (
          <div
            className={`animate-pip-enter absolute -right-[200px] top-[108px] z-50 w-[330px] rounded-3xl border-[4px] px-5 py-3.5 shadow-[0_14px_32px_rgba(0,0,0,0.55)] ${
              dialog.tone === 'green'
                ? 'border-[#1E242B] bg-[#10B981] text-white'
                : dialog.tone === 'yellow'
                  ? 'border-[#1E242B] bg-[#FAF50A] text-[#1E242B]'
                  : 'border-[#1E242B] bg-white text-[#1E242B]'
            }`}
          >
            <p className="text-[19px] font-black leading-snug tracking-tight">
              {dialog.text}
            </p>
            {/* Ekor speech bubble menunjuk ke kiri-bawah arah kepala petugas */}
            <div
              className={`absolute -bottom-3 left-10 h-6 w-6 rotate-45 border-b-[4px] border-r-[4px] ${
                dialog.tone === 'green'
                  ? 'border-[#1E242B] bg-[#10B981]'
                  : dialog.tone === 'yellow'
                    ? 'border-[#1E242B] bg-[#FAF50A]'
                    : 'border-[#1E242B] bg-white'
              }`}
            />
          </div>
        )}

        {/* Atap Kanopi Pos Parkir */}
        <div className="relative mx-auto w-[464px]">
          {/* Lampu status kecil di atap */}
          <div className="mx-auto mb-1 flex w-24 items-center justify-center rounded-t-xl border-2 border-[#1E242B] bg-[#1E242B] py-1.5">
            <span
              className={`h-4 w-14 rounded-full transition-colors duration-300 ${
                isExiting
                  ? 'bg-[#10B981] shadow-[0_0_16px_#10B981]'
                  : isPaying
                    ? 'bg-[#FAF50A] shadow-[0_0_16px_#FAF50A]'
                    : 'bg-sky-400 shadow-[0_0_10px_#38BDF8]'
              }`}
            />
          </div>

          <div className="rounded-t-3xl border-[4px] border-[#1E242B] bg-[#1E242B] px-5 py-4 shadow-xl">
            <div className="flex items-center justify-between rounded-xl bg-[#FAF50A] px-4 py-2.5">
              <span className="text-[22px] font-black tracking-wider text-[#1E242B]">
                POS PARKIR
              </span>
              <span className="rounded-lg bg-[#1E242B] px-3 py-1 text-[14px] font-black uppercase tracking-wider text-[#FAF50A]">
                PARIS
              </span>
            </div>
          </div>
        </div>

        {/* Badan Pos Parkir Murni (Jendela Loket + Dinding Fisik Bawah) */}
        <div className="relative mx-auto flex h-[820px] w-[436px] flex-col overflow-hidden rounded-b-3xl border-x-[5px] border-b-[5px] border-[#1E242B] bg-[#2B3644] shadow-[0_24px_48px_rgba(0,0,0,0.65)]">
          {/* Jendela Kaca Loket Lebar */}
          <div className="relative flex h-[450px] w-full items-end justify-center overflow-hidden border-b-[14px] border-[#CBD5E1] bg-gradient-to-b from-[#162231] via-[#1E2D3D] to-[#26384B]">
            {/* Lampu neon interior pos */}
            <div className="absolute top-3 h-2.5 w-64 rounded-full bg-amber-100/80 shadow-[0_0_24px_rgba(254,249,195,0.75)]" />

            {/* Monitor POS meja kecil di samping petugas */}
            <div className="absolute bottom-3 right-5 h-24 w-28 rounded-lg border-2 border-slate-600/80 bg-[#0F172A]/90 p-2">
              <div className="h-full w-full rounded bg-emerald-500/20 p-1.5">
                <div className="h-2 w-12 rounded bg-emerald-400/80" />
                <div className="mt-1.5 h-2 w-16 rounded bg-slate-500/70" />
                <div className="mt-1.5 h-2 w-10 rounded bg-[#FAF50A]/70" />
              </div>
            </div>

            {/* Sprite Petugas Operator (waist-up besar & bernapas halus) */}
            <img
              src={spriteSrc}
              alt="Petugas Operator PARIS"
              className="animate-operator-breath relative z-10 h-[388px] w-[388px] object-contain object-bottom drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)]"
              draggable={false}
            />

            {/* Pantulan kaca loket halus */}
            <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-sky-200/10 to-transparent" />
          </div>

          {/* Dinding Bawah Pos Fisik (Murni arsitektur pos tanpa teks dashboard) */}
          <div className="relative flex flex-1 flex-col justify-between bg-gradient-to-b from-[#334155] to-[#242F3D] p-6">
            {/* Garis sambungan panel baja pos */}
            <div className="flex items-center justify-between gap-4 border-b-2 border-[#1E242B]/50 pb-4">
              <div className="flex flex-col gap-1.5">
                <div className="h-2 w-24 rounded-full bg-[#1E242B]/70" />
                <div className="h-2 w-24 rounded-full bg-[#1E242B]/70" />
                <div className="h-2 w-24 rounded-full bg-[#1E242B]/70" />
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="h-2 w-24 rounded-full bg-[#1E242B]/70" />
                <div className="h-2 w-24 rounded-full bg-[#1E242B]/70" />
                <div className="h-2 w-24 rounded-full bg-[#1E242B]/70" />
              </div>
            </div>

            {/* Plakat Logo PARIS di dinding depan pos */}
            <div className="my-auto flex items-center justify-center rounded-2xl border-[3px] border-[#1E242B] bg-[#182028] px-6 py-5 shadow-inner">
              {!parisLogoError ? (
                <img
                  src={PARIS.logo}
                  alt={PARIS.name}
                  className="h-20 w-auto object-contain drop-shadow-[0_3px_10px_rgba(250,245,10,0.25)]"
                  draggable={false}
                  onError={() => setParisLogoError(true)}
                />
              ) : (
                <span className="text-[42px] font-black tracking-widest text-[#FAF50A]">
                  {PARIS.name}
                </span>
              )}
            </div>

            {/* Bumper kuning-hitam di bagian dasar pos */}
            <div className="h-6 overflow-hidden rounded-lg border-2 border-[#1E242B] bg-[repeating-linear-gradient(-45deg,#FAF50A,#FAF50A_18px,#1E242B_18px,#1E242B_36px)]" />
          </div>
        </div>
      </div>
    );
  }

  // ==================== MODE MANLESS (SESUAI SKETSA rekomendasi-layout-pos-manless.png) ====================
  return (
    <div
      className="pointer-events-none absolute z-30 select-none"
      style={{ left: 1226, top: 88, width: 446, height: 952 }}
      data-gate-station="manless"
    >
      {/* Lampu Status LED di Atas Mesin */}
      <div className="mx-auto mb-1.5 flex h-9 w-56 items-center justify-center rounded-t-2xl border-[3px] border-[#1E242B] bg-[#1E242B]">
        <div
          className={`h-4 w-44 rounded-full transition-all duration-300 ${
            isExiting
              ? 'bg-[#10B981] shadow-[0_0_22px_#10B981]'
              : isPaying
                ? 'bg-[#FAF50A] shadow-[0_0_22px_#FAF50A]'
                : isAtGate
                  ? 'bg-sky-400 shadow-[0_0_18px_#38BDF8]'
                  : 'bg-emerald-500/80'
          }`}
        />
      </div>

      {/* Bodi Mesin Manless PARIS */}
      <div className="flex h-[908px] w-full flex-col rounded-[32px] border-[6px] border-[#1E242B] bg-[#FAF50A] p-4 shadow-[0_24px_50px_rgba(0,0,0,0.68)]">
        <div className="flex flex-1 flex-col rounded-[22px] border-[4px] border-[#1E242B] bg-[#0B0F14] p-5">
          {/* Header Mesin + Lensa Kamera */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <div className="text-[23px] font-black leading-none tracking-wider text-[#FAF50A]">
                PARIS MANLESS
              </div>
              <div className="mt-1 text-[13px] font-bold tracking-wide text-slate-300">
                QRIS • E-MONEY • AUTO EXIT
              </div>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-slate-500 bg-[#141A22]">
              <div className="h-5 w-5 rounded-full border-2 border-sky-400/75 bg-sky-500/35" />
            </div>
          </div>

          {/* 1. KOTAK ORANYE: Layar Pilihan Metode Bayar (QRIS / E-Money) & Status Transaksi */}
          <div
            className={`relative mt-4 flex h-[310px] w-full flex-col justify-between overflow-hidden rounded-2xl border-[4px] p-4 transition-colors duration-300 ${
              isExiting
                ? 'border-[#10B981] bg-gradient-to-b from-[#059669] to-[#047857]'
                : isPaying
                  ? 'border-[#FAF50A] bg-gradient-to-b from-[#1A2433] to-[#111824]'
                  : 'border-[#F59E0B] bg-gradient-to-b from-[#172130] to-[#0F1722]'
            }`}
          >
            {isExiting ? (
              <div className="animate-pip-enter my-auto flex flex-col items-center text-center">
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-[#FAF50A] bg-[#1E242B] text-[54px] font-black text-[#FAF50A] shadow-xl">
                  ✓
                </div>
                <div className="mt-3 text-[34px] font-black tracking-wide text-white">
                  LUNAS!
                </div>
                <div className="mt-1 rounded-full bg-[#1E242B]/85 px-4 py-1 text-[15px] font-extrabold text-[#FAF50A]">
                  PALANG TERBUKA • SILAKAN JALAN
                </div>
              </div>
            ) : (
              <>
                {/* Bar Judul Layar */}
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-[#FAF50A] px-3 py-1 text-[13px] font-black uppercase tracking-wider text-[#1E242B]">
                    {isPaying
                      ? isPaid
                        ? 'DITRAKTIR • LUNAS'
                        : 'MEMPROSES BAYAR...'
                      : 'PILIH METODE BAYAR'}
                  </span>
                  {frontEntry?.username && (
                    <span className="max-w-[135px] truncate text-[13px] font-extrabold text-slate-200">
                      {frontEntry.username}
                    </span>
                  )}
                </div>

                {/* 2 Kartu Metode Bayar Berdampingan: QRIS & E-MONEY */}
                <div className="mt-3 grid flex-1 grid-cols-2 gap-3">
                  {/* Opsi Kiri: QRIS */}
                  <div
                    className={`relative flex flex-col items-center justify-center overflow-hidden rounded-xl border-[3px] p-2.5 text-center transition ${
                      isPaying
                        ? 'border-[#10B981] bg-emerald-950/50 shadow-[0_0_18px_rgba(16,185,129,0.3)]'
                        : 'border-white/20 bg-[#0B1018]'
                    }`}
                  >
                    <div className="relative h-[112px] w-[112px] overflow-hidden rounded-lg bg-white p-1.5 shadow">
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
                    <div className="mt-2.5 text-[18px] font-black tracking-wide text-[#FAF50A]">
                      QRIS
                    </div>
                    <div className="text-[11px] font-bold text-slate-300">
                      Scan Kode QR
                    </div>
                  </div>

                  {/* Opsi Kanan: E-MONEY */}
                  <div
                    className={`flex flex-col items-center justify-center rounded-xl border-[3px] p-2.5 text-center transition ${
                      isPaying || isAtGate
                        ? 'border-[#FAF50A] bg-[#1E2633]'
                        : 'border-white/20 bg-[#0B1018]'
                    }`}
                  >
                    <div
                      className={`flex h-[112px] w-[112px] items-center justify-center rounded-xl border-[3px] border-[#10B981] bg-[#06281E] ${
                        isPaying || isAtGate ? 'animate-nfc-pulse' : ''
                      }`}
                    >
                      <svg viewBox="0 0 64 48" className="h-14 w-16" fill="none">
                        <rect x="4" y="10" width="26" height="28" rx="4" stroke="#FAF50A" strokeWidth="3" />
                        <line x1="9" y1="20" x2="25" y2="20" stroke="#FAF50A" strokeWidth="2.5" />
                        <path d="M38 30 A9 9 0 0 1 38 18" stroke="#10B981" strokeWidth="3.2" strokeLinecap="round" />
                        <path d="M45 34 A15 15 0 0 1 45 14" stroke="#10B981" strokeWidth="3.2" strokeLinecap="round" />
                        <path d="M52 38 A21 21 0 0 1 52 10" stroke="#34D399" strokeWidth="3.2" strokeLinecap="round" />
                      </svg>
                    </div>
                    <div className="mt-2.5 text-[18px] font-black tracking-wide text-[#10B981]">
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
          <div className="mt-6 flex items-center justify-between px-2">
            {/* Bulat Merah: Tombol Cetak Struk */}
            <div className="flex items-center gap-3">
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-full border-[4px] border-slate-300 bg-gradient-to-b from-[#FF5A5A] to-[#DC2626] shadow-[0_6px_14px_rgba(239,68,68,0.45)] transition-transform ${
                  isPrintingReceipt ? 'scale-95 ring-4 ring-red-400/50' : ''
                }`}
              >
                <div className="h-6 w-6 rounded-full border-2 border-white/75 bg-red-400/40" />
              </div>
              <div className="flex flex-col">
                <span className="text-[13px] font-black uppercase tracking-wider text-red-400">
                  CETAK
                </span>
                <span className="text-[12px] font-bold text-slate-400">
                  STRUK
                </span>
              </div>
            </div>

            {/* Kotak Abu-Abu: Slot Printer Struk */}
            <div className="relative flex flex-col items-end">
              <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                PRINTER STRUK
              </div>
              <div className="relative flex h-9 w-[178px] items-center justify-center rounded-lg border-2 border-slate-500 bg-[#64748B] px-3 shadow-inner">
                {/* Celah keluar kertas */}
                <div className="h-2.5 w-full rounded-full bg-[#0F172A]" />

                {/* Kertas struk putih muncul keluar saat membayar/keluar */}
                {isPrintingReceipt && (
                  <div className="animate-pip-enter absolute top-5 z-20 flex h-14 w-28 flex-col gap-1.5 rounded-b-md border-2 border-slate-300 bg-white px-2.5 py-2 shadow-lg">
                    <div className="h-1.5 w-14 rounded bg-slate-800" />
                    <div className="h-1.5 w-20 rounded bg-slate-400" />
                    <div className="h-1.5 w-12 rounded bg-emerald-500" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 3. KOTAK BIRU: Area Logo PARIS Besar */}
          <div className="mt-10 flex h-[160px] w-full items-center justify-center rounded-2xl border-[3px] border-[#FAF50A]/35 bg-gradient-to-b from-[#16202E] to-[#101823] px-6 shadow-inner">
            {!parisLogoError ? (
              <img
                src={PARIS.logo}
                alt={PARIS.name}
                className="h-24 w-auto object-contain drop-shadow-[0_4px_14px_rgba(250,245,10,0.35)]"
                draggable={false}
                onError={() => setParisLogoError(true)}
              />
            ) : (
              <span className="text-[48px] font-black tracking-widest text-[#FAF50A]">
                {PARIS.name}
              </span>
            )}
          </div>

          {/* Spacer hitam bersih + Strip Hazard Bawah */}
          <div className="mt-auto pt-6">
            <div className="h-6 overflow-hidden rounded-lg bg-[repeating-linear-gradient(-45deg,#FAF50A,#FAF50A_18px,#1E242B_18px,#1E242B_36px)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
