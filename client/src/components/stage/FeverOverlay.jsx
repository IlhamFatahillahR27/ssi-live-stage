import { memo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PRODUCT_IDS } from '@shared/events.js';
import { DEFAULT_PRODUCT_ID, getProduct } from '@shared/products.js';
import FeverProgressBar from './FeverProgressBar.jsx';

/**
 * Lapisan efek visual Fever Mode (Palang Kilat) di Panel Game (1080×1280).
 * - Saat aktif: bingkai energi berdenyut, garis kecepatan lembut di jalan, dan bar Palang Kilat.
 * - Pada tema Rumah Sakit (`isCalmTheme`): nuansa kilat dibuat lebih sejuk & tidak menyilaukan.
 * - Saat belum aktif & ada progres like: menampilkan pill progres compact di pojok kiri bawah.
 */
function FeverOverlay({
  product = getProduct(DEFAULT_PRODUCT_ID),
  fever,
  isCalmTheme = false,
  isMuted = false,
  hasActiveSpotlight = false,
  compactPosition = 'bottom-left',
}) {
  const isDinapos = product?.id === PRODUCT_IDS.DINAPOS;
  const feverLabel = (product?.rules?.fever?.label || 'Palang Kilat').toUpperCase();
  const active = Boolean(fever?.active);
  const likes = Number(fever?.likes) || 0;
  const showCompactBar = active || likes > 0;
  const isTopRight = compactPosition === 'top-right';
  const bottomPos = isMuted ? 56 : 16;
  const topRightPos = hasActiveSpotlight ? 162 : active ? 68 : 16;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[48] overflow-hidden select-none"
      data-fever-overlay={active ? 'active' : 'idle'}
    >
      <AnimatePresence>
        {active && (
          <motion.div
            key="fever-aura-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0"
          >
            {/* Bingkai neon berdenyut di sekeliling kanvas tanpa menutupi jalan */}
            <div
              className={`absolute inset-0 border-[6px] will-change-opacity ${
                isCalmTheme
                  ? 'border-teal-300/65 shadow-[inset_0_0_52px_rgba(45,212,191,0.28)]'
                  : 'animate-fever-border border-[#FAF50A]/80 shadow-[inset_0_0_72px_rgba(250,245,10,0.34)]'
              }`}
            />

            {/* Pendaran energi di tepi atas & bawah */}
            <div
              className={`absolute inset-x-0 top-0 h-28 bg-gradient-to-b ${
                isCalmTheme
                  ? 'from-teal-400/18 via-teal-400/5 to-transparent'
                  : 'from-[#FAF50A]/22 via-[#F59E0B]/8 to-transparent'
              }`}
            />

            {/* Garis kecepatan (speed lines) melintas halus di area jalan */}
            <div className="absolute inset-x-0 bottom-[62px] h-[230px] overflow-hidden">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className={`animate-fever-streak absolute h-[3px] rounded-full ${
                    isCalmTheme
                      ? 'bg-gradient-to-r from-transparent via-teal-300/55 to-white/65'
                      : 'bg-gradient-to-r from-transparent via-[#FAF50A]/75 to-white/85'
                  }`}
                  style={{
                    top: 24 + idx * 44,
                    left: `${(idx * 19) % 60}%`,
                    width: 140 + (idx % 3) * 65,
                    animationDelay: `${idx * 170}ms`,
                  }}
                />
              ))}
            </div>

            {/* Banner badge Palang Kilat melayang (geser turun saat Spotlight aktif) */}
            <motion.div
              initial={{ opacity: 0, y: -22, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 380, damping: 24 }}
              className="absolute left-1/2 -translate-x-1/2 transition-[top] duration-300"
              style={{ top: hasActiveSpotlight ? 162 : 16 }}
            >
              <div
                className={`flex items-center gap-2.5 rounded-full border-[3px] px-5 py-1.5 shadow-[0_12px_28px_rgba(0,0,0,0.65)] ${
                  isCalmTheme
                    ? 'border-teal-300 bg-[#0D252C]/95 text-teal-100'
                    : 'border-[#FAF50A] bg-gradient-to-r from-[#231B05]/96 via-[#1B222C]/96 to-[#0D271E]/96 text-[#FAF50A]'
                }`}
              >
                <span className="text-[20px]">⚡</span>
                <span className="text-[16px] font-black uppercase tracking-widest">
                  {feverLabel} • SUPER CEPAT
                </span>
                <span className="text-[20px]">⚡</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FeverProgressBar compact: bawah-kiri untuk PARIS, kanan-atas untuk Dinapos agar plaza bawah lega */}
      <AnimatePresence>
        {showCompactBar && (
          <motion.div
            key="fever-compact-progress"
            initial={{ opacity: 0, y: isTopRight ? -14 : 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: isTopRight ? -12 : 16 }}
            transition={{ duration: 0.28 }}
            className={`absolute w-[312px] transition-[top,bottom] duration-300 ${
              isTopRight ? 'right-5' : 'left-5'
            }`}
            style={isTopRight ? { top: topRightPos } : { bottom: bottomPos }}
          >
            <FeverProgressBar
              product={product}
              fever={fever}
              variant="compact"
              isCalmTheme={isCalmTheme}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default memo(FeverOverlay);
