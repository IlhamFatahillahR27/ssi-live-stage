import { useState } from 'react';
import { PARIS } from '@shared/products.js';

/**
 * Panel Heading & Branding Terpisah (`/stage?panel=header`).
 * Mengisi 100% ukuran jendela browser tanpa scrollbar agar bisa dipasang sebagai panel tersendiri
 * di bagian atas TikTok LIVE Studio. Tidak memutar audio.
 */
export default function StageHeaderPanel({ state }) {
  const [parisLogoError, setParisLogoError] = useState(false);
  const [ssiLogoError, setSsiLogoError] = useState(false);

  const setup = state?.setup || {};
  const fever = state?.fever || {
    active: false,
    likes: 0,
    target: PARIS.rules.likeTarget,
  };

  const themeLabel = PARIS.themes[setup.theme]?.label || PARIS.themes.ruko.label;
  const gateModeLabel =
    PARIS.gateModes[setup.gateMode]?.label || PARIS.gateModes.manless.label;
  const landingUrl = PARIS.landingPageUrl?.trim();

  const targetLikes = Math.max(1, fever.target || PARIS.rules.likeTarget);
  const progressPct = fever.active
    ? 100
    : Math.min(100, Math.round(((fever.likes || 0) / targetLikes) * 100));

  return (
    <main className="flex h-screen w-screen flex-col justify-between gap-2.5 overflow-hidden bg-gradient-to-br from-[#0F1722] via-[#17202C] to-[#0D131B] p-3.5 text-white select-none">
      {/* Baris 1: Logo PARIS + Info Tema/Mode + Logo SSI & Landing Page */}
      <header className="flex items-center justify-between gap-4 rounded-2xl border-2 border-[#FAF50A]/55 bg-[#121820]/90 px-5 py-3 shadow-[0_10px_28px_rgba(0,0,0,0.45)]">
        <div className="flex items-center gap-4">
          {!parisLogoError ? (
            <img
              src={PARIS.logo}
              alt={PARIS.name}
              className="h-14 w-auto object-contain drop-shadow-[0_3px_10px_rgba(250,245,10,0.35)] lg:h-16"
              draggable={false}
              onError={() => setParisLogoError(true)}
            />
          ) : (
            <div className="rounded-xl border-2 border-[#FAF50A] bg-[#1E242B] px-4 py-1.5 text-3xl font-black tracking-widest text-[#FAF50A]">
              {PARIS.name}
            </div>
          )}

          <div className="flex flex-col">
            <span className="text-base font-extrabold tracking-wide text-slate-100 lg:text-xl">
              {PARIS.tagline}
            </span>
            <div className="mt-1 flex items-center gap-2">
              <span className="rounded-md bg-[#FAF50A] px-2.5 py-0.5 text-xs font-black uppercase tracking-wider text-[#1E242B]">
                Tema: {themeLabel}
              </span>
              <span className="rounded-md border border-slate-500/70 bg-slate-800/90 px-2.5 py-0.5 text-xs font-bold text-slate-100">
                {gateModeLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Kartu Logo SSI + Link Landing Page */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center rounded-xl bg-white/96 px-3.5 py-1.5 shadow-md">
            {!ssiLogoError ? (
              <img
                src={PARIS.companyLogo}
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
          {PARIS.commands.map((cmd) => (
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
              Gift {PARIS.rules.coins.vvipMin}+
            </span>
            <span className="text-xs font-bold text-amber-200 lg:text-sm">
              VVIP
            </span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-400/60 bg-emerald-950/80 px-3 py-1.5">
            <span className="text-xs font-black uppercase tracking-wide text-emerald-300 lg:text-sm">
              Gift {PARIS.rules.coins.batchMin}+
            </span>
            <span className="text-xs font-bold text-emerald-100 lg:text-sm">
              Traktir Semua!
            </span>
          </div>
        </div>
      </section>

      {/* Baris 3: Progress Bar Fever Mode (Palang Kilat) */}
      <section className="rounded-2xl border border-white/15 bg-[#121820]/92 px-5 py-2.5 shadow-inner">
        <div className="mb-1.5 flex items-center justify-between text-xs font-black uppercase tracking-wider">
          <span className={fever.active ? 'text-[#FAF50A]' : 'text-slate-300'}>
            {fever.active
              ? '⚡ PALANG KILAT AKTIF! SEMUA JALUR SUPER CEPAT'
              : '⚡ TAP LIKE UNTUK AKTIFKAN PALANG KILAT'}
          </span>
          <span className="text-[#FAF50A]">
            {fever.likes || 0} / {targetLikes} LIKE
          </span>
        </div>
        <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-800 p-0.5">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              fever.active
                ? 'bg-gradient-to-r from-[#FAF50A] via-[#F59E0B] to-[#10B981]'
                : 'bg-gradient-to-r from-[#F59E0B] to-[#FAF50A]'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </section>
    </main>
  );
}
