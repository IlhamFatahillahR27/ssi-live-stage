import { memo, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { GATE_MODES, PHASES, PRODUCT_IDS } from '@shared/events.js';
import { getProduct } from '@shared/products.js';
import CloudSpeechBubble from './CloudSpeechBubble.jsx';
import SideBarrierGate from './SideBarrierGate.jsx';
import VehicleSprite from './VehicleSprite.jsx';

const PIP_VIEW_WIDTH = 496;
const PIP_VIEW_HEIGHT = 279; // Rasio persis 16:9 terhadap 1920×1080
const PIP_SCALE = PIP_VIEW_WIDTH / 1920;

function getVvipDialog(frontEntry, isOperator) {
  const name = frontEntry?.username || 'Sultan';
  const phase = frontEntry?.phase;

  if (isOperator) {
    if (phase === PHASES.EXITING) {
      return { tone: 'green', text: `Silakan melaju ${name}! Terima kasih banyak 👍` };
    }
    if (phase === PHASES.PAYING) {
      return { tone: 'yellow', text: `Akses prioritas ${name} sedang dikonfirmasi ✨` };
    }
    return { tone: 'yellow', text: `Selamat datang ${name}! Jalur VVIP siap melayani ✨` };
  }

  if (phase === PHASES.EXITING) {
    return { tone: 'green', text: 'AKSES VVIP DISETUJUI. PALANG TERBUKA. SILAKAN MELAJU.' };
  }
  if (phase === PHASES.PAYING) {
    return { tone: 'yellow', text: 'MEMVERIFIKASI PASS VVIP. MOHON TUNGGU.' };
  }
  return { tone: 'yellow', text: 'TAMU VVIP TERDETEKSI. AKSES PRIORITAS BEBAS ANTRE.' };
}

/**
 * Overlay Picture-in-Picture (PiP) Jalur VVIP di kiri atas Panel Game.
 * Merender scene 1920×1080 yang diskalakan presisi 16:9 sehingga rasio kendaraan,
 * kedalaman pos, bubble awan, dan barrier tampak samping identik dengan jalur reguler.
 * HANYA muncul saat ada kendaraan atau antrean di jalur VVIP.
 */
function VvipOverlay({
  product = getProduct(PRODUCT_IDS.PARIS),
  vvipLane,
  gateMode = GATE_MODES.MANLESS,
  backgroundUrl,
  treatedEntryIds,
  hasActiveSpotlight = false,
  isFever = false,
}) {
  const resolvedBgUrl = backgroundUrl || Object.values(product.themes)[0]?.background || '';
  const [bgError, setBgError] = useState(false);
  const [logoError, setLogoError] = useState(false);

  useEffect(() => {
    setBgError(false);
  }, [resolvedBgUrl]);

  const maxVvip = product?.rules?.maxVisible?.vvip || 2;
  const visible = (vvipLane?.visible || []).slice(0, maxVvip);
  const waiting = vvipLane?.waiting || 0;
  const isActive = visible.length > 0 || waiting > 0;

  const frontEntry = visible[0];
  const isOperator = gateMode === GATE_MODES.OPERATOR;
  const isBarrierOpen = frontEntry?.phase === PHASES.EXITING;
  const isPaying = frontEntry?.phase === PHASES.PAYING;
  const dialog = getVvipDialog(frontEntry, isOperator);
  const topOffset = hasActiveSpotlight ? 162 : isFever ? 68 : 20;
  const speedFactor = isFever ? 0.55 : 1;

  return (
    <AnimatePresence>
      {isActive && (
        <motion.aside
          key="vvip-pip-overlay"
          initial={{ opacity: 0, y: -24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          className="pointer-events-none absolute left-6 z-40 flex flex-col overflow-hidden rounded-3xl border-[4px] border-[#FAF50A] bg-[#0B0F14] shadow-[0_22px_54px_rgba(0,0,0,0.78)] transition-[top] duration-300"
          style={{ width: PIP_VIEW_WIDTH + 8, top: topOffset }}
          data-vvip-overlay="active"
        >
          {/* Bar Atas PiP: LIVE CAM • GATE VVIP */}
          <div className="flex items-center justify-between border-b-2 border-[#F59E0B]/60 bg-gradient-to-r from-[#18181B] via-[#2B2208] to-[#18181B] px-4 py-2">
            <div className="flex items-center gap-2.5">
              <span className="h-3 w-3 animate-pulse rounded-full bg-[#FAF50A] shadow-[0_0_12px_#FAF50A]" />
              <span className="text-[16px] font-black tracking-wider text-[#FAF50A]">
                LIVE CAM • GATE VVIP
              </span>
            </div>

            {waiting > 0 && (
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-[#FAF50A] bg-[#FAF50A]/15 px-3 py-0.5 text-[14px] font-black text-[#FAF50A]">
                  +{waiting} menunggu
                </span>
              </div>
            )}
          </div>

          {/* Viewport 16:9 yang menskalakan scene penuh 1920×1080 persis seperti jalur reguler */}
          <div
            className="relative overflow-hidden bg-[#141A22]"
            style={{ width: PIP_VIEW_WIDTH, height: PIP_VIEW_HEIGHT, contain: 'strict' }}
          >
            <div
              className="relative origin-top-left"
              style={{
                width: 1920,
                height: 1080,
                transform: `scale(${PIP_SCALE})`,
              }}
            >
              {/* Background Ruko 16:9 dengan nuansa emas VVIP */}
              <div className="absolute inset-0 bg-[#1B2128]">
                {!bgError && (
                  <img
                    src={resolvedBgUrl}
                    alt="Latar Gate VVIP"
                    className="h-[104%] w-full object-cover object-top brightness-90"
                    style={{ transform: 'translateY(-44px)' }}
                    draggable={false}
                    onError={() => setBgError(true)}
                  />
                )}
                {/* Nuansa hangat emas mewah di latar atas */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FAF50A]/10 via-transparent to-[#090C10]/35" />

                {/* Lanjutan aspal depan dengan garis tepi emas VVIP */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[112px] bg-gradient-to-b from-[#1E242B] via-[#1B2128] to-[#14191F]">
                  <div className="mt-[66px] h-[6px] w-full bg-gradient-to-r from-[#F59E0B] via-[#FAF50A] to-[#F59E0B]" />
                  <div className="h-[40px] w-full border-t-2 border-[#0F141A] bg-[#161C23]" />
                </div>
              </div>

              {/* Papan Gate VVIP di sisi kiri atas jalan */}
              <img
                src="/assets/props/paris/gate-vvip.svg"
                alt="VVIP Fast Lane"
                className="absolute left-12 top-10 z-20 h-36 w-auto"
                decoding="async"
                draggable={false}
              />

              {/* POS VVIP (posisi & ukuran identik dengan GateStation reguler: left 1218, top 124) */}
              {isOperator ? (
                <div
                  className="pointer-events-none absolute z-[26]"
                  style={{ left: 1218, top: 124, width: 468, height: 800 }}
                >
                  <CloudSpeechBubble
                    text={dialog.text}
                    tone={dialog.tone}
                    className="absolute -right-[218px] -top-[28px] z-50"
                  />

                  {/* Atap Kanopi Pos VVIP Hitam-Emas */}
                  <div className="relative mx-auto w-[458px]">
                    <div className="mx-auto mb-1 flex w-24 items-center justify-center rounded-t-xl border-2 border-[#F59E0B] bg-[#18181B] py-1">
                      <span
                        className={`h-3.5 w-14 rounded-full transition-colors duration-300 ${
                          isBarrierOpen
                            ? 'bg-[#10B981] shadow-[0_0_16px_#10B981]'
                            : 'bg-[#FAF50A] shadow-[0_0_16px_#FAF50A]'
                        }`}
                      />
                    </div>
                    <div className="rounded-t-3xl border-[4px] border-[#F59E0B] bg-[#18181B] px-4 py-3 shadow-xl">
                      <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-[#F59E0B] via-[#FAF50A] to-[#F59E0B] px-4 py-2">
                        <span className="text-[20px] font-black tracking-wider text-[#18181B]">
                          POS VVIP
                        </span>
                        <span className="rounded-lg bg-[#18181B] px-3 py-0.5 text-[13px] font-black uppercase tracking-wider text-[#FAF50A]">
                          FAST LANE
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Badan Pos VVIP */}
                  <div className="relative mx-auto flex h-[682px] w-[430px] flex-col overflow-hidden rounded-b-2xl border-x-[5px] border-b-[5px] border-[#F59E0B] bg-[#18181B] shadow-[0_18px_36px_rgba(0,0,0,0.65)]">
                    <div className="relative flex h-[402px] w-full items-end justify-center overflow-hidden border-b-[12px] border-[#F59E0B] bg-gradient-to-b from-[#13151B] via-[#1D1B14] to-[#242014]">
                      <div className="absolute top-2.5 h-2 w-60 rounded-full bg-[#FAF50A]/80 shadow-[0_0_22px_rgba(250,245,10,0.8)]" />
                      <motion.img
                        key={isBarrierOpen ? 'vvip-approve' : 'vvip-salute'}
                        initial={{ opacity: 0.65, y: 12, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.25 }}
                        src={
                          isBarrierOpen
                            ? '/assets/props/paris/operator/operator-approve.svg'
                            : '/assets/props/paris/operator/operator-vvip.svg'
                        }
                        alt="Petugas VVIP PARIS"
                        className={`${isBarrierOpen ? 'animate-operator-breath' : 'animate-operator-greet'} relative z-10 h-[366px] w-[366px] object-contain object-bottom`}
                        draggable={false}
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between bg-gradient-to-b from-[#1E1E22] to-[#121215] px-5 py-4">
                      <div className="flex items-center justify-center rounded-2xl border-[3px] border-[#F59E0B]/70 bg-[#0B0C10] px-5 py-4 shadow-inner">
                        {!logoError ? (
                          <img
                            src={product.logo}
                            alt={product.name}
                            className="h-16 w-auto object-contain"
                            draggable={false}
                            onError={() => setLogoError(true)}
                          />
                        ) : (
                          <span className="text-[36px] font-black tracking-widest text-[#FAF50A]">
                            {product.name}
                          </span>
                        )}
                      </div>
                      <div className="h-5 overflow-hidden rounded-md border-2 border-[#F59E0B] bg-[repeating-linear-gradient(-45deg,#FAF50A,#FAF50A_16px,#18181B_16px,#18181B_32px)]" />
                    </div>
                  </div>
                  <div className="mx-auto -mt-1 h-4 w-[458px] rounded-b-xl border-x-[3px] border-b-[3px] border-[#F59E0B] bg-[#27272A]" />
                </div>
              ) : (
                <div
                  className="pointer-events-none absolute z-[26]"
                  style={{ left: 1226, top: 122, width: 444, height: 804 }}
                >
                  <CloudSpeechBubble
                    text={dialog.text}
                    tone={dialog.tone}
                    isMachine
                    className="absolute -right-[242px] -top-[58px] z-50"
                  />

                  <div className="mx-auto mb-1 flex h-8 w-52 items-center justify-center rounded-t-2xl border-[3px] border-[#F59E0B] bg-[#18181B]">
                    <div
                      className={`h-3.5 w-40 rounded-full transition-colors duration-300 ${
                        isBarrierOpen
                          ? 'bg-[#10B981] shadow-[0_0_20px_#10B981]'
                          : 'bg-[#FAF50A] shadow-[0_0_20px_#FAF50A]'
                      }`}
                    />
                  </div>

                  <div className="flex h-[756px] w-full flex-col rounded-[28px] border-[5px] border-[#F59E0B] bg-gradient-to-b from-[#FAF50A] to-[#F59E0B] p-3.5 shadow-[0_20px_40px_rgba(0,0,0,0.68)]">
                    <div className="flex flex-1 flex-col rounded-[20px] border-[4px] border-[#18181B] bg-[#0B0C10] p-4">
                      <div className="flex items-center justify-between border-b border-amber-500/30 pb-2.5">
                        <div>
                          <div className="text-[21px] font-black leading-none tracking-wider text-[#FAF50A]">
                            VVIP AUTO EXIT
                          </div>
                          <div className="mt-1 text-[12px] font-bold tracking-wide text-amber-200">
                            FAST LANE • PRIORITY PASS
                          </div>
                        </div>
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#F59E0B] bg-[#18181B]">
                          <div className="h-4 w-4 animate-pulse rounded-full bg-[#FAF50A]" />
                        </div>
                      </div>

                      {/* Layar VVIP Besar */}
                      <div
                        className={`mt-3 flex h-[288px] flex-col items-center justify-center rounded-2xl border-[3px] p-5 text-center transition-colors duration-300 ${
                          isBarrierOpen
                            ? 'border-[#10B981] bg-gradient-to-b from-[#059669] to-[#047857]'
                            : 'border-[#FAF50A] bg-gradient-to-b from-[#231D0A] to-[#12100A]'
                        }`}
                      >
                        <div
                          className={`flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#FAF50A] bg-[#18181B] text-[42px] font-black text-[#FAF50A] ${
                            isPaying ? 'animate-nfc-pulse' : ''
                          }`}
                        >
                          {isBarrierOpen ? '✓' : '★'}
                        </div>
                        <div className="mt-3 text-[32px] font-black tracking-wide text-white">
                          {isBarrierOpen
                            ? 'SILAKAN MELAJU!'
                            : isPaying
                              ? 'VERIFIKASI VIP...'
                              : 'VVIP ACCESS'}
                        </div>
                        <div className="mt-1.5 rounded-full bg-[#FAF50A] px-4 py-1 text-[14px] font-black uppercase text-[#18181B]">
                          {isBarrierOpen ? 'PALANG VVIP TERBUKA' : 'AKSES PRIORITAS'}
                        </div>
                      </div>

                      {/* Tombol Merah & Slot Printer */}
                      <div className="mt-4 flex items-center justify-between px-1.5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-12 w-12 items-center justify-center rounded-full border-[3.5px] border-amber-200 bg-gradient-to-b from-[#FF5A5A] to-[#DC2626]">
                            <div className="h-5 w-5 rounded-full border-2 border-white/75 bg-red-400/40" />
                          </div>
                          <span className="text-[12px] font-black uppercase text-amber-200">
                            VIP PASS
                          </span>
                        </div>
                        <div className="flex h-8 w-[168px] items-center justify-center rounded-lg border-2 border-amber-500/60 bg-[#3F3F46] px-2.5">
                          <div className="h-2 w-full rounded-full bg-[#09090B]" />
                        </div>
                      </div>

                      {/* Logo PARIS Besar */}
                      <div className="mt-8 flex h-[142px] w-full items-center justify-center rounded-2xl border-[3px] border-[#F59E0B]/50 bg-[#141418] px-5">
                        {!logoError ? (
                          <img
                            src={product.logo}
                            alt={product.name}
                            className="h-20 w-auto object-contain"
                            draggable={false}
                            onError={() => setLogoError(true)}
                          />
                        ) : (
                          <span className="text-[42px] font-black tracking-widest text-[#FAF50A]">
                            {product.name}
                          </span>
                        )}
                      </div>

                      <div className="mt-auto pt-4">
                        <div className="h-5 overflow-hidden rounded-lg bg-[repeating-linear-gradient(-45deg,#FAF50A,#FAF50A_16px,#18181B_16px,#18181B_32px)]" />
                      </div>
                    </div>
                  </div>
                  <div className="mx-auto -mt-1 h-4 w-[420px] rounded-b-xl border-x-[3px] border-b-[3px] border-[#F59E0B] bg-[#27272A]" />
                </div>
              )}

              {/* Garis berhenti emas di aspal depan */}
              <div
                className="absolute z-[32] rounded-full bg-[#FAF50A]/90 shadow-[0_0_16px_rgba(250,245,10,0.65)]"
                style={{ left: 1476, top: 932, width: 12, height: 112 }}
              />

              {/* Kendaraan Jalur VVIP dengan animasi masuk -> berhenti -> melesat keluar */}
              <section className="pointer-events-none absolute inset-0 z-[35]">
                <AnimatePresence initial={false}>
                  {visible.map((entry, idx) => {
                    const isFront = idx === 0;
                    const isExiting = entry.phase === PHASES.EXITING;
                    const centerX = isFront
                      ? isExiting
                        ? 1720
                        : 1072
                      : 460;
                    const slotTop = isFront ? 1054 : 1018;
                    const scale = isFront ? 4.05 : 1.95;
                    const justTreated = Boolean(treatedEntryIds?.has(entry.id));

                    return (
                      <motion.div
                        key={entry.id}
                        className="absolute left-0 top-0"
                        initial={{ x: -200, y: slotTop, opacity: 0 }}
                        animate={{ x: centerX, y: slotTop, opacity: 1 }}
                        exit={{
                          x: isFront || isExiting ? 2360 : centerX - 180,
                          opacity: 0,
                          transition: {
                            duration: (isFront || isExiting ? 0.55 : 0.3) * speedFactor,
                            ease: [0.45, 0, 0.9, 0.55],
                          },
                        }}
                        transition={{
                          x: {
                            duration: (isExiting ? 0.72 : 0.58) * speedFactor,
                            ease: isExiting ? [0.42, 0, 0.85, 0.5] : [0.22, 1, 0.36, 1],
                          },
                          y: { duration: 0.45 * speedFactor },
                          opacity: { duration: 0.25 * speedFactor },
                        }}
                        style={{
                          zIndex: isFront ? 38 : 30 - idx,
                        }}
                      >
                        <div className="-translate-x-1/2 -translate-y-full">
                          <div className={!isExiting ? 'animate-engine-idle' : ''}>
                            <VehicleSprite
                              entry={entry}
                              scale={scale}
                              justTreated={justTreated}
                            />
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>

                {waiting > 0 && (
                  <div
                    className="absolute z-40 flex items-center gap-3 rounded-full border-[3px] border-[#FAF50A] bg-[#18181B]/95 px-6 py-2 shadow-xl"
                    style={{ left: 32, top: 1002 }}
                  >
                    <span className="h-3.5 w-3.5 animate-pulse rounded-full bg-[#FAF50A]" />
                    <span className="text-[22px] font-black text-[#FAF50A]">
                      +{waiting} menunggu
                    </span>
                  </div>
                )}
              </section>

              {/* Barrier Gate VVIP Tampak Samping Asli (posisi & ukuran identik dengan jalur reguler!) */}
              <SideBarrierGate
                variant="vvip"
                isOpen={isBarrierOpen}
                isFever={isFever}
                className="absolute z-[45]"
                style={{ left: 1516, top: 280, width: 410, height: 795 }}
              />
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

export default memo(VvipOverlay);
