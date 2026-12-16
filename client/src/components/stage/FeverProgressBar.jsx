import { useEffect, useState } from 'react';
import { PRODUCT_IDS } from '@shared/events.js';
import { DEFAULT_PRODUCT_ID, getProduct } from '@shared/products.js';

function getRemainingMs(endsAt, now) {
  if (!endsAt || typeof endsAt !== 'number') return 0;
  return Math.max(0, endsAt - now);
}

/**
 * Progress bar Like -> Fever Mode (Palang Kilat) dengan hitung mundur aktif.
 * - `variant="header"`: tampilan penuh untuk Panel Header (`/stage?panel=header`).
 * - `variant="compact"`: tampilan ringkas untuk Panel Game (`/stage`).
 */
export default function FeverProgressBar({
  product = getProduct(DEFAULT_PRODUCT_ID),
  fever,
  variant = 'header',
  isCalmTheme = false,
  className = '',
}) {
  const isDinapos = product?.id === PRODUCT_IDS.DINAPOS;
  const feverLabel = (product?.rules?.fever?.label || 'Palang Kilat').toUpperCase();
  const active = Boolean(fever?.active);
  const likes = Math.max(0, Number(fever?.likes) || 0);
  const target = Math.max(1, Number(fever?.target) || product?.rules?.likeTarget || 500);
  const endsAt = typeof fever?.endsAt === 'number' ? fever.endsAt : null;
  const feverDurationMs = product?.rules?.fever?.durationMs || 20000;

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active || !endsAt) return undefined;
    setNow(Date.now());
    const id = setInterval(() => {
      setNow(Date.now());
    }, 200);
    return () => clearInterval(id);
  }, [active, endsAt]);

  const remainingMs = active ? getRemainingMs(endsAt, now) : 0;
  const remainingSec = active && endsAt ? Math.max(1, Math.ceil(remainingMs / 1000)) : null;

  const likeProgressPct = Math.min(100, Math.round((likes / target) * 100));
  const feverTimePct =
    active && endsAt
      ? Math.max(4, Math.min(100, Math.round((remainingMs / feverDurationMs) * 100)))
      : 100;
  const barWidthPct = active ? feverTimePct : likeProgressPct;
  const isAlmostReady = !active && likeProgressPct >= 80;

  if (variant === 'compact') {
    return (
      <div
        className={`pointer-events-none select-none overflow-hidden rounded-2xl border-2 px-3.5 py-2 shadow-[0_10px_26px_rgba(0,0,0,0.62)] transition-colors duration-300 ${
          active
            ? isCalmTheme
              ? 'border-teal-300/90 bg-[#0D232A]/95'
              : 'animate-fever-pulse border-[#FAF50A] bg-gradient-to-r from-[#221A05]/96 via-[#181D26]/96 to-[#0D231C]/96'
            : 'border-white/20 bg-[#121820]/94'
        } ${className}`}
        data-fever-bar="compact"
        data-fever-active={active ? 'true' : 'false'}
      >
        <div className="mb-1 flex items-center justify-between gap-3 text-[12px] font-black uppercase tracking-wider">
          <span
            className={
              active
                ? isCalmTheme
                  ? 'text-teal-200'
                  : 'text-[#FAF50A]'
                : 'text-slate-200'
            }
          >
            {active ? `⚡ ${feverLabel} AKTIF` : `⚡ ${feverLabel}`}
          </span>
          <span className={active ? 'text-white' : isDinapos ? 'text-[#FFBA52]' : 'text-[#FAF50A]'}>
            {active
              ? remainingSec !== null
                ? `${remainingSec} dtk`
                : 'SUPER CEPAT'
              : `${likes.toLocaleString('id-ID')} / ${target.toLocaleString('id-ID')}`}
          </span>
        </div>

        <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-800/95 p-[2px]">
          <div
            className={`relative h-full w-full origin-left overflow-hidden rounded-full transition-transform duration-200 ${
              active
                ? isCalmTheme
                  ? 'bg-gradient-to-r from-teal-400 via-[#FAF50A] to-emerald-400'
                  : isDinapos
                    ? 'bg-gradient-to-r from-[#FF9100] via-[#FDE047] to-[#0E9347]'
                    : 'bg-gradient-to-r from-[#FAF50A] via-[#F59E0B] to-[#10B981]'
                : isDinapos
                  ? 'bg-gradient-to-r from-[#0E9347] to-[#FF9100]'
                  : 'bg-gradient-to-r from-[#F59E0B] to-[#FAF50A]'
            }`}
            style={{ transform: `scaleX(${barWidthPct / 100})` }}
          >
            {(active || isAlmostReady) && (
              <div className="animate-fever-shimmer absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-24deg] bg-gradient-to-r from-transparent via-white/60 to-transparent" />
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border-2 px-5 py-2.5 shadow-inner transition-colors duration-300 ${
        active
          ? isCalmTheme
            ? 'border-teal-300/85 bg-gradient-to-r from-[#0E242B]/96 via-[#132C33]/96 to-[#0E242B]/96'
            : 'animate-fever-pulse border-[#FAF50A] bg-gradient-to-r from-[#231B05]/96 via-[#1A2029]/96 to-[#0F241D]/96'
          : isAlmostReady
            ? 'border-[#FAF50A]/70 bg-[#151D27]/94'
            : 'border-white/15 bg-[#121820]/92'
      } ${className}`}
      data-fever-bar="header"
      data-fever-active={active ? 'true' : 'false'}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-black uppercase tracking-wider">
        <span
          className={`flex items-center gap-1.5 ${
            active
              ? isCalmTheme
                ? 'text-teal-200'
                : 'text-[#FAF50A]'
              : isAlmostReady
                ? 'text-[#FAF50A]'
                : 'text-slate-300'
          }`}
        >
          <span className={active ? 'inline-block animate-bounce' : ''}>⚡</span>
          <span>
            {active
              ? isDinapos
                ? `${feverLabel} AKTIF! LAYANAN & DAPUR SUPER CEPAT`
                : `${feverLabel} AKTIF! SEMUA JALUR SUPER CEPAT`
              : isAlmostReady
                ? `SEDIKIT LAGI! TAP LIKE UNTUK ${feverLabel}`
                : `TAP LIKE UNTUK AKTIFKAN ${feverLabel}`}
          </span>
        </span>

        <div className="flex shrink-0 items-center gap-2">
          {active && remainingSec !== null && (
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-black shadow ${
                isDinapos ? 'bg-[#FF9100] text-[#FFFBF2]' : 'bg-[#FAF50A] text-[#1E242B]'
              }`}
            >
              SISA {remainingSec} DTK
            </span>
          )}
          <span className={isDinapos ? 'text-[#FFBA52]' : 'text-[#FAF50A]'}>
            {likes.toLocaleString('id-ID')} / {target.toLocaleString('id-ID')} LIKE
          </span>
        </div>
      </div>

      <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-slate-800 p-0.5">
        <div
          className={`relative h-full w-full origin-left overflow-hidden rounded-full transition-transform duration-200 ${
            active
              ? isCalmTheme
                ? 'bg-gradient-to-r from-teal-400 via-[#FAF50A] to-emerald-400'
                : isDinapos
                  ? 'bg-gradient-to-r from-[#FF9100] via-[#FDE047] to-[#0E9347]'
                  : 'bg-gradient-to-r from-[#FAF50A] via-[#F59E0B] to-[#10B981]'
              : isDinapos
                ? 'bg-gradient-to-r from-[#0E9347] to-[#FF9100]'
                : 'bg-gradient-to-r from-[#F59E0B] to-[#FAF50A]'
          }`}
          style={{ transform: `scaleX(${barWidthPct / 100})` }}
        >
          {(active || isAlmostReady) && (
            <div className="animate-fever-shimmer absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-24deg] bg-gradient-to-r from-transparent via-white/65 to-transparent" />
          )}
        </div>
      </div>
    </section>
  );
}
