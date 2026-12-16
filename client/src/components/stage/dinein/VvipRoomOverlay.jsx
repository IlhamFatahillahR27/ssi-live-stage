import { memo, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PHASES } from '@shared/events.js';
import ChibiCustomer from './ChibiCustomer.jsx';

const PIP_WIDTH = 344;
const PIP_HEIGHT = 204;
const BG_WIDTH = 640;
const BG_HEIGHT = 480;
const SCALE_X = PIP_WIDTH / BG_WIDTH;
const SCALE_Y = PIP_HEIGHT / BG_HEIGHT;

function resolveVvipWaiterPose(visible, sequence) {
  if (sequence?.type === 'big_spender' && sequence.phase === 'cheering') {
    return 'cheer';
  }
  if (visible.some((e) => e.phase === PHASES.SEATED && !e.served)) {
    return 'serve';
  }
  if (visible.length > 0) {
    return 'serve';
  }
  return 'idle';
}

function resolveVvipGuestPose(entry, sequence) {
  if (sequence?.type === 'big_spender' && sequence.phase === 'cheering') {
    return 'cheer';
  }
  if (entry.phase === PHASES.TO_SEAT || entry.phase === PHASES.EXITING) {
    return 'walk';
  }
  return 'sit';
}

/**
 * Overlay Picture-in-Picture (PiP) Ruang VVIP Truck Cafe di kiri atas Panel Game.
 * Hanya tampil saat ada tamu di `lanes.vvip` (maksimal 2 tamu tampil + "+N menunggu").
 * Tamu VVIP yang membawa `order.mode: 'takeaway'` tetap diperlakukan sebagai dine-in di ruang VVIP.
 */
function VvipRoomOverlay({
  vvipLane,
  themeConfig,
  world,
  maxVisible = 2,
  hasActiveSpotlight = false,
  isFever = false,
  sequence = null,
  chatBubbles = {},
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
  const waiterPose = resolveVvipWaiterPose(visible, sequence);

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

            {/* Pelayan VVIP di sisi kanan gazebo (proporsional dengan tamu VVIP) */}
            <img
              src={`/assets/props/dinapos/staff/waiter-vvip-truck-cafe-${waiterPose}.svg`}
              alt="Pelayan VVIP"
              className={`${
                waiterPose === 'cheer' ? 'animate-chibi-cheer' : 'animate-operator-breath'
              } absolute bottom-0 right-0 z-10 h-[126px] w-[98px] object-contain`}
              decoding="async"
              draggable={false}
            />

            {/* Tamu VVIP (maksimal 2 duduk di sofa hijau-oranye, animasi masuk & keluar) */}
            <AnimatePresence initial={false}>
              {visible.map((entry, idx) => {
                const anchor = vvipAnchors[idx] || vvipAnchors[0];
                const left = Math.round(anchor.x * SCALE_X);
                const top = Math.round(anchor.y * SCALE_Y);
                const isEntering = entry.phase === PHASES.TO_SEAT;
                const isExiting = entry.phase === PHASES.EXITING;
                const guestPose = resolveVvipGuestPose(entry, sequence);

                return (
                  <motion.div
                    key={entry.id}
                    initial={{ x: -30, y: top + 24, opacity: 0, scale: 0.85 }}
                    animate={{
                      x: isExiting ? -42 : isEntering ? left - 26 : left,
                      y: isExiting ? top + 20 : isEntering ? top + 12 : top,
                      opacity: isExiting ? 0.25 : 1,
                      scale: 1,
                    }}
                    exit={{ x: -48, y: top + 24, opacity: 0, scale: 0.85 }}
                    transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                    className="absolute left-0 top-0 z-20 will-change-transform"
                  >
                    <div style={{ transform: 'translate(-50%, -62%)' }}>
                      <ChibiCustomer
                        entry={entry}
                        pose={guestPose}
                        width={66}
                        flip={isExiting ? true : idx === 1}
                        isVvip
                        isMoving={isEntering || isExiting}
                        isEating={entry.phase === PHASES.SEATED && Boolean(entry.served)}
                        showOrderPill={false}
                        showPaidBadge={false}
                        chatBubble={chatBubbles[entry.id] || null}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {/* Sajian menu VVIP di atas meja kopi bundar */}
            {visible.length > 0 && (
              <div className="pointer-events-none absolute bottom-[40px] left-1/2 z-30 flex -translate-x-1/2 items-center gap-2">
                <AnimatePresence>
                  {visible.map((entry) =>
                    entry.served && entry.order && entry.phase !== PHASES.EXITING ? (
                      <motion.div
                        key={`vvip-dish-${entry.id}`}
                        initial={{ opacity: 0, scale: 0.5, y: -10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.6 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 22 }}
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
                      </motion.div>
                    ) : null,
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

export default memo(VvipRoomOverlay);
