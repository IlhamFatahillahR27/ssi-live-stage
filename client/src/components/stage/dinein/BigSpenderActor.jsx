import { memo, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ChibiCustomer from './ChibiCustomer.jsx';

/**
 * Aktor sementara Big Spender (`effect.user` dari `batch_treat`):
 * - Berjalan di DEPAN antrean kasir (z-index > antrean, menghalangi tampilan antrean) dari pintu kiri ke jendela kasir.
 * - Setelah tiba di kasir, menampilkan gelembung dialog "Semuanya aku traktir hari ini" (sinkron TTS).
 * - Saat `sequence.phase === 'cheering'`, beralih ke pose `cheer` penuh aura emas.
 * - Saat `sequence` berakhir (`null`), menghilang mulus karena pengirim masuk ke Ruang VVIP (`lanes.vvip`).
 */
function BigSpenderActor({ bigSpenderSeq, sequence, world }) {
  const [arrivedAtCounter, setArrivedAtCounter] = useState(false);

  const isActive = Boolean(bigSpenderSeq?.user);
  const seqPhase = sequence?.type === 'big_spender' ? sequence.phase : null;
  const walkMs = bigSpenderSeq?.walkMs || 5000;
  const walkSec = Math.max(1.2, Math.min(4.2, (walkMs * 0.72) / 1000));

  useEffect(() => {
    if (!bigSpenderSeq?.id) {
      setArrivedAtCounter(false);
      return undefined;
    }
    setArrivedAtCounter(false);
    const timer = setTimeout(() => {
      setArrivedAtCounter(true);
    }, Math.max(900, Math.round(walkMs * 0.68)));
    return () => clearTimeout(timer);
  }, [bigSpenderSeq?.id, walkMs]);

  const isCheering = seqPhase === 'cheering';
  const showDialog = isCheering || arrivedAtCounter;
  const door = world?.anchors?.door || { x: 66, y: 1674 };
  const queueStart = world?.anchors?.queueStart || { x: 790, y: 1676 };

  // Jalur jalan di depan antrean (sedikit lebih rendah & z-index di atas semua antrean kasir).
  const startX = door.x - 10;
  const targetX = queueStart.x + 36;
  const laneY = queueStart.y + 44;

  const tempEntry = bigSpenderSeq
    ? {
        id: `big-spender-${bigSpenderSeq.id}`,
        userId: sequence?.userId || 'big-spender',
        username: bigSpenderSeq.user?.username || 'Sultan',
        avatarUrl: bigSpenderSeq.user?.avatarUrl || '',
        phase: isCheering ? 'cheering' : 'walking',
        paid: true,
        isNpc: false,
        look: 6,
      }
    : null;

  return (
    <AnimatePresence>
      {isActive && tempEntry && (
        <motion.div
          key={bigSpenderSeq.id}
          initial={{ x: startX, y: laneY, opacity: 0, scale: 0.9 }}
          animate={{ x: targetX, y: laneY, opacity: 1, scale: 1 }}
          exit={{ x: targetX + 90, y: laneY - 70, opacity: 0, scale: 0.82 }}
          transition={{
            x: { duration: walkSec, ease: [0.22, 1, 0.36, 1] },
            opacity: { duration: 0.32 },
            scale: { duration: 0.32 },
          }}
          className="pointer-events-none absolute left-0 top-0 z-[50] will-change-transform"
          data-big-spender-actor={isCheering ? 'cheering' : arrivedAtCounter ? 'at_counter' : 'walking'}
        >
          <div className="relative" style={{ transform: 'translate(-50%, -100%)' }}>
            {/* Aura emas SULTAN di sekitar kaki */}
            <div className="animate-pulse pointer-events-none absolute -bottom-2 left-1/2 h-9 w-40 -translate-x-1/2 rounded-full bg-gradient-to-r from-[#FDE047]/0 via-[#FDE047]/70 to-[#FDE047]/0" />

            {/* Gelembung Dialog Big Spender saat tiba di kasir */}
            <AnimatePresence>
              {showDialog && (
                <motion.div
                  key={`bs-dialog-${bigSpenderSeq.id}`}
                  initial={{ opacity: 0, y: 16, scale: 0.82 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.88 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                  className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-3 w-[320px] -translate-x-1/2"
                  data-big-spender-dialog="true"
                >
                  <div className="relative rounded-3xl border-[4px] border-[#5C3D2E] bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#FDE047] px-4 py-3 text-center shadow-[0_18px_36px_rgba(32,18,10,0.52)]">
                    <span className="mb-1 inline-block rounded-full bg-[#0E9347] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#FFFBF2]">
                      👑 SULTAN BIG SPENDER
                    </span>
                    <p className="text-[18px] font-black leading-tight text-[#3B251B]">
                      “{bigSpenderSeq.dialog || 'Semuanya aku traktir hari ini'}!”
                    </p>
                    <span className="absolute -bottom-3 left-1/2 h-5 w-5 -translate-x-1/2 rotate-45 border-b-[4px] border-r-[4px] border-[#5C3D2E] bg-[#FDE047]" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Karakter Chibi Sultan Berjalan / Bersorak */}
            <ChibiCustomer
              entry={tempEntry}
              pose={isCheering ? 'cheer' : arrivedAtCounter ? 'idle' : 'walk'}
              width={232}
              flip={false}
              isVvip
              isMoving={!arrivedAtCounter && !isCheering}
              showOrderPill={false}
              showPaidBadge={false}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default memo(BigSpenderActor);
