import { memo, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ChibiCustomer from './ChibiCustomer.jsx';

const PIP_WIDTH = 384;
const PIP_HEIGHT = 228;
const BG_WIDTH = 640;
const BG_HEIGHT = 480;
const SCALE_X = PIP_WIDTH / BG_WIDTH;
const SCALE_Y = PIP_HEIGHT / BG_HEIGHT;

/**
 * Overlay Picture-in-Picture (PiP) Ruang VVIP Truck Cafe di kiri atas Panel Game.
 * Hanya tampil saat ada tamu di `lanes.vvip` (maksimal 2 tamu tampil + "+N menunggu").
 */
function VvipRoomOverlay({
  vvipLane,
  themeConfig,
  world,
  maxVisible = 2,
  hasActiveSpotlight = false,
  isFever = false,
}) {
  const bgUrl = themeConfig?.vvipBackground || '/assets/backgrounds/dinapos/vvip-room-truck-cafe.webp';
  const [bgError, setBgError] = useState(false);

  useEffect(() => {
    setBgError(false);
  }, [bgUrl]);

  const visible = (vvipLane?.visible || []).slice(0, maxVisible);
  const waiting = vvipLane?.waiting || 0;
  const isActive = visible.length > 0 || waiting > 0;
  const topOffset = hasActiveSpotlight ? 162 : isFever ? 68 : 18;
  const vvipAnchors = world.anchors.vvipRoom || [
    { x: 215, y: 276 },
    { x: 425, y: 276 },
  ];

  return (
    <AnimatePresence>
      {isActive && (
        <motion.aside
          key="dinapos-vvip-room"
          initial={{ opacity: 0, y: -20, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -16, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          className="pointer-events-none absolute left-5 z-40 flex flex-col overflow-hidden rounded-3xl border-[4px] border-[#FFBA52] bg-[#0B2314] shadow-[0_20px_48px_rgba(0,0,0,0.72)] transition-[top] duration-300"
          style={{ width: PIP_WIDTH + 8, top: topOffset }}
          data-vvip-room="active"
        >
          {/* Header PiP Ruang VVIP */}
          <div className="flex items-center justify-between border-b-2 border-[#FFBA52]/55 bg-gradient-to-r from-[#093B1F] via-[#12532C] to-[#093B1F] px-4 py-1.5">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#FDE047]" />
              <span className="text-[14px] font-black tracking-wider text-[#FDE047]">
                ★ RUANG VVIP • {themeConfig?.label?.toUpperCase() || 'TRUCK CAFE'}
              </span>
            </div>
            {waiting > 0 && (
              <span className="rounded-full border border-[#FDE047] bg-[#FDE047]/15 px-2.5 py-0.5 text-[12px] font-black text-[#FDE047]">
                +{waiting} menunggu
              </span>
            )}
          </div>

          {/* Viewport Ruang VVIP (640×480) */}
          <div
            className="relative overflow-hidden bg-[#1D2D21]"
            style={{ width: PIP_WIDTH, height: PIP_HEIGHT }}
          >
            {!bgError && (
              <img
                src={bgUrl}
                alt="Ruang VVIP Truck Cafe"
                className="h-full w-full object-cover"
                draggable={false}
                onError={() => setBgError(true)}
              />
            )}

            {/* Pelayan VVIP di sisi kanan gazebo */}
            <img
              src="/assets/props/dinapos/staff/waiter-vvip-truck-cafe-serve.svg"
              alt="Pelayan VVIP"
              className="animate-operator-breath absolute bottom-1.5 right-1.5 z-10 h-[96px] w-[76px] object-contain"
              decoding="async"
              draggable={false}
            />

            {/* Tamu VVIP (maksimal 2 duduk di sofa hijau-oranye) */}
            {visible.map((entry, idx) => {
              const anchor = vvipAnchors[idx] || vvipAnchors[0];
              const left = Math.round(anchor.x * SCALE_X);
              const top = Math.round(anchor.y * SCALE_Y);

              return (
                <div
                  key={entry.id}
                  className="absolute z-20"
                  style={{
                    left,
                    top,
                    transform: 'translate(-50%, -62%)',
                  }}
                >
                  <ChibiCustomer
                    entry={entry}
                    pose="sit"
                    width={66}
                    flip={idx === 1}
                    isVvip
                    showOrderPill={false}
                    showPaidBadge={false}
                  />
                </div>
              );
            })}

            {/* Sajian menu VVIP di atas meja kopi bundar */}
            {visible.length > 0 && (
              <div className="pointer-events-none absolute bottom-[40px] left-1/2 z-30 flex -translate-x-1/2 items-center gap-2">
                {visible.map((entry) =>
                  entry.served && entry.order ? (
                    <div
                      key={`vvip-dish-${entry.id}`}
                      className="flex items-center gap-1 rounded-full border-2 border-[#5C3D2E] bg-[#FFFBF2]/95 px-2 py-0.5 shadow"
                    >
                      <img
                        src={`/assets/props/dinapos/menu/${entry.order.asset}.svg`}
                        alt={entry.order.name}
                        className="h-5 w-5 object-contain"
                        draggable={false}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                      <span className="max-w-[72px] truncate text-[10px] font-black text-[#5C3D2E]">
                        {entry.order.name}
                      </span>
                    </div>
                  ) : null,
                )}
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

export default memo(VvipRoomOverlay);
