import { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'framer-motion';
import CharacterAvatar from './CharacterAvatar.jsx';
import { STAGE_HEIGHT, STAGE_WIDTH } from './StageCanvas.jsx';

const CONFETTI_COLORS = ['#FAF50A', '#F59E0B', '#10B981', '#FFFFFF', '#38BDF8', '#FB7185'];

/**
 * Lapisan animasi efek sesaat di atas kanvas 1080×1280:
 * - Konfeti untuk gift 100+ coin / batch_treat (diikat ke canvas internal 1080×1280).
 * - Animasi Tip (1–19 coin) dengan koin melayang & ucapan terima kasih.
 * - Banner selebrasi Traktir & Traktir 1 Batch.
 */
export default function EffectOverlay({
  tipToasts = [],
  treatBanner = null,
  confettiSignal = 0,
  hasActiveSpotlight = false,
}) {
  const confettiCanvasRef = useRef(null);
  const confettiInstanceRef = useRef(null);

  useEffect(() => {
    const canvas = confettiCanvasRef.current;
    if (!canvas) return undefined;

    confettiInstanceRef.current = confetti.create(canvas, {
      resize: false,
      useWorker: false,
    });

    return () => {
      confettiInstanceRef.current?.reset();
      confettiInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (confettiSignal <= 0 || !confettiInstanceRef.current) return undefined;

    const shoot = confettiInstanceRef.current;
    const timers = [];

    shoot({
      particleCount: 65,
      angle: 60,
      spread: 68,
      startVelocity: 58,
      origin: { x: 0.1, y: 0.36 },
      colors: CONFETTI_COLORS,
      ticks: 240,
      scalar: 1.2,
    });
    shoot({
      particleCount: 65,
      angle: 120,
      spread: 68,
      startVelocity: 58,
      origin: { x: 0.9, y: 0.36 },
      colors: CONFETTI_COLORS,
      ticks: 240,
      scalar: 1.2,
    });

    timers.push(
      setTimeout(() => {
        shoot({
          particleCount: 90,
          spread: 105,
          startVelocity: 48,
          origin: { x: 0.5, y: 0.18 },
          colors: CONFETTI_COLORS,
          ticks: 260,
          scalar: 1.25,
        });
      }, 320),
    );

    timers.push(
      setTimeout(() => {
        shoot({
          particleCount: 50,
          angle: 68,
          spread: 58,
          startVelocity: 52,
          origin: { x: 0.18, y: 0.52 },
          colors: CONFETTI_COLORS,
          ticks: 210,
          scalar: 1.15,
        });
        shoot({
          particleCount: 50,
          angle: 112,
          spread: 58,
          startVelocity: 52,
          origin: { x: 0.82, y: 0.52 },
          colors: CONFETTI_COLORS,
          ticks: 210,
          scalar: 1.15,
        });
      }, 780),
    );

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [confettiSignal]);

  const bannerTop = hasActiveSpotlight ? 162 : 18;
  const tipTop = hasActiveSpotlight ? 164 : 20;

  return (
    <div className="pointer-events-none absolute inset-0 z-[58] overflow-hidden select-none">
      {/* Kanvas Konfeti Internal 1080×1280 agar selalu masuk tangkapan layar */}
      <canvas
        ref={confettiCanvasRef}
        width={STAGE_WIDTH}
        height={STAGE_HEIGHT}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Banner Selebrasi Traktir & Batch Traktir */}
      <div
        className="absolute inset-x-7 transition-all duration-300"
        style={{ top: bannerTop }}
      >
        <AnimatePresence>
          {treatBanner && (
            <motion.div
              key={treatBanner.id}
              initial={{ opacity: 0, y: -18, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className={`relative overflow-hidden rounded-2xl border-[3px] px-5 py-3 shadow-[0_14px_34px_rgba(0,0,0,0.6)] ${
                treatBanner.isBatch
                  ? 'border-[#FAF50A] bg-gradient-to-r from-[#059669]/96 via-[#10B981]/96 to-[#047857]/96'
                  : 'border-[#10B981] bg-gradient-to-r from-[#064E3B]/96 via-[#065F46]/96 to-[#064E3B]/96'
              }`}
              data-treat-banner={treatBanner.isBatch ? 'batch' : 'regular'}
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#FAF50A] bg-[#18181B] text-[26px] shadow">
                  {treatBanner.isBatch ? '🎉' : '✨'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#FAF50A] px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#18181B]">
                      {treatBanner.isBatch ? 'TRAKTIR 1 BATCH!' : 'DITRAKTIR LUNAS!'}
                    </span>
                    {treatBanner.count > 0 && (
                      <span className="text-[13px] font-extrabold text-emerald-100">
                        {treatBanner.count} kendaraan langsung lolos gate
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 truncate text-[21px] font-black text-white">
                    {treatBanner.isBatch
                      ? `Luar biasa ${treatBanner.username}! Parkir semuanya LUNAS!`
                      : `Terima kasih ${treatBanner.username} sudah mentraktir parkir!`}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Kartu Animasi Tip (1–19 coin) dengan koin melayang */}
      <div
        className="absolute right-6 flex w-[388px] flex-col items-end gap-2.5 transition-all duration-300"
        style={{ top: tipTop }}
        data-tip-container="true"
      >
        <AnimatePresence>
          {tipToasts.map((tip) => (
            <motion.div
              key={tip.id}
              initial={{ opacity: 0, x: 70, scale: 0.86 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 50, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
              className="relative flex w-full items-center gap-3 overflow-visible rounded-2xl border-[3px] border-[#FAF50A] bg-[#141A22]/94 px-4 py-2.5 shadow-[0_12px_28px_rgba(0,0,0,0.62)]"
            >
              {/* Koin emas melayang naik */}
              {[0, 1, 2].map((coinIdx) => (
                <motion.span
                  key={coinIdx}
                  initial={{ opacity: 0, y: 12, scale: 0.6 }}
                  animate={{
                    opacity: [0, 1, 1, 0],
                    y: [-4, -36 - coinIdx * 10],
                    x: (coinIdx - 1) * 18,
                    scale: [0.7, 1.15, 0.95],
                  }}
                  transition={{
                    duration: 1.35,
                    delay: coinIdx * 0.14,
                    ease: 'easeOut',
                  }}
                  className="pointer-events-none absolute -top-2 right-10 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#92400E] bg-[#FAF50A] text-[13px] font-black text-[#1E242B] shadow-md"
                >
                  Rp
                </motion.span>
              ))}

              <CharacterAvatar
                username={tip.username}
                avatarUrl={tip.avatarUrl}
                size={48}
                showLabel={false}
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[#FAF50A] px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#1E242B]">
                    TIP +{tip.coins} COIN
                  </span>
                  <span className="truncate text-[16px] font-black text-white">
                    {tip.username}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[13px] font-bold text-amber-200">
                  Terima kasih atas tipnya! Tetap di jalur reguler~
                </p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
