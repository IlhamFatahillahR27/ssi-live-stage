import { AnimatePresence, motion } from 'framer-motion';
import CharacterAvatar from './CharacterAvatar.jsx';

/**
 * Kartu melayang Spotlight VVIP di area atas Panel Game.
 * - Tidak meredupkan latar/layar (tanpa backdrop gelap).
 * - Hilang otomatis sesuai durasi `PARIS.rules.spotlightMs` (±5 detik).
 * - Mendukung antrean beberapa gift bersamaan (`pendingCount`).
 */
export default function SpotlightOverlay({
  spotlight,
  pendingCount = 0,
  hasVvipOverlay = false,
}) {
  // Saat VVIP PiP aktif di kiri atas (x: 28..796), geser Spotlight ke ruang atas tengah (x: 816..1466)
  // agar tidak menutupi PiP, wajah petugas operator, maupun CloudSpeechBubble di kanan atas.
  const targetLeft = hasVvipOverlay ? 816 : 620;

  return (
    <div
      className="pointer-events-none absolute top-5 z-[55] select-none transition-[left] duration-500 ease-out"
      style={{ left: targetLeft, width: 648 }}
      data-spotlight-overlay={spotlight ? 'active' : 'idle'}
    >
      <AnimatePresence mode="wait">
        {spotlight && (
          <motion.div
            key={spotlight.id}
            initial={{ opacity: 0, y: -42, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -28, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className={`relative overflow-hidden rounded-3xl border-[4px] p-4 shadow-[0_20px_52px_rgba(0,0,0,0.68)] ${
              spotlight.isBigSpender
                ? 'border-[#FAF50A] bg-gradient-to-r from-[#1A1405]/96 via-[#2E2207]/96 to-[#13221C]/96'
                : 'border-[#FAF50A] bg-gradient-to-r from-[#161920]/96 via-[#27200B]/96 to-[#161920]/96'
            }`}
          >
            {/* Kilau cahaya melintas (shimmer) tanpa meredupkan layar */}
            <div className="animate-spotlight-shimmer pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-24deg] bg-gradient-to-r from-transparent via-[#FAF50A]/25 to-transparent" />

            <div className="relative z-10 flex items-center gap-4">
              {/* Avatar Besar VVIP */}
              <div className="relative shrink-0">
                <motion.div
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-[#F59E0B] via-[#FAF50A] to-[#10B981] opacity-75 blur-[5px]"
                />
                <div className="relative">
                  <CharacterAvatar
                    username={spotlight.username}
                    avatarUrl={spotlight.avatarUrl}
                    size={84}
                    isVvip
                    showLabel={false}
                  />
                </div>
                <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full border-2 border-[#18181B] bg-[#FAF50A] px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#18181B] shadow">
                  {spotlight.isBigSpender ? 'SULTAN' : 'VVIP'}
                </span>
              </div>

              {/* Informasi Gift & Pesan */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-0.5 text-[12px] font-black uppercase tracking-wider ${
                      spotlight.isBigSpender
                        ? 'bg-gradient-to-r from-[#FAF50A] to-[#10B981] text-[#111827]'
                        : 'bg-[#FAF50A] text-[#18181B]'
                    }`}
                  >
                    {spotlight.isBigSpender
                      ? '👑 BIG SPENDER • TRAKTIR 1 BATCH'
                      : '★ SPOTLIGHT • GATE VVIP'}
                  </span>

                  <span className="rounded-full border border-[#FAF50A]/70 bg-[#FAF50A]/15 px-2.5 py-0.5 text-[13px] font-black text-[#FAF50A]">
                    +{spotlight.coins} COIN
                  </span>

                  {pendingCount > 0 && (
                    <span className="ml-auto rounded-full border border-white/25 bg-black/50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200">
                      +{pendingCount} antre
                    </span>
                  )}
                </div>

                <div className="mt-1.5 truncate text-[28px] font-black leading-tight tracking-tight text-white drop-shadow">
                  {spotlight.username}
                </div>

                <p className="mt-0.5 text-[15px] font-bold text-amber-100/95">
                  {spotlight.isBigSpender
                    ? 'Semua kendaraan di layar langsung LUNAS & bebas melaju!'
                    : 'Melaju lewat Jalur VVIP bebas antre di PARIS!'}
                </p>
              </div>
            </div>

            {/* Bilah progres hitung mundur ±5 detik */}
            <div className="relative z-10 mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <motion.div
                key={`bar-${spotlight.id}`}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{
                  duration: Math.max(0.5, (spotlight.durationMs || 5000) / 1000),
                  ease: 'linear',
                }}
                style={{ transformOrigin: 'left center' }}
                className={`h-full w-full ${
                  spotlight.isBigSpender
                    ? 'bg-gradient-to-r from-[#10B981] via-[#FAF50A] to-[#F59E0B]'
                    : 'bg-gradient-to-r from-[#FAF50A] to-[#F59E0B]'
                }`}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
