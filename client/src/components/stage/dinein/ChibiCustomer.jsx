import { memo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ORDER_MODES } from '@shared/events.js';
import CharacterAvatar from '../CharacterAvatar.jsx';

// Koordinat slot kepala mengikuti spesifikasi chibi viewBox="0 0 120 140".
const CHIBI_VIEWBOX = { width: 120, height: 140, headCx: 60, headCy: 40, headR: 31 };

function resolveLookCode(look, seed) {
  const num = Number(look);
  if (Number.isInteger(num) && num >= 1 && num <= 6) {
    return String(num).padStart(2, '0');
  }
  const str = String(seed || 'guest');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return String((hash % 6) + 1).padStart(2, '0');
}

/**
 * Karakter chibi pelanggan Dinapos:
 * - Badan SVG tanpa kepala sesuai `entry.look` (1–6) dan `pose` (`idle`, `walk`, `sit`, `cheer`, `carry`).
 * - Slot kepala diisi `CharacterAvatar` (foto profil bulat / fallback inisial / kepala kartun NPC + lencana BOT).
 * - Mendukung animasi pose (`walk`, `cheer`, `eating`), kantong takeaway, stempel DITRAKTIR,
 *   lencana salip (`overtakePositions`), dan bubble komentar avatar (`chatBubble`).
 */
function ChibiCustomer({
  entry,
  pose = 'idle',
  width = 88,
  flip = false,
  isVvip = false,
  isMoving = false,
  isEating = false,
  showTakeawayBag = false,
  showOrderPill = true,
  showPaidBadge = true,
  justTreated = false,
  overtakePositions = 0,
  chatBubble = null,
  isHighlighted = false,
  className = '',
}) {
  if (!entry) return null;

  const lookCode = resolveLookCode(entry.look, entry.userId || entry.username);
  const bodySrc = `/assets/chibi/body-${lookCode}-${pose}.svg`;
  const height = Math.round((CHIBI_VIEWBOX.height / CHIBI_VIEWBOX.width) * width);

  const avatarSize = Math.round(((CHIBI_VIEWBOX.headR * 2) / CHIBI_VIEWBOX.width) * width);
  const avatarLeft = Math.round(
    ((CHIBI_VIEWBOX.headCx - CHIBI_VIEWBOX.headR) / CHIBI_VIEWBOX.width) * width,
  );
  const avatarTop = Math.round(
    ((CHIBI_VIEWBOX.headCy - CHIBI_VIEWBOX.headR) / CHIBI_VIEWBOX.height) * height,
  );

  const order = entry.order || null;
  const isTakeaway = order?.mode === ORDER_MODES.TAKEAWAY;
  const isPaid = Boolean(entry.paid || justTreated);
  const isQueueLarge = width >= 180;
  const isLarge = width >= 110;

  const motionAnimClass =
    pose === 'cheer'
      ? 'animate-chibi-cheer'
      : pose === 'walk' || isMoving
        ? 'animate-chibi-walk'
        : isEating
          ? 'animate-chibi-eat'
          : '';

  return (
    <div
      className={`relative inline-flex flex-col items-center select-none ${className}`}
      data-customer-id={entry.id}
      data-customer-phase={entry.phase}
      data-customer-look={lookCode}
      data-customer-pose={pose}
    >
      {/* Bubble Komentar Avatar (muncul dari effect `chat_bubble` bila tidak sedang memakai kartu highlight besar) */}
      <AnimatePresence>
        {chatBubble && !isHighlighted && (
          <motion.div
            key={chatBubble.id}
            initial={{ opacity: 0, y: 10, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.88 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-1.5 -translate-x-1/2"
            data-avatar-chat-bubble={entry.id}
          >
            <div className="relative max-w-[204px] rounded-2xl border-[2.5px] border-[#5C3D2E] bg-[#FFFBF2]/98 px-3 py-1.5 text-center text-[13px] font-black leading-tight text-[#3B251B] shadow-[0_8px_18px_rgba(32,18,10,0.42)]">
              <span className="line-clamp-2 break-words">{chatBubble.text}</span>
              <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b-[2.5px] border-r-[2.5px] border-[#5C3D2E] bg-[#FFFBF2]" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lencana Salip (overtake) melompat di atas kepala */}
      <AnimatePresence>
        {overtakePositions > 0 && (
          <motion.div
            key={`ov-badge-${overtakePositions}`}
            initial={{ opacity: 0, y: 14, scale: 0.7 }}
            animate={{ opacity: 1, y: -4, scale: 1.06 }}
            exit={{ opacity: 0, y: -16, scale: 0.85 }}
            transition={{ type: 'spring', stiffness: 440, damping: 20 }}
            className="pointer-events-none absolute -top-8 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#5C3D2E] bg-gradient-to-r from-[#FDE047] via-[#FF9100] to-[#F59E0B] px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#3B251B] shadow-lg"
            data-overtake-badge={overtakePositions}
          >
            ⚡ SALIP +{overtakePositions}!
          </motion.div>
        )}
      </AnimatePresence>

      {/* Label Username, Stempel DITRAKTIR/LUNAS, & BOT badge di atas kepala */}
      <div className="pointer-events-none mb-0.5 flex flex-col items-center gap-0.5">
        {showPaidBadge && isPaid && !isVvip && (
          <span
            className={`rounded-full border border-[#FFFBF2] bg-gradient-to-r from-[#0E9347] to-[#FF9100] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow ${
              justTreated ? 'animate-treat-pop' : ''
            }`}
            data-paid-stamp={justTreated ? 'ditraktir' : 'lunas'}
          >
            {justTreated ? '✨ DITRAKTIR!' : '✓ LUNAS'}
          </span>
        )}
        <div
          className={`flex items-center gap-1 whitespace-nowrap rounded-full font-black leading-tight shadow-md ${
            isQueueLarge
              ? 'border-[2.5px] px-3 py-0.5 text-[15px]'
              : isLarge
                ? 'border-[2px] px-3 py-0.5 text-[14px]'
                : 'border px-2.5 py-0.5 text-[11px]'
          } ${
            isVvip
              ? 'border-[#FDE047] bg-[#1C1606]/95 text-[#FDE047]'
              : entry.isNpc
                ? 'border-sky-300/90 bg-[#0D2130]/95 text-sky-100'
                : 'border-[#5C3D2E] bg-[#FFFBF2]/98 text-[#2C1A11]'
          }`}
          style={{ maxWidth: isQueueLarge ? 168 : isLarge ? 156 : 108 }}
        >
          <span className="truncate">{entry.username}</span>
          {entry.isNpc && (
            <span className="shrink-0 rounded bg-sky-500 px-1 py-0.2 text-[9px] font-black uppercase text-white">
              BOT
            </span>
          )}
        </div>
      </div>

      {/* Badan chibi + Avatar di slot kepala */}
      <div className={`relative shrink-0 will-change-transform ${motionAnimClass}`} style={{ width, height }}>
        {/* Garis angin kecepatan saat menyalip antrean */}
        {overtakePositions > 0 && (
          <div className="pointer-events-none absolute -left-8 top-1/2 z-0 flex -translate-y-1/2 flex-col gap-1.5">
            <span className="animate-speed-streak h-1 w-9 rounded-full bg-[#FDE047]" />
            <span className="animate-speed-streak h-1 w-12 rounded-full bg-[#FF9100]" />
            <span className="animate-speed-streak h-1 w-7 rounded-full bg-[#FFFBF2]" />
          </div>
        )}

        <img
          src={bodySrc}
          alt={entry.username}
          className="block h-full w-full"
          style={{ transform: flip ? 'scaleX(-1)' : undefined }}
          decoding="async"
          draggable={false}
        />

        <div
          className="pointer-events-none absolute z-10"
          style={{
            left: avatarLeft,
            top: avatarTop,
            width: avatarSize,
            height: avatarSize,
          }}
        >
          <CharacterAvatar
            username={entry.username}
            avatarUrl={entry.avatarUrl}
            size={avatarSize}
            isVvip={isVvip}
            isNpc={Boolean(entry.isNpc)}
            showLabel={false}
          />
        </div>

        {/* Kantong Takeaway di tangan saat serah terima / membawa pulang */}
        {showTakeawayBag && (
          <img
            src="/assets/props/dinapos/common/bag-takeaway.svg"
            alt="Kantong Takeaway"
            className="pointer-events-none absolute z-20 object-contain drop-shadow-[0_4px_4px_rgba(48,26,14,0.35)]"
            style={{
              width: Math.round(width * 0.34),
              height: Math.round(width * 0.38),
              bottom: Math.round(height * 0.14),
              left: flip ? Math.round(width * 0.04) : undefined,
              right: flip ? undefined : Math.round(width * 0.04),
            }}
            decoding="async"
            draggable={false}
          />
        )}

        {/* Mini bubble pesanan di samping bahu (saat antre / tunggu) */}
        {showOrderPill && order && (
          <div
            className={`pointer-events-none absolute z-20 flex items-center gap-1 rounded-full border-2 shadow-md ${
              width >= 180 ? 'right-2 top-1 px-2 py-0.5' : isLarge ? '-right-1 top-1 px-2 py-0.5' : '-right-2 top-0 px-1.5 py-0.5'
            } ${
              isTakeaway
                ? 'border-[#5C3D2E] bg-[#FF9100] text-[#FFFBF2]'
                : 'border-[#5C3D2E] bg-[#FFFBF2] text-[#3B251B]'
            }`}
          >
            <img
              src={`/assets/props/dinapos/menu/${order.asset}.svg`}
              alt={order.name}
              className={`${isLarge ? 'h-5 w-5' : 'h-4 w-4'} shrink-0 object-contain`}
              decoding="async"
              draggable={false}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            {isTakeaway && (
              <span className={`${isLarge ? 'text-[10px]' : 'text-[8.5px]'} font-black uppercase tracking-tight`}>
                BKS
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default memo(ChibiCustomer);
