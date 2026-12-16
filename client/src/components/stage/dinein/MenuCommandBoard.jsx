import { memo, useState } from 'react';
import { FLOWS } from '@shared/events.js';

/**
 * Branding permanen Dinapos + papan daftar perintah 5 menu dengan nomor permanen,
 * petunjuk "menu lain, ketik nomornya", dan petunjuk takeaway `bungkus`.
 */
function MenuCommandBoard({ product, themeConfig, menu, flow }) {
  const [logoError, setLogoError] = useState(false);

  const visibleMenus =
    menu?.visible?.length > 0
      ? menu.visible.slice(0, 5)
      : (themeConfig?.menu || []).slice(0, 5);
  const totalMenus = menu?.total || themeConfig?.menu?.length || 16;
  const landingUrl = product?.landingPageUrl?.trim();
  const isDineIn = flow === FLOWS.DINEIN;

  return (
    <section
      className="pointer-events-none absolute inset-x-4 bottom-3 z-[42] select-none"
      data-menu-command-board="true"
    >
      <div className="rounded-3xl border-[3px] border-[#5C3D2E] bg-[#FFFBF2]/96 px-4 py-2.5 shadow-[0_14px_34px_rgba(32,18,10,0.45)]">
        {/* Baris Atas: Logo Dinapos + Info Link Landing Page + Petunjuk Bungkus */}
        <div className="mb-2 flex items-center justify-between gap-3 border-b border-[#5C3D2E]/15 pb-1.5">
          <div className="flex items-center gap-2.5">
            {!logoError ? (
              <img
                src={product?.logo || '/assets/logos/dinapos.png'}
                alt={product?.name || 'Dinapos'}
                className="h-7 w-auto object-contain"
                draggable={false}
                onError={() => setLogoError(true)}
              />
            ) : (
              <span className="rounded-lg bg-[#0E9347] px-2.5 py-0.5 text-[14px] font-black tracking-wider text-white">
                {product?.name || 'DINAPOS'}
              </span>
            )}
            <span className="rounded-full bg-[#D1FAE5] px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#096B33]">
              {themeConfig?.label || 'Truck Cafe'}
            </span>
            <span className="text-[11px] font-bold text-[#7A5643]">
              {landingUrl || 'Solusi Sistem Informasi • Dinapos Live Stage'}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-extrabold">
            <span className="text-[#5C3D2E]">
              Menu lain (1–{totalMenus}): ketik nomornya
            </span>
            {isDineIn && (
              <span className="rounded-full bg-[#FF9100] px-2.5 py-0.5 text-[11px] font-black text-white shadow-sm">
                + bungkus = takeaway
              </span>
            )}
          </div>
        </div>

        {/* Baris Bawah: 5 Kartu Menu Aktif dengan Nomor Permanen + Ikon */}
        <div className="grid grid-cols-5 gap-2">
          {visibleMenus.map((item) => (
            <div
              key={item.no}
              className="flex items-center gap-2 rounded-2xl border-2 border-[#5C3D2E]/25 bg-[#F3E5D0]/75 px-2.5 py-1.5"
              data-menu-item-no={item.no}
            >
              <span className="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-xl bg-[#0E9347] px-1.5 text-[15px] font-black text-[#FFFBF2] shadow-sm">
                {item.no}
              </span>
              <img
                src={`/assets/props/dinapos/menu/${item.asset}.svg`}
                alt={item.name}
                className="h-8 w-8 shrink-0 object-contain"
                decoding="async"
                draggable={false}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-[13px] font-black text-[#3B251B]">
                  {item.name}
                </div>
                <div className="text-[10px] font-bold text-[#7A5643]">{item.category}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default memo(MenuCommandBoard);
