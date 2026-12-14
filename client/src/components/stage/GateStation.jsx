import { GATE_MODES, PHASES } from '@shared/events.js';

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

function getOperatorBubble(frontEntry) {
  if (!frontEntry) return null;
  if (frontEntry.phase === PHASES.AT_GATE) {
    return {
      tone: 'yellow',
      title: 'Selamat Datang!',
      subtitle: 'Karcisnya ya, kak 👋',
    };
  }
  if (frontEntry.phase === PHASES.PAYING) {
    if (frontEntry.paid) {
      return {
        tone: 'green',
        title: 'DITRAKTIR!',
        subtitle: 'Parkir sudah lunas ✨',
      };
    }
    return {
      tone: 'yellow',
      title: 'PROSES BAYAR',
      subtitle: 'Scan karcis & cetak struk...',
    };
  }
  if (frontEntry.phase === PHASES.EXITING) {
    return {
      tone: 'green',
      title: 'LUNAS! SILAKAN JALAN',
      subtitle: 'Hati-hati di jalan 👍',
    };
  }
  return null;
}

/**
 * Pos Parkir Close-Up (kotak putih di sisi tengah-kanan Panel Game 16:9).
 * Otomatis berubah antara Pos Petugas Operator (sprite besar waist-up + interaksi bayar)
 * dan Terminal Manless (layar QRIS / E-Money dinamis ukuran besar).
 */
export default function GateStation({ gateMode, frontEntry }) {
  const isOperator = gateMode === GATE_MODES.OPERATOR;
  const phase = frontEntry?.phase || null;
  const isPaid = Boolean(frontEntry?.paid);
  const isAtGate = phase === PHASES.AT_GATE;
  const isPaying = phase === PHASES.PAYING;
  const isExiting = phase === PHASES.EXITING;
  const isActive = isAtGate || isPaying || isExiting;

  if (isOperator) {
    const spriteSrc = getOperatorSprite(phase);
    const bubble = getOperatorBubble(frontEntry);

    return (
      <div
        className="pointer-events-none absolute z-30 select-none"
        style={{ left: 1218, top: 82, width: 472, height: 958 }}
        data-gate-station="operator"
      >
        {/* Bubble Interaksi Bayar Besar (di antara kendaraan terdepan & jendela loket) */}
        {bubble && (
          <div
            className={`animate-pip-enter absolute -left-[255px] top-[345px] z-40 w-[290px] rounded-2xl border-[3px] px-5 py-3.5 shadow-[0_14px_30px_rgba(0,0,0,0.55)] ${
              bubble.tone === 'green'
                ? 'border-[#FAF50A] bg-[#10B981] text-white'
                : 'border-[#1E242B] bg-[#FAF50A] text-[#1E242B]'
            }`}
          >
            <div className="text-[20px] font-black uppercase leading-tight tracking-wide">
              {bubble.title}
            </div>
            <div
              className={`mt-0.5 text-[16px] font-bold ${
                bubble.tone === 'green' ? 'text-emerald-50' : 'text-slate-800'
              }`}
            >
              {bubble.subtitle}
            </div>
            {/* Ekor speech bubble menunjuk ke petugas di kanan */}
            <div
              className={`absolute -right-3 top-7 h-5 w-5 rotate-45 border-r-[3px] border-t-[3px] ${
                bubble.tone === 'green'
                  ? 'border-[#FAF50A] bg-[#10B981]'
                  : 'border-[#1E242B] bg-[#FAF50A]'
              }`}
            />
          </div>
        )}

        {/* Atap Kanopi Pos PARIS */}
        <div className="relative mx-auto w-[464px]">
          {/* Lampu status atas pos */}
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
                POS PARIS
              </span>
              <span className="rounded-lg bg-[#1E242B] px-3 py-1 text-[14px] font-black uppercase tracking-wider text-[#FAF50A]">
                OPERATOR
              </span>
            </div>
          </div>
        </div>

        {/* Badan Pos + Jendela Loket Lebar */}
        <div className="relative mx-auto flex h-[820px] w-[436px] flex-col overflow-hidden rounded-b-3xl border-x-[5px] border-b-[5px] border-[#1E242B] bg-[#28323E] shadow-[0_24px_48px_rgba(0,0,0,0.65)]">
          {/* Jendela Kaca Loket (tempat Petugas Operator tampil besar!) */}
          <div className="relative flex h-[435px] w-full items-end justify-center overflow-hidden border-b-[10px] border-[#CBD5E1] bg-gradient-to-b from-[#162231] via-[#1E2D3D] to-[#26384B]">
            {/* Lampu neon interior pos */}
            <div className="absolute top-3 h-2.5 w-64 rounded-full bg-amber-100/80 shadow-[0_0_24px_rgba(254,249,195,0.75)]" />

            {/* Dekor rak / monitor belakang loket */}
            <div className="absolute bottom-4 right-5 h-24 w-28 rounded-lg border-2 border-slate-600/80 bg-[#0F172A]/85 p-2">
              <div className="h-full w-full rounded bg-emerald-500/20 p-1.5">
                <div className="h-2 w-12 rounded bg-emerald-400/80" />
                <div className="mt-1.5 h-2 w-16 rounded bg-slate-500/70" />
                <div className="mt-1.5 h-2 w-10 rounded bg-[#FAF50A]/70" />
              </div>
            </div>

            {/* Sprite Petugas Operator (waist-up, besar & bernapas halus) */}
            <img
              src={spriteSrc}
              alt="Petugas Operator PARIS"
              className="animate-operator-breath relative z-10 h-[375px] w-[375px] object-contain object-bottom drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)]"
              draggable={false}
            />

            {/* Pantulan kaca loket halus */}
            <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-sky-200/10 to-transparent" />
          </div>

          {/* Meja Loket + Panel Bawah Pos */}
          <div className="flex flex-1 flex-col justify-between bg-[#2B3644] p-6">
            {/* Layar Display Tarif / Status Transaksi Besar */}
            <div className="rounded-2xl border-[3px] border-[#1E242B] bg-[#0F172A] p-4 shadow-inner">
              <div className="flex items-center justify-between text-[13px] font-bold uppercase tracking-wider text-slate-400">
                <span>STATUS TRANSAKSI</span>
                <span className="text-[#FAF50A]">GATE KELUAR</span>
              </div>

              <div className="mt-2.5 flex items-center justify-between">
                {isExiting ? (
                  <div className="flex items-center gap-3 text-[#10B981]">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#10B981] text-[22px] font-black text-[#0F172A]">
                      ✓
                    </span>
                    <div>
                      <div className="text-[24px] font-black leading-none">
                        LUNAS!
                      </div>
                      <div className="mt-0.5 text-[14px] font-bold text-emerald-300">
                        Palang Terbuka
                      </div>
                    </div>
                  </div>
                ) : isPaying ? (
                  <div>
                    <div className="text-[22px] font-black text-[#FAF50A]">
                      {isPaid ? 'DITRAKTIR • Rp 0' : 'MEMPROSES BAYAR...'}
                    </div>
                    <div className="mt-1 text-[14px] font-bold text-slate-300">
                      {frontEntry?.username
                        ? `Pengguna: ${frontEntry.username}`
                        : 'Mohon tunggu sebentar'}
                    </div>
                  </div>
                ) : isAtGate ? (
                  <div>
                    <div className="text-[22px] font-black text-sky-300">
                      KENDARAAN DI GATE
                    </div>
                    <div className="mt-1 text-[14px] font-bold text-slate-300">
                      {frontEntry?.username || 'Menyiapkan karcis...'}
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="text-[22px] font-black text-slate-200">
                      SIAGA MELAYANI
                    </div>
                    <div className="mt-1 text-[14px] font-semibold text-slate-400">
                      Ketik 1 / 2 / 3 untuk antre
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Strip Kuning Khas PARIS di Bawah Pos */}
            <div className="overflow-hidden rounded-xl border-2 border-[#1E242B]">
              <div className="bg-[#FAF50A] py-2.5 text-center text-[18px] font-black tracking-[0.18em] text-[#1E242B]">
                PARIS PARKING SYSTEM
              </div>
              <div className="flex h-4 bg-[#1E242B]">
                <div className="h-full w-full bg-[repeating-linear-gradient(-45deg,#FAF50A,#FAF50A_16px,#1E242B_16px,#1E242B_32px)] opacity-85" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== MODE MANLESS (QRIS / E-MONEY TERMINAL BESAR) ====================
  return (
    <div
      className="pointer-events-none absolute z-30 select-none"
      style={{ left: 1236, top: 96, width: 438, height: 944 }}
      data-gate-station="manless"
    >
      {/* Lampu Status LED di Atas Kiosk */}
      <div className="mx-auto mb-1.5 flex h-9 w-56 items-center justify-center rounded-t-2xl border-[3px] border-[#1E242B] bg-[#1E242B]">
        <div
          className={`h-4 w-44 rounded-full transition-all duration-300 ${
            isExiting
              ? 'bg-[#10B981] shadow-[0_0_22px_#10B981]'
              : isPaying
                ? 'bg-[#FAF50A] shadow-[0_0_22px_#FAF50A]'
                : isAtGate
                  ? 'bg-sky-400 shadow-[0_0_18px_#38BDF8]'
                  : 'bg-emerald-500/75'
          }`}
        />
      </div>

      {/* Bodi Kiosk Manless PARIS */}
      <div className="flex h-[900px] w-full flex-col rounded-[32px] border-[6px] border-[#1E242B] bg-[#FAF50A] p-4 shadow-[0_24px_50px_rgba(0,0,0,0.68)]">
        <div className="flex flex-1 flex-col justify-between rounded-[22px] border-[4px] border-[#1E242B] bg-[#182028] p-5">
          {/* Header Kiosk + Kamera */}
          <div className="flex items-center justify-between border-b border-slate-700/80 pb-3">
            <div>
              <div className="text-[22px] font-black leading-none tracking-wider text-[#FAF50A]">
                PARIS MANLESS
              </div>
              <div className="mt-1 text-[13px] font-bold tracking-wide text-slate-300">
                QRIS • E-MONEY • AUTO EXIT
              </div>
            </div>
            {/* Lensa kamera scanner */}
            <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-slate-500 bg-[#0B0F14]">
              <div className="h-5 w-5 rounded-full border-2 border-sky-400/70 bg-sky-500/40" />
            </div>
          </div>

          {/* LAYAR TRANSAKSI UTAMA (BESAR & DINAMIS) */}
          <div
            className={`relative mt-4 flex h-[430px] flex-col items-center justify-center overflow-hidden rounded-2xl border-[4px] p-5 text-center transition-colors duration-300 ${
              isExiting
                ? 'border-[#10B981] bg-gradient-to-b from-[#059669] to-[#047857]'
                : isPaying
                  ? 'border-[#FAF50A] bg-[#0F172A]'
                  : 'border-slate-600 bg-[#0F172A]'
            }`}
          >
            {isExiting ? (
              <div className="animate-pip-enter flex flex-col items-center">
                <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-[#FAF50A] bg-[#1E242B] text-[62px] font-black text-[#FAF50A] shadow-xl">
                  ✓
                </div>
                <div className="mt-5 text-[36px] font-black tracking-wide text-white">
                  LUNAS!
                </div>
                <div className="mt-1.5 rounded-full bg-[#1E242B]/85 px-5 py-1.5 text-[17px] font-extrabold text-[#FAF50A]">
                  PALANG TERBUKA • SILAKAN JALAN
                </div>
              </div>
            ) : (
              <>
                <div className="mb-3 rounded-full bg-[#FAF50A] px-4 py-1 text-[14px] font-black uppercase tracking-wider text-[#1E242B]">
                  {isPaying
                    ? isPaid
                      ? 'DITRAKTIR • OTOMATIS LUNAS'
                      : 'SCANNING QRIS / E-MONEY...'
                    : isAtGate
                      ? 'SILAKAN SCAN / TAP KARTU'
                      : 'SIAGA • SCAN QRIS'}
                </div>

                {/* Kotak QRIS Besar */}
                <div className="relative flex h-[200px] w-[200px] items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-white p-3 shadow-lg">
                  <svg viewBox="0 0 100 100" className="h-full w-full" fill="none">
                    {/* Corner finder squares */}
                    <rect x="6" y="6" width="26" height="26" rx="3" fill="#1E242B" />
                    <rect x="11" y="11" width="16" height="16" rx="1.5" fill="#FFFFFF" />
                    <rect x="15" y="15" width="8" height="8" fill="#1E242B" />

                    <rect x="68" y="6" width="26" height="26" rx="3" fill="#1E242B" />
                    <rect x="73" y="11" width="16" height="16" rx="1.5" fill="#FFFFFF" />
                    <rect x="77" y="15" width="8" height="8" fill="#1E242B" />

                    <rect x="6" y="68" width="26" height="26" rx="3" fill="#1E242B" />
                    <rect x="11" y="73" width="16" height="16" rx="1.5" fill="#FFFFFF" />
                    <rect x="15" y="77" width="8" height="8" fill="#1E242B" />

                    {/* Matrix data blocks */}
                    <rect x="38" y="8" width="8" height="8" fill="#1E242B" />
                    <rect x="52" y="8" width="8" height="8" fill="#1E242B" />
                    <rect x="44" y="20" width="12" height="8" fill="#1E242B" />
                    <rect x="8" y="42" width="12" height="8" fill="#1E242B" />
                    <rect x="26" y="42" width="8" height="16" fill="#1E242B" />
                    <rect x="40" y="38" width="20" height="20" rx="3" fill="#10B981" />
                    <rect x="66" y="40" width="10" height="10" fill="#1E242B" />
                    <rect x="82" y="40" width="12" height="12" fill="#1E242B" />
                    <rect x="40" y="66" width="12" height="10" fill="#1E242B" />
                    <rect x="58" y="64" width="14" height="12" fill="#1E242B" />
                    <rect x="78" y="66" width="16" height="8" fill="#1E242B" />
                    <rect x="42" y="82" width="16" height="12" fill="#1E242B" />
                    <rect x="64" y="82" width="10" height="12" fill="#1E242B" />
                    <rect x="80" y="80" width="14" height="14" fill="#1E242B" />
                  </svg>

                  {/* Garis laser scan hijau bergerak saat paying */}
                  {isPaying && (
                    <div className="animate-scan-beam absolute inset-x-2 top-3 h-2 rounded-full bg-[#10B981] shadow-[0_0_16px_#10B981]" />
                  )}
                </div>

                <div className="mt-4 text-[18px] font-extrabold text-white">
                  {frontEntry?.username
                    ? `Pengguna: ${frontEntry.username}`
                    : 'Menunggu kendaraan di gate'}
                </div>
                <div className="mt-1 text-[14px] font-semibold text-slate-400">
                  {isPaying
                    ? 'Mohon tahan kartu / scan QRIS...'
                    : 'Dekatkan kartu E-Money pada pad di bawah'}
                </div>
              </>
            )}
          </div>

          {/* Pad Tap E-Money Contactless NFC */}
          <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border-2 border-slate-700 bg-[#0F172A] px-5 py-4">
            <div
              className={`flex h-20 w-24 items-center justify-center rounded-xl border-[3px] border-[#10B981] bg-[#06281E] ${
                isActive && !isExiting ? 'animate-nfc-pulse' : ''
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

            <div className="flex-1">
              <div className="text-[19px] font-black tracking-wide text-[#10B981]">
                TAP E-MONEY DI SINI
              </div>
              <div className="mt-0.5 text-[14px] font-semibold text-slate-300">
                Flazz • e-Money • Brizzi • TapCash
              </div>
            </div>
          </div>

          {/* Slot Struk + Strip Hazard */}
          <div className="mt-4 flex flex-col gap-3">
            <div className="mx-auto flex w-48 items-center justify-center rounded-full border border-slate-600 bg-[#0B0F14] py-2">
              <div className="h-2 w-32 rounded-full bg-slate-700" />
            </div>
            <div className="h-4 overflow-hidden rounded-lg bg-[repeating-linear-gradient(-45deg,#FAF50A,#FAF50A_16px,#1E242B_16px,#1E242B_32px)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
