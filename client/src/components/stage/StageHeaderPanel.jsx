import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FLOWS, THEMES } from '@shared/events.js';
import FeverProgressBar from './FeverProgressBar.jsx';
import { useProduct } from './useProduct.js';

/**
 * Panel Heading & Branding Terpisah (`/stage?panel=header`).
 * Mengisi 100% ukuran jendela browser tanpa scrollbar agar bisa dipasang sebagai panel tersendiri
 * di bagian atas TikTok LIVE Studio. Tidak memutar audio.
 * Mendukung PARIS dan Dinapos (logo, label tema, daftar perintah / 5 menu, progres like & Happy Hour).
 */
export default function StageHeaderPanel({ state }) {
  const { product, themeId, themeConfig, flow, isDinapos } = useProduct(state);
  const [brandLogoError, setBrandLogoError] = useState(false);
  const [ssiLogoError, setSsiLogoError] = useState(false);

  useEffect(() => {
    setBrandLogoError(false);
  }, [product.logo]);

  const setup = state?.setup || {};
  const fever = state?.fever || {
    active: false,
    likes: 0,
    target: product.rules?.likeTarget || 500,
  };

  const themeLabel = themeConfig?.label || '';
  const landingUrl = product.landingPageUrl?.trim();
  const isCalmTheme = themeId === THEMES.RUMAH_SAKIT;

  if (isDinapos) {
    const visibleMenus =
      state?.menu?.visible?.length > 0
        ? state.menu.visible.slice(0, 5)
        : (themeConfig?.menu || []).slice(0, 5);
    const totalMenus = state?.menu?.total || themeConfig?.menu?.length || 16;
    const isDineIn = flow === FLOWS.DINEIN;

    return (
      <main
        className="flex h-screen w-screen flex-col justify-start gap-2.5 overflow-hidden bg-gradient-to-br from-[#082E18] via-[#0C3F22] to-[#072413] p-3.5 text-white select-none"
        data-header-product="dinapos"
        data-header-theme={themeId}
      >
        {/* Baris 1: Logo Dinapos + Info Tema + Logo SSI & Landing Page */}
        <header className="flex items-center justify-between gap-4 rounded-2xl border-2 border-[#FF9100]/70 bg-[#092916]/92 px-5 py-3 shadow-[0_10px_28px_rgba(0,0,0,0.45)]">
          <div className="flex items-center gap-4">
            <div className="flex items-center rounded-xl bg-[#FFFBF2] px-3.5 py-1.5 shadow-md">
              {!brandLogoError ? (
                <img
                  src={product.logo}
                  alt={product.name}
                  className="h-12 w-auto object-contain lg:h-14"
                  draggable={false}
                  onError={() => setBrandLogoError(true)}
                />
              ) : (
                <span className="text-2xl font-black tracking-widest text-[#0E9347]">
                  {product.name.toUpperCase()}
                </span>
              )}
            </div>

            <div className="flex flex-col">
              <span className="text-base font-extrabold tracking-wide text-[#FFFBF2] lg:text-xl">
                {product.tagline}
              </span>
              <div className="mt-1 flex items-center gap-2">
                <span className="rounded-md bg-[#FF9100] px-2.5 py-0.5 text-xs font-black uppercase tracking-wider text-[#FFFBF2]">
                  Tema: {themeLabel}
                </span>
                <span className="rounded-md border border-[#D1FAE5]/35 bg-[#0E9347]/45 px-2.5 py-0.5 text-xs font-bold text-[#D1FAE5]">
                  {isDineIn ? 'Dine-In & Takeaway' : 'Kasir Express'}
                </span>
              </div>
            </div>
          </div>

          {/* Kartu Logo SSI + Link Landing Page */}
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex items-center rounded-xl bg-white/96 px-3.5 py-1.5 shadow-md">
              {!ssiLogoError ? (
                <img
                  src={product.companyLogo}
                  alt="Solusi Sistem Informasi"
                  className="h-9 w-auto object-contain lg:h-10"
                  draggable={false}
                  onError={() => setSsiLogoError(true)}
                />
              ) : (
                <span className="text-sm font-black tracking-wide text-[#1E242B]">
                  Solusi Sistem Informasi
                </span>
              )}
            </div>
            <span className="text-xs font-extrabold tracking-wide text-[#FFBA52]">
              {landingUrl || 'Solusi Sistem Informasi • Live Interactive Stage'}
            </span>
          </div>
        </header>

        {/* Baris 2: Daftar 5 Menu Tampil (nomor permanen) + petunjuk bungkus & gift */}
        <section className="flex flex-col gap-1.5 rounded-2xl border border-[#D1FAE5]/20 bg-[#0A301B]/92 px-4 py-2.5 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-lg bg-[#FF9100]/20 px-2.5 py-1 text-xs font-black uppercase tracking-wider text-[#FFBA52]">
                Menu (1–{totalMenus})
              </span>
              {visibleMenus.map((item, idx) => (
                <div
                  key={`hdr-slot-${idx}`}
                  className="relative h-[34px] overflow-hidden rounded-xl border border-[#D1FAE5]/25 bg-[#072112]"
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div
                      key={item.no}
                      initial={{ y: 30, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -30, opacity: 0 }}
                      transition={{ duration: 0.36, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
                      className="flex h-full items-center gap-1.5 px-2.5 py-1"
                    >
                      <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-[#0E9347] px-1 text-xs font-black text-[#FFFBF2]">
                        {item.no}
                      </span>
                      <img
                        src={`/assets/props/dinapos/menu/${item.asset}.svg`}
                        alt=""
                        className="h-5 w-5 shrink-0 object-contain"
                        draggable={false}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                      <span className="text-xs font-extrabold text-[#FFFBF2] lg:text-sm">
                        {item.name}
                      </span>
                    </motion.div>
                  </AnimatePresence>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-xl border border-[#FFBA52]/70 bg-[#2B1D06] px-2.5 py-1">
                <span className="text-xs font-black text-[#FFBA52]">
                  Gift {product.rules.coins.vvipMin}+
                </span>
                <span className="text-xs font-bold text-amber-100">VVIP</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-xl border border-emerald-400/60 bg-emerald-950/80 px-2.5 py-1">
                <span className="text-xs font-black text-emerald-300">
                  Gift {product.rules.coins.batchMin}+
                </span>
                <span className="text-xs font-bold text-emerald-100">Traktir Semua!</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#D1FAE5]/90">
            <span>Menu lain tetap bisa dipesan: ketik nomornya (1–{totalMenus})</span>
            {isDineIn && (
              <span className="text-[#FFBA52]">
                Tambah <strong className="rounded bg-[#FF9100]/25 px-1.5 py-0.5 text-white">bungkus</strong> untuk takeaway (mis. 13 bungkus)
              </span>
            )}
          </div>
        </section>

        {/* Baris 3: Progress Bar Fever Mode (Happy Hour) */}
        <FeverProgressBar
          product={product}
          fever={fever}
          variant="header"
          isCalmTheme={false}
        />
      </main>
    );
  }

  // ==================== PARIS PANEL HEADER (identik 100% dengan PARIS v1) ====================
  const gateModeLabel =
    product.gateModes?.[setup.gateMode]?.label || product.gateModes?.manless?.label || '';

  return (
    <main
      className="flex h-screen w-screen flex-col justify-start gap-2.5 overflow-hidden bg-gradient-to-br from-[#0F1722] via-[#17202C] to-[#0D131B] p-3.5 text-white select-none"
      data-header-product="paris"
      data-header-theme={themeId}
    >
      {/* Baris 1: Logo PARIS + Info Tema/Mode + Logo SSI & Landing Page */}
      <header className="flex items-center justify-between gap-4 rounded-2xl border-2 border-[#FAF50A]/55 bg-[#121820]/90 px-5 py-3 shadow-[0_10px_28px_rgba(0,0,0,0.45)]">
        <div className="flex items-center gap-4">
          {!brandLogoError ? (
            <img
              src={product.logo}
              alt={product.name}
              className="h-14 w-auto object-contain drop-shadow-[0_3px_10px_rgba(250,245,10,0.35)] lg:h-16"
              draggable={false}
              onError={() => setBrandLogoError(true)}
            />
          ) : (
            <div className="rounded-xl border-2 border-[#FAF50A] bg-[#1E242B] px-4 py-1.5 text-3xl font-black tracking-widest text-[#FAF50A]">
              {product.name}
            </div>
          )}

          <div className="flex flex-col">
            <span className="text-base font-extrabold tracking-wide text-slate-100 lg:text-xl">
              {product.tagline}
            </span>
            <div className="mt-1 flex items-center gap-2">
              <span className="rounded-md bg-[#FAF50A] px-2.5 py-0.5 text-xs font-black uppercase tracking-wider text-[#1E242B]">
                Tema: {themeLabel}
              </span>
              {gateModeLabel && (
                <span className="rounded-md border border-slate-500/70 bg-slate-800/90 px-2.5 py-0.5 text-xs font-bold text-slate-100">
                  {gateModeLabel}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Kartu Logo SSI + Link Landing Page */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center rounded-xl bg-white/96 px-3.5 py-1.5 shadow-md">
            {!ssiLogoError ? (
              <img
                src={product.companyLogo}
                alt="Solusi Sistem Informasi"
                className="h-9 w-auto object-contain lg:h-10"
                draggable={false}
                onError={() => setSsiLogoError(true)}
              />
            ) : (
              <span className="text-sm font-black tracking-wide text-[#1E242B]">
                Solusi Sistem Informasi
              </span>
            )}
          </div>
          <span className="text-xs font-extrabold tracking-wide text-[#FAF50A]">
            {landingUrl || 'Solusi Sistem Informasi • Live Interactive Stage'}
          </span>
        </div>
      </header>

      {/* Baris 2: Daftar Perintah Komentar & Gift (1 baris rapat & terbaca jelas) */}
      <section className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-[#1B232D]/92 px-4 py-2.5 shadow-lg">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-[#FAF50A]/15 px-2.5 py-1 text-xs font-black uppercase tracking-wider text-[#FAF50A]">
            Ketik
          </span>
          {(product.commands || []).map((cmd) => (
            <div
              key={cmd.key}
              className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#0F1620] px-3 py-1.5"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#FAF50A] text-base font-black text-[#1E242B]">
                {cmd.key}
              </span>
              <span className="text-sm font-extrabold text-white lg:text-base">
                {cmd.label}
              </span>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#F59E0B]/75 bg-[#18181B] px-3 py-1.5">
            <span className="text-xs font-black uppercase tracking-wide text-[#FAF50A] lg:text-sm">
              Gift {product.rules.coins.vvipMin}+
            </span>
            <span className="text-xs font-bold text-amber-200 lg:text-sm">
              VVIP
            </span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-400/60 bg-emerald-950/80 px-3 py-1.5">
            <span className="text-xs font-black uppercase tracking-wide text-emerald-300 lg:text-sm">
              Gift {product.rules.coins.batchMin}+
            </span>
            <span className="text-xs font-bold text-emerald-100 lg:text-sm">
              Traktir Semua!
            </span>
          </div>
        </div>
      </section>

      {/* Baris 3: Progress Bar Fever Mode (Palang Kilat) */}
      <FeverProgressBar
        product={product}
        fever={fever}
        variant="header"
        isCalmTheme={isCalmTheme}
      />
    </main>
  );
}
