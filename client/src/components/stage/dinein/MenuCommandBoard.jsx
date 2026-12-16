import { memo, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FLOWS } from '@shared/events.js';

/**
 * Branding permanen Dinapos + papan daftar perintah 5 menu dengan nomor permanen,
 * petunjuk "menu lain, ketik nomornya", dan petunjuk takeaway `bungkus`.
 * Mendukung animasi menggulir (roll) per slot saat `menu_rotate` / daftar `menu.visible` berganti.
 */
function MenuCommandBoard({ product, themeConfig, menu, flow, menuRotateSignal = 0 }) {
  const [logoError, setLogoError] = useState(false);
  const [justRotated, setJustRotated] = useState(false);
  const [rollEpoch, setRollEpoch] = useState(0);

  const visibleMenus =
    menu?.visible?.length > 0
      ? menu.visible.slice(0, 5)
      : (themeConfig?.menu || []).slice(0, 5);
  const totalMenus = menu?.total || themeConfig?.menu?.length || 16;
  const landingUrl = product?.landingPageUrl?.trim();
  const isDineIn = flow === FLOWS.DINEIN;

  const menuSignature = visibleMenus.map((item) => item.no).join('-');
  const prevSigRef = useRef(menuSignature);
  const prevSignalRef = useRef(menuRotateSignal);

  useEffect(() => {
    const sigChanged = prevSigRef.current !== menuSignature;
    const signalChanged = prevSignalRef.current !== menuRotateSignal;
    prevSigRef.current = menuSignature;
    prevSignalRef.current = menuRotateSignal;

    if (!sigChanged && !signalChanged) return undefined;

    setRollEpoch((prev) => prev + 1);
    setJustRotated(true);
    const timer = setTimeout(() => setJustRotated(false), 2200);
    return () => clearTimeout(timer);
  }, [menuSignature, menuRotateSignal]);

  return (
    <section
      className="pointer-events-none absolute inset-x-4 bottom-3 z-[42] select-none"
      data-menu-command-board="true"
      data-menu-rotating={justRotated ? 'true' : 'false'}
    >
      <div
        className={`rounded-3xl border-[3px] bg-[#FFFBF2]/96 px-4 py-2.5 shadow-[0_14px_34px_rgba(32,18,10,0.45)] transition-colors duration-300 ${
          justRotated ? 'border-[#FF9100]' : 'border-[#5C3D2E]'
        }`}
      >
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
            {justRotated ? (
              <span className="animate-pulse rounded-full bg-[#FF9100] px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
                ✨ MENU BARU TAMPIL!
              </span>
            ) : (
              <span className="text-[11px] font-bold text-[#7A5643]">
                {landingUrl || 'Solusi Sistem Informasi • Dinapos Live Stage'}
              </span>
            )}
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

        {/* Baris Bawah: 5 Kartu Menu Aktif dengan Nomor Permanen + Animasi Menggulir Saat Rotasi */}
        <div className="grid grid-cols-5 gap-2">
          {visibleMenus.map((item, idx) => (
            <div
              key={`slot-${idx}`}
              className="relative h-[50px] overflow-hidden rounded-2xl border-2 border-[#5C3D2E]/25 bg-[#F3E5D0]/75"
              data-menu-item-no={item.no}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={`${rollEpoch}-${item.no}`}
                  initial={{ y: 46, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -46, opacity: 0 }}
                  transition={{
                    duration: 0.42,
                    delay: idx * 0.055,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="flex h-full w-full items-center gap-2 px-2.5 py-1.5 will-change-transform"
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
                </motion.div>
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default memo(MenuCommandBoard);
