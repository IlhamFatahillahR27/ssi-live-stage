import { memo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PRODUCT_IDS } from '@shared/events.js';
import { DEFAULT_PRODUCT_ID, getProduct } from '@shared/products.js';
import CharacterAvatar from './CharacterAvatar.jsx';

/**
 * Kartu melayang Spotlight VVIP di area atas Panel Game (kanvas 1080×1280).
 * - Tidak meredupkan latar/layar (tanpa backdrop gelap).
 * - Hilang otomatis sesuai durasi `PARIS.rules.spotlightMs` (±5 detik).
 * - Mendukung antrean beberapa gift bersamaan (`pendingCount`).
 */
function SpotlightOverlay({
  product = getProduct(DEFAULT_PRODUCT_ID),
  spotlight,
  pendingCount = 0,
}) {
  const isDinapos = product?.id === PRODUCT_IDS.DINAPOS;
  return (
    <div
      className="pointer-events-none absolute inset-x-7 top-4 z-[55] select-none"
      data-spotlight-overlay={spotlight ? 'active' : 'idle'}
    >
      <AnimatePresence mode="wait">
        {spotlight && (
          <motion.div
            key={spotlight.id}
            initial={{ opacity: 0, y: -38, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -26, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            className={`relative overflow-hidden rounded-3xl border-[4px] p-3.5 shadow-[0_20px_52px_rgba(0,0,0,0.68)] ${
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
                <div className="animate-pulse absolute -inset-1.5 rounded-full bg-gradient-to-tr from-[#F59E0B] via-[#FAF50A] to-[#10B981] opacity-70" />
                <div className="relative">
                  <CharacterAvatar
                    username={spotlight.username}
                    avatarUrl={spotlight.avatarUrl}
                    size={78}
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
                <div className="flex items-center gap-2.5">
                  <div className="min-w-0 flex-1 truncate text-[28px] font-black leading-tight tracking-tight text-white drop-shadow">
                    {spotlight.username}
                  </div>

                  <span className="shrink-0 rounded-full border border-[#FAF50A]/70 bg-[#FAF50A]/15 px-3 py-0.5 text-[14px] font-black text-[#FAF50A]">
                    +{spotlight.coins} COIN
                  </span>

                  {pendingCount > 0 && (
                    <span className="shrink-0 rounded-full border border-white/25 bg-black/50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200">
                      +{pendingCount} antre
                    </span>
                  )}
                </div>

                <p className="mt-1 text-[16px] font-bold text-amber-100/95">
                  {spotlight.isBigSpender
                    ? isDinapos
                      ? 'Semuanya ditraktir hari ini di Dinapos!'
                      : 'Semua kendaraan di layar langsung LUNAS & bebas melaju!'
                    : isDinapos
                      ? 'Tamu istimewa masuk Ruang VVIP Dinapos!'
                      : 'Melaju lewat Jalur VVIP di PARIS!'}
                </p>
              </div>
            </div>

            {/* Bilah progres hitung mundur ±5 detik */}
            <div className="relative z-10 mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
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

export default memo(SpotlightOverlay);
