import { useState } from 'react';
import { PARIS } from '@shared/products.js';

/**
 * Branding permanen PARIS + SSI + daftar perintah komentar.
 * Ditempatkan di area aman TikTok (Top 15% & sisi kiri-tengah, menjauhi Right 15% dan Bottom 25%).
 */
export default function StageBranding({ setup }) {
  const [parisLogoError, setParisLogoError] = useState(false);
  const [ssiLogoError, setSsiLogoError] = useState(false);

  const themeLabel = PARIS.themes[setup?.theme]?.label || PARIS.themes.ruko.label;
  const gateModeLabel =
    PARIS.gateModes[setup?.gateMode]?.label || PARIS.gateModes.manless.label;
  const landingUrl = PARIS.landingPageUrl?.trim();

  return (
    <header
      className="pointer-events-none absolute left-9 top-9 z-40 flex flex-col gap-3.5"
      style={{ width: 860 }}
    >
      {/* Baris Atas: Logo PARIS + Logo SSI & Landing Page (Top 15% Safe Zone) */}
      <div className="flex items-center justify-between gap-4 rounded-2xl border-2 border-[#FAF50A]/45 bg-[#141A22]/88 px-5 py-3.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)] backdrop-blur-md">
        <div className="flex items-center gap-4">
          {!parisLogoError ? (
            <img
              src={PARIS.logo}
              alt={PARIS.name}
              className="h-14 w-auto object-contain drop-shadow-[0_2px_8px_rgba(250,245,10,0.3)]"
              draggable={false}
              onError={() => setParisLogoError(true)}
            />
          ) : (
            <div className="rounded-xl border-2 border-[#FAF50A] bg-[#1E242B] px-4 py-1.5 text-3xl font-black tracking-widest text-[#FAF50A]">
              {PARIS.name}
            </div>
          )}

          <div className="flex flex-col">
            <span className="text-[15px] font-bold tracking-wide text-slate-200">
              {PARIS.tagline}
            </span>
            <div className="mt-1 flex items-center gap-2">
              <span className="rounded-md bg-[#FAF50A] px-2 py-0.5 text-[12px] font-black uppercase tracking-wider text-[#1E242B]">
                {themeLabel}
              </span>
              <span className="rounded-md border border-slate-500/60 bg-slate-800/90 px-2.5 py-0.5 text-[12px] font-bold text-slate-100">
                {gateModeLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Kartu SSI + Landing Page URL (latar terang agar teks hitam logo SSI terbaca jelas) */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center rounded-xl bg-white/95 px-3.5 py-1.5 shadow-sm">
            {!ssiLogoError ? (
              <img
                src={PARIS.companyLogo}
                alt="Solusi Sistem Informasi"
                className="h-8 w-auto object-contain"
                draggable={false}
                onError={() => setSsiLogoError(true)}
              />
            ) : (
              <span className="text-sm font-black tracking-wide text-[#1E242B]">
                Solusi Sistem Informasi
              </span>
            )}
          </div>
          <span className="text-[12px] font-bold tracking-wide text-[#FAF50A]/90">
            {landingUrl || 'Solusi Sistem Informasi • Live Showcase'}
          </span>
        </div>
      </div>

      {/* Daftar Perintah Komentar Permanen */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#1E242B]/90 px-4 py-2.5 shadow-[0_8px_22px_rgba(0,0,0,0.4)] backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <span className="rounded-lg bg-[#FAF50A]/15 px-2.5 py-1 text-[12px] font-black uppercase tracking-wider text-[#FAF50A]">
            Ketik Komentar
          </span>
          <div className="flex items-center gap-2">
            {PARIS.commands.map((cmd) => (
              <div
                key={cmd.key}
                className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#0F172A]/85 px-3 py-1.5"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#FAF50A] text-[14px] font-black text-[#1E242B]">
                  {cmd.key}
                </span>
                <span className="text-[14px] font-extrabold text-white">
                  {cmd.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-[#F59E0B]/60 bg-[#18181B]/95 px-3 py-1.5">
          <span className="text-[12px] font-black uppercase tracking-wide text-[#FAF50A]">
            Gift {PARIS.rules.coins.vvipMin}+
          </span>
          <span className="text-[12px] font-bold text-amber-200">
            Gate VVIP
          </span>
        </div>
      </div>
    </header>
  );
}
