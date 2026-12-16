import { memo, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'framer-motion';
import { PRODUCT_IDS, THEMES } from '@shared/events.js';
import { DEFAULT_PRODUCT_ID, getProduct } from '@shared/products.js';
import CharacterAvatar from './CharacterAvatar.jsx';
import { STAGE_HEIGHT, STAGE_WIDTH } from './StageCanvas.jsx';

const CONFETTI_COLORS = ['#FAF50A', '#F59E0B', '#10B981', '#FFFFFF', '#38BDF8', '#FB7185'];

function getAnnouncementThemeStyle(theme, product) {
  if (product?.id === PRODUCT_IDS.DINAPOS) {
    const label = product.themes?.[theme]?.label?.toUpperCase() || 'DINAPOS';
    return {
      badge: `PENGUMUMAN ${label}`,
      icon: '☕',
      border: 'border-[#FF9100]/90',
      bg: 'bg-gradient-to-r from-[#093B1F]/96 via-[#0E562C]/96 to-[#093B1F]/96',
      pill: 'bg-[#FF9100] text-[#FFFBF2]',
    };
  }
  if (theme === THEMES.RUMAH_SAKIT) {
    return {
      badge: 'INFORMASI RUMAH SAKIT',
      icon: '🏥',
      border: 'border-teal-300/90',
      bg: 'bg-gradient-to-r from-[#0B2229]/95 via-[#102E36]/95 to-[#0B2229]/95',
      pill: 'bg-teal-300 text-[#0B2229]',
    };
  }
  if (theme === THEMES.KAMPUS) {
    return {
      badge: 'PENGUMUMAN KAMPUS',
      icon: '🎓',
      border: 'border-sky-400/90',
      bg: 'bg-gradient-to-r from-[#0F1B33]/95 via-[#162744]/95 to-[#0F1B33]/95',
      pill: 'bg-[#FAF50A] text-[#1E242B]',
    };
  }
  return {
    badge: 'PENGUMUMAN PARIS',
    icon: '📢',
    border: 'border-[#FAF50A]/85',
    bg: 'bg-gradient-to-r from-[#141A22]/95 via-[#1E2632]/95 to-[#141A22]/95',
    pill: 'bg-[#FAF50A] text-[#1E242B]',
  };
}

/**
 * Lapisan animasi efek sesaat di atas kanvas 1080×1280:
 * - Konfeti untuk gift 100+ coin / batch_treat (diikat ke canvas internal 1080×1280).
 * - Animasi Tip (1–19 coin) dengan koin melayang & ucapan terima kasih.
 * - Banner selebrasi Traktir & Traktir 1 Batch.
 * - Sambutan Follow (member baru PARIS) & notifikasi Share singkat.
 * - Banner Pengumuman (PA) sinkron dengan pembacaan TTS.
 */
function EffectOverlay({
  product = getProduct(DEFAULT_PRODUCT_ID),
  rightToasts = [],
  pendingToastCount = 0,
  announcementBanner = null,
  treatBanner = null,
  confettiSignal = 0,
  hasActiveSpotlight = false,
  isFever = false,
  theme = THEMES.RUKO,
}) {
  const isDinapos = product?.id === PRODUCT_IDS.DINAPOS;
  const confettiHostRef = useRef(null);
  const confettiInstanceRef = useRef(null);

  useEffect(() => {
    const host = confettiHostRef.current;
    if (!host) return undefined;

    // Buat elemen canvas baru tiap mount agar `useWorker: true` (OffscreenCanvas) aman
    // terhadap StrictMode & melepas seluruh gambar konfeti ke Web Worker (0ms main thread).
    const canvas = document.createElement('canvas');
    canvas.width = STAGE_WIDTH / 2;
    canvas.height = STAGE_HEIGHT / 2;
    canvas.className = 'pointer-events-none absolute inset-0 h-full w-full';
    host.appendChild(canvas);

    const supportsOffscreen =
      typeof window !== 'undefined' &&
      typeof Worker !== 'undefined' &&
      typeof canvas.transferControlToOffscreen === 'function';

    let instance = null;
    try {
      instance = confetti.create(canvas, {
        resize: false,
        useWorker: supportsOffscreen,
      });
    } catch {
      instance = confetti.create(canvas, {
        resize: false,
        useWorker: false,
      });
    }
    confettiInstanceRef.current = instance;

    return () => {
      try {
        confettiInstanceRef.current?.reset();
      } catch {
        // Abaikan jika worker sudah dihentikan
      }
      confettiInstanceRef.current = null;
      canvas.remove();
    };
  }, []);

  useEffect(() => {
    const shoot = confettiInstanceRef.current;
    if (!shoot) return undefined;
    if (confettiSignal <= 0) {
      shoot.reset();
      return undefined;
    }

    const timers = [];

    shoot({
      particleCount: 45,
      angle: 60,
      spread: 68,
      startVelocity: 56,
      origin: { x: 0.1, y: 0.36 },
      colors: CONFETTI_COLORS,
      ticks: 185,
      scalar: 1.15,
    });
    shoot({
      particleCount: 45,
      angle: 120,
      spread: 68,
      startVelocity: 56,
      origin: { x: 0.9, y: 0.36 },
      colors: CONFETTI_COLORS,
      ticks: 185,
      scalar: 1.15,
    });

    timers.push(
      setTimeout(() => {
        shoot({
          particleCount: 65,
          spread: 100,
          startVelocity: 46,
          origin: { x: 0.5, y: 0.18 },
          colors: CONFETTI_COLORS,
          ticks: 195,
          scalar: 1.2,
        });
      }, 320),
    );

    timers.push(
      setTimeout(() => {
        shoot({
          particleCount: 35,
          angle: 68,
          spread: 58,
          startVelocity: 50,
          origin: { x: 0.18, y: 0.52 },
          colors: CONFETTI_COLORS,
          ticks: 170,
          scalar: 1.1,
        });
        shoot({
          particleCount: 35,
          angle: 112,
          spread: 58,
          startVelocity: 50,
          origin: { x: 0.82, y: 0.52 },
          colors: CONFETTI_COLORS,
          ticks: 170,
          scalar: 1.1,
        });
      }, 760),
    );

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [confettiSignal]);

  const bannerTop = hasActiveSpotlight ? 162 : isFever ? 68 : 18;
  const hasTopBanner = Boolean(treatBanner || announcementBanner);
  const rightStackTop = hasActiveSpotlight
    ? hasTopBanner
      ? 258
      : 164
    : hasTopBanner
      ? isFever
        ? 162
        : 112
      : isFever
        ? 68
        : 20;
  const announceStyle = getAnnouncementThemeStyle(theme, product);
  const visibleRightToasts = rightToasts.slice(0, 3);

  return (
    <div className="pointer-events-none absolute inset-0 z-[58] overflow-hidden select-none">
      {/* Host Kanvas Konfeti Internal 540×640 (di-render di Web Worker OffscreenCanvas) */}
      <div
        ref={confettiHostRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Banner Selebrasi Traktir / Batch Traktir / Pengumuman PA */}
      <div
        className="absolute inset-x-7 transition-all duration-300"
        style={{ top: bannerTop }}
      >
        <AnimatePresence mode="wait">
          {treatBanner ? (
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
                        {isDinapos
                          ? `${treatBanner.count} pelanggan ditraktir lunas`
                          : `${treatBanner.count} kendaraan langsung lolos gate`}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 truncate text-[21px] font-black text-white">
                    {treatBanner.isBatch
                      ? isDinapos
                        ? `Luar biasa ${treatBanner.username}! Semuanya ditraktir hari ini!`
                        : `Luar biasa ${treatBanner.username}! Parkir semuanya LUNAS!`
                      : isDinapos
                        ? `Terima kasih ${treatBanner.username} sudah mentraktir!`
                        : `Terima kasih ${treatBanner.username} sudah mentraktir parkir!`}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : announcementBanner ? (
            <motion.div
              key={announcementBanner.id}
              initial={{ opacity: 0, y: -16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              className={`relative overflow-hidden rounded-2xl border-[3px] px-5 py-3 shadow-[0_14px_34px_rgba(0,0,0,0.62)] ${announceStyle.border} ${announceStyle.bg}`}
              data-announcement-banner="active"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-black/35 text-[24px] shadow">
                  {announceStyle.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${announceStyle.pill}`}
                    >
                      {announceStyle.badge}
                    </span>
                    <span className="flex items-center gap-1 text-[11px] font-bold text-slate-300">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                      Suara Siaran
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-[17px] font-extrabold leading-snug text-white">
                    {announcementBanner.text}
                  </p>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Kolom Notifikasi Kanan Atas: Tip (1–19 coin), Sambutan Follow, & Notifikasi Share (maks 3 slot bergulir cepat ke atas) */}
      <div
        className="absolute right-6 flex w-[400px] flex-col items-end gap-2 transition-[top] duration-200"
        style={{ top: rightStackTop }}
        data-social-toast-container="true"
      >
        <AnimatePresence initial={false}>
          {visibleRightToasts.map((item) => {
            if (item.kind === 'tip') {
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 18, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -20, scale: 0.92, transition: { duration: 0.12, ease: 'easeIn' } }}
                  transition={{
                    duration: 0.18,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="relative flex w-full items-center gap-3 overflow-visible rounded-2xl border-[3px] border-[#FAF50A] bg-[#141A22]/94 px-4 py-2 shadow-[0_10px_24px_rgba(0,0,0,0.6)]"
                  data-tip-toast="true"
                >
                  {/* Koin emas melayang naik (dipicu ulang saat user sama spam tip) */}
                  {[0, 1, 2].map((coinIdx) => (
                    <motion.span
                      key={`${item.pulseKey || item.id}-${coinIdx}`}
                      initial={{ opacity: 0, y: 12, scale: 0.6 }}
                      animate={{
                        opacity: [0, 1, 1, 0],
                        y: [-4, -34 - coinIdx * 9],
                        x: (coinIdx - 1) * 18,
                        scale: [0.7, 1.12, 0.95],
                      }}
                      transition={{
                        duration: 1.05,
                        delay: coinIdx * 0.1,
                        ease: 'easeOut',
                      }}
                      className="pointer-events-none absolute -top-2 right-10 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#92400E] bg-[#FAF50A] text-[13px] font-black text-[#1E242B] shadow-md"
                    >
                      Rp
                    </motion.span>
                  ))}

                  <CharacterAvatar
                    username={item.username}
                    avatarUrl={item.avatarUrl}
                    size={44}
                    showLabel={false}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="shrink-0 rounded-md bg-[#FAF50A] px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#1E242B]">
                        TIP +{item.coins} COIN
                      </span>
                      {item.count > 1 && (
                        <span className="shrink-0 rounded-md bg-amber-500/25 px-1.5 py-0.5 text-[11px] font-black text-[#FAF50A]">
                          ×{item.count}
                        </span>
                      )}
                      <span className="truncate text-[16px] font-black text-white">
                        {item.username}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[12.5px] font-bold text-amber-200">
                      {isDinapos
                        ? 'Terima kasih tipnya! Maju di antrean kasir~'
                        : 'Terima kasih atas tipnya! Tetap di jalur reguler~'}
                    </p>
                  </div>
                </motion.div>
              );
            }

            if (item.kind === 'follow') {
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 18, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -20, scale: 0.92, transition: { duration: 0.12, ease: 'easeIn' } }}
                  transition={{
                    duration: 0.18,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border-[3px] border-[#10B981] bg-gradient-to-r from-[#072B23]/96 via-[#0D3A30]/96 to-[#132934]/96 px-4 py-2 shadow-[0_10px_24px_rgba(0,0,0,0.6)]"
                  data-follow-toast="true"
                >
                  <div className="relative shrink-0">
                    <CharacterAvatar
                      username={item.username}
                      avatarUrl={item.avatarUrl}
                      size={44}
                      showLabel={false}
                    />
                    <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#072B23] bg-[#FAF50A] text-[10px] font-black text-[#1E242B]">
                      +
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#10B981] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#052E24]">
                        ★ MEMBER BARU {product.name.toUpperCase()}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[16px] font-black text-white">
                      Selamat datang, {item.username}!
                    </div>
                    <p className="truncate text-[12px] font-bold text-emerald-200/95">
                      Terima kasih sudah follow {product.name}!
                    </p>
                  </div>
                </motion.div>
              );
            }

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 16, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -18, scale: 0.92, transition: { duration: 0.12, ease: 'easeIn' } }}
                transition={{
                  duration: 0.16,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex max-w-full items-center gap-2.5 rounded-full border-2 border-sky-400/85 bg-[#0F1E30]/94 py-1.5 pl-2.5 pr-4 shadow-[0_10px_24px_rgba(0,0,0,0.56)]"
                data-share-toast="true"
              >
                <CharacterAvatar
                  username={item.username}
                  avatarUrl={item.avatarUrl}
                  size={34}
                  showLabel={false}
                />
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-400/20 text-sky-300">
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor">
                      <path d="M12.2 3.2a.75.75 0 0 1 1.28-.53l4.75 4.75a.75.75 0 0 1 0 1.06l-4.75 4.75a.75.75 0 0 1-1.28-.53v-2.4c-3.5.12-6.1 1.3-7.82 3.63a.75.75 0 0 1-1.35-.48c.28-4.4 2.86-7.65 9.17-8.1V3.2Z" />
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 truncate text-[14px] font-black text-white">
                      <span className="truncate">{item.username}</span>
                      <span className="shrink-0 font-bold text-sky-200">
                        membagikan siaran!
                      </span>
                      {item.count > 1 && (
                        <span className="shrink-0 rounded-full bg-sky-400/25 px-1.5 py-0.5 text-[11px] font-black text-sky-200">
                          ×{item.count}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-bold text-slate-300">
                      Terima kasih sudah share 🙏
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Indikator ringkas bila masih ada notifikasi penonton lain di antrean */}
        {pendingToastCount > 0 && (
          <div
            className="rounded-full border border-white/25 bg-[#121820]/90 px-3 py-0.5 text-[11px] font-extrabold text-slate-200 shadow"
            data-pending-toast-count={pendingToastCount}
          >
            +{pendingToastCount} notifikasi berikutnya
          </div>
        )}
      </div>
    </div>
  );
}

export default memo(EffectOverlay);
