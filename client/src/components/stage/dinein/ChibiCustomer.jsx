import { memo } from 'react';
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
 * - Menampilkan label username, lencana pesanan (ikon menu + tag BUNGKUS bila takeaway), serta stempel DITRAKTIR.
 */
function ChibiCustomer({
  entry,
  pose = 'idle',
  width = 88,
  flip = false,
  isVvip = false,
  showOrderPill = true,
  showPaidBadge = true,
  justTreated = false,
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
  const isLarge = width >= 120;

  return (
    <div
      className={`relative inline-flex flex-col items-center select-none ${className}`}
      data-customer-id={entry.id}
      data-customer-phase={entry.phase}
      data-customer-look={lookCode}
    >
      {/* Label Username & BOT badge di atas kepala */}
      <div className="pointer-events-none mb-0.5 flex flex-col items-center gap-0.5">
        {showPaidBadge && isPaid && !isVvip && (
          <span className="rounded-full border border-[#FFFBF2] bg-gradient-to-r from-[#0E9347] to-[#FF9100] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow">
            {justTreated ? 'DITRAKTIR!' : 'LUNAS'}
          </span>
        )}
        <div
          className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 font-extrabold leading-tight shadow-md ${
            isLarge ? 'text-[12.5px]' : 'text-[11px]'
          } ${
            isVvip
              ? 'border border-[#FDE047] bg-[#1C1606]/95 text-[#FDE047]'
              : entry.isNpc
                ? 'border border-sky-300/80 bg-[#0D2130]/92 text-sky-100'
                : 'border border-[#5C3D2E]/80 bg-[#FFFBF2]/95 text-[#3B251B]'
          }`}
          style={{ maxWidth: isLarge ? 124 : 104 }}
        >
          <span className="truncate">{entry.username}</span>
          {entry.isNpc && (
            <span className="shrink-0 rounded bg-sky-500 px-1 py-0.2 text-[8.5px] font-black uppercase text-white">
              BOT
            </span>
          )}
        </div>
      </div>

      {/* Badan chibi + Avatar di slot kepala */}
      <div className="relative shrink-0" style={{ width, height }}>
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
